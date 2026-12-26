import { createHash, randomBytes } from 'node:crypto';
import {
  ConflictError,
  NotFoundError,
  PdfTooLargeError,
  UnsupportedPdfError,
  ValidationError,
} from '../errors/domain-errors.js';
import type { Db, DbClient, ReadDb, Row as DbRow } from '../db/sql.js';
import type { Queue } from '../queue/port.js';
import type { AssetStore } from '../storage/asset-store.js';
import {
  decodeMediaShortCode,
  isValidHttpsLink,
  isPdfBytes,
  MEDIA_PDF_MAX_BYTES,
  mediaShortAbsoluteUrl,
  mediaShortCode,
  mediaTokenPrefix,
  mediaUrlPath,
  type OccurrenceMediaKind,
} from '../domain/occurrence-media.js';
import { DEFAULT_PUBLIC_BASE_URL } from '../config/env.js';
import type {
  MemberOccurrenceMedia,
  OccurrenceMediaCreateInput,
  OccurrenceMediaItem,
  OccurrenceMediaMutationResult,
  OccurrenceMediaPatchInput,
  OccurrenceMediaPdfQuery,
  OccurrenceMediaPostInput,
  OccurrenceMediaReplaceInput,
  OccurrenceMediaWithdrawInput,
} from '../schemas/occurrence-media.js';
import {
  assertAuthorableOccurrence,
  assertOccurrenceEligible,
  eventToday,
  loadOccurrenceContext,
  type OccurrenceContextRow,
} from './occurrence-shared.js';
import { appendAccessEvent } from './occurrence-access-codes.js';
import { enqueueTriggerInstance, fireTrigger, previewTrigger } from './occurrence-triggers.js';
import { occurrenceVisibleToMember, memberViewer } from './occurrence-visibility.js';

/**
 * Occurrence media: items owned by one occurrence or sub-activity, immutable
 * content revisions under one stable token, draft -> Post (one-shot
 * media_posted) -> withdraw (Q8, Q15–Q18, Q22–Q25).
 */

const COLUMNS = `
  i.id, i.occurrence_id, i.sub_activity_id, s.name as sub_activity_name, i.kind, i.title,
  i.description, i.status, i.visible_until, i.allow_verified_anonymous, i.token,
  i.posted_at, i.posted_by, i.withdrawn_at, i.withdrawn_by, i.withdraw_reason,
  i.copied_from_item_id, i.created_by, i.created_at, i.updated_by, i.updated_at,
  r.id as revision_id, r.revision, r.link_url, r.content_type, r.byte_size, r.sha256,
  r.storage, r.storage_key, r.bytes`;

interface ItemRow extends DbRow {
  id: string;
  occurrence_id: string;
  sub_activity_id: string | null;
  sub_activity_name: string | null;
  kind: OccurrenceMediaKind;
  title: string;
  description: string | null;
  status: 'draft' | 'published' | 'withdrawn';
  visible_until: Date | string | null;
  allow_verified_anonymous: boolean;
  token: string;
  posted_at: Date | string | null;
  posted_by: string | null;
  withdrawn_at: Date | string | null;
  withdrawn_by: string | null;
  withdraw_reason: string | null;
  copied_from_item_id: string | null;
  created_by: string;
  created_at: Date | string;
  updated_by: string;
  updated_at: Date | string;
  revision_id: string;
  revision: number;
  link_url: string | null;
  content_type: string | null;
  byte_size: number | null;
  sha256: string | null;
  storage: string | null;
  storage_key: string | null;
  bytes: Uint8Array | null;
}

interface RevisionRow extends DbRow {
  id: string;
  item_id: string;
  revision: number;
  kind: OccurrenceMediaKind;
  title: string;
  description: string | null;
  link_url: string | null;
  storage: string | null;
  storage_key: string | null;
  bytes: Uint8Array | null;
  content_type: string | null;
  byte_size: number | null;
  sha256: string | null;
}

const ITEM_SELECT = `
  select ${COLUMNS}
    from occurrence_media_items i
    left join occurrence_sub_activities s on s.id = i.sub_activity_id
    join lateral (
      select id, revision, link_url, content_type, byte_size, sha256, storage, storage_key, bytes
        from occurrence_media_revisions r
       where r.item_id = i.id
       order by r.revision desc
       limit 1
    ) r on true`;

function iso(value: Date | string | null | undefined): string | null {
  if (value === null || value === undefined) return null;
  return value instanceof Date ? value.toISOString() : new Date(value).toISOString();
}

