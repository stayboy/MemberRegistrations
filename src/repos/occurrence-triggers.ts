import { ConflictError, NotFoundError } from '../errors/domain-errors.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import type { Queue } from '../queue/port.js';
import { applySendPolicy, type SendMode } from '../domain/notifications/send-policy.js';
import { zonedWallClockToUtc } from '../domain/notifications/plan.js';
import { recipientsAt, resolveRecipients } from './notification-recipients.js';
import { projectedAllowanceShortfall, type ProjectedCounts } from './service-metering.js';
import { TRIGGER_KINDS, type TriggerKind } from '../domain/occurrence-media.js';
import type { TriggerNotice, TriggerPreview } from '../schemas/occurrence-media.js';

/**
 * Occurrence trigger firing, preview and the tick sweep
 * (member-registrations-event-occurrence-media.md Q8–Q14, Q22–Q24).
 *
 * A trigger condition records an append-only source row, then, when the event
 * is active and a plan revision is in force with content for the kind, creates
 * a slot-less notification instance linked to that source. Repeats and retries
 * cannot duplicate it: the source row is unique per condition and the instance
 * is unique per plan, kind and source. No plan/content records the fact and
 * sends nothing; a later revision never sends retroactively.
 */

interface OccurrenceEventRow extends Row {
  occurrence_id: string;
  event_id: string;
  occurrence_date: string;
  occurrence_status: string;
  occurrence_member_id: string | null;
  event_status: string;
  event_name: string;
  event_timezone: string;
  event_type: string;
  occurrence_source: string | null;
  venue_name: string | null;
  period_name: string | null;
  start_time: string | null;
  end_time: string | null;
}

const OCCURRENCE_EVENT_SQL = `
  select o.id as occurrence_id, o.event_id, o.date::text as occurrence_date,
         o.status as occurrence_status, o.member_id as occurrence_member_id,
         e.status as event_status, e.name as event_name, e.timezone as event_timezone,
         e.event_type, e.occurrence_source, e.venue_name, e.period_name,
         coalesce(o.start_time, e.start_time) as start_time,
         coalesce(o.end_time, e.end_time) as end_time
    from event_occurrences o
    join events e on e.id = o.event_id
   where o.id = $1`;

async function loadOccurrenceEvent(
  client: DbClient,
  occurrenceId: string,
): Promise<OccurrenceEventRow | null> {
  const [row] = await client.query<OccurrenceEventRow>(OCCURRENCE_EVENT_SQL, [occurrenceId]);
  return row ?? null;
}

/** Shared occurrences of an active attended/series/manual event only (Q12). */
function eligibleOccurrence(row: OccurrenceEventRow): boolean {
  if (row.event_status !== 'active') return false;
  if (row.occurrence_status === 'cancelled') return false;
  if (row.occurrence_member_id !== null) return false;
  if (row.event_type === 'non_attended' && row.occurrence_source === 'member_date') return false;
  return true;
}

interface InForceRow extends Row {
  plan_id: string;
  revision: number;
  content: unknown;
}

async function inForceRevision(client: DbClient, eventId: string): Promise<InForceRow | null> {
  const [row] = await client.query<InForceRow>(
    `select p.id as plan_id, r.revision, tr.content
       from notification_plans p
       join notification_plan_revisions r on r.plan_id = p.id and r.status = 'in_force'
       join notification_template_revisions tr
         on tr.template_id = r.template_id and tr.revision = r.template_revision
      where p.event_id = $1`,
    [eventId],
  );
  return row ?? null;
}

interface ContentPayload {
  email?: unknown;
  whatsapp?: unknown;
  sms?: unknown;
  ussd?: unknown;
}

function triggerPayload(content: unknown, kind: TriggerKind): ContentPayload | null {
  if (!content || typeof content !== 'object') return null;
  const kinds = (content as { kinds?: Record<string, unknown> }).kinds;
  if (!kinds || typeof kinds !== 'object') return null;
  const payload = kinds[kind];
  if (!payload || typeof payload !== 'object') return null;
  const record = payload as ContentPayload;
  if (
    record.email === undefined &&
    record.whatsapp === undefined &&
    record.sms === undefined &&
    record.ussd === undefined
  ) {
    return null;
  }
  return record;
}

