import {
  CodeInvalidError,
  ConflictError,
  NotFoundError,
  TooManyTriesError,
  ValidationError,
} from '../errors/domain-errors.js';
import type { Db, DbClient, Row } from '../db/sql.js';
import { DEFAULT_PUBLIC_BASE_URL } from '../config/env.js';
import {
  ACCESS_CODE_ATTEMPT_LIMIT,
  ACCESS_CODE_ATTEMPT_WINDOW_MINUTES,
  ACCESS_CODE_RATE_LIMIT_PREFIX,
  accessCodeHint,
  deriveAccessCodeStatus,
  generateAccessCode,
  hashAccessCode,
  isSixDigitAccessCode,
  normalizeAccessCode,
  occurrenceExpiryCap,
  occurrenceExpiryDefault,
} from '../domain/occurrence-access.js';
import { mediaShortCode, mediaShortDisplayUrl } from '../domain/occurrence-media.js';
import type {
  AccessCode,
  AccessCodeIssueInput,
  AccessCodeIssueResult,
  AccessCodeVoidInput,
} from '../schemas/occurrence-access.js';
import { loadOccurrenceContext, assertOccurrenceEligible } from './occurrence-shared.js';

/**
 * Occurrence access codes and the verified anonymous read engine
 * (member-registrations-verified-anonymous-access.md, Q3–Q7, Q10, Q14–Q17).
 *
 * Officer operations (issue/list/void) store only the domain-separated HMAC
 * hash and the masked display hint `NN***N` (never the plaintext). The
 * verified-read engine resolves a live code for an anonymous USSD
 * session, applies the live eligibility set and returns that one occurrence's
 * context, scheduled sub-activities and flagged live media. It creates no
 * member, registration, attendance, headcount, contribution or notification
 * rows; the only writes are the aggregate redemption count and the rate-limit
 * counter in `auth_rate_limits` under `event-access:<phoneHash>`.
 */

const ACCESS_CODE_COLUMNS = `
  id, occurrence_id, code_hint, issued_by, issued_at, expires_at, voided_at,
  voided_by, void_reason, redemption_count, last_redeemed_at`;

export type AccessEventAction =
  'media_flag_set' | 'media_flag_cleared' | 'code_issued' | 'code_voided' | 'code_superseded';

export interface AccessEventInput {
  occurrenceId: string;
  mediaItemId?: string | null;
  accessCodeId?: string | null;
  action: AccessEventAction;
  actor: string;
  at: Date;
  reason?: string | null;
}

/** Append one actor/time audit row; the only writer of `occurrence_access_events`. */
export async function appendAccessEvent(client: DbClient, event: AccessEventInput): Promise<void> {
  await client.query(
    `insert into occurrence_access_events
       (occurrence_id, media_item_id, access_code_id, action, actor, at, reason)
     values ($1, $2, $3, $4, $5, $6, $7)`,
    [
      event.occurrenceId,
      event.mediaItemId ?? null,
      event.accessCodeId ?? null,
      event.action,
      event.actor,
      event.at,
      event.reason ?? null,
    ],
  );
}

interface AccessCodeRow extends Row {
  id: string;
  occurrence_id: string;
  code_hint: string | null;
  issued_by: string;
  issued_at: Date | string;
  expires_at: Date | string;
  voided_at: Date | string | null;
  voided_by: string | null;
  void_reason: string | null;
  redemption_count: number | string;
  last_redeemed_at: Date | string | null;
}

interface LiveOccurrenceRow extends Row {
  occurrence_id: string;
  event_id: string;
  event_name: string;
  event_status: string;
  event_timezone: string;
  event_type: string;
  occurrence_source: string | null;
  occurrence_date: string;
  occurrence_status: string;
  occurrence_member_id: string | null;
  venue: string;
  start_time: string | null;
  end_time: string | null;
}

interface SubActivityRow extends Row {
  id: string;
  name: string;
  start_time: string;
  end_time: string | null;
}

