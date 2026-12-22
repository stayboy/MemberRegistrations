import { ConflictError, NotFoundError } from '../errors/domain-errors.js';
import {
  assertSlots,
  type PlanEventFacts,
  type PlanSlotInput,
  type ResolvedSlotInstant,
} from '../domain/notifications/plan.js';
import { withinHorizon } from '../domain/notifications/instances.js';
import {
  DESIGN_DEFAULT_KEY,
  designKeyFor,
  resolveDesign,
} from '../domain/notifications/designs.js';
import { applySendPolicy, type SendMode } from '../domain/notifications/send-policy.js';
import type { NotificationCancelResult, NotificationInstance } from '../schemas/notifications.js';
import type { Queue } from '../queue/port.js';
import type { Db, DbClient, Row } from '../db/sql.js';

/**
 * Instances and cancellation (N-1, N-3, N-14; FR-5, FR-17, FR-18, FR-19, FR-96).
 *
 * A revision in force materialises one instance per slot and occurrence over the
 * 90-day horizon; the plan's own slot rows carry the frozen `slot_id` and the
 * resolver's positions. Cancel stops future instances; it deletes no job and no
 * history.
 */

export interface PublishDependencies {
  queue?: Queue;
  /** The deployed cadence in minutes; `0` is continuous. */
  triggerMinutes?: number;
}

interface EventRow extends Row {
  id: string;
  name: string;
  status: string;
  timezone: string;
  period_id: string | null;
  start_time: string | null;
  end_time: string | null;
  event_type: string;
  occurrence_source: string | null;
  member_date_field: string | null;
  start_date: string;
  end_date: string | null;
}

interface PlanRow extends Row {
  id: string;
  next_revision: number;
}

interface RevisionRow extends Row {
  revision: number;
  status: 'in_force' | 'superseded' | 'cancelled';
  default_snapshot: unknown;
}

interface SlotRow extends Row {
  id: string;
  slot_id: string;
  kind: PlanSlotInput['kind'];
  anchor: PlanSlotInput['anchor'];
  offset_minutes: number;
  sort_order: number;
  position_in_kind: number | null;
}

export interface InstanceRow extends Row {
  id: string;
  plan_id: string;
  kind: NotificationInstance['kind'];
  revision: number;
  occurrence_date: string | null;
  send_at: Date | string;
  delivery_at: Date | string | null;
  status: NotificationInstance['status'];
  recipient_count: number;
  sent_count: number;
  skipped_count: number;
  failed_count: number;
  change_notice_id: string | null;
  inbox_skipped: boolean;
  cancellation_code: NotificationInstance['cancellationCode'];
  cancellation_reason: string | null;
  cancelled_at: Date | string | null;
  cancelled_by: string | null;
}

interface SendDefaults {
  sendMode: SendMode;
  sendFrom: string;
  sendTo: string;
  sendHour: string;
  churchTimezone: string;
}

/** A queued change notice the plan cancel stops and names (FR-18). */
interface QueuedNoticeRow extends Row {
  id: string;
  occurrence_date: string | null;
  title: string;
  send_at: Date | string;
}

function iso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

export function toInstance(row: InstanceRow): NotificationInstance {
  return {
    id: row.id,
    planId: row.plan_id,
    kind: row.kind,
    revision: row.revision,
    occurrenceDate: row.occurrence_date,
    sendAt: iso(row.send_at)!,
    deliveryAt: iso(row.delivery_at),
    status: row.status,
    recipientCount: Number(row.recipient_count),
    sentCount: Number(row.sent_count),
    skippedCount: Number(row.skipped_count),
    failedCount: Number(row.failed_count),
    inboxSkipped: Boolean(row.inbox_skipped),
    noticeId: row.change_notice_id,
    cancellationCode: row.cancellation_code,
    cancellationReason: row.cancellation_reason,
    cancelledAt: iso(row.cancelled_at),
    cancelledBy: row.cancelled_by,
  };
}

/**
 * FR-96: a cancelled date stops that date's notifications. The caller passes its
 * own client, so the occurrence write and this sweep commit or fail together.
 * First writer wins: a row that already carries a cancellation code is left alone,
 * and the plan-cancelled code is never relabelled.
 */
