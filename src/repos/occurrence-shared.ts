import { ConflictError, NotFoundError, ValidationError } from '../errors/domain-errors.js';
import { todayIn } from '../domain/series.js';
import type { DbClient, Row } from '../db/sql.js';

/**
 * Shared occurrence context for the occurrence-media authoring repos: one
 * lookup that checks the occurrence belongs to the event and carries the facts
 * every write needs (event status/type/timezone, occurrence date/status).
 *
 * Authoring is allowed on draft or active events and read-only on archived
 * events or cancelled occurrences (Q12, Q21); triggers fire only on active
 * events. Member-date events and member-scoped occurrences are excluded (Q12).
 */
export interface OccurrenceContextRow extends Row {
  occurrence_id: string;
  event_id: string;
  event_name: string;
  event_status: 'draft' | 'active' | 'archived';
  event_timezone: string;
  event_type: 'attended' | 'non_attended';
  occurrence_source: string | null;
  occurrence_date: string;
  occurrence_status: string;
  occurrence_member_id: string | null;
  venue: string;
  start_time: string | null;
  end_time: string | null;
  venue_name: string | null;
  period_id: string | null;
}

export async function loadOccurrenceContext(
  client: DbClient,
  eventId: string,
  occurrenceId: string,
): Promise<OccurrenceContextRow> {
  const [row] = await client.query<OccurrenceContextRow>(
    `select o.id as occurrence_id, e.id as event_id, e.name as event_name,
            e.status as event_status, e.timezone as event_timezone, e.event_type,
            e.occurrence_source, o.date::text as occurrence_date,
            o.status as occurrence_status, o.member_id as occurrence_member_id,
            o.venue, coalesce(o.start_time, e.start_time) as start_time,
            coalesce(o.end_time, e.end_time) as end_time, e.venue_name, e.period_id
       from event_occurrences o
       join events e on e.id = o.event_id
      where o.id = $1 and e.id = $2`,
    [occurrenceId, eventId],
  );
  if (!row) throw new NotFoundError(`Event ${eventId} has no occurrence ${occurrenceId}`);
  return row;
}

/**
 * Occurrence eligibility for verified anonymous access (Q3, Q10): shared
 * (not member-scoped) and non-member-date. Audience-restricted occurrences
 * remain eligible. These answer `422 occurrence_not_eligible`.
 */
export function assertOccurrenceEligible(row: OccurrenceContextRow): void {
  if (row.occurrence_member_id !== null) {
    throw new ValidationError(
      'Occurrence operations apply to shared occurrences only',
      'occurrence_not_eligible',
    );
  }
  if (row.event_type === 'non_attended' && row.occurrence_source === 'member_date') {
    throw new ValidationError(
      'Member-date events have no occurrence access',
      'occurrence_not_eligible',
    );
  }
}

/** Archived events, cancelled occurrences and member_date scopes are read-only/excluded. */
export function assertAuthorableOccurrence(row: OccurrenceContextRow): void {
  if (row.event_status === 'archived') {
    throw new ConflictError('An archived event is read-only', 'event_archived');
  }
  if (row.occurrence_status === 'cancelled') {
    throw new ConflictError('A cancelled occurrence is read-only', 'occurrence_cancelled');
  }
  assertOccurrenceEligible(row);
}

export function eventToday(row: OccurrenceContextRow, now: Date = new Date()): string {
  return todayIn(row.event_timezone, now);
}

/** Manual Mark opened needs an active event and an occurrence dated today in the event timezone. */
export function assertManualOpenAllowed(row: OccurrenceContextRow, now: Date = new Date()): void {
  assertAuthorableOccurrence(row);
  if (row.event_status !== 'active') {
    throw new ConflictError(
      'The event must be active to mark an occurrence opened',
      'event_not_active',
    );
  }
  const today = eventToday(row, now);
  if (row.occurrence_date !== today) {
    throw new ValidationError(
      `Only today's occurrence (${today} in ${row.event_timezone}) can be marked opened; ${row.occurrence_date} is not today`,
      'occurrence_not_today',
    );
  }
}
