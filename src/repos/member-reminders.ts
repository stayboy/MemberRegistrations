import { assertDate } from '../domain/contacts.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import { evaluateSkip } from '../domain/notifications/skip.js';
import { holdReason, quietHoldUntil } from '../domain/notifications/quiet-hours.js';
import {
  ConflictError,
  InvalidReminderDateError,
  NotFoundError,
  PledgeAlreadyTerminalError,
  ValidationError,
} from '../errors/domain-errors.js';
import { sqlState } from '../errors/sqlstate.js';
import type { Db, DbClient, ReadDb, Row } from '../db/sql.js';
import type { Queue } from '../queue/port.js';
import {
  NotificationSendError,
  type NotificationPayload,
  type NotificationSenders,
} from '../messaging/notification-sender.js';
import type { DeliveryChannel } from '../domain/notifications/recipients.js';
import { audienceRegister } from './audience-members.js';
import { audienceRules, eventAudiences } from './event-audiences.js';
import { eventPeriodId, preferenceStates, resolveRecipients } from './notification-recipients.js';
import {
  churchDefaults,
  finaliseChannelOut,
  insertReminderEvent,
  memberQuietSettings,
  memberReminderRef,
  recordHeldOnce,
  reminderRef,
  reserveChannelOutFor,
} from './reminders.js';
import { NOTIFICATION_REMINDER_KIND } from './reminders.js';

/**
 * The member's own reminder calendar (member-registrations-member-notifications.md
 * round 2): pledge reminder rows and member-added event reminders share one USSD
 * list, one live cap (five), one-per-(date, channel) rule, supersede edits, and
 * the same tick/gates/metering dispatch as pledge reminders.
 */

const REMINDER_CHANNELS: readonly DeliveryChannel[] = ['email', 'sms', 'whatsapp'];
const LIVE_CAP = 5;
const TEMPLATE_ID = 'member_event_reminder';
const KIND_LABELS: Record<string, string> = {
  freewill: 'Freewill',
  tithe: 'Tithe',
  building: 'Building',
  missions: 'Missions',
  other: 'Other',
};

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

export interface ReminderChannelOption {
  channel: 'email' | 'sms' | 'whatsapp';
}

export interface MemberCalendarItem {
  id: string;
  kind: 'pledge' | 'event';
  pledgeId: string | null;
  eventId: string;
  eventName: string;
  label: string;
  scheduledFor: string;
  channel: 'email' | 'sms' | 'whatsapp';
  status: 'pending' | 'failed';
  templateId: string | null;
}

async function activeMember(
  db: ReadDb,
  memberNo: string,
): Promise<{ id: string; member_no: string }> {
  const [row] = await db.query<{ id: string; member_no: string }>(
    `select id, member_no from members
      where lower(member_no) = lower($1) and archived_at is null and purged_at is null`,
    [memberNo],
  );
  if (!row) throw new NotFoundError(`Member ${memberNo} was not found`);
  return row;
}

function assertChannel(channel: string): asserts channel is DeliveryChannel {
  if (!REMINDER_CHANNELS.includes(channel as DeliveryChannel)) {
    throw new ValidationError('channel must be email, sms or whatsapp', 'invalid_channel');
  }
}

function assertDateNotPast(scheduledFor: string): string {
  const date = assertDate(scheduledFor, 'scheduledFor');
  if (date < todayUtc()) {
    throw new InvalidReminderDateError(`scheduledFor ${date} is before today (UTC)`);
  }
  return date;
}

/** The channels a member can actually be reached on (own or guardian destination). */
export async function memberReminderChannels(
  memberNo: string,
  db: ReadDb,
): Promise<ReminderChannelOption[]> {
  const member = await activeMember(db, memberNo);
  const resolved = await resolveRecipients(db, [member.id], new Date());
  const channels = resolved.destinations.get(member.id) ?? new Map();
  return REMINDER_CHANNELS.filter((channel) => channels.has(channel)).map((channel) => ({
    channel,
  }));
}

async function assertChannelReachable(
  db: DbClient,
  memberId: string,
  channel: DeliveryChannel,
  now: Date,
): Promise<void> {
  const resolved = await resolveRecipients(db, [memberId], now);
  if (!resolved.destinations.get(memberId)?.has(channel)) {
    throw new ValidationError(
      `No ${channel} destination resolves for this member`,
      'channel_unavailable',
    );
  }
}