interface DefaultsRow extends Row {
  send_mode: SendMode;
  send_from: string;
  send_to: string;
  send_hour: string;
  church_timezone: string;
  sms_confirm_threshold: number | null;
}

async function defaults(client: DbClient): Promise<{
  sendMode: SendMode;
  sendFrom: string;
  sendTo: string;
  sendHour: string;
  churchTimezone: string;
  smsConfirmThreshold: number;
}> {
  const [row] = await client.query<DefaultsRow>(
    `select send_mode, send_from::text as send_from, send_to::text as send_to,
            send_hour::text as send_hour, church_timezone, sms_confirm_threshold
       from notification_defaults where id = 'church'`,
  );
  return {
    sendMode: row?.send_mode ?? 'window',
    sendFrom: (row?.send_from ?? '08:00').slice(0, 5),
    sendTo: (row?.send_to ?? '20:00').slice(0, 5),
    sendHour: (row?.send_hour ?? '14:00').slice(0, 5),
    churchTimezone: row?.church_timezone ?? 'Africa/Lagos',
    smsConfirmThreshold:
      row?.sms_confirm_threshold === null || row?.sms_confirm_threshold === undefined
        ? 250
        : Number(row.sms_confirm_threshold),
  };
}

async function suppressionState(
  client: DbClient,
  eventId: string,
  kind: TriggerKind,
): Promise<{ kindSuppressed: boolean; smsSuppressed: boolean }> {
  const rows = await client.query<{ axis: string; kind: string | null; channel: string | null }>(
    `select axis, kind, channel
       from event_notification_suppressions
      where event_id = $1 and revoked_at is null
        and ((axis = 'kind' and kind = $2) or (axis = 'channel' and channel = 'sms'))`,
    [eventId, kind],
  );
  return {
    kindSuppressed: rows.some((row) => row.axis === 'kind'),
    smsSuppressed: rows.some((row) => row.axis === 'channel'),
  };
}

export interface TriggerProjection {
  willNotify: boolean;
  reason: TriggerNotice['reason'];
  recipients: number;
  projected: ProjectedCounts;
  smsBodyPresent: boolean;
  kindSuppressed: boolean;
  smsSuppressed: boolean;
  acknowledgementRequired: boolean;
  smsReach: number;
  smsConfirmThreshold: number;
  message: string;
}

interface ProjectionInternal extends TriggerProjection {
  row: OccurrenceEventRow;
  inForce: InForceRow | null;
  payload: ContentPayload | null;
  audienceIds: string[];
}