export async function sweepOccurrenceCancelled(
  client: DbClient,
  input: {
    eventId: string;
    date: string;
    note: string;
    actor: string;
    now?: Date;
    /** When supplied, only this occurrence's instances sweep (venue-keyed same-day occurrences). */
    occurrenceId?: string;
  },
): Promise<{ cancelled: number; skippedDeliveries: number }> {
  const now = input.now ?? new Date();
  const occurrenceId = input.occurrenceId ?? null;
  const cancelled = await client.query<{ id: string }>(
    `update notification_slot_instances i
        set status = case when i.status = 'scheduled' then 'cancelled' else i.status end,
            cancellation_code = coalesce(i.cancellation_code, 'occurrence_cancelled'),
            cancellation_reason = coalesce(i.cancellation_reason, $3),
            cancelled_at = coalesce(i.cancelled_at, $4),
            cancelled_by = coalesce(i.cancelled_by, $5),
            occurrence_id = coalesce(i.occurrence_id, o.id),
            finished_at = case when i.status = 'scheduled' then $4 else i.finished_at end
       from notification_plans p, event_occurrences o
      where p.id = i.plan_id
        and p.event_id = $1
        and o.event_id = p.event_id
        and o.date = $2
        and i.occurrence_date = $2
        and ($6::uuid is null or i.occurrence_id = $6::uuid)
        and i.change_notice_id is null
        and i.status in ('scheduled', 'fanning_out')
        and i.cancellation_code is null
      returning i.id`,
    [input.eventId, input.date, input.note, now, input.actor, occurrenceId],
  );

  const skipped = await client.query<{ id: string }>(
    `update notification_deliveries d
        set status = 'skipped', skip_reason = 'occurrence_cancelled'
       from notification_slot_instances i, notification_plans p
      where d.instance_id = i.id
        and p.id = i.plan_id
        and p.event_id = $1
        and i.occurrence_date = $2
        and ($3::uuid is null or i.occurrence_id = $3::uuid)
        and i.change_notice_id is null
        and d.status = 'pending'
      returning d.id`,
    [input.eventId, input.date, occurrenceId],
  );

  return { cancelled: cancelled.length, skippedDeliveries: skipped.length };
}

export class NotificationInstanceRepository {
  constructor(
    private readonly db: Db,
    private readonly dependencies: PublishDependencies = {},
  ) {}

  private async eventContext(client: DbClient, eventId: string): Promise<EventRow> {
    const [event] = await client.query<EventRow>(
      `select e.id, e.name, e.status, e.timezone, e.period_id, e.start_time, e.end_time,
              e.event_type, e.occurrence_source, e.member_date_field,
              case when e.event_type = 'non_attended' then e.start_date::text
                else coalesce(
                  (select min(o.date) from event_occurrences o where o.event_id = e.id),
                  (e.created_at at time zone e.timezone)::date
                )::text
              end as start_date,
              case when e.event_type = 'non_attended' then e.end_date::text
                else coalesce(
                  (select max(o.date) from event_occurrences o where o.event_id = e.id),
                  (e.created_at at time zone e.timezone)::date
                )::text
              end as end_date
         from events e
        where e.id = $1`,
      [eventId],
    );
    if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
    return event;
  }

  private async facts(client: DbClient, event: EventRow): Promise<PlanEventFacts> {
    const occurrences = await client.query<{
      id: string;
      date: string;
      start_time: string | null;
      end_time: string | null;
      status: string;
      member_id: string | null;
    }>(
      `select id, date::text as date, start_time, end_time, status, member_id
         from event_occurrences
        where event_id = $1
        order by date, id`,
      [event.id],
    );
    return {
      startDate: event.start_date,
      endDate: event.end_date,
      startTime: event.start_time,
      endTime: event.end_time,
      timezone: event.timezone,
      eventType: event.event_type === 'non_attended' ? 'non_attended' : 'attended',
      occurrenceSource: (event.occurrence_source ?? null) as PlanEventFacts['occurrenceSource'],
      memberDateField: (event.member_date_field ?? null) as PlanEventFacts['memberDateField'],
      occurrences: occurrences.map((occurrence) => ({
        id: occurrence.id,
        date: occurrence.date,
        startTime: occurrence.start_time,
        endTime: occurrence.end_time,
        status: occurrence.status,
        memberId: occurrence.member_id ?? null,
      })),
    };
  }

