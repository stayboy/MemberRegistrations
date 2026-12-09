import { z } from 'zod';
import { ConflictError, NotFoundError } from '../errors/domain-errors.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import { displayName } from './notification-plans.js';
import { encodeCursor, decodeCursor } from './cursors.js';
import type {
  MemberNotificationSettings,
  NotificationInboxMessage,
  NotificationInboxList,
  NotificationPreferenceRevokeInput,
  NotificationPreferenceRevokeResult,
  NotificationPreferenceRow,
} from '../schemas/notifications.js';

/**
 * The live preference surface (FR-44, FR-50; FR-51's drawer reads). This is
 * FR-44's one named exception: the officer page lists who declined a notice, by
 * name and number, because lifting a mute or block early means finding the
 * person who asked. Every read here is a personal-data read and answers
 * `Cache-Control: no-store`; every write revokes a row rather than deleting it
 * and records the lift's authorisation pair in
 * `notification_preference_events` (0038).
 */

interface MemberRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
}

/** `select` for the member behind a `memberNo`; a missing member is a 404. */
async function memberByNo(db: DbClient, memberNo: string): Promise<MemberRow> {
  const [row] = await db.query<MemberRow>(
    `select id, member_no, first_name, last_name, other_names
       from members
      where lower(member_no) = lower($1)`,
    [memberNo],
  );
  if (!row) throw new NotFoundError(`Member ${memberNo} was not found`);
  return row;
}

function person(row: MemberRow): { memberNo: string; displayName: string } {
  return {
    memberNo: row.member_no,
    displayName: displayName(row.first_name, row.last_name, row.other_names),
  };
}

interface MuteRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
  scope_type: 'event' | 'period';
  scope_id: string;
  scope_name: string;
  expires_at: Date | string;
  source: 'ussd' | 'admin';
}

interface BlockRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
  channel: 'email' | 'sms' | 'whatsapp';
  expires_at: Date | string;
  source: 'ussd' | 'admin';
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toPreferenceRow(row: MuteRow | BlockRow): NotificationPreferenceRow {
  if ('scope_type' in row) {
    const mute = row as MuteRow;
    return {
      id: mute.id,
      kind: mute.scope_type === 'event' ? 'event_mute' : 'period_mute',
      memberNo: mute.member_no,
      displayName: displayName(mute.first_name, mute.last_name, mute.other_names),
      scopeId: mute.scope_id,
      scope: mute.scope_name,
      channel: null,
      expiresAt: iso(mute.expires_at),
      source: mute.source,
    };
  }
  return {
    id: row.id,
    kind: 'channel_block',
    memberNo: row.member_no,
    displayName: displayName(row.first_name, row.last_name, row.other_names),
    scopeId: null,
    scope: null,
    channel: row.channel,
    expiresAt: iso(row.expires_at),
    source: row.source,
  };
}

const MUTE_COLUMNS = `mu.id, mu.member_id, m.member_no, m.first_name, m.last_name, m.other_names,
                      mu.scope_type, mu.scope_id, mu.scope_name, mu.expires_at, mu.source`;
const BLOCK_COLUMNS = `b.id, b.member_id, m.member_no, m.first_name, m.last_name, m.other_names,
                       b.channel, b.expires_at, b.source`;

export class NotificationPreferenceRepository {
  constructor(
    private readonly db: Db,
    private readonly inboxPageSize = 50,
  ) {}

  /**
   * The live mutes and channel blocks (FR-44, AC-54). Live means neither
   * revoked nor expired; expired rows are invisible between maintenance sweeps
   * (the sweep revokes them with `revoked_by = 'system'`).
   */
  async list(now: Date = new Date()): Promise<NotificationPreferenceRow[]> {
    const mutes = await this.db.query<MuteRow>(
      `select ${MUTE_COLUMNS}
         from notification_mutes mu
         join members m on m.id = mu.member_id
        where mu.revoked_at is null and mu.expires_at > $1
        order by mu.created_at, mu.id`,
      [now],
    );
    const blocks = await this.db.query<BlockRow>(
      `select ${BLOCK_COLUMNS}
         from member_channel_blocks b
         join members m on m.id = b.member_id
        where b.revoked_at is null and b.expires_at > $1
        order by b.created_at, b.id`,
      [now],
    );
    return [...mutes, ...blocks].map((row) => toPreferenceRow(row));
  }