/** The member's combined upcoming calendar: pending pledge reminders + pending member-added reminders. */
export async function listMemberCalendar(
  db: ReadDb,
  memberNo: string,
  now: Date = new Date(),
): Promise<MemberCalendarItem[]> {
  const member = await activeMember(db, memberNo);
  const today = now.toISOString().slice(0, 10);
  const pledgeRows = await db.query<{
    id: string;
    pledge_id: string;
    event_id: string;
    event_name: string;
    scheduled_for: string;
    channel: 'email' | 'sms' | 'whatsapp';
    status: 'pending' | 'failed';
    terms_name: string | null;
    offering_kind: string | null;
  }>(
    `select r.id, r.pledge_id, p.event_id, e.name as event_name,
            r.scheduled_for::text as scheduled_for, r.channel, r.status,
            t.name as terms_name, t.kind as offering_kind
       from reminders r
       join pledges p on p.id = r.pledge_id
       join events e on e.id = p.event_id
       left join lateral (
         select name, kind from offering_terms ot
          where ot.offering_id = p.offering_id
          order by ot.version desc limit 1
       ) t on true
      where p.member_id = $1 and r.status = 'pending' and r.scheduled_for >= $2::date
      order by r.scheduled_for, r.id`,
    [member.id, today],
  );
  const eventRows = await db.query<{
    id: string;
    event_id: string;
    event_name: string;
    scheduled_for: string;
    channel: 'email' | 'sms' | 'whatsapp';
    status: 'pending' | 'failed';
    template_id: string;
  }>(
    `select mr.id, mr.event_id, e.name as event_name,
            mr.scheduled_for::text as scheduled_for, mr.channel, mr.status, mr.template_id
       from member_event_reminders mr
       join events e on e.id = mr.event_id
      where mr.member_id = $1 and mr.status = 'pending' and mr.scheduled_for >= $2::date
      order by mr.scheduled_for, mr.id`,
    [member.id, today],
  );

  const items: MemberCalendarItem[] = [];
  for (const row of pledgeRows) {
    const terms = row.terms_name?.trim();
    const label = terms
      ? terms
      : `${row.event_name} · ${KIND_LABELS[row.offering_kind ?? 'other'] ?? row.offering_kind ?? 'Other'}`;
    items.push({
      id: row.id,
      kind: 'pledge',
      pledgeId: row.pledge_id,
      eventId: row.event_id,
      eventName: row.event_name,
      label,
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      status: row.status,
      templateId: null,
    });
  }
  for (const row of eventRows) {
    items.push({
      id: row.id,
      kind: 'event',
      pledgeId: null,
      eventId: row.event_id,
      eventName: row.event_name,
      label: row.event_name,
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      status: row.status,
      templateId: row.template_id,
    });
  }
  items.sort(
    (a, b) =>
      a.scheduledFor.localeCompare(b.scheduledFor) ||
      a.label.localeCompare(b.label) ||
      a.id.localeCompare(b.id),
  );
  return items;
}

interface PledgeReminderRow extends Row {
  id: string;
  pledge_id: string;
  member_id: string;
  scheduled_for: string;
  channel: 'email' | 'sms' | 'whatsapp';
  status: string;
  reason: string | null;
  sent_at: unknown;
}

async function lockPledgeReminder(
  client: DbClient,
  memberId: string,
  reminderId: string,
): Promise<PledgeReminderRow> {
  const [row] = await client.query<PledgeReminderRow>(
    `select r.id, r.pledge_id, p.member_id, r.scheduled_for::text as scheduled_for,
            r.channel, r.status, r.reason, r.sent_at
       from reminders r
       join pledges p on p.id = r.pledge_id
      where r.id = $1 and p.member_id = $2
      for update of r`,
    [reminderId, memberId],
  );
  if (!row) throw new NotFoundError(`Reminder ${reminderId} was not found`);
  return row;
}

async function livePledgeCount(client: DbClient, pledgeId: string): Promise<number> {
  const [row] = await client.query<{ n: number | string }>(
    `select count(*)::int as n from reminders
      where pledge_id = $1 and status in ('pending', 'failed')`,
    [pledgeId],
  );
  return Number(row?.n ?? 0);
}

async function liveEventCount(
  client: DbClient,
  memberId: string,
  eventId: string,
): Promise<number> {
  const [row] = await client.query<{ n: number | string }>(
    `select count(*)::int as n from member_event_reminders
      where member_id = $1 and event_id = $2 and status in ('pending', 'failed')`,
    [memberId, eventId],
  );
  return Number(row?.n ?? 0);
}

async function insertPledgeReminderRow(
  client: DbClient,
  memberId: string,
  pledgeId: string,
  scheduledFor: string,
  channel: DeliveryChannel,
  actor: string,
  source: string,
  ledgerKind: 'created' | 'moved',
  reason: string | null,
  auth?: { authorisedVia?: string | null; reference?: string | null },
): Promise<{
  id: string;
  scheduledFor: string;
  channel: string;
  status: string;
  pledgeId: string;
}> {
  try {
    const [inserted] = await client.query<{ id: string }>(
      `insert into reminders (pledge_id, scheduled_for, channel, status, reason)
       values ($1,$2,$3,'pending',null) returning id`,
      [pledgeId, scheduledFor, channel],
    );
    await insertReminderEvent(client, {
      reminderId: inserted!.id,
      pledgeId,
      memberId,
      kind: ledgerKind,
      scheduledFor,
      channel,
      actor,
      source,
      reason,
      authorisedVia: auth?.authorisedVia ?? null,
      reference: auth?.reference ?? null,
    });
    return {
      id: inserted!.id,
      pledgeId,
      scheduledFor,
      channel,
      status: 'pending',
    };
  } catch (error) {
    if (sqlState(error) === '23505') {
      throw new ConflictError(
        `A ${channel} reminder already exists for that pledge, date and channel`,
        'reminder_exists',
      );
    }
    throw error;
  }
}