interface MediaRow extends Row {
  id: string;
  title: string;
  kind: 'link' | 'pdf';
  token: string;
}

export interface VerifiedSubActivity {
  id: string;
  name: string;
  startTime: string;
  endTime: string | null;
}

export interface VerifiedMediaItem {
  id: string;
  title: string;
  kind: 'link' | 'pdf';
  /** `<short-host>/<10-char code>`, no scheme; matches the member USSD media shape. */
  shortPath: string;
}

export interface VerifiedOccurrenceAccess {
  codeId: string;
  occurrenceId: string;
  eventId: string;
  eventName: string;
  occurrenceDate: string;
  timezone: string;
  startTime: string | null;
  endTime: string | null;
  venue: string;
  subActivities: VerifiedSubActivity[];
  media: VerifiedMediaItem[];
}

function iso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function clock(value: string | null | undefined): string | null {
  if (!value) return null;
  return value.slice(0, 5);
}

function toAccessCode(row: AccessCodeRow, now: Date): AccessCode {
  return {
    id: row.id,
    occurrenceId: row.occurrence_id,
    status: deriveAccessCodeStatus({ voidedAt: row.voided_at, expiresAt: row.expires_at }, now),
    issuedBy: row.issued_by,
    issuedAt: iso(row.issued_at)!,
    expiresAt: iso(row.expires_at)!,
    voidedAt: iso(row.voided_at),
    voidedBy: row.voided_by,
    voidReason: row.void_reason,
    redemptionCount: Number(row.redemption_count),
    lastRedeemedAt: iso(row.last_redeemed_at),
    codeHint: row.code_hint,
  };
}

const LIVE_CONTEXT_SELECT = `
  select o.id as occurrence_id, e.id as event_id, e.name as event_name,
         e.status as event_status, e.timezone as event_timezone, e.event_type,
         e.occurrence_source, o.date::text as occurrence_date,
         o.status as occurrence_status, o.member_id as occurrence_member_id,
         o.venue, coalesce(o.start_time, e.start_time) as start_time,
         coalesce(o.end_time, e.end_time) as end_time
    from event_occurrences o
    join events e on e.id = o.event_id
   where o.id = $1`;

async function loadLiveOccurrence(
  client: DbClient,
  occurrenceId: string,
): Promise<LiveOccurrenceRow | undefined> {
  const [row] = await client.query<LiveOccurrenceRow>(`${LIVE_CONTEXT_SELECT}`, [occurrenceId]);
  return row;
}

/**
 * Live eligibility (Q14): unvoided, unexpired code active from issued_at, a
 * shared non-member-date non-cancelled occurrence of an active event, and an
 * anonymous caller. Audience restriction does not block (Q10).
 */
function assertLiveAccess(
  code: AccessCodeRow,
  context: LiveOccurrenceRow | undefined,
  anonymous: boolean,
  now: Date,
): asserts context is LiveOccurrenceRow {
  if (!anonymous) throw new CodeInvalidError();
  if (!context) throw new CodeInvalidError();
  if (code.voided_at !== null) throw new CodeInvalidError();
  const issuedAt = new Date(iso(code.issued_at)!);
  if (issuedAt.getTime() > now.getTime()) throw new CodeInvalidError();
  const expiresAt = new Date(iso(code.expires_at)!);
  if (expiresAt.getTime() <= now.getTime()) throw new CodeInvalidError();
  if (context.occurrence_member_id !== null) throw new CodeInvalidError();
  if (context.event_type === 'non_attended' && context.occurrence_source === 'member_date') {
    throw new CodeInvalidError();
  }
  if (context.occurrence_status === 'cancelled') throw new CodeInvalidError();
  if (context.event_status !== 'active') throw new CodeInvalidError();
}

export class OccurrenceAccessCodeRepository {
  private readonly mediaShortBaseUrl: string;
  private readonly codeFactory: () => string;

