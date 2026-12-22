import type { Db, DbClient, Row } from '../db/sql.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import { audienceRegister } from './audience-members.js';
import { audienceRules, eventAudiences } from './event-audiences.js';

/**
 * Member-date occurrence generation (member-registrations-member-notifications.md,
 * round 2). A `member_date` event has one occurrence per eligible member per year
 * on the member's anchor month-day (`dob` or `joined_on`), generated over the same
 * 90-day horizon as plan materialisation. Occurrences are calendar dates in the
 * church timezone; a 29 February anchor yields 28 February in non-leap years.
 */

export const MEMBER_DATE_HORIZON_DAYS = 90;

export type MemberDateFieldName = 'dob' | 'joined_on' | 'wedding_on';

function isLeapYear(year: number): boolean {
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/** The anniversary date in `year` for an anchor date; 29 Feb falls on 28 Feb. */
export function anniversaryDate(anchor: string, year: number): string {
  const [, monthText, dayText] = anchor.split('-');
  const month = Number(monthText);
  const day = Number(dayText);
  if (month === 2 && day === 29 && !isLeapYear(year)) return `${year}-02-28`;
  return `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
}

/** Every anniversary date for an anchor inside [from, to]. */
export function anniversariesBetween(anchor: string, from: string, to: string): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(anchor)) return [];
  const firstYear = Number(from.slice(0, 4));
  const lastYear = Number(to.slice(0, 4));
  const dates: string[] = [];
  for (let year = firstYear; year <= lastYear; year += 1) {
    const date = anniversaryDate(anchor, year);
    if (date >= from && date <= to) dates.push(date);
  }
  return dates;
}

function addDays(date: string, days: number): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

interface MemberDateEventRow extends Row {
  id: string;
  name: string;
  status: string;
  timezone: string;
  member_date_field: MemberDateFieldName;
  start_date: string;
  end_date: string | null;
  start_time: string | null;
  end_time: string | null;
}

export async function churchToday(db: DbClient, now: Date = new Date()): Promise<string> {
  const [row] = await db.query<{ today: string }>(
    `select ($1::timestamptz at time zone coalesce(
       (select church_timezone from notification_defaults where id = 'church'), 'Africa/Lagos'
     ))::date::text as today`,
    [now],
  );
  return row!.today;
}

async function memberDateEvents(client: DbClient): Promise<MemberDateEventRow[]> {
  return client.query<MemberDateEventRow>(
    `select e.id, e.name, e.status, e.timezone, e.member_date_field,
            e.start_date::text as start_date, e.end_date::text as end_date,
            e.start_time, e.end_time
       from events e
      where e.event_type = 'non_attended'
        and e.occurrence_source = 'member_date'
        and e.status <> 'archived'
      order by e.id`,
  );
}

async function cancelInstancesForOccurrence(
  client: DbClient,
  occurrenceId: string,
  reason: string,
  actor: string,
  now: Date,
): Promise<void> {
  await client.query(
    `update notification_slot_instances
        set status = case when status = 'scheduled' then 'cancelled' else status end,
            cancellation_code = coalesce(cancellation_code, 'occurrence_cancelled'),
            cancellation_reason = coalesce(cancellation_reason, $2),
            cancelled_at = coalesce(cancelled_at, $3),
            cancelled_by = coalesce(cancelled_by, $4),
            finished_at = case when status = 'scheduled' then $3 else finished_at end
      where occurrence_id = $1
        and status in ('scheduled', 'fanning_out')
        and cancellation_code is null`,
    [occurrenceId, reason, now, actor],
  );
  await client.query(
    `update notification_deliveries d
        set status = 'skipped', skip_reason = 'occurrence_cancelled'
       from notification_slot_instances i
      where d.instance_id = i.id and i.occurrence_id = $1 and d.status = 'pending'`,
    [occurrenceId],
  );
}

/**
 * Generate member-date occurrences for one event over [from, to], idempotently,
 * gated on the audience on the occurrence date. Returns the number created.
 */
export async function generateMemberDateOccurrencesForEvent(
  client: DbClient,
  eventId: string,
  from: string,
  to: string,
  actor = 'system',
): Promise<number> {
  const [event] = await client.query<MemberDateEventRow>(
    `select e.id, e.name, e.status, e.timezone, e.member_date_field,
            e.start_date::text as start_date, e.end_date::text as end_date,
            e.start_time, e.end_time
       from events e
      where e.id = $1
        and e.event_type = 'non_attended'
        and e.occurrence_source = 'member_date'`,
    [eventId],
  );
  if (!event || event.status === 'archived') return 0;

  const rules = audienceRules(await eventAudiences(client, eventId));
  const register = await audienceRegister(client, to);
  const field =
    event.member_date_field === 'joined_on'
      ? 'joined_on'
      : event.member_date_field === 'wedding_on'
        ? 'wedding_on'
        : 'dob';
  const members = await client.query<{ id: string; anchor: string | null }>(
    `select id,
            case when $1::text = 'joined_on' then joined_on::text
                 when $1::text = 'wedding_on' then wedding_on::text
                 else dob::text end as anchor
       from members
      where archived_at is null and purged_at is null`,
    [field],
  );

  let created = 0;
  for (const member of members) {
    if (!member.anchor) continue;
    const registerMember = register.find((entry) => entry.id === member.id);
    if (!registerMember) continue;
    const windowFrom = event.start_date && event.start_date > from ? event.start_date : from;
    const windowTo = event.end_date && event.end_date < to ? event.end_date : to;
    if (windowFrom > windowTo) continue;
    for (const date of anniversariesBetween(member.anchor, windowFrom, windowTo)) {
      if (!memberMatchesEventAudiences(rules, registerMember, date)) continue;
      // An occurrence whose announce has already fired stays as history; a date
      // edit after it does not mint a second occurrence for the same year.
      const [announcedYear] = await client.query<{ present: boolean }>(
        `select exists (
           select 1 from event_occurrences o
            where o.event_id = $1 and o.member_id = $2
              and o.date <> $3::date
              and extract(year from o.date) = extract(year from $3::date)
              and o.status <> 'cancelled'
              and exists (
                select 1 from notification_slot_instances i
                 where i.occurrence_id = o.id and i.kind = 'announce'
                   and (i.status in ('sent', 'fanning_out') or i.send_at <= now())
              )
         ) as present`,
        [eventId, member.id, date],
      );
      if (announcedYear?.present) continue;
      const [inserted] = await client.query<{ id: string }>(
        `insert into event_occurrences (
           event_id, date, start_time, end_time, status, member_id
         ) values ($1,$2,$3,$4,'scheduled',$5)
         on conflict (event_id, date, member_id) where member_id is not null
         do update
           set status = 'scheduled', note = null, updated_at = now()
           where event_occurrences.status = 'cancelled'
         returning id`,
        [eventId, date, event.start_time, event.end_time, member.id],
      );
      if (inserted) created += 1;
    }
  }
  void actor;
  return created;
}

/**
 * The daily maintenance sweep step: generate member-date occurrences across the
 * horizon and cancel future occurrences for members who no longer match the
 * audience (`audience_left`). Rejoining regenerates on the next sweep.
 */
export async function generateMemberDateOccurrences(
  db: Db,
  now: Date = new Date(),
  actor = 'system',
): Promise<{ generated: number; cancelled: number }> {
  const today = await churchToday(db, now);
  const to = addDays(today, MEMBER_DATE_HORIZON_DAYS);
  let generated = 0;
  let cancelled = 0;
  for (const event of await memberDateEvents(db)) {
    const rules = audienceRules(await eventAudiences(db, event.id));
    const register = await audienceRegister(db, to);
    const rulesByDate = new Map<string, ReturnType<typeof audienceRegister>>();
    void rulesByDate;
    // Cancel future occurrences whose member has left the audience (archived,
    // purged, not yet joined, or filtered by the rules at the occurrence date).
    const future = await db.query<{
      id: string;
      date: string;
      member_id: string;
      anchor: string | null;
    }>(
      `select o.id, o.date::text as date, o.member_id,
              case when $2::text = 'joined_on' then m.joined_on::text
                   when $2::text = 'wedding_on' then m.wedding_on::text
                   else m.dob::text end
                as anchor
         from event_occurrences o
         join members m on m.id = o.member_id
        where o.event_id = $1
          and o.member_id is not null
          and o.status = 'scheduled'
          and o.date > $3::date`,
      [event.id, event.member_date_field, today],
    );
    for (const occurrence of future) {
      const member = register.find((entry) => entry.id === occurrence.member_id);
      const matches =
        member !== undefined &&
        occurrence.anchor !== null &&
        memberMatchesEventAudiences(rules, member, occurrence.date);
      if (matches) continue;
      await db.transaction(async (tx) => {
        await tx.query(
          `update event_occurrences
              set status = 'cancelled', note = 'audience_left', updated_at = now()
            where id = $1 and status = 'scheduled'`,
          [occurrence.id],
        );
        await cancelInstancesForOccurrence(tx, occurrence.id, 'audience_left', actor, now);
      });
      cancelled += 1;
    }
    generated += await generateMemberDateOccurrencesForEvent(db, event.id, today, to, actor);
  }
  return { generated, cancelled };
}

/**
 * Reconcile one member's future member-date occurrences after a member edit
 * (or archive): unannounced occurrences are recomputed under the new anchor
 * date, announced occurrences stay as history, a cleared date cancels future
 * occurrences with a recorded reason, and leaving the audience cancels with
 * `audience_left`.
 */
export async function reconcileMemberDateOccurrences(
  db: Db,
  memberId: string,
  actor = 'system',
  now: Date = new Date(),
): Promise<void> {
  const [member] = await db.query<{
    id: string;
    dob: string | null;
    joined_on: string | null;
    wedding_on: string | null;
    archived_at: unknown;
    purged_at: unknown;
  }>(
    `select id, dob::text as dob, joined_on::text as joined_on,
            wedding_on::text as wedding_on, archived_at, purged_at
       from members where id = $1`,
    [memberId],
  );
  if (!member) return;
  const today = await churchToday(db, now);
  const to = addDays(today, MEMBER_DATE_HORIZON_DAYS);
  const events = await memberDateEvents(db);

  for (const event of events) {
    const rules = audienceRules(await eventAudiences(db, event.id));
    const register = await audienceRegister(db, to);
    const registerMember = register.find((entry) => entry.id === member.id);
    const anchor =
      event.member_date_field === 'joined_on'
        ? member.joined_on
        : event.member_date_field === 'wedding_on'
          ? member.wedding_on
          : member.dob;
    const active =
      member.archived_at === null &&
      member.purged_at === null &&
      anchor !== null &&
      registerMember !== undefined;

    const future = await db.query<{ id: string; date: string; status: string }>(
      `select o.id, o.date::text as date, o.status
         from event_occurrences o
        where o.event_id = $1
          and o.member_id = $2
          and o.status = 'scheduled'
          and o.date >= $3::date
        order by o.date`,
      [event.id, member.id, today],
    );

    for (const occurrence of future) {
      // An occurrence whose announce has fired stays as history.
      const [announced] = await db.query<{ present: boolean }>(
        `select exists (
           select 1 from notification_slot_instances i
            where i.occurrence_id = $1
              and i.kind = 'announce'
              and (i.status in ('sent', 'fanning_out') or i.send_at <= $2)
         ) as present`,
        [occurrence.id, now],
      );
      if (announced?.present) continue;

      if (!active) {
        const reason =
          member.archived_at !== null || member.purged_at !== null || anchor === null
            ? anchor === null && member.archived_at === null && member.purged_at === null
              ? 'date_cleared'
              : 'audience_left'
            : 'audience_left';
        await db.transaction(async (tx) => {
          await tx.query(
            `update event_occurrences
                set status = 'cancelled', note = $2, updated_at = now()
              where id = $1 and status = 'scheduled'`,
            [occurrence.id, reason],
          );
          await cancelInstancesForOccurrence(tx, occurrence.id, reason, actor, now);
        });
        continue;
      }

      const expected = anniversaryDate(anchor!, Number(occurrence.date.slice(0, 4)));
      const inRange =
        occurrence.date >= event.start_date &&
        (event.end_date === null || occurrence.date <= event.end_date);
      const matchesAudience =
        registerMember !== undefined &&
        memberMatchesEventAudiences(rules, registerMember, occurrence.date);
      if (expected === occurrence.date && inRange && matchesAudience) continue;

      // Date changed, or the member rejoined/audience matches differently: delete
      // the unannounced old occurrence and regenerate under the new date.
      await db.transaction(async (tx) => {
        await cancelInstancesForOccurrence(tx, occurrence.id, 'member_date_changed', actor, now);
        await tx.query('delete from event_occurrences where id = $1', [occurrence.id]);
      });
    }

    if (active) {
      await generateMemberDateOccurrencesForEvent(db, event.id, today, to, actor);
    }
  }
}