/** Add one pledge reminder row (member USSD or officer), under the five-live cap. */
export async function addPledgeReminderCalendar(
  db: Db,
  memberNo: string,
  pledgeId: string,
  input: { scheduledFor: string; channel: string },
  actor: string,
  source: 'ussd' | 'admin',
  auth?: { authorisedVia?: string | null; reference?: string | null },
  now: Date = new Date(),
): Promise<{
  id: string;
  pledgeId: string;
  scheduledFor: string;
  channel: string;
  status: string;
}> {
  const member = await activeMember(db, memberNo);
  const scheduledFor = assertDateNotPast(input.scheduledFor);
  assertChannel(input.channel);
  const channel: DeliveryChannel = input.channel;
  const [pledge] = await db.query<{ id: string; status: string }>(
    `select id, status from pledges where id = $1 and member_id = $2`,
    [pledgeId, member.id],
  );
  if (!pledge) throw new NotFoundError(`Pledge ${pledgeId} was not found`);
  if (pledge.status !== 'pending') {
    throw new PledgeAlreadyTerminalError(
      `Pledge ${pledgeId} is ${pledge.status}; reminders are closed`,
    );
  }
  await assertChannelReachable(db, member.id, channel, now);
  return db.transaction(async (tx) => {
    if ((await livePledgeCount(tx, pledgeId)) >= LIVE_CAP) {
      throw new ConflictError(
        `A pledge can have at most ${LIVE_CAP} live reminders`,
        'reminder_cap',
      );
    }
    return insertPledgeReminderRow(
      tx,
      member.id,
      pledgeId,
      scheduledFor,
      channel,
      actor,
      source,
      'created',
      null,
      auth,
    );
  });
}

/** Supersede-edit a pledge reminder: cancel the old row and insert the new one under `moved`. */
export async function editPledgeReminderCalendar(
  db: Db,
  memberNo: string,
  reminderId: string,
  input: { scheduledFor?: string; channel?: string },
  actor: string,
  source: 'ussd' | 'admin',
  auth?: { authorisedVia?: string | null; reference?: string | null },
  now: Date = new Date(),
): Promise<{
  id: string;
  pledgeId: string;
  scheduledFor: string;
  channel: string;
  status: string;
}> {
  const member = await activeMember(db, memberNo);
  return db.transaction(async (tx) => {
    const old = await lockPledgeReminder(tx, member.id, reminderId);
    if (old.status !== 'pending' && old.status !== 'failed') {
      throw new ConflictError(
        `Only a pending or failed reminder can be edited (it is ${old.status})`,
        'reminder_immutable',
      );
    }
    const scheduledFor =
      input.scheduledFor !== undefined ? assertDateNotPast(input.scheduledFor) : old.scheduled_for;
    const rawChannel = input.channel ?? old.channel;
    assertChannel(rawChannel);
    const channel: DeliveryChannel = rawChannel;
    await assertChannelReachable(tx, member.id, channel, now);

    await tx.query(
      `update reminders
          set status = 'cancelled', reason = 'superseded', claimed_at = null
        where id = $1 and status in ('pending', 'failed')`,
      [old.id],
    );
    await insertReminderEvent(tx, {
      reminderId: old.id,
      pledgeId: old.pledge_id,
      memberId: member.id,
      kind: 'cancelled',
      scheduledFor: old.scheduled_for,
      channel: old.channel,
      actor,
      source,
      reason: 'superseded',
      authorisedVia: auth?.authorisedVia ?? null,
      reference: auth?.reference ?? null,
      at: now,
    });
    await finaliseChannelOut(tx, old.channel, reminderRef(old.id), 0, now);
    return insertPledgeReminderRow(
      tx,
      member.id,
      old.pledge_id,
      scheduledFor,
      channel,
      actor,
      source,
      'moved',
      `superseded:${old.id}`,
      auth,
    );
  });
}