  /** The drawer's settings line and the same live rows, named with row ids (FR-51). */
  async settingsFor(memberNo: string, now: Date = new Date()): Promise<MemberNotificationSettings> {
    const member = await memberByNo(this.db, memberNo);
    const [setting] = await this.db.query<{ cadence: string; updated_at: Date | string | null }>(
      `select cadence, updated_at
         from member_notification_settings
        where member_id = $1`,
      [member.id],
    );
    const mutes = await this.db.query<MuteRow>(
      `select ${MUTE_COLUMNS}
         from notification_mutes mu
         join members m on m.id = mu.member_id
        where mu.member_id = $1 and mu.revoked_at is null and mu.expires_at > $2
        order by mu.created_at, mu.id`,
      [member.id, now],
    );
    const blocks = await this.db.query<BlockRow>(
      `select ${BLOCK_COLUMNS}
         from member_channel_blocks b
         join members m on m.id = b.member_id
        where b.member_id = $1 and b.revoked_at is null and b.expires_at > $2
        order by b.created_at, b.id`,
      [member.id, now],
    );
    return {
      ...person(member),
      cadence: (setting?.cadence ?? 'all') as MemberNotificationSettings['cadence'],
      updatedAt: setting?.updated_at ? iso(setting.updated_at) : null,
      mutes: mutes.map(toPreferenceRow),
      blocks: blocks.map(toPreferenceRow),
    };
  }