function toItem(row: ItemRow, mediaShortBaseUrl: string): OccurrenceMediaItem {
  const short = mediaShortCode(row.token);
  return {
    id: row.id,
    occurrenceId: row.occurrence_id,
    subActivityId: row.sub_activity_id,
    subActivityName: row.sub_activity_name,
    kind: row.kind,
    title: row.title,
    description: row.description,
    status: row.status,
    visibleUntil: iso(row.visible_until),
    allowVerifiedAnonymous: row.allow_verified_anonymous === true,
    token: row.token,
    shortToken: short,
    url: mediaUrlPath(row.token),
    shortUrl: mediaShortAbsoluteUrl(mediaShortBaseUrl, short),
    revision: Number(row.revision),
    content: {
      linkUrl: row.link_url,
      contentType: row.content_type,
      byteSize: row.byte_size === null ? null : Number(row.byte_size),
      sha256: row.sha256,
    },
    postedAt: iso(row.posted_at),
    postedBy: row.posted_by,
    withdrawnAt: iso(row.withdrawn_at),
    withdrawnBy: row.withdrawn_by,
    withdrawReason: row.withdraw_reason,
    copiedFromItemId: row.copied_from_item_id,
    createdBy: row.created_by,
    createdAt: iso(row.created_at)!,
    updatedBy: row.updated_by,
    updatedAt: iso(row.updated_at)!,
  };
}

async function loadItem(client: DbClient, occurrenceId: string, itemId: string): Promise<ItemRow> {
  const [row] = await client.query<ItemRow>(
    `${ITEM_SELECT} where i.id = $1 and i.occurrence_id = $2`,
    [itemId, occurrenceId],
  );
  if (!row) throw new NotFoundError(`Media ${itemId} was not found`);
  return row;
}

async function loadRevision(client: DbClient, revisionId: string): Promise<RevisionRow> {
  const [row] = await client.query<RevisionRow>(
    `select id, item_id, revision, kind, title, description, link_url, storage, storage_key,
            bytes, content_type, byte_size, sha256
       from occurrence_media_revisions where id = $1`,
    [revisionId],
  );
  if (!row) throw new NotFoundError(`Media revision ${revisionId} was not found`);
  return row;
}

function newToken(): string {
  return randomBytes(32).toString('hex');
}

/** One per-client-IP fixed window for the public media routes: 60/min/IP. */
export const PUBLIC_MEDIA_RATE_LIMIT = 60;
export const PUBLIC_MEDIA_RATE_WINDOW_MINUTES = 1;

function storeTokenForRevision(token: string, revision: number): string {
  return revision === 1 ? token : `${token}-r${revision}`;
}

function triggerTokenFor(
  revision: { storage_key: string | null },
  token: string,
  rev: number,
): string {
  return revision.storage_key ?? storeTokenForRevision(token, rev);
}

async function assertSubActivity(
  client: DbClient,
  occurrenceId: string,
  subActivityId: string | null | undefined,
): Promise<void> {
  if (!subActivityId) return;
  const [row] = await client.query<{ id: string }>(
    `select id from occurrence_sub_activities where id = $1 and occurrence_id = $2`,
    [subActivityId, occurrenceId],
  );
  if (!row) {
    throw new ValidationError(
      `subActivityId ${subActivityId} does not belong to this occurrence`,
      'sub_activity_not_found',
    );
  }
}

function pdfSupported(contentType: string | undefined, bytes: Uint8Array): void {
  if (bytes.length === 0) {
    throw new UnsupportedPdfError('The PDF payload is empty');
  }
  if (bytes.length > MEDIA_PDF_MAX_BYTES) {
    throw new PdfTooLargeError();
  }
  const type = (contentType ?? '').split(';')[0]!.trim().toLowerCase();
  if (type !== 'application/pdf' && type !== '') {
    throw new UnsupportedPdfError('The PDF must be application/pdf');
  }
  if (!isPdfBytes(bytes)) {
    throw new UnsupportedPdfError('The upload is not a PDF (missing the %PDF- magic bytes)');
  }
}

export class OccurrenceMediaRepository {
  private readonly mediaShortBaseUrl: string;
  private readonly tokenFactory: () => string;
  private readonly readDb: ReadDb;

