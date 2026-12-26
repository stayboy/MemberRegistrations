import { createHash } from 'node:crypto';
import type { Db, DbClient, ReadDb, Row } from '../db/sql.js';
import {
  ConflictError,
  NotFoundError,
  RecurrenceLockedError,
  SessionClosedError,
  ValidationError,
} from '../errors/domain-errors.js';
import { sqlConstraint, sqlState } from '../errors/sqlstate.js';
import { generateMemberDateOccurrencesForEvent } from './member-date-occurrences.js';
import { ageInYears } from '../domain/age.js';
import { assertDate } from '../domain/contacts.js';
import { shiftDate, todayIn, validateRrule } from '../domain/series.js';
import { resolveCalendarOccurrences, resolveSeriesOccurrences } from './occurrences.js';
import { sweepOccurrenceCancelled } from './notification-instances.js';
import {
  cancelPendingRemindersForEvent,
  cancelPendingMemberEventRemindersForEvent,
} from './reminders.js';
import type { PlanOpener } from './plan-opener.js';
import type { NotificationOpenedPlan } from '../schemas/notifications.js';
import {
  generateMonthlyPeriod,
  generateMonthlyPeriodInWindow,
  periodById,
  resolve as resolvePeriod,
} from '../domain/periods.js';
import { memberMatchesAudience } from '../domain/audience-evaluator.js';
import { sessionIsClosed } from './captures.js';
import type { Gender } from './members.js';
import {
  emptyOfferingStats,
  eventOfferingsFor,
  type EventOfferingItem,
  type OfferingStatsItem,
} from './offerings.js';
import { parentWindowSummary } from './series.js';
import { legacyProjection, renderAudienceSummary } from '../domain/audiences.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import { audienceMembers } from './audience-members.js';
import { audienceRules, eventAudiences, replaceEventAudiences } from './event-audiences.js';
import { parseAudienceRule, parseTextArray } from './row-values.js';
import type { AudienceRule } from '../schemas/audiences.js';
import type { SeriesSummary } from '../schemas/reference.js';
import { EVENT_PERIOD_IDS } from '../schemas/events.js';
import type {
  CreateEventParentInput,
  EventListQuery,
  EventPeriodId,
  EventPeriodDetail,
  EventPeriodInput,
  EventPeriodProvenance,
  EventPreview,
  EventPreviewInput,
  EventScheduleLockCode,
  EventScheduleWrite,
  EventScheduleWriteResult,
  PeriodDay,
  RecurrenceExceptionInput,
  RecurrenceScheduleInput,
  UpdateEventInput,
  UpdateEventParentInput,
} from '../schemas/events.js';

export type VenueType = 'auditorium' | 'virtual' | 'hybrid';
export type EventStatus = 'draft' | 'active' | 'archived';
export type EventSessionStatus = 'scheduled' | 'held' | 'cancelled';
export type EventSource = 'series' | 'manual' | 'import';
export type SessionSource = 'import' | 'manual' | 'mixed' | 'none';

export interface EventSessionItem {
  date: string;
  startTime: string;
  endTime: string | null;
  status: EventSessionStatus;
  venueType?: VenueType;
  venue?: string;
  subject?: string;
  /**
   * The session's latest capture of either channel (later `asOf`, then recorded
   * time, then id), with the shared close state. Null when the session has no
   * capture; the detail computes live/past from the window (FR-4b).
   */
  capture: { asOf: string; ended: boolean } | null;
  /** A non-empty reason when the session is cancelled; null on a legacy cancellation. */
  note: string | null;
  present: number;
  /** The register at this session date: joined on or before it, not archived or purged. */
  expected: number;
  importedRows: number;
  source: SessionSource;
}

export type EventType = 'attended' | 'non_attended';
export type OccurrenceSource = 'series' | 'manual' | 'member_date';
export type MemberDateField = 'dob' | 'joined_on' | 'wedding_on';

export interface EventItem {
  id: string;
  /** Null while a series-minted event has not been assigned an event number yet. */
  eventNo: string | null;
  name: string;
  seriesId: string | null;
  ministry: { code: string; name: string } | null;
  timezone: string;
  startDate: string;
  endDate: string | null;
  startTime: string;
  endTime: string | null;
  venueType: VenueType;
  venueName: string | null;
  description: string | null;
  status: EventStatus;
  source: EventSource;
  eventType: EventType;
  occurrenceSource: OccurrenceSource | null;
  memberDateField: MemberDateField | null;
  /** False = headcount-only; per-member attendance does not apply. */
  tracksMembers: boolean;
  /**
   * The legacy projection of the primary audience, not the composition. A
   * multi-audience event reads as its primary here - a stated inaccuracy kept
   * until the downstream round deletes the columns (`event-periods` §5).
   */
  presbyterOnly: boolean;
  sessions: EventSessionItem[];
  offerings: EventOfferingItem[];
  stats: OfferingStatsItem;
}

export interface EventDetail {
  event: EventItem;
  /** Content-derived validator; quoted on the wire. */
  etag: string;
}

export interface GenerateEventsResult {
  created: number;
  skipped: number;
  eventIds: string[];
}

interface StoredSession {
  date?: unknown;
  start_time?: string | null;
  end_time?: string | null;
  status?: string;
  venue_type?: string | null;
  venue?: string | null;
  subject?: string | null;
  note?: string | null;
}

interface WrittenSession {
  date: string;
  startTime?: string;
  endTime?: string | null;
  status?: EventSessionStatus;
  venueType?: VenueType;
  venue?: string | null;
  subject?: string | null;
  note?: string | null;
}

interface SessionCount {
  date: unknown;
  present: number | string;
  importedRows: number | string;
}

interface SessionExpected {
  date: unknown;
  expected: number | string;
}

interface SessionCaptureRow {
  date: unknown;
  asOf: unknown;
  ended: unknown;
}

export interface EventAttendanceRow {
  /** The `attendance.id` the row delete accepts; never the member id. */
  id: string;
  memberNo: string;
  name: string;
  /** Current identity label parts; age is null when dob is unknown or in the future. */
  gender: Gender;
  age: number | null;
  status: 'present';
  source: 'import' | 'manual';
  /** Wall-clock time the register carried, `HH:MM`; null for a date-only row. */
  sessionTime: string | null;
}

export interface EventAttendance {
  eventId: string;
  sessionDate: string;
  present: number;
  expected: number;
  importedRows: number;
  rows: EventAttendanceRow[];
}

export interface EventAttendanceEntry {
  id: string;
  memberNo: string;
  name: string;
  gender: Gender;
  age: number | null;
  sessionDate: string;
  source: 'import' | 'manual';
}

type EventRow = {
  id: string;
  event_no: string | null;
  name: string;
  is_series: boolean;
  timezone: string;
  start_date: unknown;
  end_date: unknown;
  start_time: string | null;
  end_time: string | null;
  venue_type: string;
  venue_name: string | null;
  description: string | null;
  status: string;
  event_type: string;
  occurrence_source: string | null;
  member_date_field: string | null;
  tracks_members: boolean;
  presbyter_only: boolean;
  sessions: unknown;
  occurrence_count: number | string;
  cancelled_count: number | string;
  ministry_code: string | null;
  ministry_name: string | null;
  session_counts: unknown;
  session_expected: unknown;
  session_captures: unknown;
};

/** The events row without the joined ministry or attendance aggregate. */
type EventRowCore = Omit<
  EventRow,
  'session_counts' | 'session_expected' | 'session_captures' | 'ministry_code' | 'ministry_name'
>;

const EVENT_COLUMNS = `
  e.id,
  e.event_no,
  e.name,
  occ.is_series,
  e.timezone,
  occ.start_date,
  occ.end_date,
  e.start_time,
  e.end_time,
  e.venue_type,
  e.venue_name,
  e.description,
  e.status,
  e.event_type,
  e.occurrence_source,
  e.member_date_field,
  e.tracks_members,
  e.presbyter_only,
  occ.sessions,
  occ.occurrence_count,
  occ.cancelled_count,
  m.code as ministry_code,
  m.name as ministry_name`;

const EVENT_FROM = `
  from events e
  left join ministries m on m.id = e.ministry_id
  left join lateral (
    select coalesce(
             jsonb_agg(
               jsonb_build_object(
                 'date', o.date,
                 'start_time', o.start_time,
                 'end_time', o.end_time,
                 'status', o.status,
                 'venue_type', o.venue_type,
                 'venue', o.venue,
                 'subject', o.subject,
                 'note', o.note
               )
               order by o.date
             ),
             '[]'::jsonb
           ) as sessions,
           count(*) as occurrence_count,
           count(*) filter (where o.status = 'cancelled') as cancelled_count,
           case when e.event_type = 'non_attended' then e.start_date else min(o.date) end
             as start_date,
           case when e.event_type = 'non_attended' then e.end_date else max(o.date) end
             as end_date,
           exists (
             select 1 from event_recurrence_versions rv where rv.event_id = e.id
           ) as is_series
      from event_occurrences o
     where o.event_id = e.id
  ) occ on true`;

/**
 * Attendance per occurrence for the rows in scope. Correlated on the event id
 * so neither the list nor the detail issues a query per event or per session.
 */
function sessionCounts(alias: string): string {
  return `
  left join lateral (
    select
      coalesce((
        select jsonb_agg(
                 jsonb_build_object(
                   'date', c.date,
                   'present', c.present,
                   'importedRows', c.imported_rows
                 )
                 order by c.date
               )
        from (
          select o.date,
                 count(a.id)::int as present,
                 count(a.id) filter (where a.source = 'import')::int as imported_rows
          from event_occurrences o
          left join attendance a on a.occurrence_id = o.id
          where o.event_id = ${alias}.id
          group by o.date
        ) c
      ), '[]'::jsonb) as session_counts,
      coalesce((
        select jsonb_agg(
                 jsonb_build_object('date', d.date, 'expected', d.expected)
                 order by d.date
               )
        from (
          select o.date,
                 count(m.id) filter (
                   where not ${alias}.presbyter_only or m.is_presbyter
                 )::int as expected
          from event_occurrences o
          left join members m
            on coalesce(m.joined_on, m.created_at::date) <= o.date
           and m.archived_at is null
           and m.purged_at is null
          where o.event_id = ${alias}.id
          group by o.date
        ) d
      ), '[]'::jsonb) as session_expected,
      coalesce((
        select jsonb_agg(
                 jsonb_build_object('date', g.session_date, 'asOf', g.as_of, 'ended', g.ended)
                 order by g.session_date
               )
        from (
          -- The time is the later of the two channels' latest captures, and
          -- only the current (non-superseded) headcount observation counts;
          -- ended is the session's shared close, so it unions every capture
          -- including a superseded row. A full tie resolves to the import.
          select c.session_date,
                 (array_agg(c.as_of order by c.as_of desc, c.recorded_at desc, c.channel asc, c.id desc)
                    filter (where c.is_current))[1] as as_of,
                 bool_or(c.ended) as ended
          from (
            select o.date as session_date, b.as_of, b.created_at as recorded_at, b.id,
                   0 as channel, true as is_current, b.ended
            from import_batches b
            join event_occurrences o on o.id = b.occurrence_id
            where b.kind = 'attendance'
              and o.event_id = ${alias}.id
            union all
            select o.date, h.as_of, h.recorded_at, h.id,
                   1 as channel,
                   not exists (
                     select 1 from event_session_headcounts s where s.supersedes_id = h.id
                   ) as is_current,
                   h.ended
            from event_session_headcounts h
            join event_occurrences o on o.id = h.occurrence_id
            where o.event_id = ${alias}.id
          ) c
          group by c.session_date
        ) g
      ), '[]'::jsonb) as session_captures
  ) counts on true`;
}

/**
 * One page query: the page CTE applies the filters, stable order and limit, then
 * a lateral aggregate counts attendance per session for just those rows.
 */
const LIST_SQL = `
with page as (
  select ${EVENT_COLUMNS}
  ${EVENT_FROM}
  where (
      $1::date is null
      or (select max(o.date) from event_occurrences o where o.event_id = e.id) >= $1::date
    )
    and (
      $2::date is null
      or (select min(o.date) from event_occurrences o where o.event_id = e.id) <= $2::date
    )
    and ($3::uuid is null or e.id = $3::uuid)
    and (
      $4::text is null
      or lower(m.code) = lower($4::text)
      or lower(m.name) = lower($4::text)
    )
    and ($5::text is null or e.venue_type = $5::text)
    and ($8::text is null or e.period_id = $8::text)
  order by occ.start_date nulls last, e.id
  limit $6::int offset $7::int
)
select p.*,
       coalesce(counts.session_counts, '[]'::jsonb) as session_counts,
       coalesce(counts.session_expected, '[]'::jsonb) as session_expected,
       coalesce(counts.session_captures, '[]'::jsonb) as session_captures
from page p
${sessionCounts('p')}
order by p.start_date nulls last, p.id
`;

const DETAIL_SQL = `
select ${EVENT_COLUMNS},
       coalesce(counts.session_counts, '[]'::jsonb) as session_counts,
       coalesce(counts.session_expected, '[]'::jsonb) as session_expected,
       coalesce(counts.session_captures, '[]'::jsonb) as session_captures
${EVENT_FROM}
${sessionCounts('e')}
where e.id = $1
`;

const ROW_SQL = `
select ${EVENT_COLUMNS}
${EVENT_FROM}
where e.id = $1
`;

const UPDATE_SQL = `
update events
set name = $2,
    audience_id = $3,
    presbyter_only = $4,
    timezone = $5,
    start_time = $6,
    end_time = $7,
    venue_type = $8,
    venue_name = $9,
    description = $10,
    tracks_members = $11,
    updated_at = now()
where id = $1
`;

const INSERT_OCCURRENCE_SQL = `
insert into event_occurrences (
  event_id, date, start_time, end_time, status, note, venue_type, venue, subject
) values ($1,$2,$3,$4,$5,$6,$7,$8,$9)
on conflict (event_id, date, venue) where member_id is null do update
  set start_time = excluded.start_time,
      end_time = excluded.end_time,
      status = excluded.status,
      note = excluded.note,
      venue_type = excluded.venue_type,
      subject = excluded.subject,
      updated_at = now()
`;

const VENUE_TYPES: readonly VenueType[] = ['auditorium', 'virtual', 'hybrid'];
const EVENT_STATUSES: readonly EventStatus[] = ['draft', 'active', 'archived'];
const SESSION_STATUSES: readonly EventSessionStatus[] = ['scheduled', 'held', 'cancelled'];

function isoDate(value: unknown): string {
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value);
}

function isoOptionalDate(value: unknown): string | null {
  if (value === null || value === undefined) return null;
  return isoDate(value);
}

function isoInstant(value: unknown): string {
  if (value instanceof Date) return value.toISOString();
  const text = String(value);
  const parsed = new Date(text);
  return Number.isNaN(parsed.getTime()) ? text : parsed.toISOString();
}

function parseJsonArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed: unknown = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function parseCapture(value: unknown): { asOf: string; ended: boolean } | null {
  if (value === null || value === undefined) return null;
  const parsed =
    typeof value === 'string'
      ? (JSON.parse(value) as { asOf?: unknown; ended?: unknown })
      : (value as { asOf?: unknown; ended?: unknown });
  if (parsed.asOf === null || parsed.asOf === undefined) return null;
  return { asOf: isoInstant(parsed.asOf), ended: parsed.ended === true };
}

function asStatus(value: string): EventStatus {
  return EVENT_STATUSES.includes(value as EventStatus) ? (value as EventStatus) : 'active';
}

function sessionSource(present: number, importedRows: number): SessionSource {
  if (present === 0) return 'none';
  if (importedRows === 0) return 'manual';
  if (importedRows === present) return 'import';
  return 'mixed';
}

function asSessionStatus(value: string | undefined): EventSessionStatus {
  return SESSION_STATUSES.includes(value as EventSessionStatus)
    ? (value as EventSessionStatus)
    : 'scheduled';
}

function asVenueType(value: string | null | undefined): VenueType {
  return VENUE_TYPES.includes(value as VenueType) ? (value as VenueType) : 'auditorium';
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** The stored period id, or null when the stored value names no period. */
function storedPeriodId(value: string | null | undefined): EventPeriodId | null {
  return (EVENT_PERIOD_IDS as readonly string[]).includes(value ?? '')
    ? (value as EventPeriodId)
    : null;
}

/** A stored cycle is the contract's calendar month (`YYYY-MM`), nothing else. */
function isCycleMonth(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value);
}

