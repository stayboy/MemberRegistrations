import { ConflictError, NotFoundError } from '../errors/domain-errors.js';
import { sqlState } from '../errors/sqlstate.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import type { Queue } from '../queue/port.js';
import {
  NotificationSendError,
  type NotificationPayload,
  type NotificationSenders,
} from '../messaging/notification-sender.js';
import { evaluateSkip } from '../domain/notifications/skip.js';
import type { DeliveryChannel } from '../domain/notifications/recipients.js';
import { eventPeriodId, preferenceStates, resolveRecipients } from './notification-recipients.js';

/**
 * Pledge-reminder dispatch (member-registrations-member-notifications.md, round 1).
 *
 * The tick is the only dispatcher: it finds due `pending` pledge reminders,
 * evaluates the gates, reserves one `channel_out` plan unit, and enqueues one
 * `notification.reminder` job with `attempts: 1`. The handler re-checks live
 * state, writes the one `notification_messages` row (`kind = 'reminder'`,
 * `on conflict (reminder_id) ... do nothing`), sends through the existing
 * adapters and records the outcome on the row, the append-only
 * `reminder_events` ledger and the usage reservation. A failed send is never
 * retried by the tick; only an officer's explicit Retry resets it.
 */

export const NOTIFICATION_REMINDER_KIND = 'notification.reminder';

const REMINDER_CHANNELS: readonly DeliveryChannel[] = ['email', 'sms', 'whatsapp'];
const KIND_LABELS: Record<string, string> = {
  freewill: 'Freewill',
  tithe: 'Tithe',
  building: 'Building',
  missions: 'Missions',
  other: 'Other',
};

export type ReminderLedgerKind =
  'created' | 'moved' | 'cancelled' | 'held' | 'sent' | 'failed' | 'skipped' | 'retried';

export interface ReminderEventInput {
  reminderId: string;
  reminderKind?: 'pledge' | 'member';
  pledgeId: string | null;
  memberId: string;
  kind: ReminderLedgerKind;
  scheduledFor: string;
  channel: string;
  actor: string;
  source: string;
  reason: string | null;
  at?: Date;
}

export function reminderRef(id: string): string {
  return `reminder:${id}`;
}