  private async planRow(client: DbClient, eventId: string): Promise<PlanRow | null> {
    const [plan] = await client.query<PlanRow>(
      'select id, next_revision from notification_plans where event_id = $1',
      [eventId],
    );
    return plan ?? null;
  }

  private async revisions(client: DbClient, planId: string): Promise<RevisionRow[]> {
    return client.query<RevisionRow>(
      `select revision, status, default_snapshot
         from notification_plan_revisions
        where plan_id = $1
        order by revision`,
      [planId],
    );
  }

  private async slots(client: DbClient, planId: string, revision: number): Promise<SlotRow[]> {
    return client.query<SlotRow>(
      `select id, slot_id, kind, anchor, offset_minutes, sort_order, position_in_kind
         from notification_plan_slots
        where plan_id = $1 and revision = $2
        order by sort_order`,
      [planId, revision],
    );
  }

  private async sendDefaults(client: DbClient): Promise<SendDefaults> {
    const [row] = await client.query<{
      send_mode: SendMode;
      send_from: string;
      send_to: string;
      send_hour: string;
      church_timezone: string;
    }>(
      `select send_mode, send_from::text as send_from, send_to::text as send_to,
              send_hour::text as send_hour, church_timezone
         from notification_defaults where id = 'church'`,
    );
    return {
      sendMode: row?.send_mode ?? 'window',
      sendFrom: (row?.send_from ?? '08:00').slice(0, 5),
      sendTo: (row?.send_to ?? '20:00').slice(0, 5),
      sendHour: (row?.send_hour ?? '14:00').slice(0, 5),
      churchTimezone: row?.church_timezone ?? 'Africa/Lagos',
    };
  }

  private async instancesFor(
    client: DbClient,
    planId: string,
    revision?: number,
  ): Promise<InstanceRow[]> {
    return client.query<InstanceRow>(
      `select id, plan_id, kind, revision, occurrence_date::text as occurrence_date,
              send_at, delivery_at, status, recipient_count, sent_count,
              skipped_count, failed_count, change_notice_id, inbox_skipped,
              cancellation_code, cancellation_reason, cancelled_at, cancelled_by
         from notification_slot_instances
        where plan_id = $1 ${revision === undefined ? '' : 'and revision = $2'}
        order by send_at, id`,
      revision === undefined ? [planId] : [planId, revision],
    );
  }