/** Cancel a pending pledge reminder row. */
export async function cancelPledgeReminderCalendar(
  db: Db,
  memberNo: string,
  reminderId: string,
  actor: string,
  source: 'ussd' | 'admin',
  input: { authorisedVia?: string | null; reference?: string | null } = {},
  now: Date = new Date(),
): Promise<{ id: string; status: string; cancelled: boolean }> {
  const member = await activeMember(db, memberNo);
  return db.transaction(async (tx) => {
    const old = await lockPledgeReminder(tx, member.id, reminderId);
    if (old.status !== 'pending' && old.status !== 'failed') {
      throw new ConflictError(
        `Only a pending or failed reminder can be cancelled (it is ${old.status})`,
        'reminder_immutable',
      );
    }
    await tx.query(
      `update reminders
          set status = 'cancelled', reason = 'cancelled_by_member', claimed_at = null
        where id = $1 and status in ('pending', 'failed')`,
      [old.id],
    );
    await insertReminderEvent(tx, {
      reminderId: old.id,
      pledgeId: old.pledge_id,
      memberId: member.id,
      kind: 'cancelled',
      scheduledFor: old.scheduled_for,
      channel: old.channel,
      actor,
      source,
      reason: 'cancelled_by_member',
      authorisedVia: input.authorisedVia ?? null,
      reference: input.reference ?? null,
      at: now,
    });
    await finaliseChannelOut(tx, old.channel, reminderRef(old.id), 0, now);
    return { id: old.id, status: 'cancelled', cancelled: true };
  });
}

interface MemberEventReminderRow extends Row {
  id: string;
  member_id: string;
  event_id: string;
  scheduled_for: string;
  channel: 'email' | 'sms' | 'whatsapp';
  template_id: string;
  status: string;
  reason: string | null;
  sent_at: unknown;
}

function eventReminderItem(row: MemberEventReminderRow): {
  id: string;
  eventId: string;
  scheduledFor: string;
  channel: 'email' | 'sms' | 'whatsapp';
  templateId: string;
  status: string;
  reason: string | null;
  sentAt: string | null;
} {
  return {
    id: row.id,
    eventId: row.event_id,
    scheduledFor: row.scheduled_for,
    channel: row.channel,
    templateId: row.template_id,
    status: row.status,
    reason: row.reason,
    sentAt: row.sent_at ? new Date(row.sent_at as string).toISOString() : null,
  };
}

async function assertEventBelongs(
  db: DbClient,
  memberId: string,
  eventId: string,
  date: string,
): Promise<void> {
  const [event] = await db.query<{
    id: string;
    status: string;
    event_type: string;
    occurrence_source: string | null;
  }>(`select id, status, event_type, occurrence_source from events where id = $1`, [eventId]);
  if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
  if (event.status === 'archived') {
    throw new ConflictError(`Event ${eventId} is archived`, 'event_not_active');
  }
  if (event.event_type === 'non_attended' && event.occurrence_source === 'member_date') {
    throw new ConflictError(
      'Member-added reminders are not accepted for a member-date event',
      'member_date_excluded',
    );
  }
  const rules = audienceRules(await eventAudiences(db, eventId));
  const register = await audienceRegister(db, date);
  const member = register.find((entry) => entry.id === memberId);
  if (!member || !memberMatchesEventAudiences(rules, member, date)) {
    throw new ValidationError('The member is not in the event audience', 'not_in_audience');
  }
}

async function lockEventReminder(
  client: DbClient,
  memberId: string,
  reminderId: string,
): Promise<MemberEventReminderRow> {
  const [row] = await client.query<MemberEventReminderRow>(
    `select id, member_id, event_id, scheduled_for::text as scheduled_for, channel,
            template_id, status, reason, sent_at
       from member_event_reminders
      where id = $1 and member_id = $2
      for update`,
    [reminderId, memberId],
  );
  if (!row) throw new NotFoundError(`Reminder ${reminderId} was not found`);
  return row;
}

async function assertEventReminderReachable(
  db: DbClient,
  memberId: string,
  channel: DeliveryChannel,
  now: Date,
): Promise<void> {
  await assertChannelReachable(db, memberId, channel, now);
}

/** Add a member-added event reminder (church template text only; private; capped 5/event). */
export async function addMemberEventReminder(
  db: Db,
  memberNo: string,
  eventId: string,
  input: { scheduledFor: string; channel: string },
  actor: string,
  source: 'ussd' | 'admin',
  auth?: { authorisedVia?: string | null; reference?: string | null },
  now: Date = new Date(),
): Promise<ReturnType<typeof eventReminderItem>> {
  const member = await activeMember(db, memberNo);
  const scheduledFor = assertDateNotPast(input.scheduledFor);
  assertChannel(input.channel);
  await assertEventBelongs(db, member.id, eventId, scheduledFor);
  await assertEventReminderReachable(db, member.id, input.channel, now);
  try {
    return await db.transaction(async (tx) => {
      if ((await liveEventCount(tx, member.id, eventId)) >= LIVE_CAP) {
        throw new ConflictError(
          `You can have at most ${LIVE_CAP} live reminders for this event`,
          'reminder_cap',
        );
      }
      const [inserted] = await tx.query<MemberEventReminderRow>(
        `insert into member_event_reminders
           (member_id, event_id, scheduled_for, channel, template_id, status, created_by)
         values ($1,$2,$3,$4,$5,'pending',$6)
         returning id, member_id, event_id, scheduled_for::text as scheduled_for, channel,
                   template_id, status, reason, sent_at`,
        [member.id, eventId, scheduledFor, input.channel, TEMPLATE_ID, actor],
      );
      await insertReminderEvent(tx, {
        reminderId: inserted!.id,
        reminderKind: 'member',
        pledgeId: null,
        memberId: member.id,
        kind: 'created',
        scheduledFor,
        channel: input.channel,
        actor,
        source,
        reason: null,
        authorisedVia: auth?.authorisedVia ?? null,
        reference: auth?.reference ?? null,
        at: now,
      });
      return eventReminderItem(inserted!);
    });
  } catch (error) {
    if (sqlState(error) === '23505') {
      throw new ConflictError(
        `A ${input.channel} reminder already exists for this event on ${scheduledFor}`,
        'reminder_exists',
      );
    }
    throw error;
  }
}