  constructor(
    private readonly db: Db,
    private readonly assetStore: AssetStore,
    private readonly queue?: Queue,
    options: { mediaShortBaseUrl?: string; tokenFactory?: () => string; readDb?: ReadDb } = {},
  ) {
    this.mediaShortBaseUrl = options.mediaShortBaseUrl ?? DEFAULT_PUBLIC_BASE_URL;
    this.tokenFactory = options.tokenFactory ?? newToken;
    this.readDb = options.readDb ?? db;
  }

  /** Mint a token whose 12-hex prefix is not already used (no alias table). */
  private async mintToken(client: DbClient): Promise<string> {
    for (let attempt = 0; attempt < 1000; attempt += 1) {
      const token = this.tokenFactory();
      if (!/^[a-f0-9]{64}$/.test(token)) {
        throw new Error('The occurrence-media token factory must return 64 lowercase hex chars');
      }
      const [existing] = await client.query<{ id: string }>(
        `select id from occurrence_media_items where token like $1 limit 1`,
        [`${mediaTokenPrefix(token)}%`],
      );
      if (!existing) return token;
    }
    throw new Error('Could not mint a unique occurrence-media token prefix');
  }

  /** Fixed-window public media limiter; false means the caller is over the limit. */
  async consumePublicRateLimit(ip: string): Promise<boolean> {
    const [row] = await this.db.query<{ count: number }>(
      `insert into auth_rate_limits (key, window_start, count)
       values ($1, now(), 1)
       on conflict (key) do update
          set count = case
                when auth_rate_limits.window_start < now() - make_interval(mins => $2::int)
                  then 1
                else auth_rate_limits.count + 1
              end,
              window_start = case
                when auth_rate_limits.window_start < now() - make_interval(mins => $2::int)
                  then now()
                else auth_rate_limits.window_start
              end
       returning count`,
      [`m:${ip}`, PUBLIC_MEDIA_RATE_WINDOW_MINUTES],
    );
    if (!row) return false;
    return row.count <= PUBLIC_MEDIA_RATE_LIMIT;
  }

  async list(eventId: string, occurrenceId: string): Promise<OccurrenceMediaItem[]> {
    await loadOccurrenceContext(this.readDb, eventId, occurrenceId);
    const rows = await this.readDb.query<ItemRow>(
      `${ITEM_SELECT}
        where i.occurrence_id = $1
        order by i.created_at, i.id`,
      [occurrenceId],
    );
    return rows.map((row) => toItem(row, this.mediaShortBaseUrl));
  }

