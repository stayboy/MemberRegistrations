import { z } from 'zod';
import { ConflictError, NotFoundError, ValidationError } from '../errors/domain-errors.js';
import type { Db, ReadDb, Row } from '../db/sql.js';
import { displayName } from './notification-plans.js';
import { encodeCursor, decodeCursor, cursorTimestampSchema } from './cursors.js';
import { EVENT_PERIOD_IDS, type EventPeriodId } from '../schemas/events.js';
import { periodById } from '../domain/periods.js';
import {
  pickContact,
  type ContactFact,
  type DeliveryChannel,
} from '../domain/notifications/recipients.js';
import type { Senders } from '../messaging/senders.js';
import type {
  MemberNotificationSettings,
  NotificationInboxMessage,
  NotificationInboxList,
  NotificationMuteKind,
  NotificationPreferenceRevokeResult,
  NotificationPreferenceRow,
} from '../schemas/notifications.js';
import { ageInYears } from '../domain/age.js';

/**
 * The live preference surface (FR-44, FR-50; FR-51's drawer reads). This is
 * FR-44's one named exception: the officer page lists who declined a notice, by
 * name and number, because lifting a mute or block early means finding the
 * person who asked. Every read here is a personal-data read and answers
 * `Cache-Control: no-store`; every write revokes a row rather than deleting it
 * and records the lift's authorisation pair in
 * `notification_preference_events` (0038).
 */

/**
 * How a preference was set: the member's own USSD session or an officer at the
 * portal. Both paths write the same row, the same audit entry and the same
 * confirmation notice (N-10, FR-28).
 */
export type PreferenceSource = 'ussd' | 'admin';

export type PreferenceCadence = MemberNotificationSettings['cadence'];

export interface SetCadenceInput {
  cadence: PreferenceCadence;
}

export interface CreateMuteInput {
  scopeType: 'event' | 'period';
  /** The event id, or a named period id such as `communion-week` (N-10). */
  scopeId: string;
  durationDays: 30 | 90 | 365;
  /**
   * The narrowing (N-10, FR-27): the kinds this event mute covers. Undefined
   * is a whole-event mute; an event scope with all four kinds is stored as no
   * narrowing too. A period scope refuses kinds outright.
   */
  kinds?: readonly NotificationMuteKind[] | null;
  /** The officer's record of how the member authorised it (FR-50). */
  authorisedVia?: string | null;
  /** The member's own words; blank or absent is stored null. */
  reference?: string | null;
}

export interface CreateBlockInput {
  channel: DeliveryChannel;
  durationDays: 30 | 90 | 365;
  /** Trimmed, ≤200 characters; absent or blank is stored null. */
  reason?: string;
  /** The officer's record of how the member authorised it (FR-50). */
  authorisedVia?: string | null;
  /** The member's own words; blank or absent is stored null. */
  reference?: string | null;
}

/** The lift's authorisation pair; USSD passes none and both stay null. */
export interface PreferenceAuthorisationPair {
  authorisedVia?: string | null;
  reference?: string | null;
}

export interface NotificationPreferenceRepositoryOptions {
  /** The shared delivery ports; a null entry means the deployment cannot send that channel. */
  senders?: Senders;
  logger?: Pick<import('pino').Logger, 'warn'>;
  inboxPageSize?: number;
  /** Optional read handle for the pure-read settings/inbox/list methods; defaults to write. */
  readDb?: ReadDb;
}

const CADENCES: readonly PreferenceCadence[] = ['all', 'essential', 'minimal'];
const PREFERENCE_DURATIONS: readonly number[] = [30, 90, 365];
const DAY_MS = 86_400_000;

/** The best-unblocked-channel order (Q6): a local constant, not `DELIVERY_CHANNELS`. */
const NOTICE_CHANNEL_ORDER: readonly DeliveryChannel[] = ['email', 'whatsapp', 'sms'];

/** The canonical order a narrowing is stored in (N-10, FR-27; event-occurrence-media Q13). */
const MUTE_KIND_ORDER: readonly NotificationMuteKind[] = [
  'announce',
  'reminder',
  'starts',
  'last',
  'occurrence_opened',
  'activity_start',
  'media_posted',
];

const CHANNEL_LABEL: Record<DeliveryChannel, string> = {
  email: 'Email',
  whatsapp: 'WhatsApp',
  sms: 'SMS',
};

