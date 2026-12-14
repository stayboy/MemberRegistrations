import type { z } from 'zod';
import { ConflictError, NotFoundError, ValidationError } from '../errors/domain-errors.js';
import {
  assertSlots,
  slotPositions,
  type PlanEventFacts,
  type PlanSlotInput,
  type ResolvedSlotInstant,
} from '../domain/notifications/plan.js';
import {
  assertTriggerCanHonourStarts,
  assertEventHasFutureOccurrence,
  futureInstances,
  hasFutureOccurrence,
  structuralOpenFault,
  upcomingInstances,
  withinHorizon,
} from '../domain/notifications/instances.js';
import { applySendPolicy, type SendMode } from '../domain/notifications/send-policy.js';
import {
  notificationAcknowledgementSchema,
  notificationDefaultsSchema,
  notificationOpenedPlanSchema,
  notificationPlanSchema,
  notificationPlanMatchingTemplateSchema,
  type NotificationAcknowledgement,
  type NotificationCoverage,
  type NotificationCoverageReason,
  type NotificationDefaults,
  type NotificationDefaultsWrite,
  type NotificationInstance,
  type NotificationOpenedPlan,
  type NotificationPlan,
  type NotificationPlanRevisionInput,
  type NotificationPlanTemplate,
  type NotificationPlanRow,
  type NotificationPlanList,
  type NotificationPlansQuery,
  type NotificationSlotInput,
  type NotificationSlotKind,
  type NotificationTemplateScheduleSlot,
} from '../schemas/notifications.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import { scopePredicate } from './notification-templates.js';
import { recipientsAt, resolveRecipients } from './notification-recipients.js';
import type { PlanOpeningInput } from './plan-opener.js';
import type { FlierLocator, FlierStore } from '../storage/flier-store.js';
import { flierStorageKey } from '../storage/flier-store.js';

export type NotificationPlanDetail = z.infer<typeof notificationPlanSchema>;
export type NotificationPlanResult = NotificationPlanDetail;
export type NotificationDefaultsResult = NotificationDefaults;

/**
 * The materialised plan (N-14, N-15; FR-2..FR-5, FR-12, FR-63, FR-82).
 *
 * A plan row is created by its first revision. Each revision is a
 * materialisation: it freezes the newest ready `(template_id,
 * template_revision)` pointer, copies that revision's schedule slots with the
 * template's `slot_id` verbatim, and resolves one instance per slot and
 * occurrence. Nothing here authors content: the template owns the words.
 */
export class NotificationPlanRepository {
  constructor(
    private readonly db: Db,
    private readonly _flierStore: FlierStore,
    /** The deployed trigger cadence (N-8, FR-41, FR-42); `0` is continuous. */
    private readonly triggerMinutes: number = 0,
  ) {}

  // -- the read ---------------------------------------------------------------

  private async eventContext(client: DbClient, eventId: string): Promise<EventContext> {
    const [event] = await client.query<EventRow>(EVENT_SQL, [eventId]);
    if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
    const occurrences = await client.query<OccurrenceRow>(
      `select id, date::text as date, start_time, end_time, status
         from event_occurrences
        where event_id = $1
        order by date`,
      [eventId],
    );
    return {
      event,
      facts: {
        startDate: event.start_date,
        endDate: event.end_date,
        startTime: event.start_time,
        endTime: event.end_time,
        timezone: event.timezone,
        occurrences: occurrences.map((occurrence) => ({
          date: occurrence.date,
          startTime: occurrence.start_time,
          endTime: occurrence.end_time,
          status: occurrence.status,
        })),
      },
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
      `select plan_id, revision, status, template_id, template_revision, default_snapshot,
              made_in_force_at, made_in_force_by, cancelled_at, cancelled_by, cancel_reason,
              acknowledgement
         from notification_plan_revisions
        where plan_id = $1
        order by revision`,
      [planId],
    );
  }

  private async slots(client: DbClient, planId: string, revision: number): Promise<SlotRow[]> {
    return client.query<SlotRow>(
      `select id, slot_id, kind, anchor, offset_minutes, sort_order, position_in_kind, kind_count
         from notification_plan_slots
        where plan_id = $1 and revision = $2
        order by sort_order`,
      [planId, revision],
    );
  }

  private async templateRecord(client: DbClient, templateId: string): Promise<TemplateRow | null> {
    const [row] = await client.query<TemplateRow>(
      `select id, name, description, archived_at from notification_templates where id = $1`,
      [templateId],
    );
    return row ?? null;
  }

  private async revisionContent(
    client: DbClient,
    templateId: string,
    revision: number,
  ): Promise<TemplateRevisionRow | null> {
    const [row] = await client.query<TemplateRevisionRow>(
      `select template_id, revision, state, schedule, content
         from notification_template_revisions
        where template_id = $1 and revision = $2`,
      [templateId, revision],
    );
    return row ?? null;
  }

  private async newestReady(
    client: DbClient,
    templateId: string,
  ): Promise<TemplateRevisionRow | null> {
    const [row] = await client.query<TemplateRevisionRow>(
      `select template_id, revision, state, schedule, content
         from notification_template_revisions
        where template_id = $1 and state = 'ready'
        order by revision desc limit 1`,
      [templateId],
    );
    return row ?? null;
  }

  private async flierRow(
    client: DbClient,
    templateId: string,
    revision: number,
  ): Promise<FlierRow | null> {
    const [row] = await client.query<FlierRow>(
      `select token, storage, storage_key, bytes, content_type, byte_size, sha256, uploaded_at
         from event_fliers
        where template_id = $1 and template_revision = $2`,
      [templateId, revision],
    );
    return row ?? null;
  }

  /** The public read: the row names the store, the store returns the bytes. */
  async loadFlier(
    token: string,
  ): Promise<{ bytes: Uint8Array; contentType: string; byteSize: number } | null> {
    const [row] = await this.db.query<FlierRow>(
      `select token, storage, storage_key, bytes, content_type, byte_size, sha256, uploaded_at
         from event_fliers
        where token = $1`,
      [token],
    );
    if (!row) return null;
    const bytes = await this._flierStore.load(locatorOf(row));
    if (!bytes) return null;
    return { bytes, contentType: row.content_type, byteSize: bytes.length };
  }