/** The stored period provenance, or null for an event not created from one. */
function periodProvenance(row: {
  period_id: string | null;
  period_cycle: string | null;
  period_name: string | null;
  period_frequency: string | null;
  period_days: unknown;
}): EventPeriodProvenance | null {
  // `0029` constrains neither the id nor the cycle's shape, so a hand-written row
  // can carry a value the catalogue does not name. A provenance no period answers
  // is no provenance: the read shows the event without a period rather than
  // failing on the way to its own detail.
  const id = storedPeriodId(row.period_id);
  if (!id || !row.period_name) return null;
  if (row.period_cycle !== null && !isCycleMonth(row.period_cycle)) return null;
  return {
    id,
    name: row.period_name,
    cycle: row.period_cycle,
    frequency: row.period_frequency === 'monthly' ? 'monthly' : null,
    // The whole period is an empty set on the wire, never a `day`: a read never
    // returns the write-only alias (owner, 2026-11-30, grill Q3).
    days: parseTextArray(row.period_days) as PeriodDay[],
  };
}

/**
 * The **single event read's** period: the stored provenance, the **definition
 * snapshot** the row carries, and the shape measured from the event's own stored
 * occurrences (member-registrations-event-periods.md, "The detail read carries
 * it, and only the detail"; owner, 2026-11-27).
 *
 * Nothing here is a live catalogue lookup and nothing is stored twice: the prose
 * is what the create wrote beside the name snapshot, so a renamed definition never
 * rewrites an event, and the shape is measured from the two dates the parent read
 * carries - the event's own first two rows, or, for a one-cycle period event, the
 * cycle it claims. The list never calls this.
 */
function periodDetail(
  row: {
    period_id: string | null;
    period_cycle: string | null;
    period_name: string | null;
    period_frequency: string | null;
    period_days: unknown;
    period_definition: string | null;
  },
  firstOccurrence: string | null,
  secondOccurrence: string | null,
): EventPeriodDetail | null {
  const provenance = periodProvenance(row);
  if (!provenance) return null;
  return {
    ...provenance,
    // `0033_event_period_definition` backfills every row that predates it, and the
    // create writes it with the name, so a period row always has its prose; the
    // empty string is the "no snapshot recorded" placeholder, never invented text.
    definition: row.period_definition ?? '',
    dates: periodDatesKind(firstOccurrence, secondOccurrence),
  };
}

/**
 * A period's shape from the dates the event actually holds (owner, 2026-11-27).
 * There is no second column and no catalogue read, because the stored dates are
 * the fact: a **week** period stores its seven dates inside one calendar week -
 * the second is within seven days of the first - and a **single-date** period
 * stores one date per cycle, a month apart. A one-off week therefore reads `week`
 * from its own seven rows and a one-off Home Cells reads `date` from its lone row.
 *
 * The two dates come from the event's whole set, not from the read's window: a
 * window that misses the event would otherwise make the answer depend on the query
 * string. A one-cycle period event is the exception and reads them from the cycle
 * it claims (owner, 2026-11-30): an orphaned `cancelled` row must not decide its
 * shape. Null only when the event holds no occurrence at all - there is no row to
 * measure, and the UI then makes no span claim rather than guessing.
 */
function periodDatesKind(first: string | null, second: string | null): EventPeriodDetail['dates'] {
  // No occurrence: nothing to measure, so no shape claim.
  if (first === null) return null;
  // A week period always stores seven dates, so one row can only be a single date.
  if (second === null) return 'date';
  // `shiftDate(second, -6) <= first` is "the second falls inside the first's week".
  return shiftDate(second, -6) <= first ? 'week' : 'date';
}

/**
 * The period resolved against a stored cycle, or no dates when the stored cycle is
 * not a calendar month. The column carries no format constraint (`0029`), so a
 * malformed value must read as "no claim" rather than fail the event's own detail
 * with the resolver's `RangeError`.
 */
function resolveStoredCycle(period: EventPeriodId, cycle: string): string[] {
  try {
    return resolvePeriod(period, cycle);
  } catch {
    return [];
  }
}

/**
 * A written session inherits the event's start and end time unless it overrides
 * them; a session is scheduled until an attendance flow marks it otherwise.
 */
function normalizeSessions(
  sessions: WrittenSession[],
  startTime: string,
  endTime: string | null,
): StoredSession[] {
  return sessions.map((session) => {
    const note = session.note?.trim();
    return {
      date: session.date,
      start_time: session.startTime ?? startTime,
      end_time: session.endTime === undefined ? endTime : session.endTime,
      status: session.status ?? 'scheduled',
      venue_type: session.venueType ?? null,
      venue: (session.venue ?? '').trim(),
      subject: session.subject?.trim() ? session.subject.trim() : null,
      note: note ? note : null,
    };
  });
}

/**
 * A cancelled session carries a reason (FR-4a). Checked on the written set only:
 * a legacy cancellation may have no note and must not block an unrelated edit.
 */
function validateSessionReasons(sessions: StoredSession[]): void {
  for (const session of sessions) {
    if (session.status !== 'cancelled') continue;
    if (typeof session.note === 'string' && session.note.trim().length > 0) continue;
    throw new ValidationError(
      `A cancelled session on ${String(session.date)} needs a reason`,
      'reason_required',
    );
  }
}

/** Cross-field rules that need the merged event, so Zod cannot own them alone. */
function validateEventShape(input: {
  startDate: string;
  endDate: string;
  sessions: Array<{ date?: unknown }>;
}): void {
  assertDate(input.startDate, 'startDate');
  assertDate(input.endDate, 'endDate');
  if (input.endDate < input.startDate) {
    throw new ValidationError('endDate must not be before startDate');
  }
  if (input.sessions.length === 0) {
    throw new ValidationError('sessions must not be empty');
  }

  const seen = new Set<string>();
  for (const session of input.sessions) {
    const date = assertDate(isoDate(session.date), 'session.date');
    if (date < input.startDate || date > input.endDate) {
      throw new ValidationError(
        `Session date ${date} is outside the event range ${input.startDate}..${input.endDate}`,
      );
    }
    if (seen.has(date)) {
      throw new ValidationError(`Duplicate session date ${date}`);
    }
    seen.add(date);
  }
}

/**
 * Event rows have no version column, so the validator is a digest of the
 * mutable content. Any edit changes it; a stale If-Match therefore fails.
 */
function etagFor(row: EventRowCore): string {
  const payload = JSON.stringify([
    row.event_no,
    row.name,
    row.timezone,
    isoOptionalDate(row.start_date),
    isoOptionalDate(row.end_date),
    row.start_time,
    row.end_time,
    row.venue_type,
    row.venue_name,
    row.description,
    row.status,
    row.tracks_members,
    row.presbyter_only,
    row.event_type,
    row.occurrence_source,
    row.member_date_field,
    parseJsonArray(row.sessions),
  ]);
  return `"e${createHash('sha256').update(payload).digest('hex').slice(0, 24)}"`;
}

async function audienceIdFor(db: ReadDb, presbyterOnly: boolean): Promise<string> {
  const systemKey = presbyterOnly ? 'presbyters' : 'everyone';
  const [audience] = await db.query<{ id: string }>(
    'select id from audiences where system_key = $1',
    [systemKey],
  );
  if (!audience) throw new Error(`The ${systemKey} audience is missing`);
  return audience.id;
}

/** The first window a create generates: 90 days from the earliest schedule. */
const FIRST_WINDOW_DAYS = 90;

const STATUS_RANK: Record<EventStatus, number> = { draft: 0, active: 1, archived: 2 };

interface ParentCoreRow extends Row {
  id: string;
  event_no: string;
  name: string;
  audience_ids: unknown;
  timezone: string;
  description: string | null;
  venue_type: string;
  venue_name: string | null;
  start_time: string | null;
  end_time: string | null;
  tracks_members: boolean;
  status: string;
  archived_at: unknown;
  event_type: string;
  occurrence_source: string | null;
  member_date_field: string | null;
  stored_start_date: unknown;
  stored_end_date: unknown;
}

interface NormalizedSchedule {
  effectiveFrom: string;
  rrule: string;
  endsOn: string | null;
}

function currentUtcYear(): number {
  return Number(new Date().toISOString().slice(0, 4));
}

/**
 * Mint `EVT-<year>-<NNN>` from the per-year counter, skipping a number an
 * operator already typed. It is the loop migration 0026 and the series path use.
 */
async function mintParentEventNo(db: DbClient, year: number): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt += 1) {
    const [counter] = await db.query<{ last_value: number | string }>(
      `insert into event_no_counters (year, last_value)
       values ($1::int, 1)
       on conflict (year) do update set last_value = event_no_counters.last_value + 1
       returning last_value`,
      [year],
    );
    const eventNo = `EVT-${year}-${String(Number(counter!.last_value)).padStart(3, '0')}`;
    const [taken] = await db.query('select 1 from events where event_no = $1', [eventNo]);
    if (!taken) return eventNo;
  }
  throw new ConflictError(`Could not mint a unique event number for ${year}`);
}

async function loadAudience(
  db: ReadDb,
  id: string,
): Promise<{ id: string; active: boolean; rule: AudienceRule } | null> {
  const [row] = await db.query<{ id: string; active: boolean; rule: unknown }>(
    'select id, active, rule from audiences where id = $1',
    [id],
  );
  if (!row) return null;
  return { id: row.id, active: row.active, rule: parseAudienceRule(row.rule) };
}

/**
 * The ministry the legacy projection names, or null when the code no longer
 * resolves. The projection itself is `legacyProjection` in the domain module.
 */
async function ministryIdFor(db: ReadDb, code: string): Promise<string | null> {
  const [ministry] = await db.query<{ id: string }>(
    'select id from ministries where lower(code) = lower($1)',
    [code],
  );
  return ministry?.id ?? null;
}

/** The label a projected ministry code renders as; reference data is never deleted. */
async function ministryByCode(
  db: ReadDb,
  code: string,
): Promise<{ code: string; name: string } | null> {
  const [ministry] = await db.query<{ code: string; name: string }>(
    'select code, name from ministries where lower(code) = lower($1)',
    [code],
  );
  return ministry ?? null;
}

/** A supplied `audienceId` must exist and be active; the current one may be re-sent. */
async function assertAudienceUsable(
  db: ReadDb,
  id: string,
  currentId?: string,
): Promise<{ id: string; active: boolean; rule: AudienceRule }> {
  const audience = await loadAudience(db, id);
  if (!audience) {
    throw new ValidationError(`audienceId: audience ${id} was not found`, 'validation_error');
  }
  if (!audience.active && audience.id !== currentId) {
    throw new ValidationError(
      'audienceId: an archived audience cannot be picked for an event',
      'validation_error',
    );
  }
  return audience;
}

function normalizeSchedule(input: RecurrenceScheduleInput): NormalizedSchedule {
  const effectiveFrom = assertDate(input.effectiveFrom, 'effectiveFrom');
  const endsOn = input.endsOn ? assertDate(input.endsOn, 'endsOn') : null;
  if (endsOn && endsOn < effectiveFrom) {
    throw new ValidationError('endsOn must not be before effectiveFrom');
  }
  return { effectiveFrom, rrule: validateRrule(input.rrule), endsOn };
}

interface ResolvedPeriodWrite {
  dates: string[];
  /** The catalogue prose this write records, beside the name snapshot. */
  definition: string;
  provenance: EventPeriodProvenance;
}

/**
 * One resolution for the create and the preview, so they cannot diverge. The
 * one-cycle arm resolves once; the monthly arm walks the create's 90-day window
 * from `effectiveFrom` (default today, UTC) through the pure generator, emitting
 * one occurrence per chosen day per cycle in date order - every date the period
 * resolves when `days` is absent or empty. A day on a single-date period is
 * refused by field name, and `effectiveFrom` is input-only: it anchors the window
 * and is never stored.
 */