/** Supersede-edit a member-added event reminder. */
export async function editMemberEventReminder(
  db: Db,
  memberNo: string,
  reminderId: string,
  input: { scheduledFor?: string; channel?: string },
  actor: string,
  source: 'ussd' | 'admin',
  auth?: { authorisedVia?: string | null; reference?: string | null },
  now: Date = new Date(),
): Promise<ReturnType<typeof eventReminderItem>> {
  const member = await activeMember(db, memberNo);
  return db.transaction(async (tx) => {
    const old = await lockEventReminder(tx, member.id, reminderId);
    if (old.status !== 'pending' && old.status !== 'failed') {
      throw new ConflictError(
        `Only a pending or failed reminder can be edited (it is ${old.status})`,
        'reminder_immutable',
      );
    }
    const scheduledFor =
      input.scheduledFor !== undefined ? assertDateNotPast(input.scheduledFor) : old.scheduled_for;
    const rawChannel = input.channel ?? old.channel;
    assertChannel(rawChannel);
    const channel: DeliveryChannel = rawChannel;
    await assertEventBelongs(tx, member.id, old.event_id, scheduledFor);
    await assertEventReminderReachable(tx, member.id, channel, now);

    await tx.query(
      `update member_event_reminders
          set status = 'cancelled', reason = 'superseded', claimed_at = null, updated_at = $2
        where id = $1 and status in ('pending', 'failed')`,
      [old.id, now],
    );
    await insertReminderEvent(tx, {
      reminderId: old.id,
      reminderKind: 'member',
      pledgeId: null,
      memberId: member.id,
      kind: 'cancelled',
      scheduledFor: old.scheduled_for,
      channel: old.channel,
      actor,
      source,
      reason: 'superseded',
      authorisedVia: auth?.authorisedVia ?? null,
      reference: auth?.reference ?? null,
      at: now,
    });
    await finaliseChannelOut(tx, old.channel, memberReminderRef(old.id), 0, now);
    try {
      const [inserted] = await tx.query<MemberEventReminderRow>(
        `insert into member_event_reminders
           (member_id, event_id, scheduled_for, channel, template_id, status, created_by)
         values ($1,$2,$3,$4,$5,'pending',$6)
         returning id, member_id, event_id, scheduled_for::text as scheduled_for, channel,
                   template_id, status, reason, sent_at`,
        [member.id, old.event_id, scheduledFor, channel, TEMPLATE_ID, actor],
      );
      await insertReminderEvent(tx, {
        reminderId: inserted!.id,
        reminderKind: 'member',
        pledgeId: null,
        memberId: member.id,
        kind: 'moved',
        scheduledFor,
        channel,
        actor,
        source,
        reason: `superseded:${old.id}`,
        authorisedVia: auth?.authorisedVia ?? null,
        reference: auth?.reference ?? null,
        at: now,
      });
      return eventReminderItem(inserted!);
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError(
          `A ${channel} reminder already exists for this event on ${scheduledFor}`,
          'reminder_exists',
        );
      }
      throw error;
    }
  });
}

