import { ConflictError, NotFoundError, ValidationError } from '../errors/domain-errors.js';
import type { Db, Row } from '../db/sql.js';
import type {
  SubActivity,
  SubActivityCancelInput,
  SubActivityCreateInput,
  SubActivityUpdateInput,
} from '../schemas/occurrence-media.js';
import { assertAuthorableOccurrence, loadOccurrenceContext } from './occurrence-shared.js';

/**
 * Occurrence-owned sub-activities (Q6–Q7): name, required start time, optional
 * end time, scheduled/cancelled, actor/timestamps; venue inherited from the
 * occurrence. No automatic change notice and no trigger on a past start.
 */

interface SubActivityRow extends Row {
  id: string;
  occurrence_id: string;
  name: string;
  start_time: string;
  end_time: string | null;
  status: 'scheduled' | 'cancelled';
  start_set_at: Date | string;
  cancelled_at: Date | string | null;
  cancelled_by: string | null;
  cancel_reason: string | null;
  created_by: string;
  created_at: Date | string;
  updated_by: string;
  updated_at: Date | string;
}

const COLUMNS = `id, occurrence_id, name, start_time::text as start_time,
                 end_time::text as end_time, status, start_set_at, cancelled_at, cancelled_by,
                 cancel_reason, created_by, created_at, updated_by, updated_at`;

function iso(value: Date | string | null): string | null {
  if (value === null) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function clock(value: string): string {
  return value.slice(0, 5);
}

function toSubActivity(row: SubActivityRow, venue: string): SubActivity {
  return {
    id: row.id,
    occurrenceId: row.occurrence_id,
    name: row.name,
    startTime: clock(row.start_time),
    endTime: row.end_time ? clock(row.end_time) : null,
    status: row.status,
    venue,
    createdBy: row.created_by,
    createdAt: iso(row.created_at)!,
    updatedBy: row.updated_by,
    updatedAt: iso(row.updated_at)!,
    cancelledAt: iso(row.cancelled_at),
    cancelledBy: row.cancelled_by,
    cancelReason: row.cancel_reason,
  };
}

function assertTimeRange(startTime: string, endTime: string | null | undefined): void {
  if (endTime && endTime <= startTime) {
    throw new ValidationError('endTime must be after startTime', 'invalid_time_range');
  }
}

async function requireSubActivity(
  client: { query: Db['query'] },
  occurrenceId: string,
  subActivityId: string,
): Promise<SubActivityRow> {
  const [row] = await client.query<SubActivityRow>(
    `select ${COLUMNS} from occurrence_sub_activities
      where id = $1 and occurrence_id = $2`,
    [subActivityId, occurrenceId],
  );
  if (!row) throw new NotFoundError(`Sub-activity ${subActivityId} was not found`);
  return row;
}

export class OccurrenceSubActivityRepository {
  constructor(private readonly db: Db) {}

  async list(eventId: string, occurrenceId: string): Promise<SubActivity[]> {
    const context = await loadOccurrenceContext(this.db, eventId, occurrenceId);
    const rows = await this.db.query<SubActivityRow>(
      `select ${COLUMNS} from occurrence_sub_activities
        where occurrence_id = $1
        order by start_time, created_at, id`,
      [occurrenceId],
    );
    return rows.map((row) => toSubActivity(row, context.venue));
  }

  async create(
    eventId: string,
    occurrenceId: string,
    input: SubActivityCreateInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<SubActivity> {
    assertTimeRange(input.startTime, input.endTime ?? null);
    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const [row] = await tx.query<SubActivityRow>(
        `insert into occurrence_sub_activities
           (occurrence_id, name, start_time, end_time, status, start_set_at,
            created_by, created_at, updated_by, updated_at)
         values ($1, $2, $3::time, $4::time, 'scheduled', $5, $6, $5, $6, $5)
         returning ${COLUMNS}`,
        [occurrenceId, input.name.trim(), input.startTime, input.endTime ?? null, now, actor],
      );
      return toSubActivity(row!, context.venue);
    });
  }

  async update(
    eventId: string,
    occurrenceId: string,
    subActivityId: string,
    input: SubActivityUpdateInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<SubActivity> {
    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const existing = await requireSubActivity(tx, occurrenceId, subActivityId);
      if (existing.status === 'cancelled') {
        throw new ConflictError('A cancelled sub-activity is read-only', 'sub_activity_cancelled');
      }
      const startTime = input.startTime ?? clock(existing.start_time);
      const endTime =
        input.endTime !== undefined
          ? input.endTime
          : existing.end_time
            ? clock(existing.end_time)
            : null;
      assertTimeRange(startTime, endTime);
      const startChanged =
        input.startTime !== undefined && input.startTime !== clock(existing.start_time);
      const [row] = await tx.query<SubActivityRow>(
        `update occurrence_sub_activities
            set name = $2, start_time = $3::time, end_time = $4::time,
                start_set_at = case when $5::boolean then $6::timestamptz else start_set_at end,
                updated_by = $7, updated_at = $6
          where id = $1
          returning ${COLUMNS}`,
        [
          subActivityId,
          input.name?.trim() ?? existing.name,
          startTime,
          endTime,
          startChanged,
          now,
          actor,
        ],
      );
      return toSubActivity(row!, context.venue);
    });
  }

  async cancel(
    eventId: string,
    occurrenceId: string,
    subActivityId: string,
    input: SubActivityCancelInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<SubActivity> {
    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const existing = await requireSubActivity(tx, occurrenceId, subActivityId);
      if (existing.status === 'cancelled') return toSubActivity(existing, context.venue);
      const [row] = await tx.query<SubActivityRow>(
        `update occurrence_sub_activities
            set status = 'cancelled', cancelled_at = $2, cancelled_by = $3,
                cancel_reason = $4, updated_by = $3, updated_at = $2
          where id = $1
          returning ${COLUMNS}`,
        [subActivityId, now, actor, input.reason?.trim() || null],
      );
      return toSubActivity(row!, context.venue);
    });
  }
}