  /** Create a draft link or PDF; Copy to future occurrences adds separate drafts. */
  async create(
    eventId: string,
    occurrenceId: string,
    input:
      | (OccurrenceMediaCreateInput & { kind: 'link' })
      | (OccurrenceMediaPdfQuery & { kind: 'pdf'; bytes: Uint8Array; contentType?: string }),
    actor: string,
    now: Date = new Date(),
  ): Promise<OccurrenceMediaMutationResult> {
    if (input.kind === 'link' && !isValidHttpsLink(input.linkUrl)) {
      throw new ValidationError('linkUrl must be an https URL with a host', 'invalid_link_url');
    }
    if (input.kind === 'pdf') {
      pdfSupported(input.contentType, input.bytes);
    }
    const visibleUntil =
      input.visibleUntil === undefined || input.visibleUntil === null
        ? null
        : new Date(input.visibleUntil);
    if (visibleUntil && Number.isNaN(visibleUntil.getTime())) {
      throw new ValidationError('visibleUntil must be an ISO-8601 instant', 'validation_error');
    }
    const copy = input.copyToFutureOccurrences === true || input.copyToFutureOccurrences === 'true';

    const token = await this.mintToken(this.db);
    let storage: string | null = null;
    let storageKey: string | null = null;
    let bytes: Uint8Array | null = null;
    let contentType: string | null = null;
    let byteSize: number | null = null;
    let sha256: string | null = null;
    let linkUrl: string | null = null;

    if (input.kind === 'pdf') {
      const write = await this.assetStore.save('media', token, input.bytes, 'application/pdf');
      storage = this.assetStore.storage;
      storageKey = write.storageKey;
      bytes = write.inlineBytes;
      contentType = 'application/pdf';
      byteSize = input.bytes.length;
      sha256 = createHash('sha256').update(input.bytes).digest('hex');
    } else {
      linkUrl = input.linkUrl;
    }

    const result = await this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      await assertSubActivity(tx, occurrenceId, input.subActivityId ?? null);
      const [item] = await tx.query<{ id: string }>(
        `insert into occurrence_media_items
           (occurrence_id, sub_activity_id, kind, title, description, status, visible_until,
            token, created_by, created_at, updated_by, updated_at)
         values ($1,$2,$3,$4,$5,'draft',$6,$7,$8,$9,$8,$9)
         returning id`,
        [
          occurrenceId,
          input.subActivityId ?? null,
          input.kind,
          input.title.trim(),
          input.description ?? null,
          visibleUntil,
          token,
          actor,
          now,
        ],
      );
      await tx.query(
        `insert into occurrence_media_revisions
           (item_id, revision, kind, title, description, link_url, storage, storage_key,
            bytes, content_type, byte_size, sha256, created_by, created_at)
         values ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          item!.id,
          input.kind,
          input.title.trim(),
          input.description ?? null,
          linkUrl,
          storage,
          storageKey,
          bytes,
          contentType,
          byteSize,
          sha256,
          actor,
          now,
        ],
      );
      const copied = copy
        ? await this.copyToFuture(tx, item!.id, occurrenceId, context, actor, now)
        : [];
      const loaded = await loadItem(tx, occurrenceId, item!.id);
      return { item: toItem(loaded, this.mediaShortBaseUrl), copiedToOccurrenceIds: copied };
    });
    return { ...result, notice: null };
  }

  async patch(
    eventId: string,
    occurrenceId: string,
    itemId: string,
    input: OccurrenceMediaPatchInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<OccurrenceMediaMutationResult> {
    let visibleUntil: Date | null | undefined;
    if (input.visibleUntil !== undefined) {
      if (input.visibleUntil === null) visibleUntil = null;
      else {
        visibleUntil = new Date(input.visibleUntil);
        if (Number.isNaN(visibleUntil.getTime())) {
          throw new ValidationError('visibleUntil must be an ISO-8601 instant', 'validation_error');
        }
      }
    }
    const result = await this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      // A non-shared (member-scoped) or member-date occurrence is ineligible on
      // the flag PATCH (422) ahead of the archived/cancelled write gates.
      assertOccurrenceEligible(context);
      assertAuthorableOccurrence(context);
      const existing = await loadItem(tx, occurrenceId, itemId);
      if (existing.status === 'withdrawn') {
        throw new ConflictError('A withdrawn media item is read-only', 'media_withdrawn');
      }
      if (input.subActivityId !== undefined) {
        await assertSubActivity(tx, occurrenceId, input.subActivityId);
      }
      const title = input.title !== undefined ? input.title.trim() : existing.title;
      const description =
        input.description !== undefined ? input.description : existing.description;
      const subActivityId =
        input.subActivityId !== undefined ? input.subActivityId : existing.sub_activity_id;
      const visible = visibleUntil !== undefined ? visibleUntil : existing.visible_until;
      const flagChanged =
        input.allowVerifiedAnonymous !== undefined &&
        input.allowVerifiedAnonymous !== existing.allow_verified_anonymous;
      if (flagChanged) {
        await tx.query(
          `update occurrence_media_items
              set title = $2, description = $3, sub_activity_id = $4, visible_until = $5,
                  allow_verified_anonymous = $6, allow_verified_anonymous_by = $7,
                  allow_verified_anonymous_at = $8, updated_by = $7, updated_at = $8
            where id = $1`,
          [
            itemId,
            title,
            description,
            subActivityId,
            visible,
            input.allowVerifiedAnonymous,
            actor,
            now,
          ],
        );
        await appendAccessEvent(tx, {
          occurrenceId,
          mediaItemId: itemId,
          action: input.allowVerifiedAnonymous ? 'media_flag_set' : 'media_flag_cleared',
          actor,
          at: now,
        });
      } else {
        await tx.query(
          `update occurrence_media_items
              set title = $2, description = $3, sub_activity_id = $4, visible_until = $5,
                  updated_by = $6, updated_at = $7
            where id = $1`,
          [itemId, title, description, subActivityId, visible, actor, now],
        );
      }
      const copied =
        input.copyToFutureOccurrences === true
          ? await this.copyToFuture(tx, itemId, occurrenceId, context, actor, now)
          : [];
      return {
        item: toItem(await loadItem(tx, occurrenceId, itemId), this.mediaShortBaseUrl),
        copiedToOccurrenceIds: copied,
      };
    });
    return { ...result, notice: null };
  }

  /** Replace the current content with a new immutable revision under the same token. */
  async replace(
    eventId: string,
    occurrenceId: string,
    itemId: string,
    input:
      | ({ kind: 'link' } & OccurrenceMediaReplaceInput)
      | {
          kind: 'pdf';
          bytes: Uint8Array;
          contentType?: string;
          title?: string;
          description?: string;
        },
    actor: string,
    now: Date = new Date(),
  ): Promise<OccurrenceMediaMutationResult> {
    if (input.kind === 'link' && !isValidHttpsLink(input.linkUrl)) {
      throw new ValidationError('linkUrl must be an https URL with a host', 'invalid_link_url');
    }
    if (input.kind === 'pdf') pdfSupported(input.contentType, input.bytes);

    const result = await this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const existing = await loadItem(tx, occurrenceId, itemId);
      if (existing.status === 'withdrawn') {
        throw new ConflictError('A withdrawn media item is read-only', 'media_withdrawn');
      }
      const nextRevision = Number(existing.revision) + 1;
      const title = (input.title ?? existing.title).trim();
      const description =
        input.description !== undefined ? input.description : existing.description;

      let linkUrl: string | null = null;
      let storage: string | null = null;
      let storageKey: string | null = null;
      let bytes: Uint8Array | null = null;
      let contentType: string | null = null;
      let byteSize: number | null = null;
      let sha256: string | null = null;
      if (input.kind === 'link') {
        linkUrl = input.linkUrl;
      } else {
        const storeToken = storeTokenForRevision(existing.token, nextRevision);
        const write = await this.assetStore.save(
          'media',
          storeToken,
          input.bytes,
          'application/pdf',
        );
        storage = this.assetStore.storage;
        storageKey = write.storageKey;
        bytes = write.inlineBytes;
        contentType = 'application/pdf';
        byteSize = input.bytes.length;
        sha256 = createHash('sha256').update(input.bytes).digest('hex');
      }

      await tx.query(
        `insert into occurrence_media_revisions
           (item_id, revision, kind, title, description, link_url, storage, storage_key,
            bytes, content_type, byte_size, sha256, created_by, created_at)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        [
          itemId,
          nextRevision,
          input.kind,
          title,
          description,
          linkUrl,
          storage,
          storageKey,
          bytes,
          contentType,
          byteSize,
          sha256,
          actor,
          now,
        ],
      );
      await tx.query(
        `update occurrence_media_items
            set kind = $2, title = $3, description = $4, updated_by = $5, updated_at = $6
          where id = $1`,
        [itemId, input.kind, title, description, actor, now],
      );
      return {
        item: toItem(await loadItem(tx, occurrenceId, itemId), this.mediaShortBaseUrl),
        copiedToOccurrenceIds: [],
      };
    });
    return { ...result, notice: null };
  }

  /**
   * Post a draft: visible immediately, frozen posted_at/by, and one-shot
   * media_posted. Editing/replacing later never retriggers; posting after the
   * occurrence end remains allowed on an active non-cancelled occurrence.
   */
  async post(
    eventId: string,
    occurrenceId: string,
    itemId: string,
    input: OccurrenceMediaPostInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<OccurrenceMediaMutationResult> {
    const result = await this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      if (context.event_status !== 'active') {
        throw new ConflictError(
          'Posting needs an active event; draft events allow preparation only',
          'event_not_active',
        );
      }
      const existing = await loadItem(tx, occurrenceId, itemId);
      if (existing.status === 'published') {
        return {
          item: toItem(existing, this.mediaShortBaseUrl),
          copiedToOccurrenceIds: [] as string[],
          notice: {
            kind: 'media_posted' as const,
            status: 'already_notified' as const,
            reason: 'already_notified' as const,
            instanceId: null,
            shortfall: null,
            message: 'This media is already posted; no second notice was sent.',
          },
          instanceId: null,
          deliveryAt: null,
        };
      }
      if (existing.status === 'withdrawn') {
        throw new ConflictError('A withdrawn media item cannot be posted', 'media_withdrawn');
      }

      const preview = await previewTrigger(tx, occurrenceId, 'media_posted', now);
      if (preview.acknowledgementRequired && !input.acknowledgement) {
        throw new ValidationError(
          `This action reaches ${preview.smsReach} SMS messages, above the ${preview.smsConfirmThreshold} the church confirms; carry an acknowledgement`,
          'acknowledgement_required',
        );
      }

      await tx.query(
        `update occurrence_media_items
            set status = 'published', posted_at = $2, posted_by = $3,
                updated_by = $3, updated_at = $2
          where id = $1`,
        [itemId, now, actor],
      );
      const fired = await fireTrigger(tx, {
        occurrenceId,
        kind: 'media_posted',
        sourceId: itemId,
        mediaItemId: itemId,
        mediaRevisionId: existing.revision_id,
        occurredAt: now,
        payload: {
          mediaTitle: existing.title,
          mediaToken: existing.token,
          subActivityName: existing.sub_activity_name,
        },
      });
      const copied =
        input.copyToFutureOccurrences === true
          ? await this.copyToFuture(tx, itemId, occurrenceId, context, actor, now)
          : [];
      return {
        item: toItem(await loadItem(tx, occurrenceId, itemId), this.mediaShortBaseUrl),
        copiedToOccurrenceIds: copied,
        notice: fired.notice,
        instanceId: fired.instanceId,
        deliveryAt: fired.deliveryAt,
      };
    });

    if (result.instanceId) {
      await enqueueTriggerInstance(this.queue, result.instanceId, result.deliveryAt);
    }
    return {
      item: result.item,
      copiedToOccurrenceIds: result.copiedToOccurrenceIds,
      notice: result.notice,
    };
  }

  async withdraw(
    eventId: string,
    occurrenceId: string,
    itemId: string,
    input: OccurrenceMediaWithdrawInput,
    actor: string,
    now: Date = new Date(),
  ): Promise<OccurrenceMediaMutationResult> {
    const result = await this.db.transaction(async (tx) => {
      const context = await loadOccurrenceContext(tx, eventId, occurrenceId);
      assertAuthorableOccurrence(context);
      const existing = await loadItem(tx, occurrenceId, itemId);
      if (existing.status === 'withdrawn') {
        return {
          item: toItem(existing, this.mediaShortBaseUrl),
          copiedToOccurrenceIds: [] as string[],
        };
      }
      if (existing.status === 'draft') {
        throw new ConflictError('Only a posted media item can be withdrawn', 'media_not_published');
      }
      await tx.query(
        `update occurrence_media_items
            set status = 'withdrawn', withdrawn_at = $2, withdrawn_by = $3,
                withdraw_reason = $4, updated_by = $3, updated_at = $2
          where id = $1`,
        [itemId, now, actor, input.reason?.trim() || null],
      );
      return {
        item: toItem(await loadItem(tx, occurrenceId, itemId), this.mediaShortBaseUrl),
        copiedToOccurrenceIds: [] as string[],
      };
    });
    return { ...result, notice: null };
  }

  private async copyToFuture(
    tx: DbClient,
    sourceItemId: string,
    sourceOccurrenceId: string,
    context: OccurrenceContextRow,
    actor: string,
    now: Date,
  ): Promise<string[]> {
    const source = await loadItem(tx, sourceOccurrenceId, sourceItemId);
    const revision = await loadRevision(tx, source.revision_id);
    const today = eventToday(context, now);
    const targets = await tx.query<{ id: string }>(
      `select id from event_occurrences
        where event_id = $1
          and id <> $2
          and member_id is null
          and status = 'scheduled'
          and date > $3::date
        order by date, id`,
      [context.event_id, sourceOccurrenceId, today],
    );
    const copied: string[] = [];
    for (const target of targets) {
      const [already] = await tx.query<{ id: string }>(
        `select id from occurrence_media_items
          where occurrence_id = $1 and copied_from_item_id = $2
          limit 1`,
        [target.id, sourceItemId],
      );
      if (already) continue;
      const token = await this.mintToken(tx);
      let storage: string | null = null;
      let storageKey: string | null = null;
      let bytes: Uint8Array | null = null;
      let linkUrl: string | null = null;
      let contentType: string | null = null;
      let byteSize: number | null = null;
      let sha256: string | null = null;
      if (revision.kind === 'pdf') {
        const sourceBytes = await this.assetStore.load('media', {
          token: triggerTokenFor(revision, source.token, Number(revision.revision)),
          storageKey: revision.storage_key,
          inlineBytes: revision.bytes ?? null,
        });
        if (!sourceBytes) {
          throw new ConflictError('The source PDF bytes are unavailable', 'media_unavailable');
        }
        const write = await this.assetStore.save('media', token, sourceBytes, 'application/pdf');
        storage = this.assetStore.storage;
        storageKey = write.storageKey;
        bytes = write.inlineBytes;
        contentType = 'application/pdf';
        byteSize = sourceBytes.length;
        sha256 = createHash('sha256').update(sourceBytes).digest('hex');
      } else {
        linkUrl = revision.link_url;
      }
      const [item] = await tx.query<{ id: string }>(
        `insert into occurrence_media_items
           (occurrence_id, sub_activity_id, kind, title, description, status, visible_until,
            token, copied_from_item_id, created_by, created_at, updated_by, updated_at)
         values ($1, null, $2, $3, $4, 'draft', $5, $6, $7, $8, $9, $8, $9)
         returning id`,
        [
          target.id,
          revision.kind,
          source.title,
          source.description,
          source.visible_until,
          token,
          sourceItemId,
          actor,
          now,
        ],
      );
      await tx.query(
        `insert into occurrence_media_revisions
           (item_id, revision, kind, title, description, link_url, storage, storage_key,
            bytes, content_type, byte_size, sha256, created_by, created_at)
         values ($1, 1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)`,
        [
          item!.id,
          revision.kind,
          source.title,
          source.description,
          linkUrl,
          storage,
          storageKey,
          bytes,
          contentType,
          byteSize,
          sha256,
          actor,
          now,
        ],
      );
      copied.push(target.id);
    }
    return copied;
  }

  // -- public capability resolution --------------------------------------------

  private async resolveRow(
    row: ItemRow,
    now: Date,
  ): Promise<
    | { status: 'not_found' }
    | { status: 'gone' }
    | { status: 'pdf'; bytes: Uint8Array; contentType: 'application/pdf' }
    | { status: 'redirect'; target: string }
  > {
    const [occ] = await this.readDb.query<{
      event_status: string;
      occurrence_status: string;
      occurrence_member_id: string | null;
      event_type: string;
      occurrence_source: string | null;
    }>(
      `select e.status as event_status, o.status as occurrence_status,
              o.member_id as occurrence_member_id, e.event_type, e.occurrence_source
         from occurrence_media_items i
         join event_occurrences o on o.id = i.occurrence_id
         join events e on e.id = o.event_id
        where i.id = $1`,
      [row.id],
    );
    // Occurrence/event state is checked before the item's withdrawn/expired
    // state: cancel/archive hides all its media with a uniform 404 (Q8/Q17).
    if (
      !occ ||
      occ.event_status !== 'active' ||
      occ.occurrence_status === 'cancelled' ||
      occ.occurrence_member_id !== null ||
      (occ.event_type === 'non_attended' && occ.occurrence_source === 'member_date')
    ) {
      return { status: 'not_found' };
    }
    if (row.status === 'withdrawn') return { status: 'gone' };
    if (row.status !== 'published') return { status: 'not_found' };
    if (row.visible_until && new Date(row.visible_until).getTime() <= now.getTime()) {
      return { status: 'gone' };
    }

    if (row.kind === 'link') {
      if (!row.link_url || !isValidHttpsLink(row.link_url)) return { status: 'not_found' };
      return { status: 'redirect', target: row.link_url };
    }
    const bytes = await this.assetStore.load('media', {
      token: triggerTokenFor({ storage_key: row.storage_key }, row.token, Number(row.revision)),
      storageKey: row.storage_key,
      inlineBytes: row.bytes ?? null,
    });
    if (!bytes) return { status: 'not_found' };
    return { status: 'pdf', bytes, contentType: 'application/pdf' };
  }

  /**
   * Resolve `/m/{token}` live. A withdrawn or expired item is 410, a cancelled
   * occurrence/archived event or an unknown/draft token is 404. A PDF returns
   * its bytes; a link returns the stored HTTPS target for a 302 redirect.
   */
  async resolvePublic(
    tokenOrPrefix: string,
    now: Date = new Date(),
  ): Promise<
    | { status: 'not_found' }
    | { status: 'gone' }
    | { status: 'pdf'; bytes: Uint8Array; contentType: 'application/pdf' }
    | { status: 'redirect'; target: string }
  > {
    const rows =
      tokenOrPrefix.length === 64
        ? await this.readDb.query<{ id: string; token: string }>(
            `select id, token from occurrence_media_items where token = $1`,
            [tokenOrPrefix],
          )
        : await this.readDb.query<{ id: string; token: string }>(
            `select id, token from occurrence_media_items
              where token like $1 || '%'
              order by token
              limit 2`,
            [tokenOrPrefix],
          );
    if (rows.length !== 1) return { status: 'not_found' };
    const [row] = await this.readDb.query<ItemRow>(`${ITEM_SELECT} where i.id = $1`, [rows[0]!.id]);
    if (!row) return { status: 'not_found' };
    return this.resolveRow(row, now);
  }

  /**
   * Resolve the shortened first-party link on the configured short host:
   * decode the 10-character Crockford code to its 50-bit value, look up the
   * 12-hex token prefix (max two rows), verify the one row's full re-encoded
   * code matches, then run the same live resolver as `/m/{token}`.
   */
  async resolvePublicByCode(
    codeInput: string,
    now: Date = new Date(),
  ): Promise<
    | { status: 'not_found' }
    | { status: 'gone' }
    | { status: 'pdf'; bytes: Uint8Array; contentType: 'application/pdf' }
    | { status: 'redirect'; target: string }
  > {
    const decoded = decodeMediaShortCode(codeInput);
    if (!decoded) return { status: 'not_found' };
    const rows = await this.readDb.query<{ id: string; token: string }>(
      `select id, token from occurrence_media_items
        where token like $1
        order by token
        limit 2`,
      [`${decoded.prefix}%`],
    );
    if (rows.length !== 1) return { status: 'not_found' };
    if (mediaShortCode(rows[0]!.token) !== decoded.canonical) return { status: 'not_found' };
    const [row] = await this.readDb.query<ItemRow>(`${ITEM_SELECT} where i.id = $1`, [rows[0]!.id]);
    if (!row) return { status: 'not_found' };
    return this.resolveRow(row, now);
  }

  /** Member-scoped listing: audience at the occurrence date, A-4 direct guardian, hidden 404. */
  async memberMedia(
    memberNo: string,
    occurrenceId: string,
    now: Date = new Date(),
  ): Promise<MemberOccurrenceMedia> {
    const viewer = await memberViewer(this.readDb, memberNo);
    if (!viewer) throw new NotFoundError(`Member ${memberNo} was not found`);

    const [occ] = await this.readDb.query<{
      occurrence_id: string;
      occurrence_date: string;
      occurrence_status: string;
      occurrence_member_id: string | null;
      event_id: string;
      event_name: string;
      event_status: string;
      event_type: string;
      occurrence_source: string | null;
    }>(
      `select o.id as occurrence_id, o.date::text as occurrence_date,
              o.status as occurrence_status, o.member_id as occurrence_member_id,
              e.id as event_id, e.name as event_name, e.status as event_status,
              e.event_type, e.occurrence_source
         from event_occurrences o
         join events e on e.id = o.event_id
        where o.id = $1`,
      [occurrenceId],
    );
    if (
      !occ ||
      occ.event_status !== 'active' ||
      occ.occurrence_status === 'cancelled' ||
      occ.occurrence_member_id !== null ||
      (occ.event_type === 'non_attended' && occ.occurrence_source === 'member_date')
    ) {
      throw new NotFoundError(`Occurrence ${occurrenceId} was not found`);
    }
    const visible = await occurrenceVisibleToMember(
      this.readDb,
      viewer.id,
      occ.event_id,
      occ.occurrence_date,
    );
    if (!visible) throw new NotFoundError(`Occurrence ${occurrenceId} was not found`);

    const rows = await this.readDb.query<{
      id: string;
      kind: OccurrenceMediaKind;
      title: string;
      description: string | null;
      sub_activity_id: string | null;
      sub_activity_name: string | null;
      token: string;
      posted_at: Date | string;
      visible_until: Date | string | null;
    }>(
      `select i.id, i.kind, i.title, i.description, i.sub_activity_id,
              s.name as sub_activity_name, i.token, i.posted_at, i.visible_until
         from occurrence_media_items i
         left join occurrence_sub_activities s on s.id = i.sub_activity_id
        where i.occurrence_id = $1
          and i.status = 'published'
          and (i.visible_until is null or i.visible_until > $2)
        order by i.posted_at, i.id`,
      [occurrenceId, now],
    );

    return {
      memberNo,
      occurrenceId,
      eventId: occ.event_id,
      eventName: occ.event_name,
      occurrenceDate: occ.occurrence_date,
      items: rows.map((row) => {
        const short = mediaShortCode(row.token);
        return {
          id: row.id,
          kind: row.kind,
          title: row.title,
          description: row.description,
          subActivityId: row.sub_activity_id,
          subActivityName: row.sub_activity_name,
          url: mediaUrlPath(row.token),
          shortUrl: mediaShortAbsoluteUrl(this.mediaShortBaseUrl, short),
          shortToken: short,
          postedAt: iso(row.posted_at)!,
          visibleUntil: iso(row.visible_until),
        };
      }),
    };
  }
}