async function projectTrigger(
  client: DbClient,
  occurrenceId: string,
  kind: TriggerKind,
  now: Date,
): Promise<ProjectionInternal> {
  const row = await loadOccurrenceEvent(client, occurrenceId);
  if (!row) throw new NotFoundError(`Occurrence ${occurrenceId} was not found`);
  const config = await defaults(client);
  const inForce = await inForceRevision(client, row.event_id);
  const payload = inForce ? triggerPayload(inForce.content, kind) : null;
  const audienceIds: string[] = [];
  let projected: ProjectedCounts = { email: 0, sms: 0, whatsapp: 0 };
  let recipients = 0;

  if (eligibleOccurrence(row)) {
    const members = await recipientsAt(client, row.event_id, row.occurrence_date);
    recipients = members.length;
    audienceIds.push(...members.map((member) => member.id));
    if (members.length > 0 && payload) {
      const resolved = await resolveRecipients(
        client,
        members.map((member) => member.id),
        now,
      );
      projected = {
        email:
          payload.email !== undefined
            ? members.filter((member) => resolved.destinations.get(member.id)?.has('email')).length
            : 0,
        sms:
          payload.sms !== undefined
            ? members.filter((member) => resolved.destinations.get(member.id)?.has('sms')).length
            : 0,
        whatsapp:
          payload.whatsapp !== undefined
            ? members.filter((member) => resolved.destinations.get(member.id)?.has('whatsapp'))
                .length
            : 0,
      };
    }
  }

  const suppressions = await suppressionState(client, row.event_id, kind);
  let willNotify = true;
  let reason: TriggerNotice['reason'] = null;
  if (!eligibleOccurrence(row)) {
    willNotify = false;
    reason = 'not_eligible';
  } else if (!inForce) {
    willNotify = false;
    reason = 'no_plan';
  } else if (!payload) {
    willNotify = false;
    reason = 'no_content';
  } else if (suppressions.kindSuppressed) {
    willNotify = false;
    reason = 'suppressed';
  }

  const smsBodyPresent = payload?.sms !== undefined;
  const smsReach = willNotify && smsBodyPresent && !suppressions.smsSuppressed ? projected.sms : 0;
  const acknowledgementRequired =
    willNotify &&
    smsBodyPresent &&
    !suppressions.smsSuppressed &&
    smsReach > config.smsConfirmThreshold;

  let message: string;
  if (!willNotify) {
    message = 'No trigger notice will send.';
  } else if (Object.values(projected).every((count) => count === 0)) {
    message = 'A trigger notice will send; no delivery channel has a reachable recipient.';
  } else {
    message = `A trigger notice will send to ${recipients} recipients.`;
  }

  return {
    row,
    inForce,
    payload,
    audienceIds,
    willNotify,
    reason,
    recipients,
    projected,
    smsBodyPresent,
    kindSuppressed: suppressions.kindSuppressed,
    smsSuppressed: suppressions.smsSuppressed,
    acknowledgementRequired,
    smsReach,
    smsConfirmThreshold: config.smsConfirmThreshold,
    message,
  };
}

export async function previewTrigger(
  db: DbClient,
  occurrenceId: string,
  kind: TriggerKind,
  now: Date = new Date(),
): Promise<TriggerPreview> {
  const projection = await projectTrigger(db, occurrenceId, kind, now);
  return {
    kind,
    occurrenceId,
    occurrenceDate: projection.row.occurrence_date,
    willNotify: projection.willNotify,
    reason: projection.reason,
    projected: {
      recipients: projection.recipients,
      channels: projection.projected,
    },
    smsReach: projection.smsReach,
    smsConfirmThreshold: projection.smsConfirmThreshold,
    acknowledgementRequired: projection.acknowledgementRequired,
    smsBodyPresent: projection.smsBodyPresent,
    kindSuppressed: projection.kindSuppressed,
    smsSuppressed: projection.smsSuppressed,
    message: projection.message,
  };
}

export interface FireTriggerInput {
  occurrenceId: string;
  kind: TriggerKind;
  sourceId: string;
  occurredAt: Date;
  payload?: Record<string, unknown>;
  subActivityId?: string | null;
  mediaItemId?: string | null;
  mediaRevisionId?: string | null;
  /** The caller knows the repeat must not notify (re-open after void). */
  skipReason?: TriggerNotice['reason'];
  message?: string;
}

export interface FireTriggerResult {
  notice: TriggerNotice;
  instanceId: string | null;
  deliveryAt: Date | null;
}

function noNotice(
  kind: TriggerKind,
  reason: TriggerNotice['reason'],
  message: string,
): FireTriggerResult {
  return {
    notice: {
      kind,
      status:
        reason === 'already_notified'
          ? 'already_notified'
          : reason === 'voided'
            ? 'voided'
            : 'no_notice',
      reason,
      instanceId: null,
      shortfall: null,
      message,
    },
    instanceId: null,
    deliveryAt: null,
  };
}

/**
 * Record the append-only source fact and, when eligible with a plan in force
 * and content for the kind, create the slot-less instance. Runs on the caller's
 * client so the fact and its trigger instance commit together.
 */