  /** Inserts each resolved instant, skipping a live duplicate (AC-12, AC-9). */
  private async insertInstances(
    client: DbClient,
    planId: string,
    revision: number,
    entries: readonly ResolvedSlotInstant[],
    slots: readonly SlotRow[],
    eventId: string,
    defaults: SendDefaults,
  ): Promise<number> {
    const slotIdByOrder = new Map(slots.map((slot) => [slot.sort_order, slot.id]));
    // FR-70/N-2: the `revision`-anchored slot materialises exactly once per plan
    // revision, so the daily horizon job (which re-resolves "now") must not add a
    // second announce for the revision it already has. The 0044 partial unique
    // index on `(plan_id, revision, slot_id)` where the occurrence date is null
    // is the guard, and the bare `ON CONFLICT DO NOTHING` below absorbs the
    // repeat it reports.
    const occurrenceRows = await client.query<{
      id: string;
      date: string;
      member_id: string | null;
      created_at: Date | string;
    }>(
      `select id, date::text as date, member_id, created_at
         from event_occurrences where event_id = $1 order by date, id`,
      [eventId],
    );
    const occurrences = new Map<string, string>();
    const memberOccurrences = new Map<string, string>();
    const createdAtById = new Map<string, Date>();
    for (const row of occurrenceRows) {
      if (row.member_id) memberOccurrences.set(`${row.date}|${row.member_id}`, row.id);
      else if (!occurrences.has(row.date)) occurrences.set(row.date, row.id);
      createdAtById.set(
        row.id,
        row.created_at instanceof Date ? row.created_at : new Date(row.created_at),
      );
    }
    // An occurrence created after the plan revision came into force is a late
    // occurrence; its instances are recorded as late-materialised.
    const [revisionRow] = await client.query<{ made_in_force_at: Date | string | null }>(
      'select made_in_force_at from notification_plan_revisions where plan_id = $1 and revision = $2',
      [planId, revision],
    );
    const madeInForceAt = revisionRow?.made_in_force_at
      ? new Date(revisionRow.made_in_force_at)
      : null;
    // FR-22: each horizon instance freezes the revision's resolved design row.
    const designRows = await client.query<{ id: string; design_key: string; token: string | null }>(
      `select id, design_key, token from event_fliers where plan_id = $1 and revision = $2`,
      [planId, revision],
    );
    const designs = new Map(
      designRows.map((row) => [
        row.design_key,
        { designKey: row.design_key, token: row.token, id: row.id },
      ]),
    );
    const slotByOrder = new Map(slots.map((slot) => [slot.sort_order, slot]));
    let created = 0;
    for (const entry of entries) {
      const slotRow = slotByOrder.get(entry.sortOrder);
      const slotKey =
        slotRow?.position_in_kind != null
          ? designKeyFor(slotRow.kind, slotRow.position_in_kind)
          : DESIGN_DEFAULT_KEY;
      const flierId = resolveDesign(designs, slotKey).entry?.id ?? null;
      const occurrenceId = entry.occurrenceId
        ? entry.occurrenceId
        : entry.occurrenceDate
          ? entry.memberId
            ? (memberOccurrences.get(`${entry.occurrenceDate}|${entry.memberId}`) ?? null)
            : (occurrences.get(entry.occurrenceDate) ?? null)
          : null;
      const late =
        occurrenceId !== null &&
        madeInForceAt !== null &&
        (createdAtById.get(occurrenceId)?.getTime() ?? 0) > madeInForceAt.getTime();
      const [inserted] = await client.query<{ id: string }>(
        `insert into notification_slot_instances
           (plan_id, slot_id, kind, revision, occurrence_id, occurrence_date, send_at,
            delivery_at, flier_id, status, late_materialised)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,'scheduled',$10)
         on conflict do nothing
         returning id`,
        [
          planId,
          slotIdByOrder.get(entry.sortOrder) ?? null,
          entry.kind,
          revision,
          occurrenceId,
          entry.occurrenceDate,
          entry.instant,
          applySendPolicy(entry.instant, entry.kind, defaults.sendMode, defaults),
          flierId,
          late,
        ],
      );
      if (inserted) created += 1;
    }
    return created;
  }