/** Cancel a member-added event reminder. */
export async function cancelMemberEventReminder(
  db: Db,
  memberNo: string,
  reminderId: string,
  actor: string,
  source: 'ussd' | 'admin',
  input: { authorisedVia?: string | null; reference?: string | null } = {},
  now: Date = new Date(),
): Promise<{ id: string; status: string; cancelled: boolean }> {
  const member = await activeMember(db, memberNo);
  return db.transaction(async (tx) => {
    const old = await lockEventReminder(tx, member.id, reminderId);
    if (old.status !== 'pending' && old.status !== 'failed') {
      throw new ConflictError(
        `Only a pending or failed reminder can be cancelled (it is ${old.status})`,
        'reminder_immutable',
      );
    }
    await tx.query(
      `update member_event_reminders
          set status = 'cancelled', reason = 'cancelled_by_member', claimed_at = null, updated_at = $2
        where id = $1 and status in ('pending', 'failed')`,
      [old.id, now],
    );
    await insertReminderEvent(tx, {
      reminderId: old.id,
      reminderKind: 'member',
      pledgeId: null,
      memberId: member.id,
      kind: 'cancelled',
      scheduledFor: old.scheduled_for,
      channel: old.channel,
      actor,
      source,
      reason: 'cancelled_by_member',
      authorisedVia: input.authorisedVia ?? null,
      reference: input.reference ?? null,
      at: now,
    });
    await finaliseChannelOut(tx, old.channel, memberReminderRef(old.id), 0, now);
    return { id: old.id, status: 'cancelled', cancelled: true };
  });
}

/** List a member's own member-added event reminders (private to the member's record). */
export async function listMemberEventReminders(
  db: ReadDb,
  memberNo: string,
): Promise<Array<ReturnType<typeof eventReminderItem>>> {
  const member = await activeMember(db, memberNo);
  const rows = await db.query<MemberEventReminderRow>(
    `select id, member_id, event_id, scheduled_for::text as scheduled_for, channel,
            template_id, status, reason, sent_at
       from member_event_reminders
      where member_id = $1
      order by scheduled_for, id`,
    [member.id],
  );
  return rows.map(eventReminderItem);
}

// -- dispatch (same tick, gates and metering as pledge reminders) -------------

interface MemberReminderContextRow extends Row {
  id: string;
  member_id: string;
  event_id: string;
  scheduled_for: string;
  channel: 'email' | 'sms' | 'whatsapp';
  status: string;
  reason: string | null;
  member_no: string;
  first_name: string | null;
  archived_at: Date | string | null;
  purged_at: Date | string | null;
  event_name: string;
  event_status: string;
  event_type: string;
  occurrence_source: string | null;
  event_end_date: string | null;
  occurrence_count: number | string;
  cancelled_count: number | string;
}

const MEMBER_REMINDER_CONTEXT_SQL = `
  select mr.id, mr.member_id, mr.event_id, mr.scheduled_for::text as scheduled_for,
         mr.channel, mr.status, mr.reason,
         m.member_no, m.first_name, m.archived_at, m.purged_at,
         e.name as event_name, e.status as event_status,
         e.event_type, e.occurrence_source,
         case when e.event_type = 'non_attended' then e.end_date::text
           else (select max(o.date)::text from event_occurrences o where o.event_id = e.id)
         end as event_end_date,
         (select count(*) from event_occurrences o where o.event_id = e.id) as occurrence_count,
         (select count(*) from event_occurrences o
           where o.event_id = e.id and o.status = 'cancelled') as cancelled_count
    from member_event_reminders mr
    join members m on m.id = mr.member_id
    join events e on e.id = mr.event_id`;

async function loadMemberReminderContext(
  client: DbClient,
  reminderId: string,
): Promise<MemberReminderContextRow | null> {
  const [row] = await client.query<MemberReminderContextRow>(
    `${MEMBER_REMINDER_CONTEXT_SQL} where mr.id = $1`,
    [reminderId],
  );
  return row ?? null;
}

function memberReminderBody(row: MemberReminderContextRow): string {
  const name = row.first_name?.trim() || row.member_no;
  return `Dear ${name}, this is your reminder for ${row.event_name}.`;
}

function memberReminderTerminal(row: MemberReminderContextRow, today: string): string | null {
  if (row.purged_at !== null) return 'member_purged';
  if (row.archived_at !== null) return 'member_archived';
  if (row.event_status === 'archived') return 'event_archived';
  const total = Number(row.occurrence_count);
  const cancelled = Number(row.cancelled_count);
  if (total > 0 && cancelled === total) return 'event_cancelled';
  if (row.event_end_date !== null && row.event_end_date < today) return 'event_ended';
  return null;
}

async function evaluateMemberReminderGates(
  client: DbClient,
  row: MemberReminderContextRow,
  now: Date,
): Promise<{
  skip: string | null;
  destination: { value: string } | null;
}> {
  const periodId = await eventPeriodId(client, row.event_id);
  const states = await preferenceStates(client, [row.member_id], row.event_id, periodId, now);
  const state = states.get(row.member_id)!;
  const resolved = await resolveRecipients(client, [row.member_id], now);
  const destination = resolved.destinations.get(row.member_id)?.get(row.channel) ?? null;
  const eventMuted = state.eventMuted || state.eventMutedKinds.has('reminder');
  const skip = evaluateSkip({
    channelBlocked: state.blocked.has(row.channel),
    eventMuted,
    eventMutedKinds: [],
    periodMuted: false,
    cadenceAllowed: true,
    hasDestination: destination !== null,
    kind: 'reminder',
  });
  return { skip, destination };
}