export async function fireTrigger(
  client: DbClient,
  input: FireTriggerInput,
): Promise<FireTriggerResult> {
  const row = await loadOccurrenceEvent(client, input.occurrenceId);
  if (!row) throw new NotFoundError(`Occurrence ${input.occurrenceId} was not found`);

  const [source] = await client.query<{ id: string }>(
    `insert into occurrence_trigger_sources
       (occurrence_id, kind, source_id, sub_activity_id, media_item_id, media_revision_id,
        occurred_at, payload)
     values ($1,$2,$3,$4,$5,$6,$7,$8::jsonb)
     on conflict (kind, source_id) do nothing
     returning id`,
    [
      input.occurrenceId,
      input.kind,
      input.sourceId,
      input.subActivityId ?? null,
      input.mediaItemId ?? null,
      input.mediaRevisionId ?? null,
      input.occurredAt,
      JSON.stringify(input.payload ?? {}),
    ],
  );
  const sourceId =
    source?.id ??
    (
      await client.query<{ id: string }>(
        `select id from occurrence_trigger_sources where kind = $1 and source_id = $2`,
        [input.kind, input.sourceId],
      )
    )[0]?.id;
  if (!sourceId) throw new ConflictError('The trigger source could not be recorded');

  if (input.skipReason) {
    return noNotice(
      input.kind,
      input.skipReason,
      input.message ??
        (input.skipReason === 'already_notified'
          ? 'No trigger notice will send: this occurrence was already opened once.'
          : 'No trigger notice will send.'),
    );
  }

  if (!eligibleOccurrence(row)) {
    return noNotice(input.kind, 'not_eligible', 'No trigger notice will send.');
  }

  const inForce = await inForceRevision(client, row.event_id);
  if (!inForce) {
    return noNotice(
      input.kind,
      'no_plan',
      'No trigger notice will send: the event has no notification plan in force.',
    );
  }
  const payload = triggerPayload(inForce.content, input.kind);
  if (!payload) {
    return noNotice(
      input.kind,
      'no_content',
      `No trigger notice will send: the frozen template has no ${input.kind} content.`,
    );
  }

  const config = await defaults(client);
  const deliveryAt = applySendPolicy(input.occurredAt, input.kind, config.sendMode, config);

  const [inserted] = await client.query<{ id: string }>(
    `insert into notification_slot_instances
       (plan_id, slot_id, change_notice_id, kind, revision, occurrence_id, occurrence_date,
        send_at, delivery_at, status, trigger_source_id)
     values ($1, null, null, $2, $3, $4, $5::date, $6, $7, 'scheduled', $8)
     on conflict do nothing
     returning id`,
    [
      inForce.plan_id,
      input.kind,
      inForce.revision,
      input.occurrenceId,
      row.occurrence_date,
      input.occurredAt,
      deliveryAt,
      sourceId,
    ],
  );

  if (!inserted) {
    const [existing] = await client.query<{
      id: string;
      status: string;
      cancellation_code: string | null;
      delivery_at: Date | string | null;
    }>(
      `select id, status, cancellation_code, delivery_at
         from notification_slot_instances
        where plan_id = $1 and kind = $2 and trigger_source_id = $3
        limit 1`,
      [inForce.plan_id, input.kind, sourceId],
    );
    if (!existing) {
      throw new ConflictError('The trigger instance could not be created');
    }
    if (existing.cancellation_code === 'plan_allowance') {
      return {
        notice: {
          kind: input.kind,
          status: 'plan_allowance',
          reason: 'plan_allowance',
          instanceId: existing.id,
          shortfall: null,
          message: 'The active plan allowance is exhausted for this notice.',
        },
        instanceId: existing.id,
        deliveryAt: existing.delivery_at ? new Date(existing.delivery_at) : null,
      };
    }
    return {
      notice: {
        kind: input.kind,
        status: 'queued',
        reason: null,
        instanceId: existing.id,
        shortfall: null,
        message: 'The trigger notice is already queued.',
      },
      instanceId: existing.id,
      deliveryAt: existing.delivery_at ? new Date(existing.delivery_at) : null,
    };
  }

  const projection = await projectTrigger(client, input.occurrenceId, input.kind, new Date());
  const shortfall = await projectedAllowanceShortfall(
    client,
    projection.projected,
    input.occurredAt,
  );
  if (Object.keys(shortfall).length > 0) {
    const named = Object.entries(shortfall)
      .map(([channel, units]) => `${channel} short by ${units}`)
      .join(', ');
    return {
      notice: {
        kind: input.kind,
        status: 'plan_allowance',
        reason: 'plan_allowance',
        instanceId: inserted.id,
        shortfall,
        message: `The active plan allowance is exhausted for this notice: ${named}`,
      },
      instanceId: inserted.id,
      deliveryAt,
    };
  }

  return {
    notice: {
      kind: input.kind,
      status: 'queued',
      reason: null,
      instanceId: inserted.id,
      shortfall: null,
      message: 'The trigger notice is queued.',
    },
    instanceId: inserted.id,
    deliveryAt,
  };
}

