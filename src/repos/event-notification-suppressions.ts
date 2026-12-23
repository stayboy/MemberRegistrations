import { ConflictError, NotFoundError, ValidationError } from '../errors/domain-errors.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import type {
  EventNotificationSuppression,
  SuppressionCreateInput,
} from '../schemas/notifications.js';

/**
 * Send suppressions (FR-90..FR-94). A suppression is live: it is read at fan-out
 * and at delivery time, is never copied into a frozen revision, and is revoked
 * rather than deleted. Adding one applies it to the work already scheduled, so a
 * suppression stops tomorrow's send even though it arrived after the revision.
 */

const KINDS = new Set([
  'announce',
  'reminder',
  'starts',
  'last',
  'occurrence_opened',
  'activity_start',
  'media_posted',
]);
const SLOT_KINDS = new Set(['announce', 'reminder', 'starts', 'last']);
const CHANNELS = new Set(['email', 'sms', 'whatsapp']);

interface SuppressionRow extends Row {
  id: string;
  event_id: string;
  axis: 'kind' | 'slot' | 'channel';
  kind: string | null;
  position_in_kind: number | null;
  channel: string | null;
  note: string | null;
  created_by: string;
  created_at: Date | string;
  revoked_by: string | null;
  revoked_at: Date | string | null;
}

const COLUMNS = `id, event_id, axis, kind, position_in_kind, channel, note,
                 created_by, created_at, revoked_by, revoked_at`;