  /** Lift a live mute (FR-50, AC-54). The row is revoked, never deleted, and the
   * audit records the authorisation pair, the actor and the time. A second lift
   * - or a lift of an expired row - is `409 preference_not_live`.
   */
  async liftMute(
    memberNo: string,
    id: string,
    input: NotificationPreferenceRevokeInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationPreferenceRevokeResult> {
    const member = await memberByNo(this.db, memberNo);
    return this.db.transaction(async (tx) => {
      const [row] = await tx.query<MuteRow>(
        `select ${MUTE_COLUMNS}
           from notification_mutes mu
           join members m on m.id = mu.member_id
          where mu.id = $1 and mu.member_id = $2`,
        [id, member.id],
      );
      if (!row) throw new NotFoundError(`Mute ${id} was not found`);
      if (iso(row.expires_at) <= now.toISOString()) {
        throw new ConflictError(
          'The mute has expired, so there is nothing to lift',
          'preference_not_live',
        );
      }
      const [revoked] = await tx.query<{ id: string }>(
        `update notification_mutes
            set revoked_at = $3, revoked_by = $4
          where id = $1 and member_id = $2 and revoked_at is null
          returning id`,
        [id, member.id, now, actor],
      );
      if (!revoked) {
        throw new ConflictError('The mute has already been lifted', 'preference_not_live');
      }
      await tx.query(
        `insert into notification_preference_events
           (member_id, field, from_value, to_value, source, actor, authorised_via, reference, at)
         values ($1, 'mute_lift', 'live', 'revoked', 'admin', $2, $3, $4, $5)`,
        [member.id, actor, input.authorisedVia, input.reference, now],
      );
      return { ...toPreferenceRow(row), revokedAt: iso(now), revokedBy: actor };
    });
  }

  /** Lift a live channel block (FR-50, AC-54); the mute and block lifts share the shape. */
  async liftBlock(
    memberNo: string,
    id: string,
    input: NotificationPreferenceRevokeInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationPreferenceRevokeResult> {
    const member = await memberByNo(this.db, memberNo);
    return this.db.transaction(async (tx) => {
      const [row] = await tx.query<BlockRow>(
        `select ${BLOCK_COLUMNS}
           from member_channel_blocks b
           join members m on m.id = b.member_id
          where b.id = $1 and b.member_id = $2`,
        [id, member.id],
      );
      if (!row) throw new NotFoundError(`Channel block ${id} was not found`);
      if (iso(row.expires_at) <= now.toISOString()) {
        throw new ConflictError(
          'The channel block has expired, so there is nothing to lift',
          'preference_not_live',
        );
      }
      const [revoked] = await tx.query<{ id: string }>(
        `update member_channel_blocks
            set revoked_at = $3, revoked_by = $4
          where id = $1 and member_id = $2 and revoked_at is null
          returning id`,
        [id, member.id, now, actor],
      );
      if (!revoked) {
        throw new ConflictError('The channel block has already been lifted', 'preference_not_live');
      }
      await tx.query(
        `insert into notification_preference_events
           (member_id, field, from_value, to_value, source, actor, authorised_via, reference, at)
         values ($1, 'block_lift', 'live', 'revoked', 'admin', $2, $3, $4, $5)`,
        [member.id, actor, input.authorisedVia, input.reference, now],
      );
      return { ...toPreferenceRow(row), revokedAt: iso(now), revokedBy: actor };
    });
  }

  // -- the member inbox (FR-51, AC-48, AC-55) ---------------------------------

  /**
   * One member's inbox read, pending first and then read, newest first within
   * each group. This read never sets `read_at`: only the member's own read
   * marks a message read (FR-51), so opening the drawer writes nothing.
   */
  async inboxFor(memberNo: string, cursor: string | undefined): Promise<NotificationInboxList> {
    const member = await memberByNo(this.db, memberNo);
    const params: unknown[] = [member.id];
    const where: string[] = [`g.member_id = $1`];

    const decoded = decodeCursor(cursor, {
      r: z.boolean(),
      c: z.string().datetime(),
      i: z.string().uuid(),
    });
    if (decoded) {
      // Pending first, then read: the group flag rises with `read_at is not
      // null`, so the keyset is (flag asc, created_at desc, id desc) written
      // out column by column - a row comparison cannot mix directions.
      params.push(decoded.r, decoded.c, decoded.i);
      const [r, c, i] = [
        `$${params.length - 2}::boolean`,
        `$${params.length - 1}::timestamptz`,
        `$${params.length}::uuid`,
      ];
      where.push(
        `((g.read_at is not null) > ${r}
          or ((g.read_at is not null) = ${r} and g.created_at < ${c})
          or ((g.read_at is not null) = ${r} and g.created_at = ${c} and g.id < ${i}))`,
      );
    }

    params.push(this.inboxPageSize + 1);
    const rows = await this.db.query<InboxRow>(
      `select ${INBOX_COLUMNS}
         from notification_messages g
         left join notification_slot_instances i on i.id = g.instance_id
         left join events e on e.id = g.event_id
        ${where.length ? `where ${where.join(' and ')}` : ''}
        order by (g.read_at is not null), g.created_at desc, g.id desc
        limit $${params.length}`,
      params,
    );

    const page = rows.slice(0, this.inboxPageSize);
    const last = page[page.length - 1];
    return {
      items: page.map(toInboxMessage),
      ...(rows.length > this.inboxPageSize && last
        ? {
            nextCursor: encodeCursor({
              r: last.read_at !== null,
              c: iso(last.created_at),
              i: last.id,
            }),
          }
        : {}),
    };
  }
}

/** One inbox message with its event and slot facts. */
interface InboxRow extends Row {
  id: string;
  kind: 'event' | 'system';
  title: string;
  body_text: string;
  event_id: string | null;
  event_name: string | null;
  instance_id: string | null;
  slot_kind: string | null;
  send_at: Date | string | null;
  created_at: Date | string;
  read_at: Date | string | null;
}

const INBOX_COLUMNS = `g.id, g.kind, g.title, g.body_text, g.event_id, e.name as event_name,
                       g.instance_id, i.kind as slot_kind, i.send_at, g.created_at, g.read_at`;

function toInboxMessage(row: InboxRow): NotificationInboxMessage {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    bodyText: row.body_text,
    eventId: row.event_id,
    eventName: row.event_name,
    instanceId: row.instance_id,
    slotKind: (row.slot_kind ?? null) as NotificationInboxMessage['slotKind'],
    sentAt: row.send_at ? iso(row.send_at) : null,
    createdAt: iso(row.created_at),
    readAt: row.read_at ? iso(row.read_at) : null,
  };
}