/** Enqueue an immediate/held trigger instance after the caller's transaction commits. */
export async function enqueueTriggerInstance(
  queue: Queue | undefined,
  instanceId: string | null,
  at: Date | null,
): Promise<void> {
  if (!queue || !instanceId || !at) return;
  await queue.enqueue(
    'notification.fanout',
    { instanceId },
    { singletonKey: `instance:${instanceId}`, startAfter: at },
  );
}

export interface TriggerSweepDependencies {
  db: Db;
  queue?: Queue;
}

/**
 * The tick's occurrence trigger sweep: fire due officer-set scheduled opens and
 * due sub-activity starts. Each records its append-only trigger source once, so
 * the next tick cannot duplicate it.
 */
export async function sweepOccurrenceTriggers(
  dependencies: TriggerSweepDependencies,
  now: Date = new Date(),
): Promise<number> {
  const { db } = dependencies;
  let enqueued = 0;

  // 1. Due scheduled opens: the latest scheduled/scheduled_cleared fact is a
  //    scheduled open whose instant has arrived, with no later open or void.
  const scheduled = await db.query<{
    fact_id: string;
    occurrence_id: string;
    scheduled_for: Date | string;
    actor: string;
  }>(
    `select f.id as fact_id, f.occurrence_id, f.scheduled_for, f.actor
       from occurrence_open_facts f
       join event_occurrences o on o.id = f.occurrence_id
       join events e on e.id = o.event_id
      where f.kind = 'scheduled'
        and f.scheduled_for <= $1
        and e.status = 'active'
        and o.status <> 'cancelled'
        and o.member_id is null
        and not (e.event_type = 'non_attended' and e.occurrence_source = 'member_date')
        and not exists (
          select 1 from occurrence_open_facts later
           where later.occurrence_id = f.occurrence_id
             and (later.at > f.at or (later.at = f.at and later.id > f.id))
             and later.kind in ('scheduled', 'scheduled_cleared', 'occurrence_opened', 'opening_voided')
        )
        and not exists (
          select 1 from occurrence_open_facts opened
           where opened.occurrence_id = f.occurrence_id
             and opened.kind in ('occurrence_opened', 'opening_voided')
             and (opened.at > f.at or (opened.at = f.at and opened.id > f.id))
        )
      order by f.scheduled_for, f.id`,
    [now],
  );

  for (const due of scheduled) {
    const at = due.scheduled_for instanceof Date ? due.scheduled_for : new Date(due.scheduled_for);
    await db.transaction(async (tx) => {
      // Re-check inside the transaction so two ticks cannot both open it.
      const [existing] = await tx.query<{ id: string }>(
        `select id from occurrence_open_facts
          where occurrence_id = $1 and kind = 'occurrence_opened'
            and scheduled = true and scheduled_for = $2
          limit 1`,
        [due.occurrence_id, at],
      );
      if (existing) return;
      const [fact] = await tx.query<{ id: string }>(
        `insert into occurrence_open_facts
           (occurrence_id, kind, opened_at, opened_by, scheduled, scheduled_for, actor, at)
         values ($1, 'occurrence_opened', $2, $3, true, $4, $3, $2)
         returning id`,
        [due.occurrence_id, now, due.actor, at],
      );
      const result = await fireTrigger(tx, {
        occurrenceId: due.occurrence_id,
        kind: 'occurrence_opened',
        sourceId: fact!.id,
        occurredAt: at,
        payload: {},
      });
      if (result.instanceId) enqueued += 1;
    });
  }

  // 2. Due activity starts: a scheduled sub-activity whose start instant has
  //    arrived, whose current start was set no later than that instant (a
  //    sub-activity created or moved after its start records no trigger), and
  //    which has no source row yet.
  const candidates = await db.query<{
    id: string;
    occurrence_id: string;
    name: string;
    start_time: string;
    start_set_at: Date | string;
    occurrence_date: string;
    event_timezone: string;
  }>(
    `select s.id, s.occurrence_id, s.name, s.start_time::text as start_time, s.start_set_at,
            o.date::text as occurrence_date, e.timezone as event_timezone
       from occurrence_sub_activities s
       join event_occurrences o on o.id = s.occurrence_id
       join events e on e.id = o.event_id
      where s.status = 'scheduled'
        and e.status = 'active'
        and o.status <> 'cancelled'
        and o.member_id is null
        and not (e.event_type = 'non_attended' and e.occurrence_source = 'member_date')
        and not exists (
          select 1 from occurrence_trigger_sources t
           where t.kind = 'activity_start' and t.source_id = s.id
        )
      order by o.date, s.start_time, s.id`,
  );

  for (const candidate of candidates) {
    const startInstant = zonedWallClockToUtc(
      candidate.occurrence_date,
      candidate.start_time.slice(0, 5),
      candidate.event_timezone,
    );
    if (startInstant.getTime() > now.getTime()) continue;
    const startSetAt =
      candidate.start_set_at instanceof Date
        ? candidate.start_set_at
        : new Date(candidate.start_set_at);
    // Created/moved after the start instant: no trigger (Q7).
    if (startSetAt.getTime() > startInstant.getTime()) continue;

    await db.transaction(async (tx) => {
      const result = await fireTrigger(tx, {
        occurrenceId: candidate.occurrence_id,
        kind: 'activity_start',
        sourceId: candidate.id,
        subActivityId: candidate.id,
        occurredAt: startInstant,
        payload: { subActivityName: candidate.name },
      });
      if (result.instanceId) enqueued += 1;
    });
  }

  return enqueued;
}