const MONTHS = [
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

/** `9 Dec 2026`, from the UTC calendar date (AGENTS §4). */
function formatDay(date: Date): string {
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()]} ${date.getUTCFullYear()}`;
}

/**
 * The block confirmation's copy (N-10, AC-22). One exported pure function, so
 * the tests assert the exact sentence the member receives. The reason clause
 * sits before the last sentence when an officer supplied one.
 */
export function blockNotice(
  channel: DeliveryChannel,
  expiresAt: Date,
  reason?: string,
): { title: string; body: string } {
  const label = CHANNEL_LABEL[channel];
  return {
    title: `${label} blocked`,
    body: `Your ${label} notifications are blocked until ${formatDay(expiresAt)}.${
      reason ? ` Reason: ${reason}.` : ''
    } Inbox messages still arrive.`,
  };
}

function assertCadence(cadence: string): void {
  if (!(CADENCES as readonly string[]).includes(cadence)) {
    throw new ValidationError('cadence must be one of all, essential, minimal', 'invalid_cadence');
  }
}

function assertDuration(durationDays: number): void {
  if (!PREFERENCE_DURATIONS.includes(durationDays)) {
    throw new ValidationError('duration must be 30, 90 or 365 days', 'invalid_duration');
  }
}

interface MemberRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
}

/** `select` for the member behind a `memberNo`; a missing member is a 404. */
async function memberByNo(db: ReadDb, memberNo: string): Promise<MemberRow> {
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
  gender: 'male' | 'female' | 'other' | 'undisclosed';
  dob: Date | string | null;
  scope_type: 'event' | 'period';
  scope_id: string;
  scope_name: string;
  kinds: NotificationMuteKind[] | null;
  expires_at: Date | string;
  source: 'ussd' | 'admin';
  authorised_via: 'in_person' | 'phone' | 'ussd_code' | null;
}

interface BlockRow extends Row {
  id: string;
  member_no: string;
  first_name: string | null;
  last_name: string | null;
  other_names: string | null;
  gender: 'male' | 'female' | 'other' | 'undisclosed';
  dob: Date | string | null;
  channel: 'email' | 'sms' | 'whatsapp';
  expires_at: Date | string;
  source: 'ussd' | 'admin';
  authorised_via: 'in_person' | 'phone' | 'ussd_code' | null;
}

interface ContactRow extends Row {
  id: string;
  kind: 'email' | 'phone' | 'whatsapp';
  value: string;
  display_order: number;
  verified_at: Date | string | null;
  created_at: Date | string;
}

function iso(value: Date | string): string {
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

/** The member's completed years in UTC, or null without a date of birth. */
function ageOf(dob: Date | string | null): number | null {
  if (dob === null || dob === undefined) return null;
  const iso = dob instanceof Date ? dob.toISOString().slice(0, 10) : String(dob);
  return ageInYears(iso);
}

/**
 * The officer's authorisation pair on a live row, as the wire carries it. The
 * create schemas admit `in_person` and `phone` only; a hand-written
 * `ussd_code` is a member's own handset action and reads as no officer pair,
 * which the row's `source` already states.
 */
function createAuthorisedVia(
  value: 'in_person' | 'phone' | 'ussd_code' | null,
): 'in_person' | 'phone' | null {
  return value === 'in_person' || value === 'phone' ? value : null;
}

function toPreferenceRow(row: MuteRow | BlockRow): NotificationPreferenceRow {
  if ('scope_type' in row) {
    const mute = row as MuteRow;
    return {
      id: mute.id,
      kind: mute.scope_type === 'event' ? 'event_mute' : 'period_mute',
      memberNo: mute.member_no,
      displayName: displayName(mute.first_name, mute.last_name, mute.other_names),
      gender: mute.gender,
      age: ageOf(mute.dob),
      scopeId: mute.scope_id,
      scope: mute.scope_name,
      channel: null,
      kinds: mute.kinds && mute.kinds.length > 0 ? [...mute.kinds] : null,
      expiresAt: iso(mute.expires_at),
      source: mute.source,
      authorisedVia: createAuthorisedVia(mute.authorised_via),
    };
  }
  return {
    id: row.id,
    kind: 'channel_block',
    memberNo: row.member_no,
    displayName: displayName(row.first_name, row.last_name, row.other_names),
    gender: row.gender,
    age: ageOf(row.dob),
    scopeId: null,
    scope: null,
    channel: row.channel,
    kinds: null,
    expiresAt: iso(row.expires_at),
    source: row.source,
    authorisedVia: createAuthorisedVia(row.authorised_via),
  };
}

/**
 * The create event's authorisation pair, joined beside a live row (FR-50,
 * FR-51). The pair is written when the row is created - never updated - so the
 * latest `*_create` event at or before the row's `created_at` is the one that
 * made it; a lift's pair is a later, different event and never overwrites it.
 * A member-set row and a legacy officer row with no pair both read null.
 */
const MUTE_AUTHORISED_VIA = `(
  select pe.authorised_via
    from notification_preference_events pe
   where pe.member_id = mu.member_id
     and pe.field = 'mute_create'
     and pe.to_value = mu.scope_type || ':' || mu.scope_id
     and pe.at <= mu.created_at
   order by pe.at desc, pe.id desc
   limit 1
) as authorised_via`;
const BLOCK_AUTHORISED_VIA = `(
  select pe.authorised_via
    from notification_preference_events pe
   where pe.member_id = b.member_id
     and pe.field = 'block_create'
     and pe.to_value = b.channel
     and pe.at <= b.created_at
   order by pe.at desc, pe.id desc
   limit 1
) as authorised_via`;

const MUTE_COLUMNS = `mu.id, mu.member_id, m.member_no, m.first_name, m.last_name, m.other_names,
                      m.gender, m.dob,
                      mu.scope_type, mu.scope_id, mu.scope_name, mu.kinds, mu.expires_at, mu.source,
                      ${MUTE_AUTHORISED_VIA}`;
const BLOCK_COLUMNS = `b.id, b.member_id, m.member_no, m.first_name, m.last_name, m.other_names,
                       m.gender, m.dob,
                       b.channel, b.expires_at, b.source,
                       ${BLOCK_AUTHORISED_VIA}`;

export class NotificationPreferenceRepository {
  private readonly senders: Senders;
  private readonly logger: Pick<import('pino').Logger, 'warn'> | undefined;
  private readonly inboxPageSize: number;
  private readonly readDb: ReadDb;

  constructor(
    private readonly db: Db,
    options: NotificationPreferenceRepositoryOptions = {},
  ) {
    this.senders = options.senders ?? { email: null, whatsapp: null, sms: null };
    this.logger = options.logger;
    this.inboxPageSize = options.inboxPageSize ?? 50;
    this.readDb = options.readDb ?? db;
  }

  /**
   * The live mutes and channel blocks (FR-44, AC-54). Live means neither
   * revoked nor expired; expired rows are invisible between maintenance sweeps
   * (the sweep revokes them with `revoked_by = 'system'`).
   */
  async list(now: Date = new Date()): Promise<NotificationPreferenceRow[]> {
    const mutes = await this.readDb.query<MuteRow>(
      `select ${MUTE_COLUMNS}
         from notification_mutes mu
         join members m on m.id = mu.member_id
        where mu.revoked_at is null and mu.expires_at > $1
        order by mu.created_at, mu.id`,
      [now],
    );
    const blocks = await this.readDb.query<BlockRow>(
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
    return this.settingsForOn(this.readDb, memberNo, now);
  }

  private async settingsForOn(
    db: ReadDb,
    memberNo: string,
    now: Date = new Date(),
  ): Promise<MemberNotificationSettings> {
    const member = await memberByNo(db, memberNo);
    const [setting] = await db.query<{
      cadence: string;
      updated_at: Date | string | null;
      quiet_from: string | null;
      quiet_hours: number | null;
      life_event_opt_out: boolean;
    }>(
      `select cadence, updated_at, quiet_from::text as quiet_from, quiet_hours,
              life_event_opt_out
         from member_notification_settings
        where member_id = $1`,
      [member.id],
    );
    const mutes = await db.query<MuteRow>(
      `select ${MUTE_COLUMNS}
         from notification_mutes mu
         join members m on m.id = mu.member_id
        where mu.member_id = $1 and mu.revoked_at is null and mu.expires_at > $2
        order by mu.created_at, mu.id`,
      [member.id, now],
    );
    const blocks = await db.query<BlockRow>(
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
      quietFrom: setting?.quiet_from ? setting.quiet_from.slice(0, 5) : null,
      quietHours: setting?.quiet_hours ?? null,
      lifeEventOptOut: setting?.life_event_opt_out === true,
      mutes: mutes.map(toPreferenceRow),
      blocks: blocks.map(toPreferenceRow),
    };
  }

  /**
   * Set the cadence (N-10, FR-26). A first write creates the row; every write
   * appends a `cadence` audit row with the prior value (`all` when there was no
   * row), even when the new value equals it. The return is the full settings
   * payload, so the caller never re-reads.
   */
  async setCadence(
    memberNo: string,
    input: SetCadenceInput,
    source: PreferenceSource,
    actor: string,
    now: Date = new Date(),
  ): Promise<MemberNotificationSettings> {
    assertCadence(input.cadence);
    const member = await memberByNo(this.db, memberNo);

    await this.db.transaction(async (tx) => {
      const [prior] = await tx.query<{ cadence: string }>(
        `select cadence from member_notification_settings where member_id = $1`,
        [member.id],
      );
      const from = prior?.cadence ?? 'all';
      await tx.query(
        `insert into member_notification_settings
           (member_id, cadence, updated_at, updated_by, updated_source)
         values ($1, $2, $3, $4, $5)
         on conflict (member_id) do update
           set cadence = excluded.cadence,
               updated_at = $3,
               updated_by = $4,
               updated_source = $5`,
        [member.id, input.cadence, now, actor, source],
      );
      await tx.query(
        `insert into notification_preference_events
           (member_id, field, from_value, to_value, source, actor, at)
         values ($1, 'cadence', $2, $3, $4, $5, $6)`,
        [member.id, from, input.cadence, source, actor, now],
      );
    });

    return this.settingsForOn(this.db, memberNo, now);
  }

  /**
   * Write one or more settings on the member's row: cadence, bounded quiet
   * hours (1-4 hours in the church timezone, absent = off) and the persistent
   * life-event opt-out. Every write appends one audit row per field.
   */
  async updateSettings(
    memberNo: string,
    input: {
      cadence?: PreferenceCadence;
      quietFrom?: string | null;
      quietHours?: number | null;
      lifeEventOptOut?: boolean;
    },
    source: PreferenceSource,
    actor: string,
    now: Date = new Date(),
  ): Promise<MemberNotificationSettings> {
    if (input.cadence !== undefined) assertCadence(input.cadence);
    if (input.quietHours !== undefined && input.quietHours !== null) {
      if (!Number.isInteger(input.quietHours) || input.quietHours < 1 || input.quietHours > 4) {
        throw new ValidationError(
          'quietHours must be between 1 and 4 hours',
          'invalid_quiet_hours',
        );
      }
    }
    if (input.quietFrom !== undefined && input.quietFrom !== null) {
      if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(input.quietFrom)) {
        throw new ValidationError('quietFrom must be a 24-hour time (HH:MM)');
      }
    }
    if (input.quietFrom !== undefined || input.quietHours !== undefined) {
      const fromSet = input.quietFrom !== undefined;
      const hoursSet = input.quietHours !== undefined;
      if (fromSet !== hoursSet) {
        throw new ValidationError('quietFrom and quietHours must be supplied together');
      }
      if ((input.quietFrom === null) !== (input.quietHours === null)) {
        throw new ValidationError(
          'quietFrom and quietHours must both be null to turn quiet hours off',
        );
      }
    }
    const member = await memberByNo(this.db, memberNo);
    await this.db.transaction(async (tx) => {
      const [prior] = await tx.query<{
        cadence: string;
        quiet_from: string | null;
        quiet_hours: number | null;
        life_event_opt_out: boolean;
      }>(
        `select cadence, quiet_from::text as quiet_from, quiet_hours, life_event_opt_out
           from member_notification_settings where member_id = $1`,
        [member.id],
      );
      const before = {
        cadence: prior?.cadence ?? 'all',
        quietFrom: prior?.quiet_from ? prior.quiet_from.slice(0, 5) : null,
        quietHours: prior?.quiet_hours ?? null,
        lifeEventOptOut: prior?.life_event_opt_out === true,
      };
      const nextCadence = input.cadence ?? before.cadence;
      const nextQuietFrom = input.quietFrom !== undefined ? input.quietFrom : before.quietFrom;
      const nextQuietHours = input.quietHours !== undefined ? input.quietHours : before.quietHours;
      const nextOptOut = input.lifeEventOptOut ?? before.lifeEventOptOut;

      await tx.query(
        `insert into member_notification_settings
           (member_id, cadence, quiet_from, quiet_hours, life_event_opt_out,
            updated_at, updated_by, updated_source)
         values ($1,$2,$3::time,$4::int,$5,$6,$7,$8)
         on conflict (member_id) do update
           set cadence = excluded.cadence,
               quiet_from = excluded.quiet_from,
               quiet_hours = excluded.quiet_hours,
               life_event_opt_out = excluded.life_event_opt_out,
               updated_at = excluded.updated_at,
               updated_by = excluded.updated_by,
               updated_source = excluded.updated_source`,
        [member.id, nextCadence, nextQuietFrom, nextQuietHours, nextOptOut, now, actor, source],
      );
      if (input.cadence !== undefined) {
        await tx.query(
          `insert into notification_preference_events
             (member_id, field, from_value, to_value, source, actor, at)
           values ($1, 'cadence', $2, $3, $4, $5, $6)`,
          [member.id, before.cadence, nextCadence, source, actor, now],
        );
      }
      if (input.quietFrom !== undefined || input.quietHours !== undefined) {
        await tx.query(
          `insert into notification_preference_events
             (member_id, field, from_value, to_value, source, actor, at)
           values ($1, 'quiet_hours', $2, $3, $4, $5, $6)`,
          [
            member.id,
            before.quietFrom && before.quietHours
              ? `${before.quietFrom}/${before.quietHours}`
              : 'off',
            nextQuietFrom && nextQuietHours ? `${nextQuietFrom}/${nextQuietHours}` : 'off',
            source,
            actor,
            now,
          ],
        );
      }
      if (input.lifeEventOptOut !== undefined) {
        await tx.query(
          `insert into notification_preference_events
             (member_id, field, from_value, to_value, source, actor, at)
           values ($1, 'life_event_opt_out', $2, $3, $4, $5, $6)`,
          [member.id, String(before.lifeEventOptOut), String(nextOptOut), source, actor, now],
        );
      }
    });
    return this.settingsForOn(this.db, memberNo, now);
  }

  /**
   * Mute an event or a period (N-10, FR-27). The scope name is snapshotted
   * here; a live row for the same scope is revoked first in the same
   * transaction, so a supersession never answers 409. The audit names the
   * scope, not the row id, and carries the officer's authorisation pair.
   *
   * The narrowing (N-10, FR-27) is a refinement of a selected event only: a
   * period mute covers every kind of every event in the period, so kinds on a
   * period are `422 invalid_mute_narrowing` and an empty list is `422
   * invalid_kinds`. All four kinds is the whole event, and it is stored as no
   * narrowing.
   */
  async createMute(
    memberNo: string,
    input: CreateMuteInput,
    source: PreferenceSource,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationPreferenceRow> {
    const member = await memberByNo(this.db, memberNo);
    if (input.scopeType !== 'event' && input.scopeType !== 'period') {
      throw new ValidationError('scopeType must be event or period', 'invalid_scope_type');
    }
    assertDuration(input.durationDays);

    const kinds = this.narrowing(input);
    const scopeName = await this.scopeName(input.scopeType, input.scopeId);
    const expiresAt = new Date(now.getTime() + input.durationDays * DAY_MS);

    const row = await this.db.transaction(async (tx) => {
      await tx.query(
        `update notification_mutes
            set revoked_at = $3, revoked_by = $4
          where member_id = $1 and scope_type = $2 and scope_id = $5 and revoked_at is null`,
        [member.id, input.scopeType, now, actor, input.scopeId],
      );
      const [inserted] = await tx.query<{ id: string }>(
        `insert into notification_mutes
           (member_id, scope_type, scope_id, scope_name, duration_days, expires_at, created_by,
            source, created_at, kinds)
         values ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         returning id`,
        [
          member.id,
          input.scopeType,
          input.scopeId,
          scopeName,
          input.durationDays,
          expiresAt,
          actor,
          source,
          now,
          kinds,
        ],
      );
      await tx.query(
        `insert into notification_preference_events
           (member_id, field, from_value, to_value, source, actor, authorised_via, reference, at)
         values ($1, 'mute_create', null, $2, $3, $4, $5, $6, $7)`,
        [
          member.id,
          `${input.scopeType}:${input.scopeId}`,
          source,
          actor,
          input.authorisedVia ?? null,
          input.reference ?? null,
          now,
        ],
      );
      const [created] = await tx.query<MuteRow>(
        `select ${MUTE_COLUMNS}
           from notification_mutes mu
           join members m on m.id = mu.member_id
          where mu.id = $1`,
        [inserted!.id],
      );
      return created!;
    });

    return toPreferenceRow(row);
  }

  /**
   * The narrowing a create stores (N-10, FR-27): null for a whole-event mute,
   * the canonical subset for a narrowed one. A period scope refuses kinds
   * outright, an empty list names no kind, and all four kinds is the whole
   * event - so it stores no narrowing either.
   */
  private narrowing(input: CreateMuteInput): NotificationMuteKind[] | null {
    const kinds = input.kinds;
    if (kinds === undefined || kinds === null) return null;
    if (input.scopeType !== 'event') {
      throw new ValidationError(
        'kinds narrow an event mute only, and this mute covers a period',
        'invalid_mute_narrowing',
      );
    }
    if (kinds.length === 0) {
      throw new ValidationError('kinds must name at least one kind', 'invalid_kinds');
    }
    const canonical = MUTE_KIND_ORDER.filter((kind) => kinds.includes(kind));
    if (canonical.length === MUTE_KIND_ORDER.length) return null;
    return canonical;
  }

  /**
   * Block a delivery channel for a stated duration (N-10, FR-28). The live
   * block on the same channel is revoked first (the partial unique index
   * requires it), the system inbox message and the audit are written in the
   * same transaction, and the notice send is attempted after the commit.
   */
  async createBlock(
    memberNo: string,
    input: CreateBlockInput,
    source: PreferenceSource,
    actor: string,
    now: Date = new Date(),
  ): Promise<NotificationPreferenceRow> {
    const member = await memberByNo(this.db, memberNo);
    if (!NOTICE_CHANNEL_ORDER.includes(input.channel)) {
      throw new ValidationError('channel must be email, whatsapp or sms', 'invalid_channel');
    }
    assertDuration(input.durationDays);

    const trimmed = input.reason?.trim() ?? '';
    if (trimmed.length > 200) {
      throw new ValidationError('reason must be 200 characters or fewer', 'reason_too_long');
    }
    const reason = trimmed.length > 0 ? trimmed : null;
    const expiresAt = new Date(now.getTime() + input.durationDays * DAY_MS);
    const notice = blockNotice(input.channel, expiresAt, reason ?? undefined);

    const row = await this.db.transaction(async (tx) => {
      await tx.query(
        `update member_channel_blocks
            set revoked_at = $3, revoked_by = $4
          where member_id = $1 and channel = $2 and revoked_at is null`,
        [member.id, input.channel, now, actor],
      );
      const [inserted] = await tx.query<{ id: string }>(
        `insert into member_channel_blocks
           (member_id, channel, reason, duration_days, expires_at, created_by, source, created_at)
         values ($1, $2, $3, $4, $5, $6, $7, $8)
         returning id`,
        [member.id, input.channel, reason, input.durationDays, expiresAt, actor, source, now],
      );
      await tx.query(
        `insert into notification_preference_events
           (member_id, field, from_value, to_value, source, actor, authorised_via, reference, at)
         values ($1, 'block_create', null, $2, $3, $4, $5, $6, $7)`,
        [
          member.id,
          input.channel,
          source,
          actor,
          input.authorisedVia ?? null,
          input.reference ?? null,
          now,
        ],
      );
      // The system message is the notice's durable record: no instance, no
      // event, so N-14's shape check and the no-delivery-row rule both hold.
      await tx.query(
        `insert into notification_messages (member_id, kind, title, body_text, created_at)
         values ($1, 'system', $2, $3, $4)`,
        [member.id, notice.title, notice.body, now],
      );
      const [created] = await tx.query<BlockRow>(
        `select ${BLOCK_COLUMNS}
           from member_channel_blocks b
           join members m on m.id = b.member_id
          where b.id = $1`,
        [inserted!.id],
      );
      return created!;
    });

    // After the commit (FR-28): a failed or impossible send never rolls the
    // block back and never fails the call.
    try {
      await this.sendBlockNotice(member.id, notice.title, notice.body, now);
    } catch {
      this.logger?.warn({ channel: input.channel }, 'block notice send failed');
    }

    return toPreferenceRow(row);
  }

  /** The scope's display name; a missing event or period is `422` (Q3). */
  private async scopeName(scopeType: 'event' | 'period', scopeId: string): Promise<string> {
    if (scopeType === 'event') {
      const [event] = await this.db.query<{ name: string }>(
        `select name from events where id::text = $1`,
        [scopeId],
      );
      if (!event)
        throw new ValidationError(`the event ${scopeId} was not found`, 'event_not_found');
      return event.name;
    }
    if (!(EVENT_PERIOD_IDS as readonly string[]).includes(scopeId)) {
      throw new ValidationError(`the period ${scopeId} was not found`, 'period_not_found');
    }
    return periodById(scopeId as EventPeriodId).name;
  }

  /**
   * The best-effort confirmation send (N-10, Q6): `email → WhatsApp → SMS`,
   * skipping a live-blocked channel, one whose sender is null in this
   * deployment, and one with no own contact. Own contacts only - no guardian
   * fallback - and exactly one send, then stop.
   */
  private async sendBlockNotice(
    memberId: string,
    title: string,
    body: string,
    now: Date,
  ): Promise<void> {
    const blocks = await this.db.query<{ channel: DeliveryChannel }>(
      `select channel
         from member_channel_blocks
        where member_id = $1 and revoked_at is null and expires_at > $2`,
      [memberId, now],
    );
    const blocked = new Set(blocks.map((row) => row.channel));

    const contacts = await this.db.query<ContactRow>(
      `select id, kind, value, display_order, verified_at, created_at
         from member_contacts
        where member_id = $1`,
      [memberId],
    );
    const facts: ContactFact[] = contacts.map((row) => ({
      id: row.id,
      memberId,
      kind: row.kind,
      value: row.value,
      displayOrder: row.display_order,
      verifiedAt: row.verified_at ? new Date(row.verified_at) : null,
      createdAt: new Date(row.created_at),
    }));

    for (const channel of NOTICE_CHANNEL_ORDER) {
      if (blocked.has(channel)) continue;
      if (channel === 'email') {
        const sender = this.senders.email;
        if (!sender) continue;
        const contact = pickContact(facts, 'email');
        if (!contact) continue;
        try {
          await sender.send(contact.value, title, body);
        } catch {
          this.logger?.warn({ channel }, 'block notice send failed');
        }
        return;
      }
      const sender = channel === 'whatsapp' ? this.senders.whatsapp : this.senders.sms;
      if (!sender) continue;
      const contact = pickContact(facts, channel);
      if (!contact) continue;
      try {
        await sender.send(contact.value, body);
      } catch {
        this.logger?.warn({ channel }, 'block notice send failed');
      }
      return;
    }
  }

  /**
   * Mark one message read (N-10, FR-51). Idempotent: the first `read_at` is
   * kept, so a second call returns the same message with the same instant. No
   * audit row - the member's read is not a preference write.
   */
  async markRead(
    memberNo: string,
    messageId: string,
    now: Date = new Date(),
  ): Promise<NotificationInboxMessage> {
    const member = await memberByNo(this.db, memberNo);
    const [existing] = await this.db.query<{ id: string }>(
      `select id from notification_messages where id = $1 and member_id = $2`,
      [messageId, member.id],
    );
    if (!existing) throw new NotFoundError(`Message ${messageId} was not found`);

    await this.db.query(
      `update notification_messages
          set read_at = coalesce(read_at, $3)
        where id = $1 and member_id = $2`,
      [messageId, member.id, now],
    );

    const [row] = await this.db.query<InboxRow>(
      `select ${INBOX_COLUMNS}
         from notification_messages g
         left join notification_slot_instances i on i.id = g.instance_id
         left join events e on e.id = g.event_id
        where g.id = $1 and g.member_id = $2`,
      [messageId, member.id],
    );
    if (!row) throw new NotFoundError(`Message ${messageId} was not found`);
    return toInboxMessage(row);
  }

  /** Mark every pending message read and report the number actually marked. */
  async readAll(memberNo: string, now: Date = new Date()): Promise<{ marked: number }> {
    const member = await memberByNo(this.db, memberNo);
    const rows = await this.db.query<{ id: string }>(
      `update notification_messages
          set read_at = $2
        where member_id = $1 and read_at is null
        returning id`,
      [member.id, now],
    );
    return { marked: rows.length };
  }

  /** Lift a live mute (FR-50, AC-54). The row is revoked, never deleted, and the
   * audit records the authorisation pair, the actor and the time. A second lift
   * - or a lift of an expired row - is `409 preference_not_live`.
   */
  async liftMute(
    memberNo: string,
    id: string,
    source: PreferenceSource,
    actor: string,
    input: PreferenceAuthorisationPair = {},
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
         values ($1, 'mute_lift', 'live', 'revoked', $2, $3, $4, $5, $6)`,
        [member.id, source, actor, input.authorisedVia ?? null, input.reference ?? null, now],
      );
      return { ...toPreferenceRow(row), revokedAt: iso(now), revokedBy: actor };
    });
  }

  /** Lift a live channel block (FR-50, AC-54); the mute and block lifts share the shape. */
  async liftBlock(
    memberNo: string,
    id: string,
    source: PreferenceSource,
    actor: string,
    input: PreferenceAuthorisationPair = {},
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
         values ($1, 'block_lift', 'live', 'revoked', $2, $3, $4, $5, $6)`,
        [member.id, source, actor, input.authorisedVia ?? null, input.reference ?? null, now],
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
  async inboxFor(
    memberNo: string,
    cursor: string | undefined,
    limit?: number,
  ): Promise<NotificationInboxList> {
    const member = await memberByNo(this.readDb, memberNo);
    const pageSize = limit ?? this.inboxPageSize;
    const params: unknown[] = [member.id];
    const where: string[] = [`g.member_id = $1`];

    const decoded = decodeCursor(cursor, {
      r: z.boolean(),
      c: cursorTimestampSchema,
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

    params.push(pageSize + 1);
    const rows = await this.readDb.query<InboxRow>(
      `select ${INBOX_COLUMNS}
         from notification_messages g
         left join notification_slot_instances i on i.id = g.instance_id
         left join events e on e.id = g.event_id
        ${where.length ? `where ${where.join(' and ')}` : ''}
        order by (g.read_at is not null), g.created_at desc, g.id desc
        limit $${params.length}`,
      params,
    );

    // The whole inbox's pending total, computed independently of the page: a
    // cursor past the last message returns no rows, and the total must still be
    // the member's unread count on every page (N-10).
    const [pending] = await this.readDb.query<{ n: number }>(
      `select count(*)::int as n
         from notification_messages
        where member_id = $1 and read_at is null`,
      [member.id],
    );

    const page = rows.slice(0, pageSize);
    const last = page[page.length - 1];
    return {
      items: page.map(toInboxMessage),
      pendingCount: pending?.n ?? 0,
      ...(rows.length > pageSize && last
        ? {
            nextCursor: encodeCursor({
              r: last.read_at !== null,
              // The exact microsecond value, never the JS Date's milliseconds:
              // a truncated cursor skips a row created later in the same
              // millisecond.
              c: last.created_at_exact,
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
  kind: 'event' | 'system' | 'reminder';
  title: string;
  body_text: string;
  event_id: string | null;
  event_name: string | null;
  instance_id: string | null;
  reminder_id: string | null;
  slot_kind: string | null;
  send_at: Date | string | null;
  created_at: Date | string;
  read_at: Date | string | null;
  /** Microsecond-exact `created_at`, for the cursor; `created_at` truncates to ms. */
  created_at_exact: string;
}

const INBOX_COLUMNS = `g.id, g.kind, g.title, g.body_text, g.event_id, e.name as event_name,
                       g.instance_id, g.reminder_id, i.kind as slot_kind, i.send_at,
                       g.created_at, g.read_at,
                       to_char(g.created_at at time zone 'UTC',
                               'YYYY-MM-DD"T"HH24:MI:SS.US"Z"') as created_at_exact`;

function toInboxMessage(row: InboxRow): NotificationInboxMessage {
  return {
    id: row.id,
    kind: row.kind,
    title: row.title,
    bodyText: row.body_text,
    eventId: row.event_id,
    eventName: row.event_name,
    instanceId: row.instance_id,
    reminderId: row.reminder_id,
    slotKind: (row.slot_kind ?? null) as NotificationInboxMessage['slotKind'],
    sentAt: row.send_at ? iso(row.send_at) : null,
    createdAt: iso(row.created_at),
    readAt: row.read_at ? iso(row.read_at) : null,
  };
}