  constructor(
    private readonly db: Db,
    private readonly codePepper: string,
    options: { mediaShortBaseUrl?: string; codeFactory?: () => string } = {},
  ) {
    this.mediaShortBaseUrl = options.mediaShortBaseUrl ?? DEFAULT_PUBLIC_BASE_URL;
    this.codeFactory = options.codeFactory ?? generateAccessCode;
  }

  /** Issue a new code, atomically superseding any currently active code. */
  async issue(
    eventId: string,
    occurrenceId: string,
    input: AccessCodeIssueInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<AccessCodeIssueResult> {
    let requestedExpiry: Date | undefined;
    if (input.expiresAt !== undefined) {
      requestedExpiry = new Date(input.expiresAt);
      if (Number.isNaN(requestedExpiry.getTime())) {
        throw new ValidationError('expiresAt must be an ISO-8601 instant', 'validation_error');
      }
    }

    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      // Eligibility is reported on every access-code route before lifecycle state (Q18).
      assertOccurrenceEligible(context);
      if (context.event_status === 'archived') {
        throw new ConflictError('An archived event is read-only', 'event_archived');
      }
      if (context.occurrence_status === 'cancelled') {
        throw new ConflictError('A cancelled occurrence is read-only', 'occurrence_cancelled');
      }
      if (context.event_status !== 'active') {
        throw new ConflictError(
          'Issuing an occurrence access code needs an active event',
          'event_not_active',
        );
      }

      // Serialise concurrent issuance on the occurrence so at most one code is active.
      await tx.query(`select id from event_occurrences where id = $1 for update`, [occurrenceId]);

      const facts = {
        date: context.occurrence_date,
        timezone: context.event_timezone,
        endTime: context.end_time,
      };
      const defaultExpiry = occurrenceExpiryDefault(facts);
      const cap = occurrenceExpiryCap(facts);
      let expiresAt: Date;
      if (requestedExpiry) {
        if (requestedExpiry.getTime() <= now.getTime()) {
          throw new ValidationError('expiresAt must be a future instant', 'validation_error');
        }
        if (requestedExpiry.getTime() > cap.getTime()) {
          throw new ValidationError(
            `expiresAt must be no later than occurrence end + 7 days (${cap.toISOString()})`,
            'validation_error',
          );
        }
        expiresAt = requestedExpiry;
      } else {
        if (now.getTime() >= defaultExpiry.getTime()) {
          throw new ValidationError(
            'expiresAt is required because the occurrence has already ended',
            'validation_error',
          );
        }
        expiresAt = defaultExpiry;
      }
      if (now.getTime() >= cap.getTime()) {
        throw new ValidationError(
          'No future expiry remains within seven days of the occurrence end',
          'validation_error',
        );
      }

      const superseded = await tx.query<{ id: string }>(
        `update occurrence_access_codes
            set voided_at = $2, voided_by = $3, void_reason = 'superseded'
          where occurrence_id = $1
            and voided_at is null
            and expires_at > $2
          returning id`,
        [occurrenceId, now, actor],
      );
      for (const row of superseded) {
        await appendAccessEvent(tx, {
          occurrenceId,
          accessCodeId: row.id,
          action: 'code_superseded',
          actor,
          at: now,
        });
      }

      let inserted: AccessCodeRow | undefined;
      let plaintext: string | undefined;
      for (let attempt = 0; attempt < 1000; attempt += 1) {
        const candidate = this.codeFactory();
        if (!isSixDigitAccessCode(candidate)) {
          throw new Error('The occurrence access code factory must return six ASCII digits');
        }
        const rows = await tx.query<AccessCodeRow>(
          `insert into occurrence_access_codes
             (occurrence_id, code_hash, code_hint, issued_by, issued_at, expires_at)
           values ($1, $2, $3, $4, $5, $6)
           on conflict (code_hash) do nothing
           returning ${ACCESS_CODE_COLUMNS}`,
          [
            occurrenceId,
            hashAccessCode(candidate, this.codePepper),
            accessCodeHint(candidate),
            actor,
            now,
            expiresAt,
          ],
        );
        if (rows.length > 0) {
          inserted = rows[0];
          plaintext = candidate;
          break;
        }
      }
      if (!inserted || plaintext === undefined) {
        throw new Error('Could not mint a unique occurrence access code');
      }

      await appendAccessEvent(tx, {
        occurrenceId,
        accessCodeId: inserted.id,
        action: 'code_issued',
        actor,
        at: now,
      });

      return { code: plaintext, item: toAccessCode(inserted, now) };
    });
  }

  /** List access-code metadata newest first, never the hash or plaintext. */
  async list(eventId: string, occurrenceId: string, now: Date = new Date()): Promise<AccessCode[]> {
    const context = await loadOccurrenceContext(this.db, eventId, occurrenceId);
    assertOccurrenceEligible(context);
    const rows = await this.db.query<AccessCodeRow>(
      `select ${ACCESS_CODE_COLUMNS}
         from occurrence_access_codes
        where occurrence_id = $1
        order by issued_at desc, id desc`,
      [occurrenceId],
    );
    return rows.map((row) => toAccessCode(row, now));
  }

  /** Void an active code; allowed on archived/cancelled history as safe revocation. */
  async void(
    eventId: string,
    occurrenceId: string,
    codeId: string,
    input: AccessCodeVoidInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<AccessCode> {
    let reason: string | null = null;
    if (input.reason !== undefined) {
      reason = input.reason.trim();
      if (reason.length < 1 || reason.length > 500) {
        throw new ValidationError('reason must be 1-500 trimmed characters', 'validation_error');
      }
    }

    return this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertOccurrenceEligible(context);
      const [row] = await tx.query<AccessCodeRow>(
        `select ${ACCESS_CODE_COLUMNS}
           from occurrence_access_codes
          where id = $1 and occurrence_id = $2
          for update`,
        [codeId, occurrenceId],
      );
      if (!row) throw new NotFoundError(`Access code ${codeId} was not found`);
      const status = deriveAccessCodeStatus(
        { voidedAt: row.voided_at, expiresAt: row.expires_at },
        now,
      );
      if (status !== 'active') {
        throw new ConflictError(
          status === 'voided'
            ? 'The access code has already been voided'
            : 'The access code has expired',
          'code_not_active',
        );
      }
      const [updated] = await tx.query<AccessCodeRow>(
        `update occurrence_access_codes
            set voided_at = $2, voided_by = $3, void_reason = $4
          where id = $1
          returning ${ACCESS_CODE_COLUMNS}`,
        [codeId, now, actor, reason],
      );
      await appendAccessEvent(tx, {
        occurrenceId,
        accessCodeId: codeId,
        action: 'code_voided',
        actor,
        at: now,
        reason,
      });
      return toAccessCode(updated!, now);
    });
  }

  private async consumeRedemptionAttempt(phoneHash: string): Promise<boolean> {
    const [row] = await this.db.query<{ count: number }>(
      `insert into auth_rate_limits (key, window_start, count)
       values ($1, now(), 1)
       on conflict (key) do update
          set count = case
                when auth_rate_limits.window_start <
                  now() - make_interval(mins => $2::int)
                  then 1
                else auth_rate_limits.count + 1
              end,
              window_start = case
                when auth_rate_limits.window_start <
                  now() - make_interval(mins => $2::int)
                  then now()
                else auth_rate_limits.window_start
              end
       returning count`,
      [`${ACCESS_CODE_RATE_LIMIT_PREFIX}${phoneHash}`, ACCESS_CODE_ATTEMPT_WINDOW_MINUTES],
    );
    return (row?.count ?? 0) <= ACCESS_CODE_ATTEMPT_LIMIT;
  }

  /**
   * Redeem an access code for an anonymous session: consumes one attempt in
   * `event-access:<phoneHash>` (5 per 15 minutes), checks live eligibility,
   * increments the aggregate redemption once for this verification and returns
   * the occurrence context, scheduled sub-activities and flagged live media.
   * Every invalid outcome throws the same generic `code_invalid`; over the
   * limit throws `too_many_tries` without checking the code.
   */
  async redeem(
    input: { code: string; phoneHash: string; anonymous: boolean },
    now: Date = new Date(),
  ): Promise<VerifiedOccurrenceAccess> {
    if (!(await this.consumeRedemptionAttempt(input.phoneHash))) {
      throw new TooManyTriesError();
    }
    const normalized = normalizeAccessCode(input.code);
    if (!normalized) throw new CodeInvalidError();
    if (!input.anonymous) throw new CodeInvalidError();
    const codeHash = hashAccessCode(normalized, this.codePepper);

    return this.db.transaction(async (tx) => {
      const [code] = await tx.query<AccessCodeRow>(
        `select ${ACCESS_CODE_COLUMNS}
           from occurrence_access_codes
          where code_hash = $1
          for update`,
        [codeHash],
      );
      if (!code) throw new CodeInvalidError();
      const context = await loadLiveOccurrence(tx, code.occurrence_id);
      assertLiveAccess(code, context, input.anonymous, now);
      await tx.query(
        `update occurrence_access_codes
            set redemption_count = redemption_count + 1, last_redeemed_at = $2
          where id = $1`,
        [code.id, now],
      );
      return this.loadVerified(tx, code.id, code.occurrence_id, context, now);
    });
  }

  /**
   * Re-run the live eligibility checks for an already-verified session without
   * incrementing the redemption aggregate (repeated frames are idempotent).
   */
  async readVerified(
    input: { codeId: string; occurrenceId: string; anonymous: boolean },
    now: Date = new Date(),
  ): Promise<VerifiedOccurrenceAccess> {
    if (!input.anonymous) throw new CodeInvalidError();
    const [code] = await this.db.query<AccessCodeRow>(
      `select ${ACCESS_CODE_COLUMNS}
         from occurrence_access_codes
        where id = $1 and occurrence_id = $2`,
      [input.codeId, input.occurrenceId],
    );
    if (!code) throw new CodeInvalidError();
    const context = await loadLiveOccurrence(this.db, input.occurrenceId);
    assertLiveAccess(code, context, input.anonymous, now);
    return this.loadVerified(this.db, code.id, input.occurrenceId, context, now);
  }

  private async loadVerified(
    client: DbClient,
    codeId: string,
    occurrenceId: string,
    context: LiveOccurrenceRow,
    now: Date,
  ): Promise<VerifiedOccurrenceAccess> {
    const subActivities = await client.query<SubActivityRow>(
      `select id, name, start_time::text as start_time, end_time::text as end_time
         from occurrence_sub_activities
        where occurrence_id = $1 and status = 'scheduled'
        order by start_time, created_at, id`,
      [occurrenceId],
    );
    const media = await client.query<MediaRow>(
      `select i.id, i.title, i.kind, i.token
         from occurrence_media_items i
        where i.occurrence_id = $1
          and i.status = 'published'
          and i.withdrawn_at is null
          and (i.visible_until is null or i.visible_until > $2)
          and i.allow_verified_anonymous = true
        order by i.posted_at, i.id`,
      [occurrenceId, now],
    );

    return {
      codeId,
      occurrenceId,
      eventId: context.event_id,
      eventName: context.event_name,
      occurrenceDate: context.occurrence_date,
      timezone: context.event_timezone,
      startTime: clock(context.start_time),
      endTime: clock(context.end_time),
      venue: context.venue,
      subActivities: subActivities.map((row) => ({
        id: row.id,
        name: row.name,
        startTime: clock(row.start_time)!,
        endTime: clock(row.end_time),
      })),
      media: media.map((row) => {
        const short = mediaShortCode(row.token);
        return {
          id: row.id,
          title: row.title,
          kind: row.kind,
          shortPath: mediaShortDisplayUrl(this.mediaShortBaseUrl, short),
        };
      }),
    };
  }
}