  private toFlierMeta(row: FlierRow | null): NotificationPlan['flier'] {
    if (!row) return null;
    return {
      token: row.token,
      contentType: row.content_type,
      byteSize: row.byte_size,
      sha256: row.sha256,
      url: `/fliers/${row.token}`,
      uploadedAt: iso(row.uploaded_at)!,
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

  private toInstance(row: InstanceRow): NotificationInstance {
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
      inboxSkipped: row.inbox_skipped,
      noticeId: row.change_notice_id,
      cancellationCode: row.cancellation_code,
      cancellationReason: row.cancellation_reason,
      cancelledAt: iso(row.cancelled_at),
      cancelledBy: row.cancelled_by,
    };
  }

  /** The plan an event has or would have; an event with no revision reads `not_revised`. */
  async read(eventId: string): Promise<NotificationPlanDetail> {
    return this.detail(this.db, await this.eventContext(this.db, eventId));
  }

  /**
   * FR-99: the event's coverage, derived at read from the plan's own rows and
   * the matching entries. Nothing is stored and no column exists.
   *
   * **covered** when a revision is in force. Otherwise **held** on either class
   * of fact: the **event-level** `event_has_no_future_occurrence` a series
   * unarchive held on, which is **head-independent** and reads at any offerable
   * count of one or more, or a **structural** fault of the single offerable head
   * (a slot instant computed twice, or the deployed cadence against a `starts`
   * slot). **waiting** when a match exists but no revision is in force - not
   * ready yet, or ready to open - and **uncovered** when no head scope selects
   * the event; both keep precedence over the event-level fact, because with no
   * offerable head no opening could have held. A cancelled plan reads its plan
   * state, so coverage is `null` there.
   *
   * The record never derives a structural reason the read cannot see: with
   * several offerable heads the fault depends on the officer's carried pick, so
   * the read says **waiting** and the opening attempt names the code (FR-99's
   * derivable limit). The held reason is computed from the offerable head's
   * schedule against the event's occurrences and the deployed cadence, never
   * from a matching entry's `readyRevision`.
   */
  private async coverageState(
    client: DbClient,
    event: EventRow,
    facts: PlanEventFacts,
    plan: PlanRow | null,
    revisions: readonly RevisionRow[],
    matching: readonly NotificationPlan['matchingTemplates'][number][],
    now: Date,
  ): Promise<{
    coverage: NotificationCoverage | null;
    coverageReason: NotificationCoverageReason | null;
  }> {
    if (revisions.some((row) => row.status === 'in_force')) {
      return { coverage: 'covered', coverageReason: null };
    }
    const latest = revisions[revisions.length - 1] ?? null;
    if (plan && latest?.status === 'cancelled') {
      // The officer's own answer, not an absence of coverage.
      return { coverage: null, coverageReason: null };
    }
    if (matching.length === 0) {
      return { coverage: 'uncovered', coverageReason: null };
    }
    const ready = matching.filter((row) => row.readyRevision !== null);
    const offerable = ready.filter((row) => !row.archived);
    if (offerable.length === 0) {
      return {
        coverage: 'waiting',
        coverageReason: ready.length === 0 ? 'template_not_ready' : 'template_archived',
      };
    }
    // The **event-level** fact is head-independent (FR-99, 2026-12-14): no
    // opening may open a plan without a future occurrence, so it is read at any
    // **offerable** count of one or more - the series door holds on it even when
    // several heads were offered and a pick carried. It sits below the
    // `uncovered` / `waiting` branches on purpose: with no offerable head there is
    // no opening that could have held, so those states keep their meaning. A
    // `draft` event never holds on it: the event door refuses the publish and
    // leaves it draft to be repaired.
    if (event.status !== 'draft' && !hasFutureOccurrence(facts, now)) {
      return { coverage: 'held', coverageReason: 'event_has_no_future_occurrence' };
    }
    // The **structural** faults stay inside the single-offerable-head branch: they
    // are named for the head a write-time pick would choose, and the read cannot
    // see that pick. With several heads the read therefore says `waiting` and the
    // plan page's opening attempt names the code (FR-99's derivable limit).
    if (offerable.length === 1) {
      const head = await this.newestReady(client, offerable[0]!.id);
      const fault = structuralOpenFault(
        notificationSchedule(head?.schedule).map((slot) => ({
          kind: slot.kind,
          anchor: slot.anchor,
          offsetMinutes: slot.offsetMinutes,
        })),
        facts,
        now,
        this.triggerMinutes,
      );
      if (fault) return { coverage: 'held', coverageReason: fault };
    }
    return { coverage: 'waiting', coverageReason: 'template_ready_to_open' };
  }

  private async detail(client: DbClient, context: EventContext): Promise<NotificationPlanDetail> {
    const { event, facts } = context;
    const matching = await this.matchingTemplates(client, event.id);
    const plan = await this.planRow(client, event.id);
    if (!plan) {
      return {
        planId: null,
        eventId: event.id,
        revision: 1,
        status: 'not_revised',
        template: null,
        matchingTemplates: matching,
        ...(await this.coverageState(client, event, facts, null, [], matching, new Date())),
        newerReadyRevision: null,
        acknowledgement: null,
        slots: [],
        instances: [],
        flier: null,
        revisions: [],
      };
    }

    const revisions = await this.revisions(client, plan.id);
    const inForce = revisions.find((row) => row.status === 'in_force') ?? null;
    const current = inForce ?? revisions[revisions.length - 1] ?? null;
    const status: NotificationPlan['status'] = inForce
      ? 'in_force'
      : current?.status === 'cancelled'
        ? 'cancelled'
        : 'not_revised';

    let template: NotificationPlanTemplate | null = null;
    let newerReadyRevision: number | null = null;
    if (current) {
      const record = await this.templateRecord(client, current.template_id);
      template = {
        id: current.template_id,
        revision: current.template_revision,
        name: record?.name ?? '',
        description: record?.description ?? '',
      };
      const ready = await this.newestReady(client, current.template_id);
      if (ready && ready.revision > current.template_revision) {
        newerReadyRevision = ready.revision;
      }
    }

    const planSlots = current ? await this.slots(client, plan.id, current.revision) : [];
    const flier = current
      ? this.toFlierMeta(
          await this.flierRow(client, current.template_id, current.template_revision),
        )
      : null;

    return {
      planId: plan.id,
      eventId: event.id,
      revision: current?.revision ?? 1,
      status,
      template,
      matchingTemplates: matching,
      ...(await this.coverageState(client, event, facts, plan, revisions, matching, new Date())),
      newerReadyRevision,
      acknowledgement: toAcknowledgement(current?.acknowledgement),
      slots: planSlots.map((slot) => ({
        slotId: slot.slot_id,
        kind: slot.kind,
        anchor: slot.anchor,
        offsetMinutes: Number(slot.offset_minutes),
        sortOrder: Number(slot.sort_order),
        positionInKind: slot.position_in_kind,
        kindCount: slot.kind_count,
      })),
      instances: (await this.instancesFor(client, plan.id)).map((row) => this.toInstance(row)),
      flier,
      revisions: revisions.map((row) => ({
        revision: row.revision,
        status: row.status,
        templateId: row.template_id,
        templateRevision: row.template_revision,
        madeInForceAt: iso(row.made_in_force_at),
        madeInForceBy: row.made_in_force_by,
        cancelledAt: iso(row.cancelled_at),
        cancelledBy: row.cancelled_by,
        cancelReason: row.cancel_reason,
        acknowledgement: toAcknowledgement(row.acknowledgement),
      })),
    };
  }

  /** The templates whose scope selects the event, with the newest ready revision (FR-79). */
  async matchingTemplates(
    client: DbClient,
    eventId: string,
  ): Promise<NotificationPlan['matchingTemplates']> {
    const rows = await client.query<MatchingRow>(
      `select t.id, t.name, t.description, t.archived_at,
              (select max(r.revision) from notification_template_revisions r
                where r.template_id = t.id and r.state = 'ready')::int as ready_revision
         from notification_templates t
         join lateral (
           select scope from notification_template_revisions
            where template_id = t.id order by revision desc limit 1
         ) hr on true
        where exists (
          select 1 from events e where e.id = $1 and ${scopePredicate('hr.scope')}
        )
        order by t.name, t.id`,
      [eventId],
    );
    return rows.map((row) =>
      notificationPlanMatchingTemplateSchema.parse({
        id: row.id,
        name: row.name,
        description: row.description,
        archived: row.archived_at !== null,
        readyRevision: row.ready_revision,
      }),
    );
  }

  // -- making a revision in force --------------------------------------------

  private assertActive(event: EventRow): void {
    if (event.status !== 'active') {
      throw new ConflictError(
        'Only an active event can make a notification plan revision in force',
        'event_not_active',
      );
    }
  }

  private async pickTemplate(
    client: DbClient,
    eventId: string,
    templateId?: string,
  ): Promise<{ record: TemplateRow; ready: TemplateRevisionRow }> {
    if (templateId) {
      const [row] = await client.query<TemplateRow>(
        `select t.id, t.name, t.description, t.archived_at
           from notification_templates t
           join lateral (
             select scope from notification_template_revisions
              where template_id = t.id order by revision desc limit 1
           ) hr on true
          where t.id = $1 and exists (
            select 1 from events e where e.id = $2 and ${scopePredicate('hr.scope')}
          )`,
        [templateId, eventId],
      );
      if (!row) {
        throw new ValidationError(
          `templateId ${templateId} does not select this event`,
          'no_matching_template',
        );
      }
      if (row.archived_at !== null) {
        throw new ValidationError(`Template ${templateId} is archived`, 'template_archived');
      }
      const ready = await this.newestReady(client, templateId);
      if (!ready) {
        throw new ValidationError(
          `Template ${templateId} has no ready revision`,
          'template_not_ready',
        );
      }
      return { record: row, ready };
    }

    const matching = await this.matchingTemplates(client, eventId);
    if (matching.length === 0) {
      throw new ValidationError('No template matches this event', 'no_matching_template');
    }
    const ready = matching.filter((row) => row.readyRevision !== null);
    if (ready.length === 0) {
      throw new ValidationError('No matching template has a ready revision', 'template_not_ready');
    }
    // An archived template is matching but not **offerable**: it stops new
    // materialisations (FR-75, FR-80), so it is never the automatic pick.
    const offerable = ready.filter((row) => !row.archived);
    if (offerable.length === 0) {
      throw new ValidationError(
        'Every matching template with a ready revision is archived',
        'template_archived',
      );
    }
    if (offerable.length > 1) {
      throw new ValidationError(
        'Several templates match this event; name one with templateId',
        'template_ambiguous',
      );
    }
    const chosen = offerable[0]!;
    const [record] = await client.query<TemplateRow>(
      `select id, name, description, archived_at from notification_templates where id = $1`,
      [chosen.id],
    );
    const newest = await this.newestReady(client, chosen.id);
    return { record: record!, ready: newest! };
  }

  private async snapshot(client: DbClient): Promise<Record<string, unknown>> {
    const [row] = await client.query<{
      church_name: string;
      email_signature: string;
      email_reply_to: string | null;
      whatsapp_templates: unknown;
      send_mode: SendMode;
      send_from: string;
      send_to: string;
      send_hour: string;
      church_timezone: string;
    }>(
      `select church_name, email_signature, email_reply_to, whatsapp_templates,
              send_mode, send_from::text as send_from, send_to::text as send_to,
              send_hour::text as send_hour, church_timezone
         from notification_defaults where id = 'church'`,
    );
    return {
      churchName: row?.church_name ?? DEFAULT_CHURCH_NAME,
      emailSignature: row?.email_signature ?? '',
      emailReplyTo: row?.email_reply_to ?? null,
      whatsappTemplates: row?.whatsapp_templates ?? {},
      sendMode: row?.send_mode ?? 'window',
      sendFrom: (row?.send_from ?? '08:00').slice(0, 5),
      sendTo: (row?.send_to ?? '20:00').slice(0, 5),
      sendHour: (row?.send_hour ?? '14:00').slice(0, 5),
      churchTimezone: row?.church_timezone ?? 'Africa/Lagos',
    };
  }

  private sendDefaults(snapshot: Record<string, unknown>): SendDefaults {
    return {
      sendMode: (snapshot.sendMode as SendMode) ?? 'window',
      sendFrom: (snapshot.sendFrom as string) ?? '08:00',
      sendTo: (snapshot.sendTo as string) ?? '20:00',
      sendHour: (snapshot.sendHour as string) ?? '14:00',
      churchTimezone: (snapshot.churchTimezone as string) ?? 'Africa/Lagos',
    };
  }

  /**
   * Resolve the frozen schedule against the event and write the plan's rows
   * (the Revise path; FR-3, FR-4, FR-46, FR-98).
   *
   * The refusals run in this order: the coarse cadence against a `starts` slot,
   * a duplicate instant, a slot whose every instant has passed (`slot_in_past`),
   * the event-level `event_has_no_future_occurrence`, then the typed
   * `acknowledgement` - first the `starts` deferral, then the SMS spend guard.
   * Everything before the write is computed from the same resolution the
   * materialiser inserts, so a refusal leaves no row.
   */
  private async materialise(
    client: DbClient,
    eventId: string,
    planId: string,
    revision: number,
    ready: TemplateRevisionRow,
    facts: PlanEventFacts,
    now: Date,
    snapshot: Record<string, unknown>,
    acknowledgement?: NotificationPlanRevisionInput['acknowledgement'],
  ): Promise<{ slots: SlotRow[]; created: number; smsReach: number }> {
    const schedule = notificationSchedule(ready.schedule);
    const inputs = planSlotInputs(schedule);
    assertTriggerCanHonourStarts(inputs, this.triggerMinutes);
    const resolved = withinHorizon(futureInstances(assertSlots(inputs, facts, now), now), now);
    assertEventHasFutureOccurrence(facts, now);

    const defaults = this.sendDefaults(snapshot);
    this.assertStartsAcknowledged(resolved, defaults, acknowledgement);
    const smsReach = await this.smsReach(
      client,
      eventId,
      schedule,
      resolved,
      ready.content,
      facts,
      now,
    );
    await this.assertSmsAcknowledged(client, smsReach, acknowledgement);

    const written = await this.writePlanRows(
      client,
      eventId,
      planId,
      revision,
      schedule,
      resolved,
      defaults,
    );
    return { ...written, smsReach };
  }

  /** Insert the revision's slot rows and its resolved instances (FR-3, FR-5). */
  private async writePlanRows(
    client: DbClient,
    eventId: string,
    planId: string,
    revision: number,
    schedule: readonly NotificationTemplateScheduleSlot[],
    resolved: readonly ResolvedSlotInstant[],
    defaults: SendDefaults,
  ): Promise<{ slots: SlotRow[]; created: number }> {
    const positions = slotPositions(planSlotInputs(schedule));
    const slots: SlotRow[] = [];
    for (const [index, slot] of schedule.entries()) {
      const [inserted] = await client.query<SlotRow>(
        `insert into notification_plan_slots
           (plan_id, revision, slot_id, kind, anchor, offset_minutes, sort_order,
            position_in_kind, kind_count)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
         returning id, slot_id, kind, anchor, offset_minutes, sort_order,
                   position_in_kind, kind_count`,
        [
          planId,
          revision,
          slot.slotId,
          slot.kind,
          slot.anchor,
          slot.offsetMinutes,
          index,
          positions[index]!.positionInKind,
          positions[index]!.kindCount,
        ],
      );
      slots.push(inserted!);
    }
    const bySlotId = new Map(slots.map((row) => [row.slot_id, row.id]));
    const created = await this.insertInstances(
      client,
      eventId,
      planId,
      revision,
      resolved,
      schedule,
      bySlotId,
      defaults,
    );
    return { slots, created };
  }

  /**
   * N-3/FR-46: the act's **SMS reach** - how many SMS messages the act commits -
   * computed server-side before materialisation from the same slot and
   * occurrence resolution the materialiser inserts. One count per distinct
   * recipient date: the instances that carry an SMS body on that date, times the
   * members the event's audience reaches on SMS there (N-4, N-5).
   */
  private async smsReach(
    client: DbClient,
    eventId: string,
    schedule: readonly NotificationTemplateScheduleSlot[],
    resolved: readonly ResolvedSlotInstant[],
    content: unknown,
    facts: PlanEventFacts,
    now: Date,
  ): Promise<number> {
    const frozen = frozenContent(content);
    const byDate = new Map<string, number>();
    for (const entry of resolved) {
      const slotId = schedule[entry.sortOrder]?.slotId ?? null;
      if (!payloadFor(frozen, slotId, entry.kind)?.sms) continue;
      // The fan-out reads recipients at the occurrence date, or the event's
      // start for an event-anchored slot (FR-6).
      const date = entry.occurrenceDate ?? facts.startDate;
      byDate.set(date, (byDate.get(date) ?? 0) + 1);
    }
    let reach = 0;
    for (const [date, instances] of byDate) {
      const members = await recipientsAt(client, eventId, date);
      const recipients = await resolveRecipients(
        client,
        members.map((member) => member.id),
        now,
      );
      const sms = members.filter((member) =>
        recipients.destinations.get(member.id)?.has('sms'),
      ).length;
      reach += instances * sms;
    }
    return reach;
  }

  /** The threshold the SMS spend guard reads (N-3); 250 when the church row is absent. */
  private async smsConfirmThreshold(client: DbClient): Promise<number> {
    const [row] = await client.query<{ sms_confirm_threshold: number }>(
      `select sms_confirm_threshold from notification_defaults where id = 'church'`,
    );
    return row ? Number(row.sms_confirm_threshold) : 250;
  }

  /** N-3: above the threshold, the act must carry the typed acknowledgement. */
  private async assertSmsAcknowledged(
    client: DbClient,
    smsReach: number,
    acknowledgement?: NotificationPlanRevisionInput['acknowledgement'],
  ): Promise<void> {
    if (acknowledgement) return;
    const threshold = await this.smsConfirmThreshold(client);
    if (smsReach > threshold) {
      throw new ValidationError(
        `This act reaches ${smsReach} SMS messages, above the ${threshold} the church confirms; ` +
          'carry an acknowledgement',
        'acknowledgement_required',
      );
    }
  }

  /**
   * FR-46/AC-45: a `starts` slot whose resolved send instant the send policy
   * would defer needs a typed acknowledgement, and making the revision in force
   * without one is refused.
   *
   * `daily` batches every kind at the church's send hour, so a `starts` no
   * longer lands at the session time - the officer has to say they meant it. A
   * `window` never defers a time-critical kind, so a `starts` there needs
   * none; and a routine `announce` or `reminder` deferral needs none either,
   * because the officer chose the window (FR-46).
   */
  private assertStartsAcknowledged(
    resolved: readonly ResolvedSlotInstant[],
    defaults: SendDefaults,
    acknowledgement?: NotificationPlanRevisionInput['acknowledgement'],
  ): void {
    if (acknowledgement) return;
    const deferred = resolved.some(
      (entry) =>
        entry.kind === 'starts' &&
        applySendPolicy(entry.instant, entry.kind, defaults.sendMode, defaults).getTime() !==
          entry.instant.getTime(),
    );
    if (!deferred) return;
    throw new ValidationError(
      'The send policy defers a starts slot; carry an acknowledgement naming the resolved instant',
      'acknowledgement_required',
    );
  }

  private async insertInstances(
    client: DbClient,
    eventId: string,
    planId: string,
    revision: number,
    entries: readonly ResolvedSlotInstant[],
    schedule: readonly NotificationTemplateScheduleSlot[],
    bySlotId: ReadonlyMap<string, string>,
    defaults: SendDefaults,
  ): Promise<number> {
    const occurrenceIds = new Map(
      (
        await client.query<{ id: string; date: string }>(
          `select id, date::text as date from event_occurrences where event_id = $1`,
          [eventId],
        )
      ).map((row) => [row.date, row.id]),
    );
    // FR-70/N-2: a `revision`-anchored slot materialises **exactly once per plan
    // revision**, whether the opener was Revise or a publish. The daily horizon
    // job re-resolves that slot against a later "now", which is a different
    // instant and would evade the instant key, so the once-only check is made on
    // the slot and revision before the insert - the blocking pre-check the
    // amendment names. Only a `revision`-anchored slot is checked: an
    // occurrence-anchored slot must still materialise an occurrence generated
    // after the revision was made in force (N-2). A `(plan_id, revision,
    // slot_id)` unique index would be the stronger guard, but it needs a
    // migration this round may not take.
    const announced = new Set(
      schedule.some((slot) => slot.anchor === 'revision')
        ? (
            await client.query<{ slot_id: string }>(
              `select slot_id from notification_slot_instances
                where plan_id = $1 and revision = $2 and slot_id is not null`,
              [planId, revision],
            )
          ).map((row) => row.slot_id)
        : [],
    );
    let created = 0;
    for (const entry of entries) {
      const slotId = bySlotId.get(schedule[entry.sortOrder]!.slotId) ?? null;
      if (slotId && entry.anchor === 'revision' && announced.has(slotId)) continue;
      const [inserted] = await client.query<{ id: string }>(
        `insert into notification_slot_instances
           (plan_id, slot_id, kind, revision, occurrence_id, occurrence_date, send_at,
            delivery_at, status)
         values ($1,$2,$3,$4,$5,$6,$7,$8,'scheduled')
         on conflict do nothing
         returning id`,
        [
          planId,
          slotId,
          entry.kind,
          revision,
          entry.occurrenceDate ? (occurrenceIds.get(entry.occurrenceDate) ?? null) : null,
          entry.occurrenceDate,
          entry.instant,
          applySendPolicy(entry.instant, entry.kind, defaults.sendMode, defaults),
        ],
      );
      if (inserted) created += 1;
    }
    return created;
  }

  /**
   * Make a revision in force (FR-17, FR-79, FR-85).
   *
   * With **no** revision in force this is the first materialisation:
   * `templateId` may be omitted only when exactly one matching template has a
   * ready revision, and the revision freezes that template's newest ready
   * revision.
   *
   * With a revision in force the only legal pick is the **same** template: a
   * different one is `409 plan_in_force` and is corrected with Cancel then
   * Revise (FR-85). `templateId` may be omitted, and then the **frozen**
   * template is the one that is meant - the plan does not switch templates
   * under the officer's feet, and an omitted pick names the template the plan
   * already depends on.
   *
   * That template's **newest ready revision** then decides what happens:
   *
   * - it is the frozen one, so the request repeats the revision in force: the
   *   read comes back unchanged (idempotent, AC-12);
   * - its **schedule is identical**, so the adoption moves no instance and
   *   stays a **Re-freeze** (FR-82): the read comes back unchanged;
   * - its **schedule differs**, so this is the in-force **Revise** (FR-17): the
   *   revision in force is superseded, its still-`scheduled` future instances
   *   stop, and the new revision materialises the new schedule.
   *
   * The Revise takes the same gates as the first materialisation, so a
   * `starts` slot the send policy would defer is refused
   * `422 acknowledgement_required` and the whole transaction rolls back: the
   * revision in force and its instances are untouched.
   */
  async revise(
    eventId: string,
    input: NotificationPlanRevisionInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationPlanDetail> {
    const { event, facts } = await this.eventContext(this.db, eventId);
    this.assertActive(event);

    return this.db.transaction(async (tx) => {
      let plan = await this.planRow(tx, eventId);
      const existing = plan ? await this.revisions(tx, plan.id) : [];
      const inForce = existing.find((row) => row.status === 'in_force') ?? null;

      let templateId: string;
      let ready: TemplateRevisionRow;

      if (inForce) {
        if (!plan) throw new ConflictError('The plan could not be read', 'plan_conflict');
        if (input.templateId && input.templateId !== inForce.template_id) {
          throw new ConflictError(
            'The plan already has a revision in force; cancel it before revising',
            'plan_in_force',
          );
        }
        // The same template, named or omitted: the frozen one.
        const newest = await this.newestReady(tx, inForce.template_id);
        if (!newest) {
          throw new ValidationError('The template has no ready revision', 'template_not_ready');
        }
        if (newest.revision === inForce.template_revision) {
          return this.detail(tx, { event, facts });
        }
        const currentSlots = await this.slots(tx, plan.id, inForce.revision);
        if (sameSchedule(currentSlots, notificationSchedule(newest.schedule))) {
          // An identical schedule moves no instance: that stays a Re-freeze.
          return this.detail(tx, { event, facts });
        }
        templateId = inForce.template_id;
        ready = newest;
      } else {
        const picked = await this.pickTemplate(tx, eventId, input.templateId);
        templateId = picked.record.id;
        ready = picked.ready;
      }

      const snapshot = await this.snapshot(tx);
      const nextRevision =
        existing.length === 0 ? 1 : Math.max(...existing.map((row) => row.revision)) + 1;

      if (!plan) {
        const [created] = await tx.query<PlanRow>(
          `insert into notification_plans (event_id, created_by, updated_by)
           values ($1, $2, $2)
           on conflict (event_id) do nothing
           returning id, next_revision`,
          [eventId, actor],
        );
        plan = created ?? (await this.planRow(tx, eventId));
      }
      if (!plan) throw new ConflictError('The plan could not be created', 'plan_conflict');

      if (nextRevision === 1) {
        // The plan row exists before its first revision; there is nothing to
        // supersede and the unique one-in-force index is free.
      } else {
        await tx.query(
          `update notification_plan_revisions
              set status = 'superseded', updated_by = $2, updated_at = now()
            where plan_id = $1 and status = 'in_force'`,
          [plan.id, actor],
        );
      }

      if (inForce) {
        // The superseded revision's still-scheduled future instances stop, so
        // the new schedule neither double-sends the same moment nor finds the
        // instance key taken (the key is exempt for a cancelled row). Sent and
        // processing rows are history and stay.
        await this.stopScheduledInstances(tx, plan.id, inForce.revision, now, actor);
      }

      await tx.query(
        `insert into notification_plan_revisions
           (plan_id, revision, status, template_id, template_revision, default_snapshot,
            acknowledgement, made_in_force_by, made_in_force_at, created_by, updated_by)
         values ($1,$2,'in_force',$3,$4,$5::jsonb,$6::jsonb,$7,$8,$7,$7)`,
        [
          plan.id,
          nextRevision,
          templateId,
          ready.revision,
          JSON.stringify(snapshot),
          input.acknowledgement ? JSON.stringify(input.acknowledgement) : null,
          actor,
          now,
        ],
      );

      await this.materialise(
        tx,
        eventId,
        plan.id,
        nextRevision,
        ready,
        facts,
        now,
        snapshot,
        input.acknowledgement,
      );
      await tx.query(
        `update notification_plans set next_revision = $2, updated_by = $3, updated_at = now()
          where id = $1`,
        [plan.id, nextRevision + 1, actor],
      );
      return this.detail(tx, { event, facts });
    });
  }

  /**
   * FR-98: **publishing opens the plan**, inside the activation's own
   * transaction and after the status write. It opens only when the event has no
   * plan row; a plan with a revision in force, or a cancelled plan, is left
   * alone - officer Revise is the re-arm.
   *
   * The refusal order is the spec's: the **match failures** first
   * (`422 no_matching_template`, `422 template_not_ready`, `422 template_ambiguous`,
   * and `422 template_archived` for a pick that names a retired template), then
   * `422 event_has_no_future_occurrence`, then the SMS spend guard's
   * `422 acknowledgement_required`. Every one of them leaves the event `draft`,
   * because the caller's transaction rolls back.
   *
   * The **event-level fact** is the one deliberate asymmetry between the two
   * doors (FR-98): the event publish **refuses** it, while the series unarchive
   * sets `holdWhenNoFutureOccurrence` and **holds** - it succeeds, writes no plan
   * row and the read derives `held` with `event_has_no_future_occurrence`,
   * because a refusal there would roll the unarchive back and deadlock the
   * series.
   *
   * The **structural** faults - a duplicate slot instant and a cadence too
   * coarse for a `starts` slot - do **not** refuse either door: the publish
   * stands, no plan row is written, and the read derives coverage `held` with
   * the reason. The past instants a slot resolves are dropped instead of
   * refusing the publish.
   *
   * The rows written are the ones Revise writes - slots, instances, the frozen
   * pointer - because both call the one materialiser.
   */
  async openOnPublish(
    client: DbClient,
    eventId: string,
    actor: string,
    input: PlanOpeningInput,
    now: Date = new Date(),
  ): Promise<NotificationOpenedPlan | null> {
    if (await this.planRow(client, eventId)) return null;
    const { facts } = await this.eventContext(client, eventId);

    // 1. The pick. A match failure refuses the publish.
    const picked = await this.pickTemplate(client, eventId, input.templateId);

    // 2. Then the event's own fact: with no future occurrence there is nothing
    //    to notify, however many instants a `revision`-anchored slot resolves.
    //    The event door refuses it; the series door holds with no plan row.
    if (!hasFutureOccurrence(facts, now)) {
      if (input.holdWhenNoFutureOccurrence) return null;
      assertEventHasFutureOccurrence(facts, now);
    }

    // 3. The structural faults hold rather than refuse.
    const schedule = notificationSchedule(picked.ready.schedule);
    const inputs = planSlotInputs(schedule);
    if (structuralOpenFault(inputs, facts, now, this.triggerMinutes)) return null;
    const resolved = withinHorizon(upcomingInstances(assertSlots(inputs, facts, now), now), now);

    // 4. The typed acknowledgement, before anything is written.
    const snapshot = await this.snapshot(client);
    const defaults = this.sendDefaults(snapshot);
    this.assertStartsAcknowledged(resolved, defaults, input.acknowledgement);
    const smsReach = await this.smsReach(
      client,
      eventId,
      schedule,
      resolved,
      picked.ready.content,
      facts,
      now,
    );
    await this.assertSmsAcknowledged(client, smsReach, input.acknowledgement);

    // 5. Plan revision 1 in force, materialised through the one writer.
    const [created] = await client.query<PlanRow>(
      `insert into notification_plans (event_id, created_by, updated_by)
       values ($1, $2, $2)
       on conflict (event_id) do nothing
       returning id, next_revision`,
      [eventId, actor],
    );
    const plan = created ?? (await this.planRow(client, eventId));
    if (!plan) throw new ConflictError('The plan could not be created', 'plan_conflict');
    if (!created) return null;

    await client.query(
      `insert into notification_plan_revisions
         (plan_id, revision, status, template_id, template_revision, default_snapshot,
          acknowledgement, made_in_force_by, made_in_force_at, created_by, updated_by)
       values ($1,1,'in_force',$2,$3,$4::jsonb,$5::jsonb,$6,$7,$6,$6)`,
      [
        plan.id,
        picked.record.id,
        picked.ready.revision,
        JSON.stringify(snapshot),
        input.acknowledgement ? JSON.stringify(input.acknowledgement) : null,
        actor,
        now,
      ],
    );
    const written = await this.writePlanRows(
      client,
      eventId,
      plan.id,
      1,
      schedule,
      resolved,
      defaults,
    );
    await client.query(
      `update notification_plans set next_revision = 2, updated_by = $2, updated_at = now()
        where id = $1`,
      [plan.id, actor],
    );

    return notificationOpenedPlanSchema.parse({
      templateId: picked.record.id,
      templateName: picked.record.name,
      templateRevision: picked.ready.revision,
      revision: 1,
      instanceCount: written.created,
      smsReach,
    });
  }

  /**
   * Stop a superseded revision's still-`scheduled` slot instances (FR-17).
   *
   * No closed cancellation code honestly fits: the plan was not cancelled, the
   * occurrence did not stop and no suppression was applied. The row therefore
   * carries no code and no reason - it is a cancelled instance, and the plan
   * read shows which revision it belonged to. The instance key is exempt for a
   * cancelled row, so the new schedule can claim the same moment.
   *
   * A change notice is not a slot instance: it is an authored per-date act
   * (FR-19), so it keeps its own life and is never swept here.
   */
  private async stopScheduledInstances(
    client: DbClient,
    planId: string,
    revision: number,
    now: Date,
    actor: string,
  ): Promise<void> {
    await client.query(
      `update notification_slot_instances
          set status = 'cancelled', finished_at = $3,
              cancelled_at = coalesce(cancelled_at, $3),
              cancelled_by = coalesce(cancelled_by, $4)
        where plan_id = $1 and revision = $2 and status = 'scheduled'
          and change_notice_id is null`,
      [planId, revision, now, actor],
    );
  }

  /**
   * Adopt the newest ready revision of the frozen template (FR-63, FR-82): a
   * new revision with identical slots, no moved instance and no acknowledgement.
   * A changed schedule is `409 template_schedule_changed`; a plan that already
   * holds the newest ready revision is `409 no_newer_revision`.
   */
  async reFreeze(
    eventId: string,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationPlanDetail> {
    const context = await this.eventContext(this.db, eventId);

    return this.db.transaction(async (tx) => {
      const plan = await this.planRow(tx, eventId);
      if (!plan) throw new ConflictError('The plan has no revision in force', 'plan_not_in_force');
      const revisions = await this.revisions(tx, plan.id);
      const inForce = revisions.find((row) => row.status === 'in_force');
      if (!inForce) {
        throw new ConflictError('The plan has no revision in force', 'plan_not_in_force');
      }
      const ready = await this.newestReady(tx, inForce.template_id);
      if (!ready) {
        throw new ValidationError('The template has no ready revision', 'template_not_ready');
      }
      if (ready.revision <= inForce.template_revision) {
        throw new ConflictError(
          'The plan already holds the newest ready revision',
          'no_newer_revision',
        );
      }

      const currentSlots = await this.slots(tx, plan.id, inForce.revision);
      const schedule = notificationSchedule(ready.schedule);
      if (!sameSchedule(currentSlots, schedule)) {
        throw new ConflictError(
          'The template schedule changed; re-freeze refuses to move a plan',
          'template_schedule_changed',
        );
      }

      const snapshot = await this.snapshot(tx);
      const nextRevision = inForce.revision + 1;
      await tx.query(
        `update notification_plan_revisions
            set status = 'superseded', updated_by = $2, updated_at = now()
          where plan_id = $1 and status = 'in_force'`,
        [plan.id, actor],
      );
      await tx.query(
        `insert into notification_plan_revisions
           (plan_id, revision, status, template_id, template_revision, default_snapshot,
            made_in_force_by, made_in_force_at, created_by, updated_by)
         values ($1,$2,'in_force',$3,$4,$5::jsonb,$6,$7,$6,$6)`,
        [
          plan.id,
          nextRevision,
          inForce.template_id,
          ready.revision,
          JSON.stringify(snapshot),
          actor,
          now,
        ],
      );
      for (const slot of currentSlots) {
        await tx.query(
          `insert into notification_plan_slots
             (plan_id, revision, slot_id, kind, anchor, offset_minutes, sort_order,
              position_in_kind, kind_count)
           values ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            plan.id,
            nextRevision,
            slot.slot_id,
            slot.kind,
            slot.anchor,
            slot.offset_minutes,
            slot.sort_order,
            slot.position_in_kind,
            slot.kind_count,
          ],
        );
      }
      await tx.query(
        `update notification_plans set next_revision = $2, updated_by = $3, updated_at = now()
          where id = $1`,
        [plan.id, nextRevision + 1, actor],
      );
      return this.detail(tx, context);
    });
  }

  // -- the plans landing (FR-97, AC-106) -------------------------------------

  /** One row per active event, left-joined to its plan; the event list is the spine. */
  async landing(query: NotificationPlansQuery): Promise<NotificationPlanList> {
    const rows = await this.db.query<LandingRow>(
      `select e.id::text as event_id, e.name as event_name, e.period_name,
              (select min(o.date)::text from event_occurrences o
                where o.event_id = e.id and o.status <> 'cancelled'
                  and o.date >= (now() at time zone 'UTC')::date) as next_occurrence,
              r.status as plan_status, r.made_in_force_at, r.cancelled_at,
              r.template_id, r.template_revision,
              t.name as template_name, t.description as template_description,
              ns.send_at as next_send_at, ns.kind as next_send_kind,
              p.id as plan_id
         from events e
         left join notification_plans p on p.event_id = e.id
         left join lateral (
           select revision, status, made_in_force_at, cancelled_at, template_id, template_revision
             from notification_plan_revisions
            where plan_id = p.id and status in ('in_force', 'cancelled')
            order by revision desc limit 1
         ) r on true
         left join notification_templates t on t.id = r.template_id
         left join lateral (
           select i.send_at, i.kind
             from notification_slot_instances i
            where i.plan_id = p.id and i.status = 'scheduled'
            order by i.send_at, i.id limit 1
         ) ns on true
        where e.status = 'active'
          and ($1 = 'all'
            or ($1 = 'not_revised' and r.status is null)
            or ($1 = 'in_force' and r.status = 'in_force')
            or ($1 = 'cancelled' and r.status = 'cancelled'))
          and ($2::text is null or e.name ilike '%' || $2 || '%')
        order by e.name, e.id`,
      [query.state, query.q ?? null],
    );
    const today = new Date().toISOString().slice(0, 10);
    const items: NotificationPlanRow[] = [];
    for (const row of rows) {
      const recipients = await recipientsAt(this.db, row.event_id, today);
      items.push({
        eventId: row.event_id,
        eventName: row.event_name,
        eventCycle: row.period_name,
        nextOccurrence: row.next_occurrence,
        state:
          row.plan_status === 'in_force'
            ? 'in_force'
            : row.plan_status === 'cancelled'
              ? 'cancelled'
              : 'not_revised',
        statusAt: iso(row.plan_status === 'in_force' ? row.made_in_force_at : row.cancelled_at),
        templateName: row.template_name,
        templateDescription: row.template_description,
        templateRevision: row.template_revision,
        nextSendAt: iso(row.next_send_at),
        nextSendKind: row.next_send_kind,
        audienceCount: recipients.length,
      });
    }
    return { items, total: items.length };
  }

  // -- defaults (N-12, FR-31) ------------------------------------------------

  async defaults(): Promise<NotificationDefaults> {
    const [row] = await this.db.query<{
      slots: unknown;
      church_name: string;
      email_signature: string;
      email_reply_to: string | null;
      sms_confirm_threshold: number;
      whatsapp_templates: unknown;
      send_mode: 'always' | 'window' | 'daily';
      send_from: string;
      send_to: string;
      send_hour: string;
      church_timezone: string;
      digest_hour: string;
      failure_digest_to: string | null;
      failure_digest_enabled: boolean;
      updated_at: Date | string | null;
      updated_by: string | null;
    }>("select * from notification_defaults where id = 'church'");
    if (!row) {
      return {
        slots: DEFAULT_SLOT_TEMPLATE,
        churchName: DEFAULT_CHURCH_NAME,
        emailSignature: '',
        emailReplyTo: null,
        smsConfirmThreshold: 250,
        whatsappTemplates: {},
        sendMode: 'window',
        sendFrom: '08:00',
        sendTo: '20:00',
        sendHour: '14:00',
        churchTimezone: 'Africa/Lagos',
        digestHour: '09:00',
        failureDigestTo: null,
        failureDigestEnabled: true,
        trigger:
          this.triggerMinutes > 0
            ? { kind: 'interval' as const, minutes: this.triggerMinutes }
            : { kind: 'continuous' as const },
        updatedAt: null,
        updatedBy: null,
      };
    }
    const slots = notificationDefaultsSchema.shape.slots.safeParse(row.slots);
    const templates = notificationDefaultsSchema.shape.whatsappTemplates.safeParse(
      row.whatsapp_templates,
    );
    return {
      slots: slots.success ? slots.data : DEFAULT_SLOT_TEMPLATE,
      churchName: row.church_name,
      emailSignature: row.email_signature,
      emailReplyTo: row.email_reply_to,
      smsConfirmThreshold: row.sms_confirm_threshold,
      whatsappTemplates: templates.success ? templates.data : {},
      sendMode: row.send_mode,
      sendFrom: row.send_from.slice(0, 5),
      sendTo: row.send_to.slice(0, 5),
      sendHour: row.send_hour.slice(0, 5),
      churchTimezone: row.church_timezone,
      digestHour: row.digest_hour.slice(0, 5),
      failureDigestTo: row.failure_digest_to,
      failureDigestEnabled: row.failure_digest_enabled,
      trigger:
        this.triggerMinutes > 0
          ? { kind: 'interval' as const, minutes: this.triggerMinutes }
          : { kind: 'continuous' as const },
      updatedAt: iso(row.updated_at),
      updatedBy: row.updated_by,
    };
  }

  async writeDefaults(
    input: NotificationDefaultsWrite,
    actor: string,
  ): Promise<NotificationDefaults> {
    const current = await this.defaults();
    if (input.slots) assertSlotAnchors(input.slots);
    const next = {
      ...current,
      ...input,
      slots: input.slots ?? current.slots,
      whatsappTemplates: input.whatsappTemplates ?? current.whatsappTemplates,
    };
    await this.db.query(
      `insert into notification_defaults
         (id, slots, church_name, email_signature, email_reply_to, sms_confirm_threshold,
          whatsapp_templates, send_mode, send_from, send_to, send_hour, church_timezone,
          digest_hour, failure_digest_to, failure_digest_enabled, updated_at, updated_by)
       values ('church',$1::jsonb,$2,$3,$4,$5,$6::jsonb,$7,$8,$9,$10,$11,$12,$13,$14, now(), $15)
       on conflict (id) do update set
         slots = excluded.slots,
         church_name = excluded.church_name,
         email_signature = excluded.email_signature,
         email_reply_to = excluded.email_reply_to,
         sms_confirm_threshold = excluded.sms_confirm_threshold,
         whatsapp_templates = excluded.whatsapp_templates,
         send_mode = excluded.send_mode,
         send_from = excluded.send_from,
         send_to = excluded.send_to,
         send_hour = excluded.send_hour,
         church_timezone = excluded.church_timezone,
         digest_hour = excluded.digest_hour,
         failure_digest_to = excluded.failure_digest_to,
         failure_digest_enabled = excluded.failure_digest_enabled,
         updated_at = now(),
         updated_by = excluded.updated_by`,
      [
        JSON.stringify(next.slots),
        next.churchName,
        next.emailSignature,
        next.emailReplyTo,
        next.smsConfirmThreshold,
        JSON.stringify(next.whatsappTemplates),
        next.sendMode,
        next.sendFrom,
        next.sendTo,
        next.sendHour,
        next.churchTimezone,
        next.digestHour,
        next.failureDigestTo,
        next.failureDigestEnabled,
        actor,
      ],
    );
    return this.defaults();
  }
}

/** The standard slot template every new plan starts from (FR-31, AC-40). */
export const DEFAULT_SLOT_TEMPLATE: NotificationSlotInput[] = [
  { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { kind: 'reminder', anchor: 'event_start', offsetMinutes: -1440 },
  { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
  { kind: 'last', anchor: 'occurrence_end', offsetMinutes: -1440 },
];

export const DEFAULT_CHURCH_NAME = 'The Church';

/** A member's display name, shared by the deliveries grids and the previews. */
export function displayName(
  firstName: string | null,
  lastName: string | null,
  otherNames: string | null,
): string {
  return [firstName, lastName, otherNames].filter((part) => part && part.trim()).join(' ');
}

const EVENT_SQL = `
  select e.id, e.name, e.status, e.timezone, e.period_id,
         e.start_time, e.end_time, e.venue_name, e.period_name,
         coalesce(
           (select min(o.date) from event_occurrences o where o.event_id = e.id),
           (e.created_at at time zone e.timezone)::date
         )::text as start_date,
         coalesce(
           (select max(o.date) from event_occurrences o where o.event_id = e.id),
           (e.created_at at time zone e.timezone)::date
         )::text as end_date
    from events e
   where e.id = $1`;

interface EventRow extends Row {
  id: string;
  name: string;
  status: string;
  timezone: string;
  period_id: string | null;
  start_time: string | null;
  end_time: string | null;
  venue_name: string | null;
  period_name: string | null;
  start_date: string;
  end_date: string;
}

interface OccurrenceRow extends Row {
  id: string;
  date: string;
  start_time: string | null;
  end_time: string | null;
  status: string;
}

interface EventContext {
  event: EventRow;
  facts: PlanEventFacts;
}

interface PlanRow extends Row {
  id: string;
  next_revision: number;
}

interface RevisionRow extends Row {
  plan_id: string;
  revision: number;
  status: 'in_force' | 'superseded' | 'cancelled';
  template_id: string;
  template_revision: number;
  default_snapshot: unknown;
  made_in_force_at: Date | string | null;
  made_in_force_by: string | null;
  cancelled_at: Date | string | null;
  cancelled_by: string | null;
  cancel_reason: string | null;
  /** FR-46: the typed acknowledgement, when one was required. */
  acknowledgement: unknown;
}

interface SlotRow extends Row {
  id: string;
  slot_id: string;
  kind: NotificationSlotKind;
  anchor: PlanSlotInput['anchor'];
  offset_minutes: number;
  sort_order: number;
  position_in_kind: number | null;
  kind_count: number | null;
}

interface TemplateRow extends Row {
  id: string;
  name: string;
  description: string;
  archived_at: Date | string | null;
}

interface TemplateRevisionRow extends Row {
  template_id: string;
  revision: number;
  state: string;
  schedule: unknown;
  content: unknown;
}

interface LandingRow extends Row {
  event_id: string;
  event_name: string;
  period_name: string | null;
  next_occurrence: string | null;
  plan_id: string | null;
  plan_status: 'in_force' | 'cancelled' | null;
  made_in_force_at: Date | string | null;
  cancelled_at: Date | string | null;
  template_id: string | null;
  template_revision: number | null;
  template_name: string | null;
  template_description: string | null;
  next_send_at: Date | string | null;
  next_send_kind: NotificationPlanRow['nextSendKind'];
}

interface MatchingRow extends Row {
  id: string;
  name: string;
  description: string;
  archived_at: Date | string | null;
  ready_revision: number | null;
}

interface FlierRow extends Row {
  token: string;
  storage: 's3' | 'db';
  storage_key: string | null;
  bytes: Uint8Array | null;
  content_type: 'image/webp' | 'image/jpeg' | 'image/png';
  byte_size: number;
  sha256: string;
  uploaded_at: Date | string;
}

interface InstanceRow extends Row {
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

function iso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/**
 * FR-46: the stored acknowledgement, read defensively. A row that carries
 * nothing, or a shape this read does not know, reads as "no acknowledgement"
 * rather than failing the whole plan read.
 */
function toAcknowledgement(value: unknown): NotificationAcknowledgement | null {
  const parsed = notificationAcknowledgementSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

/** The template revision's stored schedule, parsed to the wire slot shape. */
function notificationSchedule(value: unknown): NotificationTemplateScheduleSlot[] {
  if (!Array.isArray(value)) return [];
  return value.map((entry) => {
    const slot = entry as Record<string, unknown>;
    return {
      slotId: String(slot.slotId ?? ''),
      kind: slot.kind as NotificationSlotKind,
      anchor: slot.anchor as NotificationTemplateScheduleSlot['anchor'],
      offsetMinutes: Number(slot.offsetMinutes),
    };
  });
}

/** The schedule as the pure resolver takes it (its `slotId` is not part of resolution). */
function planSlotInputs(schedule: readonly NotificationTemplateScheduleSlot[]): PlanSlotInput[] {
  return schedule.map((slot) => ({
    kind: slot.kind,
    anchor: slot.anchor,
    offsetMinutes: slot.offsetMinutes,
  }));
}

/** A frozen template revision's `kind -> channel -> payload` and slot overrides. */
interface FrozenPayload {
  sms?: { bodyText: string };
}

interface FrozenContent {
  kinds: Partial<Record<NotificationSlotKind, FrozenPayload>>;
  slotOverrides?: Record<string, FrozenPayload>;
}

/** The stored content, read defensively: only the presence of an SMS body is asked. */
function frozenContent(value: unknown): FrozenContent {
  if (!value || typeof value !== 'object') return { kinds: {} };
  const content = value as { kinds?: unknown; slotOverrides?: unknown };
  return {
    kinds:
      content.kinds && typeof content.kinds === 'object'
        ? (content.kinds as FrozenContent['kinds'])
        : {},
    slotOverrides:
      content.slotOverrides && typeof content.slotOverrides === 'object'
        ? (content.slotOverrides as Record<string, FrozenPayload>)
        : undefined,
  };
}

/** The payload a slot sends (FR-70): its own override, else its kind's. */
function payloadFor(
  content: FrozenContent,
  slotId: string | null,
  kind: NotificationSlotKind,
): FrozenPayload | undefined {
  const override = slotId ? content.slotOverrides?.[slotId] : undefined;
  return override ?? content.kinds[kind];
}

function sameSchedule(
  current: readonly SlotRow[],
  schedule: readonly NotificationTemplateScheduleSlot[],
): boolean {
  if (current.length !== schedule.length) return false;
  return current.every((slot, index) => {
    const candidate = schedule[index]!;
    return (
      slot.slot_id === candidate.slotId &&
      slot.kind === candidate.kind &&
      slot.anchor === candidate.anchor &&
      Number(slot.offset_minutes) === candidate.offsetMinutes
    );
  });
}

function locatorOf(row: FlierRow): FlierLocator {
  return {
    token: row.token,
    storageKey: row.storage_key ?? (row.storage === 's3' ? flierStorageKey(row.token) : null),
    inlineBytes: row.bytes ?? null,
  };
}

function assertSlotAnchors(slots: readonly NotificationSlotInput[]): void {
  // The defaults preset is validated by the same kind/anchor pairing the plan
  // uses; it is imported here to avoid a second rule.
  const allowed: Record<NotificationSlotKind, readonly string[]> = {
    announce: ['revision', 'event_start'],
    reminder: ['event_start', 'occurrence_start', 'event_end'],
    starts: ['occurrence_start'],
    last: ['occurrence_end', 'event_end'],
  };
  slots.forEach((slot, index) => {
    if (!allowed[slot.kind].includes(slot.anchor)) {
      throw new ValidationError(
        `slots.${index}.anchor: ${slot.kind} may be anchored to ${allowed[slot.kind].join(', ')}`,
        'invalid_slot_anchor',
      );
    }
  });
}