async function writeMemberReminderInbox(
  client: DbClient,
  row: MemberReminderContextRow,
): Promise<void> {
  await client.query(
    `insert into notification_messages
       (member_id, kind, event_id, title, body_text, reminder_id)
     values ($1, 'reminder', $2, $3, $4, $5)
     on conflict (reminder_id) where reminder_id is not null do nothing`,
    [
      row.member_id,
      row.event_id,
      row.event_name,
      memberReminderBody(row),
      memberReminderRef(row.id),
    ],
  );
}

async function closeMemberReminder(
  db: Db,
  row: MemberReminderContextRow,
  status: 'cancelled' | 'failed' | 'sent',
  reason: string | null,
  ledgerKind: 'cancelled' | 'skipped' | 'failed' | 'sent',
  writeInbox: boolean,
  now: Date,
): Promise<void> {
  await db.transaction(async (tx) => {
    const updated = await tx.query<{ id: string }>(
      `update member_event_reminders
          set status = $2::text, reason = $3::text, claimed_at = null,
              sent_at = case when $2::text = 'sent' then $4::timestamptz else null end,
              updated_at = $4::timestamptz
        where id = $1::uuid and status = 'pending'
        returning id`,
      [row.id, status, reason, now],
    );
    if (updated.length === 0) return;
    await insertReminderEvent(tx, {
      reminderId: row.id,
      reminderKind: 'member',
      pledgeId: null,
      memberId: row.member_id,
      kind: ledgerKind,
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      actor: 'system',
      source: 'system',
      reason,
      at: now,
    });
    if (writeInbox) await writeMemberReminderInbox(tx, row);
    if (status !== 'sent') {
      await finaliseChannelOut(tx, row.channel, memberReminderRef(row.id), 0, now);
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

/** Tick pass for due member-added event reminders. */
export async function dispatchDueMemberEventReminders(
  db: Db,
  queue: Queue,
  now: Date = new Date(),
): Promise<number> {
  const [todayRow] = await db.query<{ today: string }>(
    `select ($1::timestamptz at time zone coalesce(
       (select church_timezone from notification_defaults where id = 'church'), 'Africa/Lagos'
     ))::date::text as today`,
    [now],
  );
  const today = todayRow!.today;
  const due = await db.query<{ id: string }>(
    `select id from member_event_reminders
      where status = 'pending' and scheduled_for <= $1::date
      order by scheduled_for, id limit 500`,
    [today],
  );
  let enqueued = 0;
  for (const candidate of due) {
    try {
      const row = await loadMemberReminderContext(db, candidate.id);
      if (!row || row.status !== 'pending') continue;
      const terminal = memberReminderTerminal(row, today);
      if (terminal) {
        await closeMemberReminder(db, row, 'cancelled', terminal, 'cancelled', false, now);
        continue;
      }
      const gates = await evaluateMemberReminderGates(db, row, now);
      if (gates.skip) {
        await closeMemberReminder(
          db,
          row,
          'cancelled',
          gates.skip,
          'skipped',
          gates.skip !== 'no_contact',
          now,
        );
        continue;
      }
      const quiet = await memberQuietSettings(db, row.member_id);
      const defaults = await churchDefaults(db);
      const opening = quietHoldUntil(now, 'reminder', quiet, defaults);
      if (opening.getTime() > now.getTime()) {
        const reason = holdReason(now, quiet, defaults) ?? 'quiet_hours';
        await db.query(
          `update member_event_reminders set reason = 'held' where id = $1 and status = 'pending'`,
          [row.id],
        );
        await recordHeldOnce(db, {
          reminderId: row.id,
          reminderKind: 'member',
          pledgeId: null,
          memberId: row.member_id,
          scheduledFor: row.scheduled_for,
          channel: row.channel,
          reason,
          at: now,
        });
        continue;
      }
      const admitted = await reserveChannelOutFor(db, row.channel, memberReminderRef(row.id), now);
      if (!admitted) {
        await closeMemberReminder(db, row, 'cancelled', 'plan_allowance', 'skipped', true, now);
        continue;
      }
      const id = await queue.enqueue(
        NOTIFICATION_REMINDER_KIND,
        { reminderId: row.id, reminderKind: 'member' },
        { singletonKey: memberReminderRef(row.id), attempts: 1 },
      );
      if (id) enqueued += 1;
    } catch {
      continue;
    }
  }
  return enqueued;
}

/** One send attempt for a member-added event reminder (same gates and metering). */
export async function deliverMemberEventReminder(
  db: Db,
  senders: NotificationSenders,
  reminderId: string,
  now: Date = new Date(),
): Promise<void> {
  const row = await loadMemberReminderContext(db, reminderId);
  if (!row) return;
  if (row.status !== 'pending') {
    await finaliseChannelOut(db, row.channel, memberReminderRef(row.id), 0, now);
    return;
  }
  const quiet = await memberQuietSettings(db, row.member_id);
  const defaults = await churchDefaults(db);
  const opening = quietHoldUntil(now, 'reminder', quiet, defaults);
  if (opening.getTime() > now.getTime()) {
    await db.query(
      `update member_event_reminders set reason = 'held' where id = $1 and status = 'pending'`,
      [row.id],
    );
    await recordHeldOnce(db, {
      reminderId: row.id,
      reminderKind: 'member',
      pledgeId: null,
      memberId: row.member_id,
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      reason: holdReason(now, quiet, defaults) ?? 'quiet_hours',
      at: now,
    });
    return;
  }
  const claimed = await db.query<{ id: string }>(
    `update member_event_reminders set claimed_at = $2::timestamptz
      where id = $1::uuid and status = 'pending'
        and (claimed_at is null or claimed_at <= $2::timestamptz - interval '5 minutes')
      returning id`,
    [row.id, now],
  );
  if (claimed.length === 0) return;

  const [todayRow] = await db.query<{ today: string }>(
    `select ($1::timestamptz at time zone coalesce(
       (select church_timezone from notification_defaults where id = 'church'), 'Africa/Lagos'
     ))::date::text as today`,
    [now],
  );
  const terminal = memberReminderTerminal(row, todayRow!.today);
  if (terminal) {
    await closeMemberReminder(db, row, 'cancelled', terminal, 'cancelled', false, now);
    return;
  }
  const gates = await evaluateMemberReminderGates(db, row, now);
  if (gates.skip) {
    await closeMemberReminder(
      db,
      row,
      'cancelled',
      gates.skip,
      'skipped',
      gates.skip !== 'no_contact',
      now,
    );
    return;
  }
  await writeMemberReminderInbox(db, row);
  const channel = row.channel;
  const sender = REMINDER_CHANNELS.includes(channel) ? senders[channel] : null;
  if (!sender || !gates.destination) {
    const code = sender ? 'no_contact' : 'channel_unconfigured';
    await closeMemberReminder(db, row, 'failed', code, 'failed', false, now);
    return;
  }
  try {
    await sender.send(
      gates.destination.value,
      reminderPayload(channel, row.event_name, memberReminderBody(row)),
    );
  } catch (error) {
    const code =
      error instanceof NotificationSendError ? error.code : ('transport_unavailable' as const);
    await closeMemberReminder(db, row, 'failed', code, 'failed', false, now);
    return;
  }
  await db.transaction(async (tx) => {
    const updated = await tx.query<{ id: string }>(
      `update member_event_reminders
          set status = 'sent', sent_at = $2::timestamptz, reason = null, claimed_at = null,
              updated_at = $2::timestamptz
        where id = $1::uuid and status = 'pending' returning id`,
      [row.id, now],
    );
    if (updated.length === 0) return;
    await insertReminderEvent(tx, {
      reminderId: row.id,
      reminderKind: 'member',
      pledgeId: null,
      memberId: row.member_id,
      kind: 'sent',
      scheduledFor: row.scheduled_for,
      channel: row.channel,
      actor: 'system',
      source: 'system',
      reason: null,
      at: now,
    });
    await finaliseChannelOut(tx, row.channel, memberReminderRef(row.id), 1, now);
  });
}

/** Officer Retry for a failed member-added event reminder. */
export async function retryFailedMemberEventReminder(
  db: Db,
  reminderId: string,
  actor: string,
  queue: Queue | undefined,
  now: Date = new Date(),
): Promise<void> {
  const row = await loadMemberReminderContext(db, reminderId);
  if (!row) throw new NotFoundError(`Reminder ${reminderId} was not found`);
  if (row.status !== 'failed') {
    throw new ConflictError(
      `Only a failed reminder can be retried (it is ${row.status})`,
      'reminder_not_failed',
    );
  }
  await db.transaction(async (tx) => {
    const updated = await tx.query<{ id: string }>(
      `update member_event_reminders
          set status = 'pending', reason = null, sent_at = null, claimed_at = null, updated_at = $2
        where id = $1 and status = 'failed' returning id`,
      [reminderId, now],
    );
    if (updated.length === 0) {
      throw new ConflictError('Only a failed reminder can be retried', 'reminder_not_failed');
    }
    await insertReminderEvent(tx, {
      reminderId: row.id,
      reminderKind: 'member',
      pledgeId: null,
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
  const admitted = await reserveChannelOutFor(db, row.channel, memberReminderRef(row.id), now);
  if (!admitted) {
    await closeMemberReminder(db, row, 'cancelled', 'plan_allowance', 'skipped', true, now);
    return;
  }
  if (queue) {
    await queue.enqueue(
      NOTIFICATION_REMINDER_KIND,
      { reminderId, reminderKind: 'member' },
      { singletonKey: memberReminderRef(reminderId), attempts: 1 },
    );
  }
}