function resolvePeriodWrite(period: EventPeriodInput): ResolvedPeriodWrite {
  const named = periodById(period.id);
  if ('cycleMonth' in period) {
    return {
      dates: resolvePeriod(period.id, period.cycleMonth),
      definition: named.definition,
      provenance: {
        id: period.id,
        name: named.name,
        cycle: period.cycleMonth,
        frequency: null,
        days: [],
      },
    };
  }
  if (period.days !== undefined && period.days.length > 0 && named.rule.kind === 'date') {
    throw new ValidationError(
      `period.days: ${named.name} resolves to a single date and takes no day`,
      'validation_error',
    );
  }
  const effectiveFrom = period.effectiveFrom ?? todayUtc();
  return {
    dates: generateMonthlyPeriod(period.id, { days: period.days, effectiveFrom }),
    definition: named.definition,
    provenance: {
      id: period.id,
      name: named.name,
      cycle: null,
      frequency: period.frequency,
      days: period.days ?? [],
    },
  };
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

/**
 * The span a cycle month resolves to, for the refusal's words: `28 Sep - 4 Oct
 * 2026`, `28 Dec 2026 - 3 Jan 2027`, or one date. Never a list, and never a
 * timezone shift - the resolved dates are UTC calendar dates (AGENTS.md §4).
 */
function cycleRangeLabel(dates: readonly string[]): string {
  const first = dates[0]!;
  const last = dates[dates.length - 1]!;
  const [fromYear, fromMonth, fromDay] = first.split('-').map(Number) as [number, number, number];
  const [toYear, toMonth, toDay] = last.split('-').map(Number) as [number, number, number];
  const month = (index: number): string => SHORT_MONTHS[index - 1] ?? String(index);
  if (first === last) return `${fromDay} ${month(fromMonth)} ${fromYear}`;
  if (fromYear === toYear && fromMonth === toMonth) {
    return `${fromDay} - ${toDay} ${month(fromMonth)} ${fromYear}`;
  }
  if (fromYear === toYear) {
    return `${fromDay} ${month(fromMonth)} - ${toDay} ${month(toMonth)} ${fromYear}`;
  }
  return `${fromDay} ${month(fromMonth)} ${fromYear} - ${toDay} ${month(toMonth)} ${toYear}`;
}

type LifeEventKind = 'birth' | 'death' | 'wedding';

interface OccurrenceCeremonyInput {
  date: string;
  venue?: string | null;
  subject?: string | null;
  subjectMemberNos?: string[];
  linkedMemberNos?: string[];
  lifeEventDate?: string | null;
  lifeEventKind?: LifeEventKind;
}

function occurrenceVenue(input: { venue?: string | null }): string {
  return (input.venue ?? '').trim();
}

function occurrenceSubjectText(input: { subject?: string | null }): string | null {
  const trimmed = input.subject?.trim();
  return trimmed ? trimmed : null;
}

/** Occurrences are keyed by (date, venue): duplicates in one request are refused. */
function assertOccurrenceKeys(occurrences: readonly OccurrenceCeremonyInput[]): void {
  const seen = new Set<string>();
  for (const occurrence of occurrences) {
    const date = assertDate(occurrence.date, 'occurrences.date');
    const key = `${date}|${occurrenceVenue(occurrence)}`;
    if (seen.has(key)) {
      throw new ValidationError(
        `occurrences: the date ${date} and venue "${occurrenceVenue(occurrence)}" appear more than once`,
      );
    }
    seen.add(key);
  }
}

function linkMemberNos(input: OccurrenceCeremonyInput): string[] {
  const links = input.subjectMemberNos ?? input.linkedMemberNos ?? [];
  return [...new Set(links.map((entry) => entry.trim()).filter(Boolean))];
}

function inferredLifeEventKind(
  eventName: string,
  explicit: LifeEventKind | undefined,
  links: number,
): LifeEventKind | null {
  if (explicit) return explicit;
  if (links === 0) return null;
  const name = eventName.toLowerCase();
  if (/funeral|burial|death|memorial|bereav/.test(name)) return 'death';
  if (/wedding|marriage|matrimon/.test(name)) return 'wedding';
  if (/birth|naming|christen|dedicat/.test(name)) return 'birth';
  if (links === 2) return 'wedding';
  return 'birth';
}

/**
 * Write the structured occurrence links and their profile-history entries in
 * the caller's transaction. Only officer-created ceremonies with linked members
 * write history; zero links writes nothing.
 */
async function writeOccurrenceSubjects(
  tx: DbClient,
  input: {
    eventId: string;
    eventName: string;
    occurrenceId: string;
    ceremonyDate: string;
    venue: string;
    subject: string | null;
    links: string[];
    lifeEventDate?: string | null;
    explicitKind?: LifeEventKind;
    actor: string;
    lifeEventDateOnly?: string | null;
  },
): Promise<void> {
  if (input.links.length === 0) return;
  const kind = inferredLifeEventKind(input.eventName, input.explicitKind, input.links.length);
  if (!kind) return;
  const lifeEventDate = input.lifeEventDate
    ? assertDate(input.lifeEventDate, 'lifeEventDate')
    : input.ceremonyDate;
  for (const memberNo of input.links) {
    const [member] = await tx.query<{ id: string }>(
      `select id from members where lower(member_no) = lower($1) and purged_at is null`,
      [memberNo],
    );
    if (!member) throw new ValidationError(`subject member ${memberNo} was not found`);
    await tx.query(
      `insert into occurrence_subjects (occurrence_id, member_id, life_event_date)
       values ($1,$2,$3)
       on conflict (occurrence_id, member_id) do update
         set life_event_date = excluded.life_event_date`,
      [input.occurrenceId, member.id, lifeEventDate],
    );
    await tx.query(
      `insert into member_profile_history
         (member_id, kind, subject, life_event_date, ceremony_date, venue,
          event_id, occurrence_id, event_name, created_by)
       values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       on conflict (occurrence_id, member_id, kind) do update
         set kind = excluded.kind,
             subject = excluded.subject,
             life_event_date = excluded.life_event_date,
             ceremony_date = excluded.ceremony_date,
             venue = excluded.venue,
             event_name = excluded.event_name`,
      [
        member.id,
        kind,
        input.subject ?? input.eventName,
        lifeEventDate,
        input.ceremonyDate,
        input.venue,
        input.eventId,
        input.occurrenceId,
        input.eventName,
        input.actor,
      ],
    );
  }
}

/** The first generated window: from the earliest schedule, at most 90 days. */
function firstWindow(schedules: NormalizedSchedule[]): { from: string; to: string } {
  const from = [...schedules].map((schedule) => schedule.effectiveFrom).sort()[0]!;
  const horizon = shiftDate(from, FIRST_WINDOW_DAYS - 1);
  const bounded = schedules
    .map((schedule) => schedule.endsOn)
    .filter((value): value is string => value !== null)
    .sort();
  const lastBound = bounded[bounded.length - 1];
  return { from, to: lastBound && lastBound < horizon ? lastBound : horizon };
}

async function hasRecurrence(db: DbClient, id: string): Promise<boolean> {
  const [row] = await db.query<{ present: boolean }>(
    'select exists (select 1 from event_recurrence_versions where event_id = $1) as present',
    [id],
  );
  return row?.present === true;
}

/**
 * A manually dated parent has no schedule rows, so a recurrence write would
 * give it both shapes. Every recurrence write refuses the same standalone
 * parent with the same code.
 */
async function assertRecurrenceWritable(db: DbClient, id: string): Promise<void> {
  if (!(await hasRecurrence(db, id))) {
    throw new ConflictError(
      'recurrence: the event was created with manual occurrences and has no recurrence',
      'recurrence',
    );
  }
}

/**
 * A recurring event's name and audience set are unique among non-archived
 * recurring events. The set is compared unordered: two audiences in a different
 * order are the same group (A-2a, identity). A standalone event is identified
 * by `eventNo` alone, so it is exempt.
 */
async function assertRecurringNameFree(
  db: DbClient,
  name: string,
  audienceIds: readonly string[],
  excludeId: string | null,
): Promise<void> {
  const [conflict] = await db.query<{ id: string }>(
    `select e.id
       from events e
      where lower(e.name) = lower($1)
        and e.status <> 'archived'
        and ($3::uuid is null or e.id <> $3::uuid)
        and exists (select 1 from event_recurrence_versions rv where rv.event_id = e.id)
        and coalesce(
              (select array_agg(ea.audience_id order by ea.audience_id)
                 from event_audiences ea where ea.event_id = e.id),
              '{}'::uuid[]
            ) = coalesce(
              (select array_agg(x order by x) from unnest($2::uuid[]) x),
              '{}'::uuid[]
            )
      limit 1`,
    [name, audienceIds, excludeId],
  );
  if (conflict) {
    throw new ConflictError(
      'name: a recurring event with this name already exists for that audience set',
    );
  }
}

/**
 * Event rows have no version column, so the parent validator is a digest of the
 * mutable content. The audience set is the applicability field, so its ordered
 * ids are hashed - a secondary-audience edit moves the ETag - and the retired
 * `ministry_id`/`presbyter_only` projections are not: they follow the primary,
 * and a reader that compares them to a stale copy would see a change that is
 * not one (A-6).
 */
function parentEtagFor(row: ParentCoreRow): string {
  const payload = JSON.stringify([
    row.event_no,
    row.name,
    parseTextArray(row.audience_ids),
    row.timezone,
    row.description,
    row.venue_type,
    row.venue_name,
    row.start_time,
    row.end_time,
    row.tracks_members,
    row.status,
    row.event_type,
    row.occurrence_source,
    row.member_date_field,
    row.stored_start_date,
    row.stored_end_date,
  ]);
  return `"e${createHash('sha256').update(payload).digest('hex').slice(0, 24)}"`;
}

export interface EventOccurrenceItem {
  id: string;
  date: string;
  startTime: string;
  endTime: string | null;
  status: EventSessionStatus;
  venueType?: VenueType;
  venue: string;
  subject: string | null;
  subjects: Array<{
    memberId: string;
    memberNo: string;
    name: string;
    lifeEventDate: string;
  }>;
  capture: { asOf: string; ended: boolean } | null;
  note: string | null;
  present: number;
  expected: number;
  importedRows: number;
  source: SessionSource;
  legacyEventNo: string | null;
  memberId?: string | null;
  memberNo?: string | null;
  memberName?: string | null;
}

/**
 * One cause that closes the edit guard: a closed code and the occurrence it
 * names. `date` is null only for an offering attached to the event itself,
 * which names no occurrence.
 */
export interface EventScheduleLockReason {
  code: EventScheduleLockCode;
  date: string | null;
}

/**
 * The edit guard's state, on the read and behind the write. It is computed by
 * one function ({@link scheduleGuardsFor}) so the read can never offer an edit
 * the write refuses.
 */
export interface EventScheduleGuardState {
  locked: boolean;
  reasons: EventScheduleLockReason[];
}

/**
 * The `PATCH` answer: the parent, and the plan summary an activation opened (FR-98).
 */
export interface EventParentWriteResult {
  parent: EventParentItem;
  openedPlan: NotificationOpenedPlan | null;
}

export interface EventParentItem {
  id: string;
  eventNo: string;
  name: string;
  /** The ordered audience ids; the first is the primary. */
  audienceIds: string[];
  /** Each audience with its server-rendered summary, in set order. */
  audiences: Array<{ id: string; name: string; system: boolean; summary: string }>;
  /** The legacy primary alias, kept beside `audiences[]` for one round. */
  audienceId: string;
  audience: { id: string; name: string; system: boolean; summary: string };
  ministry: { code: string; name: string } | null;
  presbyterOnly: boolean;
  timezone: string;
  description: string | null;
  venueType: VenueType;
  venueName: string | null;
  startDate: string;
  endDate: string | null;
  startTime: string;
  endTime: string | null;
  tracksMembers: boolean;
  status: EventStatus;
  eventType: EventType;
  occurrenceSource: OccurrenceSource | null;
  memberDateField: MemberDateField | null;
  /** The edit guard's wire form; computed by the same function the write guard calls. */
  schedule: EventScheduleGuardState;
  /** The provenance of a period-created event; null for every other event. */
  period: EventPeriodProvenance | null;
  recurrence: {
    schedules: Array<{ effectiveFrom: string; rrule: string; endsOn: string | null }>;
    exceptions: Array<{ date: string; kind: 'cancelled' | 'extra'; note: string | null }>;
  } | null;
  occurrences: EventOccurrenceItem[];
  offerings: EventOfferingItem[];
  stats: OfferingStatsItem;
  summary: SeriesSummary;
}

export interface EventParentListQuery {
  from: string;
  to: string;
  seriesId?: string;
  ministry?: string;
  venueType?: string;
  /** The stored period id to filter on, when the caller asks for one. */
  period?: EventPeriodId;
  limit: number;
  offset: number;
}

/**
 * The **single event read**: the same parent the list carries, with the period's
 * shape and prose. It extends the list item, so a writer's response or a list row
 * stays the smaller shape on purpose (owner, 2026-11-27).
 */
export interface EventParentDetailItem extends EventParentItem {
  period: EventPeriodDetail | null;
}

type ParentRow = {
  id: string;
  event_no: string;
  name: string;
  timezone: string;
  description: string | null;
  venue_type: string;
  venue_name: string | null;
  start_time: string | null;
  end_time: string | null;
  tracks_members: boolean;
  status: string;
  period_id: string | null;
  period_cycle: string | null;
  period_name: string | null;
  period_definition: string | null;
  period_frequency: string | null;
  period_days: unknown;
  event_type: string;
  occurrence_source: string | null;
  member_date_field: string | null;
  stored_start_date: unknown;
  stored_end_date: unknown;
};

type OccurrenceRow = {
  id: string;
  date: unknown;
  start_time: string | null;
  end_time: string | null;
  status: string;
  note: string | null;
  venue_type: string | null;
  legacy_event_no: string | null;
  member_id: string | null;
  member_no: string | null;
  member_name: string | null;
  venue: string;
  subject: string | null;
  subjects: unknown;
  present: number | string;
  imported_rows: number | string;
  capture: unknown;
};

const PARENT_COLUMNS = `
  e.id,
  e.event_no,
  e.name,
  e.timezone,
  e.description,
  e.venue_type,
  e.venue_name,
  e.start_time,
  e.end_time,
  e.tracks_members,
  e.status,
  e.period_id,
  e.period_cycle,
  e.period_name,
  e.period_definition,
  e.period_frequency,
  e.period_days,
  e.event_type,
  e.occurrence_source,
  e.member_date_field,
  e.start_date::text as stored_start_date,
  e.end_date::text as stored_end_date`;

const PARENT_FROM = `
  from events e`;

/**
 * The derived range of every event, shared by the two list queries. A parent's
 * audience set is read as rows - one per audience - so the page has to be taken
 * before the join or an event with two audiences would consume two rows.
 */
const PARENT_DERIVED = `
with derived as (
  select e.id,
         case
           when e.event_type = 'non_attended' then e.start_date
           else coalesce(
             least(
               (select min(o.date) from event_occurrences o where o.event_id = e.id),
               (select min(rv.effective_from) from event_recurrence_versions rv where rv.event_id = e.id)
             ),
             (now() at time zone e.timezone)::date
           )
         end as start_date,
         case
           when e.event_type = 'non_attended' then e.end_date
           when exists (
             select 1 from event_recurrence_versions rv
              where rv.event_id = e.id and rv.ends_on is null
           ) then null
           else greatest(
             (select max(o.date) from event_occurrences o where o.event_id = e.id),
             (select max(rv.ends_on) from event_recurrence_versions rv where rv.event_id = e.id)
           )
         end as end_date
    from events e
)`;

const PARENT_RANGE_FILTER = `
  ($1::date is null or d.end_date is null or d.end_date >= $1::date)
  and ($2::date is null or d.start_date <= $2::date)
  and ($3::uuid is null or e.id = $3::uuid)
  and ($4::text is null or e.venue_type = $4::text)
  and ($5::text is null or e.period_id = $5::text)`;

/** Every in-window parent with each of its audience rules, in set order. */
const PARENT_IDS_SQL = `
${PARENT_DERIVED}
select d.id, d.start_date, e.timezone, a.rule
  from derived d
  join events e on e.id = d.id
  join event_audiences ea on ea.event_id = d.id
  join audiences a on a.id = ea.audience_id
 where ${PARENT_RANGE_FILTER}
 order by d.start_date, d.id, ea.sort_order, ea.audience_id`;

/**
 * The unfiltered path takes its page in SQL: the query's order *is* the list's
 * page order, so the database pages it. The `?ministry=` path cannot page here,
 * because each audience's rule has to be projected before the page is known; it
 * pages after the filter instead.
 */
const PARENT_PAGE_SQL = `
${PARENT_DERIVED},
paged as (
  select d.id, d.start_date, e.timezone
    from derived d
    join events e on e.id = d.id
   where ${PARENT_RANGE_FILTER}
   order by d.start_date, d.id
   limit $6::int offset $7::int
)
select p.id, p.start_date, p.timezone, a.rule
  from paged p
  join event_audiences ea on ea.event_id = p.id
  join audiences a on a.id = ea.audience_id
 order by p.start_date, p.id, ea.sort_order, ea.audience_id`;

/**
 * A `?ministry=` value names a ministry by code or by name. The filter then
 * selects events whose **legacy projection's** ministry is one of those codes -
 * an `allOf` over exactly one ministry - not events whose audience merely
 * carries such a clause, which would turn an inclusion filter into an exclusion
 * one for `noneOf` (A-6).
 */
async function ministryFilterCodes(db: ReadDb, value: string): Promise<Set<string>> {
  const rows = await db.query<{ code: string }>(
    `select code from ministries
      where lower(code) = lower($1) or lower(name) = lower($1)`,
    [value],
  );
  return new Set(rows.map((row) => row.code.toLowerCase()));
}

function occurrenceStatus(
  parentStatus: string,
  storedStatus: string,
  date: string,
  today: string,
): EventSessionStatus {
  if (parentStatus === 'draft') return 'scheduled';
  if (storedStatus === 'cancelled' || parentStatus === 'archived') return 'cancelled';
  return date <= today ? 'held' : 'scheduled';
}

type GuardRow = Row & {
  event_id: string;
  occurrence_started: unknown;
  /** True when an offering is attached to the event itself, which names no date. */
  offering_attached_event: boolean | null;
  offering_attached_occurrence: unknown;
  offering_counted: unknown;
  attendance_recorded: unknown;
  import_suppressed: unknown;
};

/**
 * One batch for every cause, for every assembled parent: no per-row call, and a
 * page of events pays one query. `$1`/`$2` are the (event, today) pairs the
 * caller derived with `todayIn` per event, so a batch cannot disagree with a
 * single guard about whose "today" applies.
 *
 * Each cause reports the **earliest** occurrence date that carries it - one
 * choice for every dated cause, so the reason names the first date that closed
 * the guard, and a reader never has to ask why two causes picked different
 * dates. A bare event-level attachment names none and reports `null`.
 */
const SCHEDULE_GUARD_SQL = `
  select t.event_id,
         (select min(o.date)
            from event_occurrences o
           where o.event_id = t.event_id
             and o.date <= t.today) as occurrence_started,
         exists (
           select 1
             from event_offerings f
            where f.event_id = t.event_id
              and f.occurrence_id is null
              and f.detached_on is null
         ) as offering_attached_event,
         (select min(o.date)
            from event_offerings f
            join event_occurrences o on o.id = f.occurrence_id
           where f.event_id = t.event_id
             and f.occurrence_id is not null
             and f.detached_on is null) as offering_attached_occurrence,
         (select min(o.date)
            from event_session_offering_counts c
            join event_occurrences o on o.id = c.occurrence_id
           where o.event_id = t.event_id) as offering_counted,
         (select min(recorded.d)
            from (
              select o.date as d
                from attendance a
                join event_occurrences o on o.id = a.occurrence_id
               where o.event_id = t.event_id
              union all
              select o.date
                from event_session_headcounts h
                join event_occurrences o on o.id = h.occurrence_id
               where o.event_id = t.event_id
            ) recorded) as attendance_recorded,
         (select min(o.date)
            from attendance_suppressions s
            join event_occurrences o on o.id = s.occurrence_id
           where o.event_id = t.event_id) as import_suppressed
    from unnest($1::uuid[], $2::date[]) as t(event_id, today)`;

function guardFromRow(row: GuardRow): EventScheduleGuardState {
  const reasons: EventScheduleLockReason[] = [];
  const dated = (code: EventScheduleLockCode, value: unknown): void => {
    if (value === null || value === undefined) return;
    reasons.push({ code, date: isoDate(value) });
  };
  dated('occurrence_started', row.occurrence_started);
  if (row.offering_attached_event === true) {
    reasons.push({ code: 'offering_attached', date: null });
  }
  dated('offering_attached', row.offering_attached_occurrence);
  dated('offering_counted', row.offering_counted);
  dated('attendance_recorded', row.attendance_recorded);
  dated('import_suppressed', row.import_suppressed);
  return { locked: reasons.length > 0, reasons };
}

/**
 * The edit guard for a batch of events, computed by the **one** function the
 * read and the write both call. Its "today" is each event's own
 * (`todayIn(event.timezone)`), so the guard can never contradict the status the
 * same read derives.
 */
export async function scheduleGuardsFor(
  db: ReadDb,
  events: ReadonlyArray<{ id: string; timezone: string }>,
): Promise<Map<string, EventScheduleGuardState>> {
  const guards = new Map<string, EventScheduleGuardState>();
  if (events.length === 0) return guards;
  const rows = await db.query<GuardRow>(SCHEDULE_GUARD_SQL, [
    events.map((event) => event.id),
    events.map((event) => todayIn(event.timezone)),
  ]);
  for (const row of rows) guards.set(row.event_id, guardFromRow(row));
  // Every requested event has a row from the unnest; a missing one would be a
  // caller passing an id the batch did not receive, which cannot happen.
  for (const event of events) {
    if (!guards.has(event.id)) guards.set(event.id, { locked: false, reasons: [] });
  }
  return guards;
}

/** One event's guard, through the same batch, for the write path. */
export async function scheduleGuardFor(
  db: ReadDb,
  event: { id: string; timezone: string },
): Promise<EventScheduleGuardState> {
  return (await scheduleGuardsFor(db, [event])).get(event.id)!;
}

export class EventRepository {
  /**
   * `plans` is the publish opening's collaborator (FR-98): it opens the event's
   * plan inside the activation's own transaction and on the transaction's
   * client. It is optional so the repository paths that never publish (occurrence
   * generation, clocking lookups) and the parent-field writes under test can be
   * built without a plan store; the app's router always wires it.
   */
  constructor(
    private readonly db: Db,
    private readonly plans?: PlanOpener,
    private readonly readDb: ReadDb = db,
  ) {}

  /** One row per event parent, with its window occurrences and figures. */
  async listParents(query: EventParentListQuery): Promise<EventParentItem[]> {
    // Without `?ministry=` the page is the query's own order, so the database
    // takes it. With a ministry the filter reads each audience's legacy
    // projection, so the set is grouped and the page is taken after it.
    const rows = query.ministry
      ? await this.readDb.query<{ id: string; timezone: string; rule: unknown }>(PARENT_IDS_SQL, [
          query.from,
          query.to,
          query.seriesId ?? null,
          query.venueType ?? null,
          query.period ?? null,
        ])
      : await this.readDb.query<{ id: string; timezone: string; rule: unknown }>(PARENT_PAGE_SQL, [
          query.from,
          query.to,
          query.seriesId ?? null,
          query.venueType ?? null,
          query.period ?? null,
          query.limit,
          query.offset,
        ]);

    // The rows arrive as (event, audience); keep the list's order while grouping
    // each event's rules. An event the query's order placed first stays first.
    const rulesByEvent = new Map<string, AudienceRule[]>();
    const timezoneByEvent = new Map<string, string>();
    const order: string[] = [];
    for (const row of rows) {
      const rules = rulesByEvent.get(row.id);
      if (rules) {
        rules.push(parseAudienceRule(row.rule));
      } else {
        rulesByEvent.set(row.id, [parseAudienceRule(row.rule)]);
        timezoneByEvent.set(row.id, row.timezone);
        order.push(row.id);
      }
    }

    let candidates = order;
    if (query.ministry) {
      const codes = await ministryFilterCodes(this.readDb, query.ministry);
      // `?ministry=` selects an event when **any** of its audiences projects to
      // that ministry, not only the primary one (A-6, AC-14).
      candidates = order
        .filter((id) =>
          rulesByEvent.get(id)!.some((rule) => {
            const projection = legacyProjection(rule);
            return (
              projection.ministryCode !== null && codes.has(projection.ministryCode.toLowerCase())
            );
          }),
        )
        .slice(query.offset, query.offset + query.limit);
    }

    // The edit guard is computed for the whole page in one query, so assembling
    // a list never issues a query per row.
    const guards = await scheduleGuardsFor(
      this.readDb,
      candidates.map((id) => ({ id, timezone: timezoneByEvent.get(id)! })),
    );
    const items = await Promise.all(
      candidates.map((id) =>
        this.getParentOn(this.readDb, id, query.from, query.to, guards.get(id)),
      ),
    );
    return items.filter((item): item is EventParentItem => item !== null);
  }

  /** The parent row for the window; null when the event does not exist. */
  async getParent(
    id: string,
    from: string,
    to: string,
    /** Precomputed by {@link scheduleGuardsFor} for a list; a detail computes its own. */
    guard?: EventScheduleGuardState,
  ): Promise<EventParentItem | null> {
    return this.getParentOn(this.readDb, id, from, to, guard);
  }

  private async getParentOn(
    db: ReadDb,
    id: string,
    from: string,
    to: string,
    guard?: EventScheduleGuardState,
  ): Promise<EventParentItem | null> {
    const loaded = await this.loadParent(db, id, from, to, guard);
    return loaded?.parent ?? null;
  }

  /**
   * The **single event read**: {@link getParent} plus the period's stored prose
   * and its shape measured from the event's own dates. Both are added to the
   * assembled row, so the list keeps paying nothing for them and no query runs
   * twice. Only this route calls it.
   */
  async getParentDetail(
    id: string,
    from: string,
    to: string,
  ): Promise<EventParentDetailItem | null> {
    const loaded = await this.loadParent(this.readDb, id, from, to);
    if (!loaded) return null;
    return {
      ...loaded.parent,
      period: periodDetail(loaded.row, loaded.firstOccurrence, loaded.secondOccurrence),
    };
  }

  /** The parent and the two occurrence dates the period shape measures. */
  private async loadParent(
    db: ReadDb,
    id: string,
    from: string,
    to: string,
    guard?: EventScheduleGuardState,
  ): Promise<{
    parent: EventParentItem;
    row: ParentRow;
    firstOccurrence: string | null;
    secondOccurrence: string | null;
  } | null> {
    const [row] = await db.query<ParentRow>(
      `select ${PARENT_COLUMNS} ${PARENT_FROM} where e.id = $1`,
      [id],
    );
    if (!row) return null;

    const set = await eventAudiences(db, row.id);
    const primary = set[0];
    if (!primary) {
      // The migration refuses to leave an event without a set, so this is a
      // missed writer rather than data the read can repair.
      throw new Error(`Event ${row.id} has no audience set`);
    }
    const rules = audienceRules(set);

    const today = todayIn(row.timezone);
    const range = await this.parentRange(db, row.id);
    const recurrence = await this.parentRecurrence(db, row.id, range.isRecurring);
    const occurrences = await this.parentOccurrences(db, row, rules, from, to, today);
    const schedule = guard ?? (await scheduleGuardFor(db, row));
    const summary = await parentWindowSummary(db, { id: row.id, timezone: row.timezone }, from, to);
    const offeringsByEvent = await eventOfferingsFor(db, [row.id], todayUtc());
    const projection = legacyProjection(primary.rule);
    // The retired pair is a read-only projection of the primary audience (A-7):
    // the ministry label and the presbyter flag are derived from its rule, never
    // read from the columns the dual write still maintains. A multi-audience
    // event therefore reads as its primary, an over-report until the downstream
    // round drops those readers.
    const ministry = projection.ministryCode
      ? await ministryByCode(db, projection.ministryCode)
      : null;
    const rendered = set.map((audience) => ({
      id: audience.id,
      name: audience.name,
      system: audience.system,
      summary: renderAudienceSummary(audience.name, audience.rule),
    }));

    const parent: EventParentItem = {
      id: row.id,
      eventNo: row.event_no,
      name: row.name,
      audienceIds: set.map((audience) => audience.id),
      audiences: rendered,
      audienceId: primary.id,
      audience: rendered[0]!,
      ministry,
      presbyterOnly: projection.presbyterOnly,
      timezone: row.timezone,
      description: row.description,
      venueType: asVenueType(row.venue_type),
      venueName: row.venue_name,
      startDate: range.startDate,
      endDate: range.endDate,
      startTime: row.start_time ?? '',
      endTime: row.end_time,
      eventType: row.event_type === 'non_attended' ? 'non_attended' : 'attended',
      occurrenceSource: (row.occurrence_source ?? null) as OccurrenceSource | null,
      memberDateField: (row.member_date_field ?? null) as MemberDateField | null,
      tracksMembers: row.tracks_members,
      status: asStatus(row.status),
      schedule,
      period: periodProvenance(row),
      recurrence,
      occurrences,
      offerings: offeringsByEvent.get(row.id) ?? [],
      stats: {
        ...emptyOfferingStats(),
        attachedEvents: summary.offerings.attachedCount,
        pledgedMinor: summary.offerings.pledgedMinor,
        paidMinor: summary.offerings.paidMinor,
        pendingMinor: summary.offerings.outstandingMinor,
      },
      summary,
    };

    return {
      parent,
      row,
      firstOccurrence: range.firstOccurrence,
      secondOccurrence: range.secondOccurrence,
    };
  }

  private async parentRange(
    db: ReadDb,
    id: string,
  ): Promise<{
    startDate: string;
    endDate: string | null;
    isRecurring: boolean;
    /** The event's first two stored occurrence dates; the period shape measures them. */
    firstOccurrence: string | null;
    secondOccurrence: string | null;
  }> {
    const [row] = await db.query<{
      period_id: string | null;
      period_cycle: string | null;
      period_frequency: string | null;
      event_type: string;
      start_date: unknown;
      end_date: unknown;
      first_occ: unknown;
      second_occ: unknown;
      last_occ: unknown;
      first_sch: unknown;
      last_sch: unknown;
      unbounded: boolean;
      is_recurring: boolean;
    }>(
      `select e.period_id, e.period_cycle, e.period_frequency, e.event_type,
         e.start_date::text as start_date, e.end_date::text as end_date,
         (select min(o.date) from event_occurrences o where o.event_id = $1) as first_occ,
         (select o.date from event_occurrences o where o.event_id = $1
           order by o.date offset 1 limit 1) as second_occ,
         (select max(o.date) from event_occurrences o where o.event_id = $1) as last_occ,
         (select min(rv.effective_from) from event_recurrence_versions rv where rv.event_id = $1)
           as first_sch,
         (select max(rv.ends_on) from event_recurrence_versions rv where rv.event_id = $1)
           as last_sch,
         coalesce(
           (select bool_or(rv.ends_on is null) from event_recurrence_versions rv where rv.event_id = $1),
           false
         ) as unbounded,
         exists (
           select 1 from event_recurrence_versions rv where rv.event_id = $1
         ) as is_recurring
         from events e
        where e.id = $1`,
      [id],
    );

    if (row?.event_type === 'non_attended') {
      const storedStart = isoOptionalDate(row.start_date);
      return {
        startDate: storedStart ?? todayUtc(),
        endDate: isoOptionalDate(row.end_date),
        isRecurring: row.is_recurring === true,
        firstOccurrence: isoOptionalDate(row.first_occ),
        secondOccurrence: isoOptionalDate(row.second_occ),
      };
    }

    // A one-cycle period event's range is the cycle it claims, not the widest row
    // it holds (owner, 2026-11-30). A `cancelled` row that outlived the cycle it
    // was repaired away from is still the officer's decision, but it is not this
    // event's range: measuring min/max over every row would widen the span across
    // two months and could flip the shape from `week` to `date`. A recurring or
    // rrule event keeps the derived min/max, where the rows are the record.
    // An event holding **no rows at all** keeps making no claim - the cycle is a
    // provenance, and a shape or range with nothing behind it is the guess the
    // 2026-11-27 rule exists to avoid.
    // A stored id no period names is a malformed provenance, not a period: the
    // range falls through to the rows it holds, as if the event had none.
    const periodId = storedPeriodId(row?.period_id);
    if (
      row &&
      periodId !== null &&
      row.period_frequency === null &&
      row.period_cycle &&
      isoOptionalDate(row.first_occ) !== null
    ) {
      const dates = resolveStoredCycle(periodId, row.period_cycle);
      if (dates.length > 0) {
        return {
          startDate: dates[0]!,
          endDate: dates[dates.length - 1]!,
          isRecurring: row.is_recurring === true,
          firstOccurrence: dates[0]!,
          secondOccurrence: dates[1] ?? null,
        };
      }
    }

    const starts = [isoOptionalDate(row?.first_occ), isoOptionalDate(row?.first_sch)]
      .filter((value): value is string => value !== null)
      .sort();
    const startDate = starts[0] ?? todayUtc();
    const firstOccurrence = isoOptionalDate(row?.first_occ);
    const secondOccurrence = isoOptionalDate(row?.second_occ);
    const ends = [isoOptionalDate(row?.last_occ), isoOptionalDate(row?.last_sch)]
      .filter((value): value is string => value !== null)
      .sort();
    return {
      startDate,
      endDate: row?.unbounded ? null : ends.length > 0 ? ends[ends.length - 1]! : null,
      isRecurring: row?.is_recurring === true,
      firstOccurrence,
      secondOccurrence,
    };
  }

  private async parentRecurrence(
    db: ReadDb,
    id: string,
    isRecurring: boolean,
  ): Promise<EventParentItem['recurrence']> {
    if (!isRecurring) return null;
    const schedules = await db.query<{
      effective_from: unknown;
      rrule: string;
      ends_on: unknown;
    }>(
      `select effective_from, rrule, ends_on
         from event_recurrence_versions
        where event_id = $1
        order by effective_from`,
      [id],
    );
    const exceptions = await db.query<{ date: unknown; kind: string; note: string | null }>(
      `select distinct on (date) date, kind, note
         from event_recurrence_exceptions
        where event_id = $1
        order by date, created_at desc, id desc`,
      [id],
    );
    return {
      schedules: schedules.map((schedule) => ({
        effectiveFrom: isoDate(schedule.effective_from),
        rrule: schedule.rrule,
        endsOn: isoOptionalDate(schedule.ends_on),
      })),
      exceptions: exceptions.map((exception) => ({
        date: isoDate(exception.date),
        kind: exception.kind as 'cancelled' | 'extra',
        note: exception.note,
      })),
    };
  }

  private async parentOccurrences(
    db: ReadDb,
    parent: ParentRow,
    rules: readonly AudienceRule[],
    from: string,
    to: string,
    today: string,
  ): Promise<EventOccurrenceItem[]> {
    const rows = await db.query<OccurrenceRow>(
      `select o.id, o.date, o.start_time, o.end_time, o.status, o.note, o.venue_type,
              o.legacy_event_no, o.member_id, mm.member_no,
              coalesce(nullif(btrim(concat_ws(' ', mm.first_name, mm.last_name)), ''), mm.other_names) as member_name,
              o.venue, o.subject,
              coalesce((
                select jsonb_agg(jsonb_build_object(
                         'memberId', s.member_id,
                         'memberNo', sm.member_no,
                         'name', coalesce(nullif(btrim(concat_ws(' ', sm.first_name, sm.last_name)), ''), sm.other_names, sm.member_no),
                         'lifeEventDate', s.life_event_date
                       ) order by sm.member_no)
                  from occurrence_subjects s
                  join members sm on sm.id = s.member_id
                 where s.occurrence_id = o.id
              ), '[]'::jsonb) as subjects,
              (select count(*)::int from attendance a where a.occurrence_id = o.id) as present,
              (select count(*)::int from attendance a
                where a.occurrence_id = o.id and a.source = 'import') as imported_rows,
              (select jsonb_build_object(
                        'asOf', coalesce(g.as_of, g.any_as_of),
                        'ended', coalesce(g.ended, false)
                      )
                 from (
                   select
                     (array_agg(c.as_of order by c.as_of desc, c.recorded_at desc,
                                c.channel asc, c.id desc)
                        filter (where c.is_current))[1] as as_of,
                     max(c.as_of) as any_as_of,
                     bool_or(c.ended) as ended,
                     count(*) as n
                     from (
                       select b.as_of, b.created_at as recorded_at, b.id,
                              0 as channel, true as is_current, b.ended
                         from import_batches b
                        where b.kind = 'attendance' and b.occurrence_id = o.id
                       union all
                       select h.as_of, h.recorded_at, h.id,
                              1 as channel,
                              not exists (
                                select 1 from event_session_headcounts s
                                 where s.supersedes_id = h.id
                              ) as is_current,
                              h.ended
                         from event_session_headcounts h
                        where h.occurrence_id = o.id
                     ) c
                 ) g
                where g.n > 0) as capture
         from event_occurrences o
         left join members mm on mm.id = o.member_id
        where o.event_id = $1
          and o.date between $2::date and $3::date
        order by o.date, o.venue, o.id`,
      [parent.id, from, to],
    );

    // `expected` is the event's audience set composed by intersection and
    // evaluated at each occurrence date; a headcount-only event has no
    // per-member roster and reports zero. The rows arrive ordered by date, so
    // one register read up to the last date serves every session in the window.
    const dates = rows.map((row) => isoDate(row.date));
    const expectedByDate = new Map<string, number>();
    if (parent.event_type !== 'non_attended' && parent.tracks_members && dates.length > 0) {
      const register = await audienceMembers(db, dates[dates.length - 1]!);
      for (const date of new Set(dates)) {
        expectedByDate.set(
          date,
          register.filter((member) => memberMatchesEventAudiences(rules, member, date)).length,
        );
      }
    }

    return rows.map((row) => {
      const date = isoDate(row.date);
      const present = Number(row.present);
      const importedRows = Number(row.imported_rows);
      const capture = parseCapture(row.capture);
      return {
        id: row.id,
        date,
        startTime: row.start_time ?? parent.start_time ?? '',
        endTime: row.end_time ?? parent.end_time,
        status: occurrenceStatus(parent.status, row.status, date, today),
        ...(row.venue_type && VENUE_TYPES.includes(row.venue_type as VenueType)
          ? { venueType: row.venue_type as VenueType }
          : {}),
        venue: row.venue ?? '',
        subject: row.subject ?? null,
        subjects: parseJsonArray(row.subjects) as EventOccurrenceItem['subjects'],
        capture,
        note: row.note,
        present,
        expected: expectedByDate.get(date) ?? 0,
        importedRows,
        source: sessionSource(present, importedRows),
        legacyEventNo: row.legacy_event_no,
        memberId: row.member_id ?? null,
        memberNo: row.member_no ?? null,
        memberName: row.member_name ?? null,
      };
    });
  }

  /**
   * `POST /v1/events`: one draft parent with exactly one of manual occurrences,
   * one first recurrence version, or one named period. The period arm resolves
   * to ordinary occurrences in the same transaction and records its provenance.
   * The response is the parent read; the route quotes the ETag from
   * {@link parentEtag}.
   */
  async createParent(input: CreateEventParentInput, actor: string): Promise<EventParentItem> {
    const period = input.period ?? null;
    const eventType: EventType = input.eventType ?? 'attended';
    const occurrenceSource: OccurrenceSource | null =
      eventType === 'non_attended' ? (input.occurrenceSource ?? null) : null;
    const memberDateField: MemberDateField | null =
      occurrenceSource === 'member_date' ? (input.memberDateField ?? null) : null;
    const armCount = [input.occurrences, input.recurrence, period].filter(Boolean).length;
    if (eventType === 'attended') {
      if (armCount === 0) {
        throw new ValidationError('occurrences: an event needs occurrences or a recurrence');
      }
      if (armCount > 1) {
        throw new ValidationError(
          'period: supply exactly one of occurrences, a recurrence or a period',
        );
      }
    } else if (occurrenceSource === 'member_date') {
      if (armCount > 0) {
        throw new ValidationError(
          'occurrences: a member-date event generates its occurrences from member dates',
        );
      }
    } else if (armCount > 1) {
      throw new ValidationError(
        'period: supply exactly one of occurrences, a recurrence or a period',
      );
    }

    const name = input.name.trim();
    if (!name) throw new ValidationError('name: name is required');
    const timezone = input.timezone ?? 'UTC';
    todayIn(timezone);

    const startDate =
      eventType === 'non_attended' ? assertDate(input.startDate ?? '', 'startDate') : null;
    const endDate =
      eventType === 'non_attended' && input.endDate ? assertDate(input.endDate, 'endDate') : null;
    if (startDate !== null && endDate !== null && endDate < startDate) {
      throw new ValidationError('endDate must not be before startDate');
    }

    const requestedAudienceIds = input.audienceIds ?? (input.audienceId ? [input.audienceId] : []);
    const audiences = requestedAudienceIds.length
      ? await Promise.all(
          requestedAudienceIds.map((audienceId) => assertAudienceUsable(this.db, audienceId)),
        )
      : [await assertAudienceUsable(this.db, await audienceIdFor(this.db, false))];
    const primary = audiences[0]!;
    const audienceIds = audiences.map((audience) => audience.id);
    const projection = legacyProjection(primary.rule);
    const ministryId = projection.ministryCode
      ? await ministryIdFor(this.db, projection.ministryCode)
      : null;

    const schedules = (input.recurrence?.schedules ?? []).map(normalizeSchedule);
    const occurrences = input.occurrences ?? [];
    const resolvedPeriod = period ? resolvePeriodWrite(period) : null;
    if (
      eventType === 'attended' &&
      occurrences.length === 0 &&
      schedules.length === 0 &&
      !resolvedPeriod
    ) {
      throw new ValidationError('occurrences: an event needs occurrences or a recurrence');
    }
    assertOccurrenceKeys(occurrences);
    if (resolvedPeriod && resolvedPeriod.dates.length === 0) {
      throw new ValidationError('period: the period resolves to no dates in the window');
    }

    const year = schedules.length
      ? Number(
          schedules
            .map((schedule) => schedule.effectiveFrom)
            .sort()[0]!
            .slice(0, 4),
        )
      : resolvedPeriod
        ? Number(resolvedPeriod.dates[0]!.slice(0, 4))
        : startDate
          ? Number(startDate.slice(0, 4))
          : currentUtcYear();

    const id = await this.db.transaction(async (tx) => {
      // The event number is minted here; the wire never supplies one.
      const eventNo = await mintParentEventNo(tx, year);
      if (schedules.length) await assertRecurringNameFree(tx, name, audienceIds, null);

      if (occurrenceSource === 'member_date' && memberDateField) {
        const [existing] = await tx.query<{ id: string }>(
          `select id from events
            where event_type = 'non_attended'
              and occurrence_source = 'member_date'
              and member_date_field = $1
              and status <> 'archived'
            limit 1`,
          [memberDateField],
        );
        if (existing) {
          throw new ConflictError(
            memberDateField === 'dob'
              ? 'a birthday event already exists; edit or archive it first'
              : memberDateField === 'wedding_on'
                ? 'a wedding anniversary event already exists; edit or archive it first'
                : 'a membership anniversary event already exists; edit or archive it first',
            'member_date_event_exists',
          );
        }
      }

      let created: { id: string } | undefined;
      try {
        [created] = await tx.query<{ id: string }>(
          `insert into events (
             event_no, name, audience_id, ministry_id, presbyter_only, timezone, description,
             venue_type, venue_name, start_time, end_time, tracks_members, status,
             period_id, period_cycle, period_name, period_definition, period_frequency, period_days,
             event_type, occurrence_source, member_date_field, start_date, end_date
           ) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'draft',$13,$14,$15,$16,$17,$18,$19,$20,$21,$22,$23)
           returning id`,
          [
            eventNo,
            name,
            primary.id,
            ministryId,
            projection.presbyterOnly,
            timezone,
            input.description ?? null,
            input.venueType ?? 'auditorium',
            input.venueName ?? null,
            input.startTime ?? null,
            input.endTime ?? null,
            eventType === 'attended' ? input.tracksMembers : false,
            resolvedPeriod?.provenance.id ?? null,
            resolvedPeriod?.provenance.cycle ?? null,
            resolvedPeriod?.provenance.name ?? null,
            resolvedPeriod?.definition ?? null,
            resolvedPeriod?.provenance.frequency ?? null,
            // The whole period is stored as NULL, never an empty array: the
            // cardinality check refuses `{}` and the read renders it empty.
            resolvedPeriod && resolvedPeriod.provenance.days.length > 0
              ? resolvedPeriod.provenance.days
              : null,
            eventType,
            occurrenceSource,
            memberDateField,
            startDate,
            endDate,
          ],
        );
      } catch (error) {
        if (
          sqlState(error) === '23505' &&
          sqlConstraint(error) === 'events_live_member_date_field'
        ) {
          throw new ConflictError(
            occurrenceSource === 'member_date' && memberDateField === 'dob'
              ? 'a birthday event already exists; edit or archive it first'
              : occurrenceSource === 'member_date' && memberDateField === 'wedding_on'
                ? 'a wedding anniversary event already exists; edit or archive it first'
                : 'a membership anniversary event already exists; edit or archive it first',
            'member_date_event_exists',
          );
        }
        if (sqlState(error) === '23505') {
          throw new ConflictError(`eventNo: ${eventNo} is already in use`);
        }
        throw error;
      }

      const eventId = created!.id;
      // The set is written in the same transaction as the row, so
      // `event_audiences` is the only authority from the first read (A-2a).
      await replaceEventAudiences(tx, eventId, audienceIds);
      for (const schedule of schedules) {
        try {
          await tx.query(
            `insert into event_recurrence_versions (
               event_id, effective_from, rrule, ends_on, created_by
             ) values ($1,$2,$3,$4,$5)`,
            [eventId, schedule.effectiveFrom, schedule.rrule, schedule.endsOn, actor],
          );
        } catch (error) {
          if (sqlState(error) === '23505') {
            throw new ConflictError(
              `effectiveFrom: a schedule already starts on ${schedule.effectiveFrom}`,
            );
          }
          throw error;
        }
      }
      for (const exception of input.recurrence?.exceptions ?? []) {
        await tx.query(
          `insert into event_recurrence_exceptions (event_id, date, kind, note, created_by)
           values ($1,$2,$3,$4,$5)`,
          [
            eventId,
            assertDate(exception.date, 'date'),
            exception.kind,
            exception.note ?? null,
            actor,
          ],
        );
      }

      const defaultStartTime = input.startTime ?? (eventType === 'non_attended' ? null : '00:00');
      if (resolvedPeriod) {
        // A period's dates are materialised as resolved, never clamped to the
        // 90-day preview window; each is an ordinary occurrence with the
        // parent's times, so nothing re-resolves and `generate` never touches it.
        for (const date of resolvedPeriod.dates) {
          await tx.query(
            `insert into event_occurrences (
               event_id, date, start_time, end_time, status
             ) values ($1,$2,$3,$4,'scheduled')
             on conflict (event_id, date, venue) where member_id is null do nothing`,
            [eventId, date, defaultStartTime, input.endTime ?? null],
          );
        }
      } else if (occurrences.length > 0) {
        for (const occurrence of occurrences) {
          const venue = occurrenceVenue(occurrence);
          const subject = occurrenceSubjectText(occurrence);
          const ceremonyDate = assertDate(occurrence.date, 'occurrences.date');
          let inserted: { id: string } | undefined;
          try {
            [inserted] = await tx.query<{ id: string }>(
              `insert into event_occurrences (
                 event_id, date, start_time, end_time, status, venue, subject
               ) values ($1,$2,$3,$4,'scheduled',$5,$6)
               returning id`,
              [
                eventId,
                ceremonyDate,
                occurrence.startTime ?? defaultStartTime,
                occurrence.endTime === undefined ? (input.endTime ?? null) : occurrence.endTime,
                venue,
                subject,
              ],
            );
          } catch (error) {
            if (sqlState(error) === '23505') {
              throw new ConflictError(
                `occurrences: the occurrence on ${ceremonyDate} at venue "${venue}" already exists`,
                'occurrence_exists',
              );
            }
            throw error;
          }
          await writeOccurrenceSubjects(tx, {
            eventId,
            eventName: name,
            occurrenceId: inserted!.id,
            ceremonyDate,
            venue,
            subject,
            links: linkMemberNos(occurrence),
            lifeEventDate: occurrence.lifeEventDate,
            explicitKind: occurrence.lifeEventKind,
            actor,
          });
        }
      } else if (schedules.length > 0) {
        const window = firstWindow(schedules);
        const dates = await resolveSeriesOccurrences(tx, eventId, window.from, window.to);
        for (const date of dates) {
          await tx.query(
            `insert into event_occurrences (
               event_id, date, start_time, end_time, status
             ) values ($1,$2,$3,$4,'scheduled')
             on conflict (event_id, date, venue) where member_id is null do nothing`,
            [eventId, date, defaultStartTime, input.endTime ?? null],
          );
        }
      }

      return eventId;
    });

    const window = await this.parentWindow(this.db, id);
    return (await this.getParentOn(this.db, id, window.from, window.to))!;
  }

  /**
   * `POST /v1/events/preview`: the dates a create would store and the audience
   * counts the form shows, with **nothing written**. A recurrence resolves
   * through the same calendar resolver the create uses, over the same 90-day
   * first window; a period resolves through {@link resolvePeriodWrite}, the
   * same path the create takes, so preview and create cannot diverge.
   * `expected` is the intersection count from the composition function, never
   * the primary audience and never a sum.
   */
  async preview(input: EventPreviewInput): Promise<EventPreview> {
    const requestedAudienceIds = input.audienceIds ?? (input.audienceId ? [input.audienceId] : []);
    const audiences = requestedAudienceIds.length
      ? await Promise.all(
          requestedAudienceIds.map((audienceId) => assertAudienceUsable(this.readDb, audienceId)),
        )
      : [await assertAudienceUsable(this.readDb, await audienceIdFor(this.readDb, false))];

    let dates: string[];
    // Each audience's own count is a label at the first resolved date. With no
    // resolved date at all, the window's start is the only date the form knows.
    let countDate: string;
    if (input.period) {
      dates = resolvePeriodWrite(input.period).dates;
      countDate = dates[0] ?? todayUtc();
    } else {
      const recurrence = input.recurrence!;
      const schedules = recurrence.schedules.map(normalizeSchedule);
      const window = firstWindow(schedules);
      dates = resolveCalendarOccurrences(
        {
          schedules,
          exceptions: recurrence.exceptions.map((exception) => ({
            date: assertDate(exception.date, 'date'),
            kind: exception.kind,
          })),
          importedDates: [],
        },
        window.from,
        window.to,
      );
      countDate = dates[0] ?? window.from;
    }

    const rules = audiences.map((audience) => audience.rule);
    const register = await audienceMembers(this.readDb, dates[dates.length - 1] ?? countDate);

    return {
      occurrences: dates.map((date) => ({
        date,
        expected: register.filter((member) => memberMatchesEventAudiences(rules, member, date))
          .length,
      })),
      audienceCounts: audiences.map((audience) => ({
        id: audience.id,
        count: register.filter((member) => memberMatchesAudience(audience.rule, member, countDate))
          .length,
      })),
    };
  }

  /**
   * `PATCH /v1/events/{eventId}`: the parent fields only. Status moves forward
   * from `draft` to `active`; `archived` is the archive route's job, and an
   * archived parent is read-only.
   *
   * Activating **publishes** and may open the plan (FR-98): inside this
   * transaction and after the status write, an event with no plan row opens plan
   * revision 1 in force and materialises it. A match failure, an event with no
   * future occurrence and a missing acknowledgement all throw, so the status
   * write rolls back and the event stays `draft`.
   */
  async updateParent(
    id: string,
    input: UpdateEventParentInput,
    expectedEtag: string | null,
    actor: string,
  ): Promise<EventParentWriteResult> {
    const current = await this.loadParentCore(id);
    if (!current) throw new NotFoundError(`Event ${id} was not found`);
    if (current.status === 'archived') {
      throw new ConflictError('An archived event is read-only');
    }
    if (input.status === 'archived') {
      throw new ConflictError('status: use the archive route to archive an event', 'status');
    }
    if (expectedEtag && expectedEtag !== parentEtagFor(current)) {
      throw new ConflictError('The event has changed since it was read; refetch it and retry');
    }

    if (input.timezone !== undefined) todayIn(input.timezone);
    const timezone = input.timezone ?? current.timezone;
    const currentAudienceIds = parseTextArray(current.audience_ids);
    const requestedAudienceIds =
      input.audienceIds ?? (input.audienceId ? [input.audienceId] : undefined);
    const nextAudienceIds = requestedAudienceIds ?? currentAudienceIds;
    const audiences = await Promise.all(
      nextAudienceIds.map((audienceId) =>
        assertAudienceUsable(
          this.db,
          audienceId,
          currentAudienceIds.includes(audienceId) ? audienceId : undefined,
        ),
      ),
    );
    const primary = audiences[0];
    if (!primary) {
      throw new ValidationError('audienceIds: an event needs at least one audience');
    }
    const audienceIds = audiences.map((audience) => audience.id);
    const projection = legacyProjection(primary.rule);
    const ministryId = projection.ministryCode
      ? await ministryIdFor(this.db, projection.ministryCode)
      : null;

    const name = input.name !== undefined ? input.name.trim() : current.name;
    if (!name) throw new ValidationError('name: name is required');

    const nextStatus = input.status ?? asStatus(current.status);
    if (
      input.status &&
      input.status !== current.status &&
      STATUS_RANK[input.status] < STATUS_RANK[asStatus(current.status)]
    ) {
      throw new ConflictError(
        `The event cannot move from ${current.status} back to ${input.status}`,
      );
    }

    if (
      nextStatus !== 'archived' &&
      (input.name !== undefined ||
        input.audienceIds !== undefined ||
        input.audienceId !== undefined) &&
      (await hasRecurrence(this.db, id))
    ) {
      await assertRecurringNameFree(this.db, name, audienceIds, id);
    }

    let openedPlan: NotificationOpenedPlan | null = null;
    const activating = nextStatus === 'active' && asStatus(current.status) === 'draft';
    await this.db.transaction(async (tx) => {
      await tx.query(
        `update events
            set name = $2,
                audience_id = $3,
                ministry_id = $4,
                presbyter_only = $5,
                timezone = $6,
                description = $7,
                venue_type = $8,
                venue_name = $9,
                start_time = $10,
                end_time = $11,
                tracks_members = $12,
                status = $13,
                archived_at = case when $13 = 'archived' then now() else archived_at end,
                updated_at = now()
          where id = $1`,
        [
          id,
          name,
          primary.id,
          ministryId,
          projection.presbyterOnly,
          timezone,
          input.description !== undefined ? input.description : current.description,
          input.venueType ?? asVenueType(current.venue_type),
          input.venueName !== undefined ? input.venueName : current.venue_name,
          input.startTime ?? current.start_time,
          input.endTime !== undefined ? input.endTime : current.end_time,
          input.tracksMembers ?? current.tracks_members,
          nextStatus,
        ],
      );
      // `PATCH` replaces the whole set, in the same transaction as the row and
      // the `audience_id` shim that mirrors its primary (A-2a).
      await replaceEventAudiences(tx, id, audienceIds);
      if (activating) {
        // A member-date event has no authored occurrences; materialise the
        // current 90-day horizon before its publish plan opens.
        const today = todayUtc();
        const horizon = new Date(`${today}T00:00:00Z`);
        horizon.setUTCDate(horizon.getUTCDate() + 89);
        await generateMemberDateOccurrencesForEvent(
          tx,
          id,
          today,
          horizon.toISOString().slice(0, 10),
          actor,
        );
      }
      // FR-98: the publish opens the plan after the status write, inside this
      // transaction. A refusal throws here, so the activation rolls back whole.
      if (activating && this.plans) {
        openedPlan = await this.plans.openOnPublish(tx, id, actor, {
          templateId: input.templateId,
          acknowledgement: input.acknowledgement,
        });
      }
    });

    const window = await this.parentWindow(this.db, id);
    return { parent: (await this.getParentOn(this.db, id, window.from, window.to))!, openedPlan };
  }

  /**
   * `PUT /v1/events/{eventId}/schedule`: the edit form's save, under the guard.
   * The body takes exactly one arm and the arm must match the event's type,
   * which is fixed at create: `recurrence` for an rrule event, `period` with a
   * frequency for a monthly period event, or `period` with a cycle month for a
   * one-cycle event's re-resolve. In one transaction the write replaces the rule
   * that is in force - the version row for an rrule event, the stored fields for
   * a monthly period, the cycle and its resolved dates for a one-cycle event -
   * deletes only future `scheduled` occurrences, and resolves the new rule over
   * the window the calendar already held, never extending a rule's horizon (a
   * one-cycle repair's window follows the dates it moved to). A future
   * `cancelled` row survives, and `extra`/`cancelled` exceptions re-apply on
   * regeneration. `generated` is false when the new rule produces no future
   * date: the rule is still saved, so the form can say so.
   */
  async writeSchedule(
    id: string,
    input: EventScheduleWrite,
    actor: string,
  ): Promise<EventScheduleWriteResult> {
    const recurrenceInput = 'recurrence' in input ? input.recurrence : null;
    const periodInput = 'period' in input ? input.period : null;
    // The period arm has two shapes: the monthly rule and the one-cycle repair,
    // which moves the cycle and the dates it resolves and stores nothing else.
    const cycleInput = periodInput && 'cycleMonth' in periodInput ? periodInput.cycleMonth : null;

    const written = await this.db.transaction(async (tx) => {
      const [event] = await tx.query<{
        id: string;
        timezone: string;
        status: string;
        start_time: string | null;
        end_time: string | null;
        period_id: string | null;
        period_frequency: string | null;
      }>(
        `select id, timezone, status, start_time, end_time,
                period_id, period_frequency
           from events
          where id = $1`,
        [id],
      );
      if (!event) throw new NotFoundError(`Event ${id} was not found`);
      if (event.status === 'archived') {
        throw new ConflictError('An archived event is read-only');
      }

      // The type is fixed at create, so the arm that does not match it is a
      // request error named by field, checked before the guard: a client that
      // sends the wrong arm is told which arm the event takes.
      if (recurrenceInput) {
        if (!(await hasRecurrence(tx, id))) {
          throw new ValidationError(
            'recurrence: this event has no schedule version; only a recurring event’s rule can be rewritten',
          );
        }
      } else if (cycleInput !== null) {
        // The re-resolve arm moves a one-cycle event's dates. A monthly event
        // has a stored rule and no cycle claim, so `cycleMonth` there would be a
        // silent edit of a field the model does not give it.
        if (storedPeriodId(event.period_id) === null || event.period_frequency) {
          throw new ValidationError(
            'period.cycleMonth: only a one-cycle period event’s dates can be re-resolved',
          );
        }
      } else if (!event.period_frequency) {
        throw new ValidationError(
          'period: this event has no stored period rule; only a recurring period event’s rule can be rewritten',
        );
      }

      const today = todayIn(event.timezone);

      // "Future" is literal for the **month**, not only for the rows: a cycle
      // month whose dates have already begun cannot be repaired into, because the
      // write would delete the event's future rows and store nothing (a wholly
      // past month) or a truncated week (a straddling one) - the event would be
      // emptied or misrepresented with no way back (owner, 2026-11-30, grill Q5).
      // A period id the catalogue does not name is no period, so a repair cannot
      // resolve one; the arm check above already refused that case.
      const repairPeriod = cycleInput !== null ? storedPeriodId(event.period_id) : null;
      const cycleDates =
        cycleInput !== null && repairPeriod !== null
          ? resolvePeriod(repairPeriod, cycleInput)
          : null;
      // The create refuses a period that resolves to no dates (`period: the period
      // resolves to no dates in the window`); the repair makes the same refusal,
      // or a quarterly rule given a month outside its quarter would delete the
      // event's future rows and store a cycle that resolves nothing.
      if (cycleInput !== null && cycleDates !== null && cycleDates.length === 0) {
        throw new ValidationError(
          `period.cycleMonth: ${cycleInput} resolves to no dates for this period.`,
        );
      }
      if (cycleInput !== null && cycleDates && cycleDates.some((date) => date <= today)) {
        throw new ValidationError(
          `period.cycleMonth: ${cycleInput} resolves to ${cycleRangeLabel(cycleDates)}, which has already passed.`,
        );
      }

      // The read and the write call the same function, so the form can never
      // offer an edit this write refuses (owner, 2026-11-25).
      const guard = await scheduleGuardFor(tx, event);
      if (guard.locked) throw new RecurrenceLockedError(guard.reasons);

      // The window the calendar already holds, read before the write deletes a
      // row. A rewrite replaces this window's future rows and never extends it.
      const window = await this.parentWindow(tx, id);

      let days: PeriodDay[] = [];

      if (recurrenceInput) {
        // The version in force is the newest starting on or before the event's
        // today. When every version starts later, the newest one still owns the
        // window the form is editing, so it is the one replaced.
        const [inForce] = await tx.query<{ id: string; effective_from: unknown }>(
          `select id, effective_from
             from event_recurrence_versions
            where event_id = $1
            order by (effective_from <= $2::date) desc, effective_from desc
            limit 1`,
          [id, today],
        );
        if (!inForce) {
          throw new ConflictError('recurrence: the event has no schedule version to replace');
        }
        const effectiveFrom = isoDate(inForce.effective_from);
        const endsOn = recurrenceInput.endsOn ? assertDate(recurrenceInput.endsOn, 'endsOn') : null;
        if (endsOn && endsOn < effectiveFrom) {
          throw new ValidationError('endsOn must not be before effectiveFrom');
        }
        // The same start replaces the row the calendar already holds, so the
        // `(event_id, effective_from)` unique index is satisfied because the old
        // row is gone in this transaction, not shadowed by a duplicate.
        await tx.query('delete from event_recurrence_versions where id = $1', [inForce.id]);
        await tx.query(
          `insert into event_recurrence_versions (
             event_id, effective_from, rrule, ends_on, created_by
           ) values ($1,$2,$3,$4,$5)`,
          [id, effectiveFrom, validateRrule(recurrenceInput.rrule), endsOn, actor],
        );
      } else if (cycleInput !== null) {
        // The re-resolve arm: only the cycle claim and the dates it resolves
        // change. `period_id`, `period_name`, `period_definition`,
        // `period_frequency` and `period_days` stay as the create wrote them - the
        // event's identity does not move, and a day is not a field a one-cycle
        // event can store (`events_period_days_frequency_check`).
        await tx.query(
          `update events
              set period_cycle = $2, updated_at = now()
            where id = $1`,
          [id, cycleInput],
        );
      } else {
        const periodId = event.period_id as EventPeriodId | null;
        if (!periodId) {
          throw new ConflictError('period: the event has no period to rewrite');
        }
        if (!periodInput || !('frequency' in periodInput)) {
          throw new ConflictError('period: the event has no period rule to rewrite');
        }
        const named = periodById(periodId);
        const frequency = periodInput.frequency;
        days = periodInput.days ?? [];
        if (days.length > 0 && named.rule.kind === 'date') {
          throw new ValidationError(
            `period.days: ${named.name} resolves to a single date and takes no day`,
          );
        }
        // A period rule lives on the event, not in a version row, so it is
        // replaced in place - permitted because the guard is open. The whole
        // period is stored as NULL: the cardinality check refuses `{}`.
        await tx.query(
          `update events
              set period_frequency = $2, period_days = $3, updated_at = now()
            where id = $1`,
          [id, frequency, days.length > 0 ? days : null],
        );
      }

      const resolved =
        recurrenceInput !== null
          ? await resolveSeriesOccurrences(tx, id, window.from, window.to)
          : cycleDates !== null
            ? cycleDates
            : generateMonthlyPeriodInWindow(event.period_id as EventPeriodId, {
                days,
                from: window.from,
                to: window.to,
              });
      // A date on or before the event's today is never produced: the cycle
      // refusal above already rejects a month that is not wholly future, and an
      // open guard means no such occurrence exists; the filter is defence, not
      // the rule (owner, 2026-11-30).
      const generated = resolved.filter((date) => date > today);

      // Only future `scheduled` rows are replaced. A future `cancelled` row is
      // the officer's decision and outlives the rule that produced it.
      await tx.query(
        `delete from event_occurrences
          where event_id = $1 and date > $2::date and status = 'scheduled'`,
        [id, today],
      );
      for (const date of generated) {
        await tx.query(
          `insert into event_occurrences (event_id, date, start_time, end_time, status)
           values ($1,$2,$3,$4,'scheduled')
           on conflict (event_id, date, venue) where member_id is null do nothing`,
          [id, date, event.start_time ?? '00:00', event.end_time],
        );
      }

      return {
        // A one-cycle repair moves the event's whole range, so its window is the
        // one the new dates define; a rule rewrite keeps the window the calendar
        // already held and never extends it.
        window: cycleInput !== null ? await this.parentWindow(tx, id) : window,
        generated: generated.length > 0,
      };
    });

    // The answer is read through the parent read, so it is the state after the
    // write and never an echo of the request. A one-cycle repair answers the
    // cycle it was re-resolved to and carries neither frequency nor days; a
    // recurring period answers the rule in force.
    const parent = await this.getParentOn(this.db, id, written.window.from, written.window.to);
    if (!parent) throw new NotFoundError(`Event ${id} was not found`);
    const period =
      periodInput && parent.period
        ? cycleInput !== null
          ? parent.period.cycle !== null
            ? {
                id: parent.period.id,
                name: parent.period.name,
                cycle: parent.period.cycle,
              }
            : null
          : parent.period.frequency
            ? {
                id: parent.period.id,
                name: parent.period.name,
                frequency: parent.period.frequency,
                // `days` only when the rule names days: a whole period carries
                // neither frequency nor days in its after-write provenance.
                ...(parent.period.days.length > 0 ? { days: parent.period.days } : {}),
              }
            : null
        : null;
    return {
      recurrence: recurrenceInput ? parent.recurrence : null,
      period,
      occurrences: parent.occurrences,
      generated: written.generated,
    };
  }

  /** `POST /v1/events/{eventId}/archive`: history stays readable; a second archive is a conflict. */
  async archiveParent(id: string): Promise<EventParentItem> {
    const current = await this.loadParentCore(id);
    if (!current) throw new NotFoundError(`Event ${id} was not found`);
    if (current.status === 'archived') {
      throw new ConflictError(`Event ${id} is already archived`);
    }
    await this.db.transaction(async (tx) => {
      await tx.query(
        `update events set status = 'archived', archived_at = now(), updated_at = now()
          where id = $1`,
        [id],
      );
      await cancelPendingRemindersForEvent(tx, id, 'event_archived', 'system', 'admin');
      // Archive cancels future plan instances and member-added reminders too.
      await tx.query(
        `update notification_slot_instances i
            set status = 'cancelled', finished_at = now(),
                cancellation_code = coalesce(i.cancellation_code, 'plan_cancelled'),
                cancellation_reason = coalesce(i.cancellation_reason, 'event_archived'),
                cancelled_at = coalesce(i.cancelled_at, now()),
                cancelled_by = coalesce(i.cancelled_by, 'system')
           from notification_plans p
          where p.id = i.plan_id and p.event_id = $1
            and i.status = 'scheduled' and i.change_notice_id is null`,
        [id],
      );
      await cancelPendingMemberEventRemindersForEvent(tx, id, 'event_archived', 'system', 'admin');
    });
    const window = await this.parentWindow(this.db, id);
    return (await this.getParentOn(this.db, id, window.from, window.to))!;
  }

  /**
   * The periodic open-ended audit list: non-attended, open-ended (`endDate`
   * null), `series`/`manual` events only - member-date events are excluded and
   * no automatic expiry runs.
   */
  async listOpenEnded(now: Date = new Date()): Promise<
    Array<{
      id: string;
      eventNo: string | null;
      name: string;
      occurrenceSource: 'series' | 'manual';
      createdDate: string;
      ageDays: number;
      nextOccurrence: string | null;
      liveOfferingCount: number;
      pendingPledgeCount: number;
    }>
  > {
    const today = now.toISOString().slice(0, 10);
    const rows = await this.readDb.query<{
      id: string;
      event_no: string | null;
      name: string;
      occurrence_source: 'series' | 'manual';
      created_date: string;
      age_days: number | string;
      next_occurrence: string | null;
      live_offering_count: number | string;
      pending_pledge_count: number | string;
    }>(
      `select e.id, e.event_no, e.name, e.occurrence_source,
              (e.created_at at time zone 'UTC')::date::text as created_date,
              (($1::date - (e.created_at at time zone 'UTC')::date))::int as age_days,
              (select min(o.date)::text from event_occurrences o
                where o.event_id = e.id and o.status <> 'cancelled' and o.date >= $1::date)
                as next_occurrence,
              (select count(*)::int from event_offerings f
                where f.event_id = e.id and f.detached_on is null) as live_offering_count,
              (select count(*)::int from pledges p
                where p.event_id = e.id and p.status = 'pending') as pending_pledge_count
         from events e
        where e.event_type = 'non_attended'
          and e.occurrence_source in ('series', 'manual')
          and e.end_date is null
          and e.status <> 'archived'
        order by e.created_at, e.id`,
      [today],
    );
    return rows.map((row) => ({
      id: row.id,
      eventNo: row.event_no,
      name: row.name,
      occurrenceSource: row.occurrence_source,
      createdDate: row.created_date,
      ageDays: Number(row.age_days),
      nextOccurrence: row.next_occurrence,
      liveOfferingCount: Number(row.live_offering_count),
      pendingPledgeCount: Number(row.pending_pledge_count),
    }));
  }

  /** The parent's current validator, or null when it does not exist. */
  async parentEtag(id: string): Promise<string | null> {
    const row = await this.loadParentCore(id);
    return row ? parentEtagFor(row) : null;
  }

  /**
   * `POST /v1/events/{eventId}/occurrences`: add one dated manual occurrence to
   * an existing event (standing life-event ceremonies). The occurrence is keyed
   * by (date, venue); linked members write profile-history entries in the same
   * transaction.
   */
  async addOccurrence(
    id: string,
    input: OccurrenceCeremonyInput & { startTime?: string; endTime?: string | null },
    actor: string,
  ): Promise<EventOccurrenceItem> {
    const ceremonyDate = assertDate(input.date, 'date');
    const venue = occurrenceVenue(input);
    const subject = occurrenceSubjectText(input);
    const links = linkMemberNos(input);
    if (links.length > 2) {
      throw new ValidationError('subjectMemberNos: at most two linked members are accepted');
    }
    await this.db.transaction(async (tx) => {
      const [event] = await tx.query<{
        id: string;
        name: string;
        status: string;
        start_time: string | null;
        end_time: string | null;
      }>(`select id, name, status, start_time, end_time from events where id = $1`, [id]);
      if (!event) throw new NotFoundError(`Event ${id} was not found`);
      if (event.status === 'archived') {
        throw new ConflictError('An archived event is read-only');
      }
      let inserted: { id: string } | undefined;
      try {
        [inserted] = await tx.query<{ id: string }>(
          `insert into event_occurrences (
             event_id, date, start_time, end_time, status, venue, subject
           ) values ($1,$2,$3,$4,'scheduled',$5,$6) returning id`,
          [
            id,
            ceremonyDate,
            input.startTime ?? event.start_time,
            input.endTime === undefined ? event.end_time : input.endTime,
            venue,
            subject,
          ],
        );
      } catch (error) {
        if (sqlState(error) === '23505') {
          throw new ConflictError(
            `The occurrence on ${ceremonyDate} at venue "${venue}" already exists`,
            'occurrence_exists',
          );
        }
        throw error;
      }
      await writeOccurrenceSubjects(tx, {
        eventId: id,
        eventName: event.name,
        occurrenceId: inserted!.id,
        ceremonyDate,
        venue,
        subject,
        links,
        lifeEventDate: input.lifeEventDate,
        explicitKind: input.lifeEventKind,
        actor,
      });
    });
    const parent = await this.getParentOn(this.db, id, ceremonyDate, ceremonyDate);
    const created = parent?.occurrences.find(
      (occurrence) => occurrence.date === ceremonyDate && occurrence.venue === venue,
    );
    if (!created) throw new NotFoundError(`Event ${id} has no occurrence on ${ceremonyDate}`);
    return created;
  }

  /** Cancel one occurrence by its id (date + venue key is unambiguous even same-day). */
  async cancelOccurrenceById(
    id: string,
    occurrenceId: string,
    note: string,
    actor: string,
  ): Promise<EventOccurrenceItem> {
    const reason = note.trim();
    if (!reason) {
      throw new ValidationError('note: a cancellation reason is required', 'reason_required');
    }
    const cancelled = await this.db.transaction(async (tx) => {
      const [event] = await tx.query<{ status: string }>(
        'select status from events where id = $1',
        [id],
      );
      if (!event) throw new NotFoundError(`Event ${id} was not found`);
      if (event.status === 'archived') throw new ConflictError('An archived event is read-only');
      if (event.status === 'draft') {
        throw new ConflictError(
          'event_draft: a draft event is not published; activate it before cancelling an occurrence',
          'event_draft',
        );
      }
      const [occurrence] = await tx.query<{
        id: string;
        date: unknown;
        status: string;
        note: string | null;
      }>('select id, date, status, note from event_occurrences where id = $1 and event_id = $2', [
        occurrenceId,
        id,
      ]);
      if (!occurrence) throw new NotFoundError(`Event ${id} has no occurrence ${occurrenceId}`);
      const sessionDate = isoDate(occurrence.date);
      if (occurrence.status === 'cancelled') {
        if ((occurrence.note ?? '').trim() === reason) {
          const parent = await this.getParentOn(this.db, id, sessionDate, sessionDate);
          return parent?.occurrences.find((entry) => entry.id === occurrenceId) ?? null;
        }
        throw new ConflictError(
          `The occurrence on ${sessionDate} is already cancelled with a different reason`,
          'cancellation_conflict',
        );
      }
      await tx.query(
        `update event_occurrences set status = 'cancelled', note = $3, updated_at = now()
          where id = $1 and event_id = $2`,
        [occurrence.id, id, reason],
      );
      await sweepOccurrenceCancelled(tx, {
        eventId: id,
        date: sessionDate,
        occurrenceId: occurrence.id,
        note: reason,
        actor,
      });
      const [remaining] = await tx.query<{ count: number | string }>(
        `select count(*) as count from event_occurrences
          where event_id = $1 and status <> 'cancelled'`,
        [id],
      );
      if (Number(remaining?.count ?? 0) === 0) {
        await cancelPendingRemindersForEvent(tx, id, 'event_cancelled', actor, 'admin');
        await cancelPendingMemberEventRemindersForEvent(tx, id, 'event_cancelled', actor, 'admin');
      }
      return null;
    });
    if (cancelled) return cancelled;
    const parent = await this.getParentOn(this.db, id, todayUtc(), '2999-12-31');
    const found = parent?.occurrences.find((entry) => entry.id === occurrenceId);
    if (!found) {
      // The window may not cover far-future or historical occurrence dates.
      const [row] = await this.db.query<{ date: unknown }>(
        'select date from event_occurrences where id = $1 and event_id = $2',
        [occurrenceId, id],
      );
      if (!row) throw new NotFoundError(`Event ${id} has no occurrence ${occurrenceId}`);
      const date = isoDate(row.date);
      const scoped = await this.getParentOn(this.db, id, date, date);
      const match = scoped?.occurrences.find((entry) => entry.id === occurrenceId);
      if (!match) throw new NotFoundError(`Event ${id} has no occurrence ${occurrenceId}`);
      return match;
    }
    return found;
  }

  /**
   * `POST /v1/events/{eventId}/occurrences/{date}/cancel`: the reason becomes
   * the occurrence's note, and the occurrence write and the notification sweep
   * commit together (FR-4a, notifications FR-96). A repeat with the same trimmed
   * note is a `200` that sweeps nothing; a different note is a `409` that never
   * rewrites the frozen reason.
   */
  async cancelOccurrence(
    id: string,
    date: string,
    note: string,
    actor: string,
    venue?: string | null,
  ): Promise<EventOccurrenceItem> {
    const sessionDate = assertDate(date, 'date');
    const reason = note.trim();
    if (!reason) {
      throw new ValidationError('note: a cancellation reason is required', 'reason_required');
    }

    await this.db.transaction(async (tx) => {
      const [event] = await tx.query<{ status: string }>(
        'select status from events where id = $1',
        [id],
      );
      if (!event) throw new NotFoundError(`Event ${id} was not found`);
      if (event.status === 'archived') {
        throw new ConflictError('An archived event is read-only');
      }
      if (event.status === 'draft') {
        throw new ConflictError(
          'event_draft: a draft event is not published; activate it before cancelling an occurrence',
          'event_draft',
        );
      }

      const occurrences = await tx.query<{
        id: string;
        venue: string;
        status: string;
        note: string | null;
      }>(
        `select id, venue, status, note from event_occurrences
          where event_id = $1 and date = $2
            and ($3::text is null or venue = $3::text)
          order by venue, id`,
        [id, sessionDate, venue ?? null],
      );
      if (occurrences.length === 0) {
        throw new NotFoundError(`Event ${id} has no occurrence on ${sessionDate}`);
      }
      if (occurrences.length > 1) {
        throw new ValidationError(
          `Event ${id} has more than one occurrence on ${sessionDate}; supply venue or the occurrence id`,
          'occurrence_venue_required',
        );
      }
      const occurrence = occurrences[0]!;
      if (occurrence.status === 'cancelled') {
        if ((occurrence.note ?? '').trim() === reason) return;
        throw new ConflictError(
          `The occurrence on ${sessionDate} is already cancelled with a different reason`,
          'cancellation_conflict',
        );
      }

      await tx.query(
        `update event_occurrences
            set status = 'cancelled', note = $3, updated_at = now()
          where id = $1 and event_id = $2`,
        [occurrence.id, id, reason],
      );
      await sweepOccurrenceCancelled(tx, {
        eventId: id,
        date: sessionDate,
        occurrenceId: occurrence.id,
        note: reason,
        actor,
      });
      const [remaining] = await tx.query<{ count: number | string }>(
        `select count(*) as count from event_occurrences
          where event_id = $1 and status <> 'cancelled'`,
        [id],
      );
      if (Number(remaining?.count ?? 0) === 0) {
        await cancelPendingRemindersForEvent(tx, id, 'event_cancelled', actor, 'admin');
        await cancelPendingMemberEventRemindersForEvent(tx, id, 'event_cancelled', actor, 'admin');
      }
    });

    const parent = await this.getParentOn(this.db, id, sessionDate, sessionDate);
    const cancelled = parent?.occurrences.find(
      (occurrence) =>
        occurrence.date === sessionDate &&
        (venue === undefined || venue === null || occurrence.venue === venue),
    );
    if (!cancelled) throw new NotFoundError(`Event ${id} has no occurrence on ${sessionDate}`);
    return cancelled;
  }

  /** `POST /v1/events/{eventId}/recurrence/versions`: append a schedule version. */
  async addRecurrenceVersion(
    id: string,
    input: RecurrenceScheduleInput,
    actor: string,
  ): Promise<NonNullable<EventParentItem['recurrence']>> {
    const current = await this.loadParentCore(id);
    if (!current) throw new NotFoundError(`Event ${id} was not found`);
    if (current.status === 'archived') throw new ConflictError('An archived event is read-only');
    await assertRecurrenceWritable(this.db, id);

    const schedule = normalizeSchedule(input);
    try {
      await this.db.query(
        `insert into event_recurrence_versions (
           event_id, effective_from, rrule, ends_on, created_by
         ) values ($1,$2,$3,$4,$5)`,
        [id, schedule.effectiveFrom, schedule.rrule, schedule.endsOn, actor],
      );
    } catch (error) {
      if (sqlState(error) === '23505') {
        throw new ConflictError(
          `effectiveFrom: a schedule already starts on ${schedule.effectiveFrom}`,
        );
      }
      throw error;
    }
    return this.recurrenceFor(id);
  }

  /** `POST /v1/events/{eventId}/recurrence/exceptions`: append the newest exception for a date. */
  async setRecurrenceException(
    id: string,
    input: RecurrenceExceptionInput,
    actor: string,
  ): Promise<NonNullable<EventParentItem['recurrence']>> {
    const current = await this.loadParentCore(id);
    if (!current) throw new NotFoundError(`Event ${id} was not found`);
    if (current.status === 'archived') throw new ConflictError('An archived event is read-only');
    await assertRecurrenceWritable(this.db, id);

    const note = input.note?.trim() || null;
    if (input.kind === 'cancelled') {
      const [plan] = await this.db.query<{ id: string }>(
        'select id from notification_plans where event_id = $1',
        [id],
      );
      if (plan) {
        throw new ConflictError(
          'Use the occurrence cancel so the date\u2019s notifications stop with it',
          'use_occurrence_cancel',
        );
      }
      if (note === null) {
        throw new ValidationError('note: a cancelled exception needs a reason', 'reason_required');
      }
    }
    await this.db.query(
      `insert into event_recurrence_exceptions (event_id, date, kind, note, created_by)
       values ($1,$2,$3,$4,$5)`,
      [id, assertDate(input.date, 'date'), input.kind, note, actor],
    );
    return this.recurrenceFor(id);
  }

  /** `DELETE /v1/events/{eventId}/recurrence/exceptions/{date}`: remove the date's exceptions. */
  async removeRecurrenceException(
    id: string,
    date: string,
  ): Promise<NonNullable<EventParentItem['recurrence']>> {
    const current = await this.loadParentCore(id);
    if (!current) throw new NotFoundError(`Event ${id} was not found`);
    if (current.status === 'archived') throw new ConflictError('An archived event is read-only');
    await assertRecurrenceWritable(this.db, id);

    const sessionDate = assertDate(date, 'date');
    const deleted = await this.db.query<{ id: string }>(
      `delete from event_recurrence_exceptions
        where event_id = $1 and date = $2
        returning id`,
      [id, sessionDate],
    );
    if (deleted.length === 0) {
      throw new NotFoundError(`Event ${id} has no recurrence exception on ${sessionDate}`);
    }
    return this.recurrenceFor(id);
  }

  /** The recomputed recurrence after a write; the event must exist. */
  private async recurrenceFor(id: string): Promise<NonNullable<EventParentItem['recurrence']>> {
    return (await this.parentRecurrence(this.db, id, true))!;
  }

  private async loadParentCore(id: string): Promise<ParentCoreRow | null> {
    const [row] = await this.db.query<ParentCoreRow>(
      `select e.id, e.event_no, e.name, e.timezone,
              e.description, e.venue_type, e.venue_name, e.start_time, e.end_time,
              e.tracks_members, e.status, e.archived_at,
              e.event_type, e.occurrence_source, e.member_date_field,
              e.start_date::text as stored_start_date, e.end_date::text as stored_end_date,
              coalesce(
                (select array_agg(ea.audience_id order by ea.sort_order, ea.audience_id)
                   from event_audiences ea where ea.event_id = e.id),
                '{}'::uuid[]
              ) as audience_ids
         from events e
        where e.id = $1`,
      [id],
    );
    return row ?? null;
  }

  /** The derived range actually backed by generated occurrences, for a write response. */
  private async parentWindow(db: DbClient, id: string): Promise<{ from: string; to: string }> {
    const range = await this.parentRange(db, id);
    const [row] = await db.query<{ last_occ: unknown }>(
      'select max(o.date) as last_occ from event_occurrences o where o.event_id = $1',
      [id],
    );
    const lastOccurrence = isoOptionalDate(row?.last_occ);
    const ends = [range.endDate, lastOccurrence]
      .filter((value): value is string => value !== null)
      .sort();
    const to = ends.length > 0 ? ends[ends.length - 1]! : range.startDate;
    return { from: range.startDate, to: to < range.startDate ? range.startDate : to };
  }

  async list(query: EventListQuery): Promise<EventItem[]> {
    const rows = await this.readDb.query<EventRow>(LIST_SQL, [
      query.from ?? null,
      query.to ?? null,
      query.seriesId ?? null,
      query.ministry ?? null,
      query.venueType ?? null,
      query.limit,
      query.offset,
      query.period ?? null,
    ]);
    const today = todayUtc();
    const offeringsByEvent = await eventOfferingsFor(
      this.readDb,
      rows.map((row) => row.id),
      today,
    );

    return rows.map((row) => this.toItem(row, today, offeringsByEvent.get(row.id) ?? []));
  }

  async get(id: string): Promise<EventDetail | null> {
    return this.getOn(this.readDb, id);
  }

  private async getOn(db: ReadDb, id: string): Promise<EventDetail | null> {
    const [row] = await db.query<EventRow>(DETAIL_SQL, [id]);
    if (!row) return null;
    const today = todayUtc();
    const offeringsByEvent = await eventOfferingsFor(db, [id], today);
    return {
      event: this.toItem(row, today, offeringsByEvent.get(id) ?? []),
      etag: etagFor(row),
    };
  }

  /**
   * Generate occurrences for every active parent in [from, to]: an rrule
   * version or a monthly period rule. Both kinds go through one expand step over
   * the same forward window, and an existing (event, date) pair is skipped and
   * never rewritten, so re-running is a no-op and a past date is never moved.
   */
  async generate(from: string, to: string, actor: string): Promise<GenerateEventsResult> {
    // events has no created_by column, so the actor is accepted for route
    // consistency and deliberately not persisted.
    void actor;

    assertDate(from, 'from');
    assertDate(to, 'to');
    if (from > to) throw new ValidationError('from must not be after to');

    return this.db.transaction(async (tx) => {
      const parents = await tx.query<{
        id: string;
        name: string;
        timezone: string;
        presbyter_only: boolean;
        start_time: string | null;
        end_time: string | null;
        period_id: string | null;
        period_days: unknown;
        has_recurrence: boolean;
      }>(
        `select e.id, e.name, e.timezone, e.presbyter_only, e.start_time, e.end_time,
                e.period_id, e.period_days,
                exists (
                  select 1 from event_recurrence_versions rv where rv.event_id = e.id
                ) as has_recurrence
           from events e
          where e.status = 'active'
            and (
              exists (select 1 from event_recurrence_versions rv where rv.event_id = e.id)
              or e.period_frequency is not null
            )
          order by e.id`,
      );

      const eventIds: string[] = [];
      let created = 0;
      let skipped = 0;

      for (const row of parents) {
        const occurrences = row.has_recurrence
          ? await resolveSeriesOccurrences(tx, row.id, from, to)
          : generateMonthlyPeriodInWindow(row.period_id as EventPeriodId, {
              days: parseTextArray(row.period_days) as PeriodDay[],
              from,
              to,
            });
        const existingRows = await tx.query<{ date: unknown }>(
          `select o.date
             from event_occurrences o
            where o.event_id = $1
              and o.date between $2::date and $3::date
              and o.member_id is null`,
          [row.id, from, to],
        );
        const existing = new Set(existingRows.map((event) => isoDate(event.date)));

        // A series occurrence keeps the calendar path's bare time; a period
        // event carries the parent's times, as its create materialised them.
        const startTime = row.has_recurrence ? '00:00' : (row.start_time ?? '00:00');
        const endTime = row.has_recurrence ? null : row.end_time;

        let added = 0;
        for (const date of occurrences) {
          if (existing.has(date)) {
            skipped += 1;
            continue;
          }
          const [inserted] = await tx.query<{ id: string }>(
            `insert into event_occurrences (
               event_id, date, start_time, end_time, status, venue
             ) values ($1,$2,$3,$4,'scheduled','')
             on conflict (event_id, date, venue) where member_id is null do nothing
             returning id`,
            [row.id, date, startTime, endTime],
          );
          if (inserted) {
            created += 1;
            added += 1;
          } else {
            skipped += 1;
          }
        }
        if (added > 0) eventIds.push(row.id);
      }

      return { created, skipped, eventIds };
    });
  }

  async update(
    id: string,
    input: UpdateEventInput,
    expectedEtag: string | null,
  ): Promise<EventDetail> {
    const current = await this.loadRow(id);
    if (!current) throw new NotFoundError(`Event ${id} was not found`);
    if (current.status === 'archived') {
      throw new ConflictError('An archived event is read-only');
    }
    if (
      Number(current.occurrence_count ?? 0) > 0 &&
      Number(current.cancelled_count ?? 0) === Number(current.occurrence_count ?? 0)
    ) {
      throw new ConflictError('A cancelled event is read-only');
    }
    if (expectedEtag && expectedEtag !== etagFor(current)) {
      throw new ConflictError('The event has changed since it was read; refetch it and retry');
    }

    const timezone = input.timezone ?? current.timezone;
    if (input.timezone !== undefined) todayIn(input.timezone);

    const startDate = input.startDate ?? isoOptionalDate(current.start_date) ?? todayUtc();
    const endDate = input.endDate ?? isoOptionalDate(current.end_date) ?? startDate;
    const startTime = input.startTime ?? current.start_time ?? '';
    const endTime = input.endTime === undefined ? current.end_time : input.endTime;
    const sessions: StoredSession[] = input.sessions
      ? normalizeSessions(input.sessions, startTime, endTime)
      : (parseJsonArray(current.sessions) as StoredSession[]);
    validateEventShape({ startDate, endDate, sessions });
    if (input.sessions) validateSessionReasons(sessions);

    const name = input.name !== undefined ? input.name.trim() : current.name;
    if (!name) throw new ValidationError('name is required');
    const presbyterOnly = input.presbyterOnly ?? current.presbyter_only;
    const audienceId = await audienceIdFor(this.db, presbyterOnly);

    await this.db.transaction(async (tx) => {
      await tx.query(UPDATE_SQL, [
        id,
        name,
        audienceId,
        presbyterOnly,
        timezone,
        startTime,
        endTime,
        input.venueType ?? asVenueType(current.venue_type),
        input.venueName !== undefined ? input.venueName : current.venue_name,
        input.description !== undefined ? input.description : current.description,
        input.tracksMembers ?? current.tracks_members,
      ]);
      // The legacy PUT derives its one-row set from `presbyterOnly`, so it
      // shrinks a multi-audience event; the round doc records that as accepted
      // for an unmoved caller (event-periods §Deviations).
      await replaceEventAudiences(tx, id, [audienceId]);

      const existingRows = await tx.query<{ id: string; date: unknown; venue: string }>(
        'select id, date, venue from event_occurrences where event_id = $1',
        [id],
      );
      const wanted = new Set(
        sessions.map((session) => `${isoDate(session.date)}|${session.venue ?? ''}`),
      );
      for (const session of sessions) {
        const date = isoDate(session.date);
        await tx.query(INSERT_OCCURRENCE_SQL, [
          id,
          date,
          session.start_time ?? startTime,
          session.end_time ?? null,
          asSessionStatus(session.status),
          session.note ?? null,
          session.venue_type ?? null,
          session.venue ?? '',
          session.subject ?? null,
        ]);
      }
      for (const occurrence of existingRows) {
        const date = isoDate(occurrence.date);
        if (wanted.has(`${date}|${occurrence.venue ?? ''}`)) continue;
        const [child] = await tx.query<{ exists: boolean }>(
          `select exists (select 1 from attendance where occurrence_id = $1)
               or exists (select 1 from event_session_headcounts where occurrence_id = $1)
               or exists (select 1 from event_session_offering_counts where occurrence_id = $1)
               or exists (select 1 from registration_requests where occurrence_id = $1)
               or exists (select 1 from attendance_codes where occurrence_id = $1)
               or exists (select 1 from clocking_delegations where occurrence_id = $1)
               or exists (select 1 from import_batches where occurrence_id = $1)
               or exists (select 1 from event_offerings where occurrence_id = $1) as exists`,
          [occurrence.id],
        );
        if (child?.exists) {
          throw new ValidationError(
            `The occurrence on ${date} cannot be removed while rows reference it`,
          );
        }
        await tx.query('delete from event_occurrences where id = $1', [occurrence.id]);
      }
    });

    return (await this.getOn(this.db, id))!;
  }

  async getAttendance(eventId: string, date: string): Promise<EventAttendance> {
    const sessionDate = assertDate(date);

    const [event] = await this.readDb.query<{
      id: string;
      tracks_members: boolean;
      occurrence_id: string | null;
    }>(
      `select e.id, e.tracks_members, o.id as occurrence_id
         from events e
         left join event_occurrences o on o.event_id = e.id and o.date = $2
        where e.id = $1`,
      [eventId, sessionDate],
    );
    if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
    if (!event.occurrence_id) {
      throw new ValidationError(`Event ${eventId} has no session on ${sessionDate}`);
    }

    const rows = await this.readDb.query<{
      id: string;
      member_no: string;
      first_name: string | null;
      last_name: string | null;
      gender: Gender;
      dob: string | Date | null;
      source: 'import' | 'manual';
      session_time: string | null;
    }>(
      `select a.id, m.member_no, m.first_name, m.last_name, m.gender, m.dob, a.source,
              to_char(a.session_time, 'HH24:MI') as session_time
       from attendance a
       join members m on m.id = a.member_id
       where a.occurrence_id = $1
       order by lower(concat_ws(' ', m.first_name, m.last_name)), m.member_no`,
      [event.occurrence_id],
    );

    // The roster is the audience set composed by intersection at this
    // occurrence's date. A headcount-only event keeps its audience for
    // visibility but has no per-member roster.
    const rules = audienceRules(await eventAudiences(this.readDb, eventId));
    const expected = event.tracks_members
      ? (await audienceMembers(this.readDb, sessionDate)).filter((member) =>
          memberMatchesEventAudiences(rules, member, sessionDate),
        ).length
      : 0;

    return {
      eventId,
      sessionDate,
      present: rows.length,
      expected,
      importedRows: rows.filter((row) => row.source === 'import').length,
      rows: rows.map((row) => ({
        id: row.id,
        memberNo: row.member_no,
        name: [row.first_name, row.last_name].filter(Boolean).join(' '),
        gender: row.gender,
        age: ageInYears(isoOptionalDate(row.dob)),
        status: 'present' as const,
        source: row.source,
        sessionTime: row.session_time,
      })),
    };
  }

  async addManualAttendance(
    eventId: string,
    memberNo: string,
    date: string,
    actor: string,
  ): Promise<EventAttendanceEntry> {
    const sessionDate = assertDate(date);

    return this.db.transaction(async (tx) => {
      const [event] = await tx.query<{
        status: string;
        tracks_members: boolean;
        presbyter_only: boolean;
        timezone: string;
        event_type: string;
        occurrence_id: string | null;
        occurrence_status: string | null;
        occurrence_count: number | string;
        cancelled_count: number | string;
      }>(
        `select e.status, e.tracks_members, e.presbyter_only, e.timezone,
                coalesce(to_jsonb(e)->>'event_type', 'attended') as event_type,
                o.id as occurrence_id, o.status as occurrence_status,
                (select count(*) from event_occurrences x where x.event_id = e.id)
                  as occurrence_count,
                (select count(*) from event_occurrences x
                  where x.event_id = e.id and x.status = 'cancelled')
                  as cancelled_count
           from events e
           left join event_occurrences o on o.event_id = e.id and o.date = $2
          where e.id = $1`,
        [eventId, sessionDate],
      );
      if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
      if (
        event.status === 'archived' ||
        (Number(event.occurrence_count) > 0 &&
          Number(event.cancelled_count) === Number(event.occurrence_count))
      ) {
        throw new ConflictError('A cancelled or archived event is read-only');
      }
      if (!event.occurrence_id) {
        throw new ValidationError(`Event ${eventId} has no session on ${sessionDate}`);
      }
      if (event.occurrence_status === 'cancelled') {
        throw new ValidationError(`The session on ${sessionDate} is cancelled and read-only`);
      }
      if (await sessionIsClosed(tx, eventId, sessionDate)) {
        throw new SessionClosedError(
          `The session on ${sessionDate} is closed; no further per-member write is accepted`,
        );
      }
      // A manual or USSD row is accepted only for a session dated today in the
      // event timezone; the session's time window does not gate it.
      if (sessionDate !== todayIn(event.timezone)) {
        throw new ValidationError(
          `Per-member attendance is accepted only for a session dated today in ${event.timezone}`,
        );
      }
      if (event.event_type === 'non_attended') {
        throw new ValidationError(
          'A non-attended event has no attendance roster',
          'non_attended_event',
        );
      }
      if (!event.tracks_members) {
        throw new ValidationError(
          'This event is headcount-only; per-member attendance is not recorded',
          'headcount_only',
        );
      }

      const [member] = await tx.query<{
        id: string;
        member_no: string;
        first_name: string | null;
        last_name: string | null;
        gender: Gender;
        dob: string | Date | null;
        is_presbyter: boolean;
      }>(
        `select id, member_no, first_name, last_name, gender, dob, is_presbyter
         from members
         where lower(member_no) = lower($1) and purged_at is null and archived_at is null`,
        [memberNo],
      );
      if (!member) throw new NotFoundError(`Member ${memberNo} was not found`);
      // Stated inaccuracy (event-periods): the manual-attendance write gate is
      // undefined for a multi-audience event and stays primary-derived until the
      // downstream round drops the column; attendance is not reworked this round.
      if (event.presbyter_only && !member.is_presbyter) {
        throw new ValidationError('A presbyter-only session accepts only presbyters');
      }

      const [existing] = await tx.query<{ id: string; source: 'import' | 'manual' }>(
        `select id, source
         from attendance
         where occurrence_id = $1 and member_id = $2`,
        [event.occurrence_id, member.id],
      );

      let row: { id: string; source: 'import' | 'manual' };
      if (existing?.source === 'manual') {
        throw new ConflictError(
          `Attendance for ${member.member_no} on ${sessionDate} is already recorded`,
        );
      }
      if (existing) {
        const [updated] = await tx.query<{ id: string; source: 'import' | 'manual' }>(
          `update attendance set source = 'manual', created_by = $2
           where id = $1
           returning id, source`,
          [existing.id, actor],
        );
        row = updated!;
      } else {
        try {
          const [inserted] = await tx.query<{ id: string; source: 'import' | 'manual' }>(
            `insert into attendance (member_id, occurrence_id, source, created_by)
             values ($1,$2,'manual',$3)
             returning id, source`,
            [member.id, event.occurrence_id, actor],
          );
          row = inserted!;
        } catch (error) {
          if (sqlState(error) === '23505') {
            throw new ConflictError(
              `Attendance for ${member.member_no} on ${sessionDate} is already recorded`,
            );
          }
          throw error;
        }
      }

      return {
        id: row.id,
        memberNo: member.member_no,
        name: [member.first_name, member.last_name].filter(Boolean).join(' '),
        gender: member.gender,
        age: ageInYears(isoOptionalDate(member.dob)),
        sessionDate,
        source: row.source,
      };
    });
  }

  async deleteAttendance(eventId: string, attendanceId: string, actor: string): Promise<void> {
    await this.db.transaction(async (tx) => {
      const [event] = await tx.query<{ status: string }>(
        'select status from events where id = $1',
        [eventId],
      );
      if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
      if (event.status === 'archived') {
        throw new ConflictError('An archived event is read-only');
      }

      const [entry] = await tx.query<{
        member_id: string;
        occurrence_id: string;
        occurrence_status: string;
        session_date: unknown;
        source: 'import' | 'manual';
      }>(
        `select a.member_id, a.occurrence_id, o.status as occurrence_status,
                o.date as session_date, a.source
           from attendance a
           join event_occurrences o on o.id = a.occurrence_id
          where a.id = $1 and o.event_id = $2`,
        [attendanceId, eventId],
      );
      if (!entry) throw new NotFoundError(`Attendance ${attendanceId} was not found`);

      const sessionDate = isoDate(entry.session_date);
      if (entry.occurrence_status === 'cancelled') {
        throw new ValidationError(`The session on ${sessionDate} is cancelled and read-only`);
      }
      if (await sessionIsClosed(tx, eventId, sessionDate)) {
        throw new SessionClosedError(
          `The session on ${sessionDate} is closed; no further per-member write is accepted`,
        );
      }

      await tx.query('delete from attendance where id = $1', [attendanceId]);
      if (entry.source === 'import') {
        await tx.query(
          `insert into attendance_suppressions (member_id, occurrence_id, suppressed_by)
           values ($1,$2,$3)
           on conflict do nothing`,
          [entry.member_id, entry.occurrence_id, actor],
        );
      }
    });
  }

  private async loadRow(id: string): Promise<EventRowCore | null> {
    const [row] = await this.db.query<EventRowCore>(ROW_SQL, [id]);
    return row ?? null;
  }

  private toItem(row: EventRow, _today: string, offerings: EventOfferingItem[]): EventItem {
    const startDate = isoOptionalDate(row.start_date);
    const endDate = isoOptionalDate(row.end_date);
    const status = asStatus(row.status);
    const startTime = row.start_time ?? '';
    const endTime = row.end_time ?? null;

    const counts = new Map(
      parseJsonArray(row.session_counts).map((entry) => {
        const count = entry as SessionCount;
        return [
          isoDate(count.date),
          {
            present: Number(count.present),
            importedRows: Number(count.importedRows),
          },
        ] as const;
      }),
    );

    const expectedByDate = new Map(
      parseJsonArray(row.session_expected).map((entry) => {
        const count = entry as SessionExpected;
        return [isoDate(count.date), Number(count.expected)] as const;
      }),
    );

    const capturesByDate = new Map(
      parseJsonArray(row.session_captures).map((entry) => {
        const capture = entry as SessionCaptureRow;
        return [
          isoDate(capture.date),
          { asOf: isoInstant(capture.asOf), ended: capture.ended === true },
        ] as const;
      }),
    );

    const sessions: EventSessionItem[] = parseJsonArray(row.sessions).map((entry) => {
      const session = entry as StoredSession;
      const date = isoDate(session.date);
      const count = counts.get(date) ?? { present: 0, importedRows: 0 };
      const sessionVenueType =
        session.venue_type && VENUE_TYPES.includes(session.venue_type as VenueType)
          ? (session.venue_type as VenueType)
          : undefined;

      return {
        date,
        startTime: session.start_time ?? startTime,
        endTime: session.end_time ?? endTime,
        status: asSessionStatus(session.status),
        ...(sessionVenueType ? { venueType: sessionVenueType } : {}),
        ...(session.venue ? { venue: session.venue } : {}),
        ...(session.subject ? { subject: session.subject } : {}),
        capture: capturesByDate.get(date) ?? null,
        note: typeof session.note === 'string' && session.note.trim() ? session.note : null,
        present: count.present,
        expected: expectedByDate.get(date) ?? 0,
        importedRows: count.importedRows,
        source: sessionSource(count.present, count.importedRows),
      };
    });

    return {
      id: row.id,
      eventNo: row.event_no,
      name: row.name,
      seriesId: row.is_series ? row.id : null,
      ministry:
        row.ministry_code && row.ministry_name
          ? { code: row.ministry_code, name: row.ministry_name }
          : null,
      timezone: row.timezone,
      startDate: startDate ?? '',
      endDate,
      startTime,
      endTime: row.end_time,
      venueType: asVenueType(row.venue_type),
      venueName: row.venue_name,
      description: row.description,
      status,
      source: row.is_series ? 'series' : 'manual',
      eventType: (row.event_type === 'non_attended' ? 'non_attended' : 'attended') as EventType,
      occurrenceSource: (row.occurrence_source ?? null) as OccurrenceSource | null,
      memberDateField: (row.member_date_field ?? null) as MemberDateField | null,
      tracksMembers: row.tracks_members,
      presbyterOnly: row.presbyter_only,
      sessions,
      offerings,
      stats: { ...emptyOfferingStats(), attachedEvents: offerings.length },
    };
  }
}