/** Append one ledger row; the table is append-only and never updated. */
export async function insertReminderEvent(
  client: DbClient,
  event: ReminderEventInput,
): Promise<void> {
  await client.query(
    `insert into reminder_events
       (reminder_id, reminder_kind, pledge_id, member_id, kind, scheduled_for, channel,
        actor, source, reason, at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
    [
      reminderRef(event.reminderId),
      event.reminderKind ?? 'pledge',
      event.pledgeId,
      event.memberId,
      event.kind,
      event.scheduledFor,
      event.channel,
      event.actor,
      event.source,
      event.reason,
      event.at ?? new Date(),
    ],
  );
}

interface PendingReminderSnapshot extends Row {
  id: string;
  pledge_id: string;
  member_id: string;
  scheduled_for: string;
  channel: string;
}

async function cancelPending(
  client: DbClient,
  rows: readonly PendingReminderSnapshot[],
  reason: string,
  actor: string,
  source: string,
  at: Date,
): Promise<number> {
  if (rows.length === 0) return 0;
  const ids = rows.map((row) => row.id);
  await client.query(
    `update reminders set status = 'cancelled', reason = $2, claimed_at = null
      where id = any($1::uuid[]) and status = 'pending'`,
    [ids, reason],
  );
  for (const row of rows) {
    await insertReminderEvent(client, {
      reminderId: row.id,
      pledgeId: row.pledge_id,
      memberId: row.member_id,
      kind: 'cancelled',
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      actor,
      source,
      reason,
      at,
    });
    // A pending row already admitted carries a reserved channel_out unit; a
    // terminal cancellation must release it (final quantity 0).
    await finaliseChannelOutIn(client, row.channel, reminderRef(row.id), 0, at);
  }
  return rows.length;
}

/** Terminal pledge transitions cancel every pending reminder in the same transaction. */
export async function cancelPendingRemindersForPledge(
  client: DbClient,
  pledgeId: string,
  reason: string,
  actor: string,
  source: string,
  at: Date = new Date(),
): Promise<number> {
  const rows = await client.query<PendingReminderSnapshot>(
    `select r.id, r.pledge_id, p.member_id, r.scheduled_for::text as scheduled_for, r.channel
       from reminders r
       join pledges p on p.id = r.pledge_id
      where r.pledge_id = $1 and r.status = 'pending'
      for update of r`,
    [pledgeId],
  );
  return cancelPending(client, rows, reason, actor, source, at);
}

/** Event archive/cancel closes every pending reminder of every pledge on the event. */
export async function cancelPendingRemindersForEvent(
  client: DbClient,
  eventId: string,
  reason: string,
  actor: string,
  source: string,
  at: Date = new Date(),
): Promise<number> {
  const rows = await client.query<PendingReminderSnapshot>(
    `select r.id, r.pledge_id, p.member_id, r.scheduled_for::text as scheduled_for, r.channel
       from reminders r
       join pledges p on p.id = r.pledge_id
      where p.event_id = $1 and r.status = 'pending'
      for update of r`,
    [eventId],
  );
  return cancelPending(client, rows, reason, actor, source, at);
}

/** Member archive/purge closes the member's pending pledge reminders. */
export async function cancelPendingRemindersForMember(
  client: DbClient,
  memberId: string,
  reason: string,
  actor: string,
  source: string,
  at: Date = new Date(),
): Promise<number> {
  const rows = await client.query<PendingReminderSnapshot>(
    `select r.id, r.pledge_id, p.member_id, r.scheduled_for::text as scheduled_for, r.channel
       from reminders r
       join pledges p on p.id = r.pledge_id
      where p.member_id = $1 and r.status = 'pending'
      for update of r`,
    [memberId],
  );
  return cancelPending(client, rows, reason, actor, source, at);
}

interface ReminderContextRow extends Row {
  id: string;
  pledge_id: string;
  member_id: string;
  event_id: string;
  scheduled_for: string;
  channel: string;
  status: string;
  reason: string | null;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
  archived_at: Date | string | null;
  purged_at: Date | string | null;
  event_name: string;
  event_status: string;
  pledge_status: string;
  expected_on: string;
  amount_minor: number | string;
  currency: string;
  terms_name: string | null;
  offering_kind: string | null;
  occurrence_count: number | string;
  cancelled_count: number | string;
}

const REMINDER_CONTEXT_SQL = `
  select r.id, r.pledge_id, p.member_id, p.event_id,
         r.scheduled_for::text as scheduled_for, r.channel, r.status, r.reason,
         m.member_no, m.first_name, m.last_name, m.other_names,
         m.archived_at, m.purged_at,
         e.name as event_name, e.status as event_status,
         p.status as pledge_status, p.expected_on::text as expected_on,
         p.amount_minor, p.currency,
         t.name as terms_name, t.kind as offering_kind,
         (select count(*) from event_occurrences o where o.event_id = e.id) as occurrence_count,
         (select count(*) from event_occurrences o
           where o.event_id = e.id and o.status = 'cancelled') as cancelled_count
    from reminders r
    join pledges p on p.id = r.pledge_id
    join members m on m.id = p.member_id
    join events e on e.id = p.event_id
    left join lateral (
      select name, kind
        from offering_terms t
       where t.offering_id = p.offering_id
       order by t.version desc
       limit 1
    ) t on true`;

async function loadReminderContext(
  client: DbClient,
  reminderId: string,
): Promise<ReminderContextRow | null> {
  const [row] = await client.query<ReminderContextRow>(`${REMINDER_CONTEXT_SQL} where r.id = $1`, [
    reminderId,
  ]);
  return row ?? null;
}

function offeringLabel(row: ReminderContextRow): string {
  const terms = row.terms_name?.trim();
  if (terms) return terms;
  const kind = row.offering_kind ?? 'other';
  return `${row.event_name} · ${KIND_LABELS[kind] ?? kind}`;
}

function formatAmount(minor: number | string): string {
  return (Number(minor) / 100).toFixed(2);
}

function reminderBody(row: ReminderContextRow): string {
  const name = row.first_name?.trim() || row.member_no;
  return `Dear ${name}, this is a reminder of your pledge of ${formatAmount(row.amount_minor)} ${row.currency} to ${offeringLabel(row)}, due ${row.expected_on}.`;
}

function terminalReason(row: ReminderContextRow, at: Date): string | null {
  void at;
  if (row.pledge_status !== 'pending') return `pledge_${row.pledge_status}`;
  if (row.purged_at !== null) return 'member_purged';
  if (row.archived_at !== null) return 'member_archived';
  if (row.event_status === 'archived') return 'event_archived';
  const total = Number(row.occurrence_count);
  const cancelled = Number(row.cancelled_count);
  if (total > 0 && cancelled === total) return 'event_cancelled';
  return null;
}

interface Gates {
  skip: string | null;
  destination: { value: string } | null;
}

async function evaluateGates(client: DbClient, row: ReminderContextRow, now: Date): Promise<Gates> {
  const channel = row.channel as DeliveryChannel;
  const periodId = await eventPeriodId(client, row.event_id);
  const states = await preferenceStates(client, [row.member_id], row.event_id, periodId, now);
  const state = states.get(row.member_id)!;
  const resolved = await resolveRecipients(client, [row.member_id], now);
  const destination = resolved.destinations.get(row.member_id)?.get(channel) ?? null;
  const skip = evaluateSkip({
    channelBlocked: state.blocked.has(channel),
    eventMuted: state.eventMuted,
    eventMutedKinds: [...state.eventMutedKinds],
    periodMuted: state.periodMuted,
    // Member-row reminders are never filtered by cadence (spec Gates).
    cadenceAllowed: true,
    hasDestination: destination !== null,
    kind: 'reminder',
  });
  return { skip, destination };
}

async function writeReminderInbox(client: DbClient, row: ReminderContextRow): Promise<void> {
  await client.query(
    `insert into notification_messages
       (member_id, kind, event_id, title, body_text, reminder_id)
     values ($1, 'reminder', $2, $3, $4, $5)
     on conflict (reminder_id) where reminder_id is not null do nothing`,
    [row.member_id, row.event_id, offeringLabel(row), reminderBody(row), reminderRef(row.id)],
  );
}

async function finaliseChannelOutIn(
  client: DbClient,
  channel: string,
  instanceRef: string,
  quantity: number,
  now: Date,
): Promise<void> {
  await client.query(
    `update service_usage
        set quantity = $3::int, status = 'final', finalized_at = $4::timestamptz
      where kind = 'channel_out' and channel = $1::text and instance_ref = $2::text
        and status = 'reserved'`,
    [channel, instanceRef, quantity, now],
  );
}

interface PlanLimits {
  plan_id: string;
  limits: Record<string, unknown>;
}

async function activePlan(client: DbClient): Promise<PlanLimits | null> {
  const [row] = await client.query<{ plan_id: string; limits: unknown }>(
    `select s.plan_id, p.limits
       from service_plan_settings s
       join service_plans p on p.id = s.plan_id
      where s.id = 'church'`,
  );
  if (!row) return null;
  const limits =
    typeof row.limits === 'string'
      ? (JSON.parse(row.limits) as Record<string, unknown>)
      : ((row.limits ?? {}) as Record<string, unknown>);
  return { plan_id: row.plan_id, limits };
}

function utcMonthStart(now: Date): string {
  return `${now.toISOString().slice(0, 7)}-01`;
}

/**
 * SP-FR-4 fifth admission point: reserve one `channel_out` unit on the
 * reminder's channel against the current UTC month, then compare the period
 * sum with the active plan's cap. Exhausted allowance leaves no reservation.
 * A retry after a finalised failure appends an `adjustment = true` row, because
 * the non-adjustment reservation is immutable once final.
 */
async function reserveChannelOut(db: Db, row: ReminderContextRow, now: Date): Promise<boolean> {
  const channel = row.channel;
  const ref = reminderRef(row.id);
  const periodStart = utcMonthStart(now);
  try {
    return await db.transaction(async (tx) => {
      const plan = await activePlan(tx);
      if (!plan) return true;
      const rawLimit = plan.limits[channel];
      if (rawLimit === undefined || rawLimit === null) return true;
      const limit = Number(rawLimit);

      const [existingReserved] = await tx.query<{ id: string }>(
        `select id from service_usage
          where kind = 'channel_out' and channel = $1 and instance_ref = $2
            and status = 'reserved'
          order by created_at desc limit 1`,
        [channel, ref],
      );
      let insertedId: string | null = null;
      if (!existingReserved) {
        const existing = await tx.query<{ id: string }>(
          `select id from service_usage
            where kind = 'channel_out' and channel = $1::text and instance_ref = $2::text
              and adjustment = false limit 1`,
          [channel, ref],
        );
        const [inserted] = await tx.query<{ id: string }>(
          `insert into service_usage
             (plan_id, kind, channel, period_start, instance_ref, quantity, status, adjustment)
           values ($1::text, 'channel_out', $2::text, $3::date, $4::text, 1, 'reserved', $5::boolean)
           returning id`,
          [plan.plan_id, channel, periodStart, ref, existing.length > 0],
        );
        insertedId = inserted!.id;
      }

      const [sum] = await tx.query<{ used: number | string }>(
        `select coalesce(sum(quantity), 0)::int as used
           from service_usage
          where kind = 'channel_out' and channel = $1::text and period_start = $2::date`,
        [channel, periodStart],
      );
      if (Number(sum!.used) > limit) {
        if (insertedId) await tx.query('delete from service_usage where id = $1', [insertedId]);
        return false;
      }
      return true;
    });
  } catch (error) {
    if (sqlState(error) !== '23505') throw error;
    // A racing admission inserted the same non-adjustment reservation first;
    // re-select and reuse it instead of aborting the tick sweep.
    return db.transaction(async (tx) => {
      const [existing] = await tx.query<{ id: string }>(
        `select id from service_usage
          where kind = 'channel_out' and channel = $1::text and instance_ref = $2::text
            and adjustment = false limit 1`,
        [channel, ref],
      );
      if (!existing) throw error;
      return true;
    });
  }
}

/** Admission seam used by tests and the tick; reserves this reminder's channel unit. */
export async function admitReminderChannel(
  db: Db,
  reminderId: string,
  now: Date = new Date(),
): Promise<boolean> {
  const row = await loadReminderContext(db, reminderId);
  if (!row) return false;
  return reserveChannelOut(db, row, now);
}

async function todayInChurch(db: DbClient, now: Date): Promise<string> {
  const [defaults] = await db.query<{ church_timezone: string }>(
    "select church_timezone from notification_defaults where id = 'church'",
  );
  const timezone = defaults?.church_timezone ?? 'Africa/Lagos';
  const [row] = await db.query<{ today: string }>(
    `select ($1::timestamptz at time zone $2)::date::text as today`,
    [now, timezone],
  );
  return row!.today;
}

/**
 * The tick's new pass: due `pending` pledge reminders (church-time date today
 * or past). Gates that close a row do so here; an admitted reminder is
 * enqueued with its plan reservation already in place.
 */
export async function dispatchDueReminders(
  db: Db,
  queue: Queue,
  now: Date = new Date(),
): Promise<number> {
  const today = await todayInChurch(db, now);
  const due = await db.query<{ id: string }>(
    `select id from reminders
      where status = 'pending' and scheduled_for <= $1::date
      order by scheduled_for, id
      limit 500`,
    [today],
  );
  let enqueued = 0;

  for (const candidate of due) {
    try {
      const row = await loadReminderContext(db, candidate.id);
      if (!row || row.status !== 'pending') continue;

      const terminal = terminalReason(row, now);
      if (terminal) {
        await closeReminder(db, row, 'cancelled', terminal, 'cancelled', terminal, false, now);
        continue;
      }

      const gates = await evaluateGates(db, row, now);
      if (gates.skip) {
        await closeReminder(
          db,
          row,
          'cancelled',
          gates.skip,
          'skipped',
          gates.skip,
          gates.skip !== 'no_contact',
          now,
        );
        continue;
      }

      const admitted = await reserveChannelOut(db, row, now);
      if (!admitted) {
        await closeReminder(
          db,
          row,
          'cancelled',
          'plan_allowance',
          'skipped',
          'plan_allowance',
          true,
          now,
        );
        continue;
      }

      const id = await queue.enqueue(
        NOTIFICATION_REMINDER_KIND,
        { reminderId: row.id },
        { singletonKey: reminderRef(row.id), attempts: 1 },
      );
      if (id) enqueued += 1;
    } catch {
      // One failing candidate (enqueue or admission error) must not abort the
      // sweep; the next tick repairs it.
      continue;
    }
  }

  return enqueued;
}

async function closeReminder(
  db: Db,
  row: ReminderContextRow,
  status: 'cancelled' | 'failed' | 'sent',
  reason: string | null,
  ledgerKind: ReminderLedgerKind,
  ledgerReason: string | null,
  writeInbox: boolean,
  now: Date,
): Promise<void> {
  await db.transaction(async (tx) => {
    const updated = await tx.query<{ id: string }>(
      `update reminders
          set status = $2::text, reason = $3::text, claimed_at = null,
              sent_at = case when $2::text = 'sent' then $4::timestamptz else null end
        where id = $1::uuid and status = 'pending'
        returning id`,
      [row.id, status, reason, now],
    );
    if (updated.length === 0) return;
    await insertReminderEvent(tx, {
      reminderId: row.id,
      pledgeId: row.pledge_id,
      memberId: row.member_id,
      kind: ledgerKind,
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      actor: 'system',
      source: 'system',
      reason: ledgerReason,
      at: now,
    });
    if (writeInbox) await writeReminderInbox(tx, row);
    if (status !== 'sent') {
      await finaliseChannelOutIn(tx, row.channel, reminderRef(row.id), 0, now);
    }
  });
}

function reminderPayload(
  channel: DeliveryChannel,
  title: string,
  body: string,
): NotificationPayload {
  if (channel === 'email') return { subject: title, text: body };
  if (channel === 'whatsapp') {
    return { template: { name: 'member_reminder', parameters: [body] }, text: body };
  }
  return { text: body };
}

/**
 * The `notification.reminder` job handler: a due reminder's one send attempt.
 * Provider failures are terminal on the row (`failed`, no queue retry); the
 * officer Retry verb is the only way to reset one.
 */
export async function deliverPledgeReminder(
  db: Db,
  senders: NotificationSenders,
  reminderId: string,
  now: Date = new Date(),
): Promise<void> {
  const row = await loadReminderContext(db, reminderId);
  if (!row) return;
  if (row.status !== 'pending') {
    // A cancelled/failed/sent row can still leave a reserved unit behind from
    // an earlier admission; finalise it to 0 (a sent row's unit is already
    // final 1, so this update is a no-op there).
    await finaliseChannelOutIn(db, row.channel, reminderRef(row.id), 0, now);
    return;
  }

  // Atomic claim: only one dispatch may pass from pending into the provider
  // call. A concurrent tick/retry sees no claim and returns; a stale claim
  // (worker crash) is reclaimable after five minutes.
  const claimed = await db.query<{ id: string }>(
    `update reminders set claimed_at = $2::timestamptz
      where id = $1::uuid and status = 'pending'
        and (claimed_at is null or claimed_at <= $2::timestamptz - interval '5 minutes')
      returning id`,
    [row.id, now],
  );
  if (claimed.length === 0) return;

  const terminal = terminalReason(row, now);
  if (terminal) {
    await closeReminder(db, row, 'cancelled', terminal, 'cancelled', terminal, false, now);
    return;
  }

  const gates = await evaluateGates(db, row, now);
  if (gates.skip) {
    await closeReminder(
      db,
      row,
      'cancelled',
      gates.skip,
      'skipped',
      gates.skip,
      gates.skip !== 'no_contact',
      now,
    );
    return;
  }

  // The inbox row exists before any provider call and survives a failed send;
  // the partial unique + conflict clause make a retry safe.
  await writeReminderInbox(db, row);

  const channel = row.channel as DeliveryChannel;
  const sender = REMINDER_CHANNELS.includes(channel) ? senders[channel] : null;
  if (!sender || !gates.destination) {
    const code = sender ? 'no_contact' : 'channel_unconfigured';
    await closeReminder(db, row, 'failed', code, 'failed', code, false, now);
    return;
  }

  const [stillPending] = await db.query<{ id: string }>(
    `select id from reminders where id = $1 and status = 'pending' and claimed_at = $2::timestamptz`,
    [row.id, now],
  );
  if (!stillPending) {
    await finaliseChannelOutIn(db, row.channel, reminderRef(row.id), 0, now);
    return;
  }

  const title = offeringLabel(row);
  const body = reminderBody(row);
  try {
    await sender.send(gates.destination.value, reminderPayload(channel, title, body));
  } catch (error) {
    const code =
      error instanceof NotificationSendError ? error.code : ('transport_unavailable' as const);
    await closeReminder(db, row, 'failed', code, 'failed', code, false, now);
    return;
  }

  await db.transaction(async (tx) => {
    const updated = await tx.query<{ id: string }>(
      `update reminders
          set status = 'sent', sent_at = $2::timestamptz, reason = null, claimed_at = null
        where id = $1::uuid and status = 'pending' returning id`,
      [row.id, now],
    );
    if (updated.length === 0) return;
    await insertReminderEvent(tx, {
      reminderId: row.id,
      pledgeId: row.pledge_id,
      memberId: row.member_id,
      kind: 'sent',
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      actor: 'system',
      source: 'system',
      reason: null,
      at: now,
    });
    await finaliseChannelOutIn(tx, row.channel, reminderRef(row.id), 1, now);
  });
}

/**
 * The officer Retry verb: only a `failed` row is accepted; it resets to
 * `pending`, records `retried`, reserves its plan unit (an adjustment row when
 * the first reservation was already finalised) and enqueues one job.
 */
export async function retryFailedReminder(
  db: Db,
  pledgeId: string,
  reminderId: string,
  actor: string,
  queue: Queue | undefined,
  now: Date = new Date(),
): Promise<void> {
  const row = await loadReminderContext(db, reminderId);
  if (!row || row.pledge_id !== pledgeId) {
    throw new NotFoundError(`Reminder ${reminderId} was not found`);
  }
  if (row.status !== 'failed') {
    throw new ConflictError(
      `Only a failed reminder can be retried (it is ${row.status})`,
      'reminder_not_failed',
    );
  }

  await db.transaction(async (tx) => {
    const updated = await tx.query<{ id: string }>(
      `update reminders
          set status = 'pending', reason = null, sent_at = null, claimed_at = null
        where id = $1 and status = 'failed' returning id`,
      [reminderId],
    );
    if (updated.length === 0) {
      throw new ConflictError('Only a failed reminder can be retried', 'reminder_not_failed');
    }
    await insertReminderEvent(tx, {
      reminderId: row.id,
      pledgeId: row.pledge_id,
      memberId: row.member_id,
      kind: 'retried',
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      actor,
      source: 'admin',
      reason: null,
      at: now,
    });
  });

  const admitted = await reserveChannelOut(db, row, now);
  if (!admitted) {
    await closeReminder(
      db,
      row,
      'cancelled',
      'plan_allowance',
      'skipped',
      'plan_allowance',
      true,
      now,
    );
    return;
  }
  if (queue) {
    await queue.enqueue(
      NOTIFICATION_REMINDER_KIND,
      { reminderId },
      { singletonKey: reminderRef(reminderId), attempts: 1 },
    );
  }
}