  /**
   * FR-18: cancel the revision in force. The reason is required and lands on
   * the revision's cancel stamp, so History can say why the plan stopped; it is
   * never sent to members. The plan's future instances stop, and a queued
   * change notice - a future instance of the plan - is cancelled and **named**
   * in the response, because the officer has to know what the cancel took with
   * it. Sent history, created inbox messages and sent deliveries stay.
   */
  async cancel(
    eventId: string,
    reason: string,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationCancelResult> {
    return this.db.transaction(async (tx) => {
      await this.eventContext(tx, eventId);
      const plan = await this.planRow(tx, eventId);
      if (!plan) throw new NotFoundError('The event has no notification plan');
      const revisions = await this.revisions(tx, plan.id);
      const inForce = revisions.find((revision) => revision.status === 'in_force');
      if (!inForce) {
        throw new ConflictError('The plan has no revision in force to cancel', 'plan_not_in_force');
      }
      await tx.query(
        `update notification_plan_revisions
            set status = 'cancelled', cancelled_by = $3, cancelled_at = $4,
                cancel_reason = $5, updated_by = $3, updated_at = now()
          where plan_id = $1 and revision = $2`,
        [plan.id, inForce.revision, actor, now, reason],
      );

      // The queued notices are read before the sweep, because the sweep is what
      // cancels them and the response has to name them.
      const notices = await tx.query<QueuedNoticeRow>(
        `select n.id as id,
                coalesce(n.occurrence_date, i.occurrence_date)::text as occurrence_date,
                n.title, i.send_at
           from notification_slot_instances i
           join notification_change_notices n on n.id = i.change_notice_id
          where i.plan_id = $1
            and i.kind = 'change'
            and i.change_notice_id is not null
            and i.status = 'scheduled'
          order by i.send_at, i.id`,
        [plan.id],
      );

      const stoppedNotices = await tx.query<{ id: string }>(
        `update notification_slot_instances
            set status = 'cancelled', finished_at = $2,
                cancellation_code = coalesce(cancellation_code, 'plan_cancelled'),
                cancellation_reason = coalesce(cancellation_reason, $3),
                cancelled_at = coalesce(cancelled_at, $2),
                cancelled_by = coalesce(cancelled_by, $4)
          where plan_id = $1 and kind = 'change' and change_notice_id is not null
            and status = 'scheduled'
          returning id`,
        [plan.id, now, reason, actor],
      );

      // Every still-scheduled slot instance stops, across revisions: a design
      // write or re-freeze owns no instances, so the sends may sit on an older
      // revision than the one in force (change notices sweep separately above).
      const stopped = await tx.query<{ id: string }>(
        `update notification_slot_instances
            set status = 'cancelled', finished_at = $2,
                cancellation_code = coalesce(cancellation_code, 'plan_cancelled'),
                cancellation_reason = coalesce(cancellation_reason, $3),
                cancelled_at = coalesce(cancelled_at, $2),
                cancelled_by = coalesce(cancelled_by, $4)
          where plan_id = $1 and status = 'scheduled'
            and change_notice_id is null
          returning id`,
        [plan.id, now, reason, actor],
      );

      return {
        planId: plan.id,
        revision: inForce.revision,
        status: 'cancelled',
        cancelledAt: now.toISOString(),
        cancelledInstances: stoppedNotices.length + stopped.length,
        cancelReason: reason,
        cancelledNotices: notices.map((notice) => ({
          id: notice.id,
          date: notice.occurrence_date ?? '',
          title: notice.title,
          instant: iso(notice.send_at)!,
        })),
      };
    });
  }

  async listInstances(eventId: string): Promise<NotificationInstance[]> {
    const plan = await this.planRow(this.db, eventId);
    if (!plan) return [];
    return (await this.instancesFor(this.db, plan.id)).map(toInstance);
  }

  /** The tick sweep's input: scheduled instances whose resolved instant is due. */
  async dueInstances(now: Date): Promise<NotificationInstance[]> {
    const rows = await this.db.query<InstanceRow>(
      `select id, plan_id, kind, revision, occurrence_date::text as occurrence_date,
              send_at, delivery_at, status, recipient_count, sent_count,
              skipped_count, failed_count, change_notice_id, inbox_skipped,
              cancellation_code, cancellation_reason, cancelled_at, cancelled_by
         from notification_slot_instances
        where status = 'scheduled' and send_at <= $1
        order by send_at, id`,
      [now],
    );
    return rows.map(toInstance);
  }

  /**
   * The daily maintenance path: materialise any occurrence the in-force plan has
   * none for, without creating a revision or rewriting a pinned instance (N-2,
   * AC-44).
   */
  async materialisePublished(now: Date = new Date()): Promise<void> {
    const plans = await this.db.query<{ plan_id: string; event_id: string; revision: number }>(
      `select p.id as plan_id, p.event_id, r.revision
         from notification_plans p
         join notification_plan_revisions r
           on r.plan_id = p.id and r.status = 'in_force'`,
    );
    for (const plan of plans) {
      const event = await this.eventContext(this.db, plan.event_id);
      if (event.status !== 'active') continue;
      const facts = await this.facts(this.db, event);
      const slots = await this.slots(this.db, plan.plan_id, plan.revision);
      let resolved: ResolvedSlotInstant[];
      try {
        resolved = withinHorizon(
          assertSlots(
            slots.map((slot) => ({
              kind: slot.kind,
              anchor: slot.anchor,
              offsetMinutes: slot.offset_minutes,
            })),
            facts,
            now,
          ),
          now,
        );
      } catch {
        continue;
      }
      const defaults = await this.sendDefaults(this.db);
      await this.db.transaction(async (tx) => {
        await this.insertInstances(
          tx,
          plan.plan_id,
          plan.revision,
          resolved,
          slots,
          plan.event_id,
          defaults,
        );
      });
    }
  }
}