/** Cancel a not-yet-fanned-out trigger instance for a voided opening fact. */
export async function suppressPendingTrigger(
  client: DbClient,
  input: {
    occurrenceId: string;
    kind: TriggerKind;
    sourceFactId: string;
    reason: string;
    actor: string;
    now: Date;
  },
): Promise<boolean> {
  const updated = await client.query<{ id: string }>(
    `update notification_slot_instances i
        set status = 'cancelled', finished_at = $5,
            cancellation_code = coalesce(i.cancellation_code, 'trigger_voided'),
            cancellation_reason = coalesce(i.cancellation_reason, $4),
            cancelled_at = coalesce(i.cancelled_at, $5),
            cancelled_by = coalesce(i.cancelled_by, $6)
       from occurrence_trigger_sources s
      where s.id = i.trigger_source_id
        and s.kind = $2
        and s.source_id = $3
        and s.occurrence_id = $1
        and i.status = 'scheduled'
        and i.cancellation_code is null
      returning i.id`,
    [input.occurrenceId, input.kind, input.sourceFactId, input.reason, input.now, input.actor],
  );
  for (const row of updated) {
    await client.query(
      `update notification_deliveries
          set status = 'skipped', skip_reason = 'occurrence_cancelled'
        where instance_id = $1 and status = 'pending'`,
      [row.id],
    );
  }
  return updated.length > 0;
}

export function isTriggerKind(value: string): value is TriggerKind {
  return (TRIGGER_KINDS as readonly string[]).includes(value);
}