function iso(value: Date | string | null): string | null {
  if (value === null) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toSuppression(row: SuppressionRow): EventNotificationSuppression {
  return {
    id: row.id,
    eventId: row.event_id,
    axis: row.axis,
    kind: row.kind as EventNotificationSuppression['kind'],
    positionInKind: row.position_in_kind,
    channel: row.channel as EventNotificationSuppression['channel'],
    note: row.note,
    createdBy: row.created_by,
    createdAt: iso(row.created_at)!,
    revokedBy: row.revoked_by,
    revokedAt: iso(row.revoked_at),
  };
}

interface Shaped {
  axis: 'kind' | 'slot' | 'channel';
  kind: string | null;
  positionInKind: number | null;
  channel: string | null;
  note: string | null;
}

/** The closed-set validation FR-90 names as `422 suppression_invalid`. */
function shape(input: SuppressionCreateInput): Shaped {
  const note = input.note?.trim() || null;
  if (input.axis === 'kind') {
    if (!input.kind || !KINDS.has(input.kind) || input.channel !== undefined) {
      throw new ValidationError(
        'axis: a kind suppression names announce, reminder, starts, last, occurrence_opened, activity_start or media_posted',
        'suppression_invalid',
      );
    }
    return { axis: 'kind', kind: input.kind, positionInKind: null, channel: null, note };
  }
  if (input.axis === 'slot') {
    const position = input.positionInKind;
    if (
      !input.kind ||
      !SLOT_KINDS.has(input.kind) ||
      position === undefined ||
      !Number.isInteger(position) ||
      position < 1 ||
      position > 20 ||
      input.channel !== undefined
    ) {
      throw new ValidationError(
        'axis: a slot suppression names a kind and a 1-based position from 1 to 20',
        'suppression_invalid',
      );
    }
    return {
      axis: 'slot',
      kind: input.kind,
      positionInKind: position,
      channel: null,
      note,
    };
  }
  if (input.axis === 'channel') {
    if (!input.channel || !CHANNELS.has(input.channel) || input.kind !== undefined) {
      throw new ValidationError(
        'axis: a channel suppression names email, sms or whatsapp',
        'suppression_invalid',
      );
    }
    return { axis: 'channel', kind: null, positionInKind: null, channel: input.channel, note };
  }
  throw new ValidationError('axis: expected kind, slot or channel', 'suppression_invalid');
}

/**
 * Apply a new suppression to work already scheduled. A kind or slot suppression
 * cancels the scheduled instances and writes no delivery; a channel suppression
 * only skips the pending deliveries on that channel, leaving the inbox (FR-91,
 * FR-92). Nothing here moves a `fanning_out`, `sent` or `failed` instance.
 */
async function applyLive(
  client: DbClient,
  eventId: string,
  shaped: Shaped,
  actor: string,
  now: Date,
): Promise<void> {
  if (shaped.axis === 'channel') {
    await client.query(
      `update notification_deliveries d
          set status = 'skipped', skip_reason = 'event_suppressed'
         from notification_slot_instances i, notification_plans p
        where d.instance_id = i.id
          and p.id = i.plan_id
          and p.event_id = $1
          and d.channel = $2
          and d.status = 'pending'`,
      [eventId, shaped.channel],
    );
    return;
  }

  if (shaped.axis === 'kind') {
    await client.query(
      `update notification_slot_instances i
          set status = 'cancelled', finished_at = $4,
              cancellation_code = coalesce(i.cancellation_code, 'kind_suppressed'),
              cancellation_reason = coalesce(i.cancellation_reason, $3),
              cancelled_at = coalesce(i.cancelled_at, $4),
              cancelled_by = coalesce(i.cancelled_by, $5)
         from notification_plans p
        where p.id = i.plan_id
          and p.event_id = $1
          and i.kind = $2
          and i.status = 'scheduled'
          and i.cancellation_code is null`,
      [eventId, shaped.kind, shaped.note, now, actor],
    );
    return;
  }

  await client.query(
    `with ranked as (
       select id, plan_id, revision
         from (
           select id, plan_id, revision, kind,
                  row_number() over (partition by plan_id, revision, kind order by sort_order) as pos
             from notification_plan_slots
         ) s
        where s.kind = $2 and s.pos = $3
     )
     update notification_slot_instances i
        set status = 'cancelled', finished_at = $4,
            cancellation_code = coalesce(i.cancellation_code, 'slot_suppressed'),
            cancellation_reason = coalesce(i.cancellation_reason, $5),
            cancelled_at = coalesce(i.cancelled_at, $4),
            cancelled_by = coalesce(i.cancelled_by, $6)
       from ranked r, notification_plans p
      where r.id = i.slot_id
        and r.plan_id = i.plan_id
        and r.revision = i.revision
        and p.id = i.plan_id
        and p.event_id = $1
        and i.status = 'scheduled'
        and i.cancellation_code is null`,
    [eventId, shaped.kind, shaped.positionInKind, now, shaped.note, actor],
  );
}

export class EventNotificationSuppressionRepository {
  constructor(private readonly db: Db) {}

  async list(eventId: string): Promise<EventNotificationSuppression[]> {
    const rows = await this.db.query<SuppressionRow>(
      `select ${COLUMNS}
         from event_notification_suppressions
        where event_id = $1 and revoked_at is null
        order by created_at, id`,
      [eventId],
    );
    return rows.map(toSuppression);
  }

  async create(
    eventId: string,
    input: SuppressionCreateInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<EventNotificationSuppression> {
    const shaped = shape(input);
    return this.db.transaction(async (tx) => {
      const [event] = await tx.query<{ status: string }>(
        'select status from events where id = $1',
        [eventId],
      );
      if (!event) throw new NotFoundError(`Event ${eventId} was not found`);
      if (event.status === 'archived') {
        throw new ConflictError('An archived event is read-only', 'event_archived');
      }

      const [inserted] = await tx.query<SuppressionRow>(
        `insert into event_notification_suppressions
           (event_id, axis, kind, position_in_kind, channel, note, created_by, created_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8)
         on conflict do nothing
         returning ${COLUMNS}`,
        [
          eventId,
          shaped.axis,
          shaped.kind,
          shaped.positionInKind,
          shaped.channel,
          shaped.note,
          actor,
          now,
        ],
      );

      if (!inserted) {
        const [live] = await tx.query<SuppressionRow>(
          `select ${COLUMNS}
             from event_notification_suppressions
            where event_id = $1 and revoked_at is null and axis = $2
              and kind is not distinct from $3
              and position_in_kind is not distinct from $4
              and channel is not distinct from $5`,
          [eventId, shaped.axis, shaped.kind, shaped.positionInKind, shaped.channel],
        );
        if (!live) throw new ConflictError('The suppression already exists', 'suppression_exists');
        return toSuppression(live);
      }

      await applyLive(tx, eventId, shaped, actor, now);
      return toSuppression(inserted);
    });
  }

  async revoke(
    eventId: string,
    id: string,
    actor: string,
    now: Date = new Date(),
  ): Promise<{ id: string; revokedAt: string }> {
    const updated = await this.db.query<{ id: string }>(
      `update event_notification_suppressions
          set revoked_by = $3, revoked_at = $4
        where id = $1 and event_id = $2 and revoked_at is null
        returning id`,
      [id, eventId, actor, now],
    );
    if (updated.length > 0) return { id, revokedAt: now.toISOString() };

    const [existing] = await this.db.query<{ revoked_at: Date | string | null }>(
      'select revoked_at from event_notification_suppressions where id = $1 and event_id = $2',
      [id, eventId],
    );
    if (!existing) throw new NotFoundError(`Suppression ${id} was not found`);
    throw new ConflictError('The suppression is already revoked', 'suppression_revoked');
  }
}

/**
 * The live suppression covering an instance, if any (FR-91, FR-92). Read at
 * fan-out, before any inbox row or delivery exists.
 */
export async function suppressionForInstance(
  client: DbClient,
  instanceId: string,
): Promise<{
  code: 'kind_suppressed' | 'slot_suppressed';
  note: string | null;
  actor: string;
} | null> {
  const [row] = await client.query<{
    axis: 'kind' | 'slot';
    note: string | null;
    created_by: string;
  }>(
    `select x.axis, x.note, x.created_by
       from notification_slot_instances i
       join notification_plans p on p.id = i.plan_id
       left join (
         select id, row_number() over (partition by plan_id, revision, kind order by sort_order) as pos
           from notification_plan_slots
       ) s on s.id = i.slot_id
       join lateral (
         select x.axis, x.note, x.created_by
           from event_notification_suppressions x
          where x.event_id = p.event_id
            and x.revoked_at is null
            and (
              (x.axis = 'kind' and x.kind = i.kind)
              or (x.axis = 'slot' and x.kind = i.kind and x.position_in_kind = s.pos)
            )
          order by x.created_at
          limit 1
       ) x on true
      where i.id = $1`,
    [instanceId],
  );
  if (!row) return null;
  return {
    code: row.axis === 'kind' ? 'kind_suppressed' : 'slot_suppressed',
    note: row.note,
    actor: row.created_by,
  };
}

/** A live channel suppression for the instance's event (FR-91, FR-94). */
export async function channelSuppressed(
  client: DbClient,
  instanceId: string,
  channel: string,
): Promise<boolean> {
  const [row] = await client.query<{ one: number }>(
    `select 1 as one
       from notification_slot_instances i
       join notification_plans p on p.id = i.plan_id
       join event_notification_suppressions x on x.event_id = p.event_id
      where i.id = $1 and x.axis = 'channel' and x.channel = $2
        and x.revoked_at is null
      limit 1`,
    [instanceId, channel],
  );
  return row !== undefined;
}
