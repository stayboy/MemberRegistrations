import pino from 'pino';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { hashAccessCode } from '../../src/domain/occurrence-access.js';
import { zonedWallClockToUtc } from '../../src/domain/notifications/plan.js';
import type { OccurrenceMediaItem } from '../../src/schemas/occurrence-media.js';

/**
 * Bearer routes for verified anonymous access: the per-item allow flag PATCH,
 * occurrence access-code issue/list/void, error conventions, no-store,
 * plaintext-once/privacy and audit rows.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const today = new Date().toISOString().slice(0, 10);
function shift(days: number): string {
  return new Date(Date.parse(`${today}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
const future1 = shift(7);
const future2 = shift(14);
const yesterday = shift(-1);
const longAgo = shift(-10);
const CODE_PEPPER = 'test-event-access-wire-pepper-0001';

let harness: TestApp;
let app: TestApp['app'];
let logLines: string[] = [];

async function newEvent(options: {
  name?: string;
  status?: 'draft' | 'active' | 'archived';
  timezone?: string;
  date?: string;
  startTime?: string | null;
  endTime?: string | null;
  presbyterOnly?: boolean;
}) {
  const date = options.date ?? future1;
  return seedEvent(harness.db, {
    name: options.name ?? `Access wire probe ${randomUUID().slice(0, 6)}`,
    timezone: options.timezone ?? 'UTC',
    startDate: date,
    endDate: date,
    startTime: options.startTime === undefined ? '09:00' : options.startTime,
    endTime: options.endTime === undefined ? '12:00' : options.endTime,
    presbyterOnly: options.presbyterOnly ?? false,
    ...(options.status && options.status !== 'active' ? { status: options.status } : {}),
    sessions: [
      {
        date,
        startTime: options.startTime === undefined ? '09:00' : options.startTime,
        endTime: options.endTime === undefined ? '12:00' : options.endTime,
      },
    ],
  });
}

async function createLink(
  eventId: string,
  occurrenceId: string,
  body: Record<string, unknown> = {},
) {
  return request(app)
    .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media`)
    .set(writeHeaders)
    .send({
      kind: 'link',
      title: 'Occurrence stream',
      linkUrl: 'https://example.org/stream',
      ...body,
    });
}

async function insertItemWithRevision(
  occurrenceId: string,
  title = 'Direct item',
): Promise<{ id: string; token: string }> {
  const token = randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', '');
  const [item] = await harness.db.query<{ id: string }>(
    `insert into occurrence_media_items
       (occurrence_id, kind, title, token, created_by, updated_by)
     values ($1, 'link', $2, $3, 'seed', 'seed') returning id`,
    [occurrenceId, title, token],
  );
  await harness.db.query(
    `insert into occurrence_media_revisions
       (item_id, revision, kind, title, link_url, created_by)
     values ($1, 1, 'link', $2, 'https://example.org/direct', 'seed')`,
    [item!.id, title],
  );
  return { id: item!.id, token };
}

async function insertMemberScopedOccurrence(eventId: string, date = future2): Promise<string> {
  const memberNo = `M-WIRE-${randomUUID().slice(0, 8)}`;
  const [member] = await harness.db.query<{ id: string }>(
    `insert into members (member_no, created_by, updated_by)
     values ($1, 'seed', 'seed') returning id`,
    [memberNo],
  );
  const [occurrence] = await harness.db.query<{ id: string }>(
    `insert into event_occurrences (event_id, date, status, member_id)
     values ($1, $2, 'scheduled', $3) returning id`,
    [eventId, date, member!.id],
  );
  return occurrence!.id;
}

async function memberDateOccurrence(): Promise<{ eventId: string; occurrenceId: string }> {
  const [existing] = await harness.db.query<{ id: string }>(
    `select id from events
      where event_type = 'non_attended' and occurrence_source = 'member_date'
        and status <> 'archived'
      limit 1`,
  );
  let eventId = existing?.id;
  if (!eventId) {
    const [audience] = await harness.db.query<{ id: string }>(
      "select id from audiences where system_key = 'everyone'",
    );
    const [event] = await harness.db.query<{ id: string }>(
      `insert into events
         (event_no, name, status, audience_id, event_type, occurrence_source,
          member_date_field, start_date, end_date)
       values ($1, 'Member date wire probe', 'active', $2, 'non_attended', 'member_date',
               'dob', $3, null)
       returning id`,
      [`EVT-WMD-${randomUUID().slice(0, 8)}`, audience!.id, future2],
    );
    eventId = event!.id;
  }
  const [existingOcc] = await harness.db.query<{ id: string }>(
    `select id from event_occurrences where event_id = $1 and date = $2`,
    [eventId, future2],
  );
  if (existingOcc) return { eventId, occurrenceId: existingOcc.id };
  const [occurrence] = await harness.db.query<{ id: string }>(
    `insert into event_occurrences (event_id, date, status)
     values ($1, $2, 'scheduled') returning id`,
    [eventId, future2],
  );
  return { eventId, occurrenceId: occurrence!.id };
}

async function issueAccessCode(
  eventId: string,
  occurrenceId: string,
  body: Record<string, unknown> = {},
  headers: Record<string, string> = writeHeaders,
) {
  return request(app)
    .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/access-codes`)
    .set(headers)
    .send(body);
}

async function listAccessCodes(eventId: string, occurrenceId: string) {
  return request(app)
    .get(`/v1/events/${eventId}/occurrences/${occurrenceId}/access-codes`)
    .set(readHeaders);
}

async function voidAccessCode(
  eventId: string,
  occurrenceId: string,
  codeId: string,
  body: Record<string, unknown> = {},
  headers: Record<string, string> = writeHeaders,
) {
  return request(app)
    .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/access-codes/${codeId}/void`)
    .set(headers)
    .send(body);
}

async function auditRows(occurrenceId: string) {
  return harness.db.query<{
    action: string;
    media_item_id: string | null;
    access_code_id: string | null;
    actor: string;
    reason: string | null;
  }>(
    `select action, media_item_id, access_code_id, actor, reason
       from occurrence_access_events
      where occurrence_id = $1
      order by at, id`,
    [occurrenceId],
  );
}

beforeAll(async () => {
  const logger = pino(
    { level: 'info' },
    {
      write(line: string) {
        logLines.push(line);
      },
    },
  );
  harness = await createTestApp({
    logger,
    mediaShortBaseUrl: 'https://bit.ly',
    ussd: { codePepper: CODE_PEPPER },
  });
  app = harness.app;
});

afterAll(async () => {
  await harness.close();
});

beforeEach(async () => {
  logLines = [];
  await harness.db.query('delete from auth_rate_limits where key like $1', ['event-access:%']);
});

describe('occurrence media allowVerifiedAnonymous flag', () => {
  it('defaults off on every item response, accepts the PATCH flag and audits each change with actor/time', async () => {
    const { eventId, occurrenceIds } = await newEvent({ date: future1 });
    const occurrenceId = occurrenceIds[future1]!;

    const created = await createLink(eventId, occurrenceId, { title: 'Flag lifecycle' });
    expect(created.status).toBe(201);
    const item = created.body.item as OccurrenceMediaItem;
    expect(item.allowVerifiedAnonymous).toBe(false);

    const listed = await request(app)
      .get(`/v1/events/${eventId}/occurrences/${occurrenceId}/media`)
      .set(readHeaders);
    expect(listed.status).toBe(200);
    expect(
      (listed.body.items as OccurrenceMediaItem[]).find((row) => row.id === item.id)
        ?.allowVerifiedAnonymous,
    ).toBe(false);

    const setFlag = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}`)
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(setFlag.status).toBe(200);
    expect(setFlag.body.item.allowVerifiedAnonymous).toBe(true);
    expect(setFlag.headers['cache-control']).toBe('no-store');

    const [stored] = await harness.db.query<{
      allow_verified_anonymous: boolean;
      allow_verified_anonymous_by: string | null;
      allow_verified_anonymous_at: string | null;
    }>(
      `select allow_verified_anonymous, allow_verified_anonymous_by, allow_verified_anonymous_at
         from occurrence_media_items where id = $1`,
      [item.id],
    );
    expect(stored?.allow_verified_anonymous).toBe(true);
    expect(stored?.allow_verified_anonymous_by).toBe('test-admin');
    expect(stored?.allow_verified_anonymous_at).toBeTruthy();
    const firstAudit = await auditRows(occurrenceId);
    expect(firstAudit.filter((row) => row.action === 'media_flag_set')).toHaveLength(1);
    expect(firstAudit.find((row) => row.action === 'media_flag_set')).toMatchObject({
      media_item_id: item.id,
      actor: 'test-admin',
    });

    // Repeating the same value is not a change: no second audit row and actor/time stay.
    const repeat = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}`)
      .set({ ...writeHeaders, 'X-Actor-Id': 'other-officer' })
      .send({ allowVerifiedAnonymous: true, description: 'Metadata edit' });
    expect(repeat.status).toBe(200);
    expect(repeat.body.item.allowVerifiedAnonymous).toBe(true);
    expect(repeat.body.item.description).toBe('Metadata edit');
    const afterRepeat = await harness.db.query<{
      allow_verified_anonymous_by: string | null;
    }>(`select allow_verified_anonymous_by from occurrence_media_items where id = $1`, [item.id]);
    expect(afterRepeat[0]?.allow_verified_anonymous_by).toBe('test-admin');
    expect(
      (await auditRows(occurrenceId)).filter((row) => row.action === 'media_flag_set'),
    ).toHaveLength(1);

    const clearFlag = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}`)
      .set({ ...writeHeaders, 'X-Actor-Id': 'flag-clearer' })
      .send({ allowVerifiedAnonymous: false });
    expect(clearFlag.status).toBe(200);
    expect(clearFlag.body.item.allowVerifiedAnonymous).toBe(false);
    const afterClear = await harness.db.query<{
      allow_verified_anonymous: boolean;
      allow_verified_anonymous_by: string | null;
    }>(
      `select allow_verified_anonymous, allow_verified_anonymous_by
         from occurrence_media_items where id = $1`,
      [item.id],
    );
    expect(afterClear[0]?.allow_verified_anonymous).toBe(false);
    expect(afterClear[0]?.allow_verified_anonymous_by).toBe('flag-clearer');
    expect(
      (await auditRows(occurrenceId)).find((row) => row.action === 'media_flag_cleared'),
    ).toMatchObject({ media_item_id: item.id, actor: 'flag-clearer' });
  });

  it('allows draft flag preparation, preserves flag/actor/time on replacement, and starts copied rows off', async () => {
    const draft = await newEvent({ status: 'draft', date: future1 });
    const draftOcc = draft.occurrenceIds[future1]!;
    const draftItem = await createLink(draft.eventId, draftOcc, { title: 'Draft flag' });
    expect(draftItem.status).toBe(201);
    const draftFlag = await request(app)
      .patch(`/v1/events/${draft.eventId}/occurrences/${draftOcc}/media/${draftItem.body.item.id}`)
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(draftFlag.status).toBe(200);
    expect(draftFlag.body.item.allowVerifiedAnonymous).toBe(true);
    expect(draftFlag.body.item.status).toBe('draft');

    // A draft event's access-code list is empty/readable; issuance is 409 event_not_active.
    const draftList = await listAccessCodes(draft.eventId, draftOcc);
    expect(draftList.status).toBe(200);
    expect(draftList.body).toEqual({ items: [] });
    const draftIssue = await issueAccessCode(draft.eventId, draftOcc);
    expect(draftIssue.status).toBe(409);
    expect(draftIssue.body.code).toBe('event_not_active');

    const future = await newEvent({ date: future1 });
    const futureOcc = future.occurrenceIds[future1]!;
    // Add a second future occurrence for copy-to-future.
    const [secondFuture] = await harness.db.query<{ id: string }>(
      `insert into event_occurrences (event_id, date, status)
       values ($1, $2, 'scheduled') returning id`,
      [future.eventId, shift(21)],
    );
    const copiedSource = await createLink(future.eventId, futureOcc, { title: 'Copy source' });
    const sourceId = copiedSource.body.item.id as string;
    const flagSource = await request(app)
      .patch(`/v1/events/${future.eventId}/occurrences/${futureOcc}/media/${sourceId}`)
      .set({ ...writeHeaders, 'X-Actor-Id': 'flag-officer' })
      .send({ allowVerifiedAnonymous: true });
    expect(flagSource.status).toBe(200);
    const [sourceBefore] = await harness.db.query<{
      allow_verified_anonymous_at: string;
    }>(`select allow_verified_anonymous_at from occurrence_media_items where id = $1`, [sourceId]);
    const replaced = await request(app)
      .post(`/v1/events/${future.eventId}/occurrences/${futureOcc}/media/${sourceId}/replace`)
      .set(writeHeaders)
      .send({ linkUrl: 'https://example.org/stream-v2' });
    expect(replaced.status).toBe(200);
    expect(replaced.body.item.allowVerifiedAnonymous).toBe(true);
    const [sourceAfter] = await harness.db.query<{
      allow_verified_anonymous: boolean;
      allow_verified_anonymous_by: string | null;
      allow_verified_anonymous_at: string | null;
    }>(
      `select allow_verified_anonymous, allow_verified_anonymous_by, allow_verified_anonymous_at
         from occurrence_media_items where id = $1`,
      [sourceId],
    );
    expect(sourceAfter).toEqual({
      allow_verified_anonymous: true,
      allow_verified_anonymous_by: 'flag-officer',
      allow_verified_anonymous_at: sourceBefore!.allow_verified_anonymous_at,
    });

    const copyPatch = await request(app)
      .patch(`/v1/events/${future.eventId}/occurrences/${futureOcc}/media/${sourceId}`)
      .set(writeHeaders)
      .send({ copyToFutureOccurrences: true });
    expect(copyPatch.status).toBe(200);
    expect(copyPatch.body.copiedToOccurrenceIds).toContain(secondFuture!.id);
    const copiedRows = await harness.db.query<{
      allow_verified_anonymous: boolean;
      allow_verified_anonymous_by: string | null;
      allow_verified_anonymous_at: string | null;
    }>(
      `select allow_verified_anonymous, allow_verified_anonymous_by, allow_verified_anonymous_at
         from occurrence_media_items where copied_from_item_id = $1`,
      [sourceId],
    );
    expect(copiedRows.length).toBeGreaterThan(0);
    for (const row of copiedRows) {
      expect(row).toEqual({
        allow_verified_anonymous: false,
        allow_verified_anonymous_by: null,
        allow_verified_anonymous_at: null,
      });
    }
  });

  it('keeps withdrawn media read-only and uses the route error convention on flag PATCH', async () => {
    const { eventId, occurrenceIds } = await newEvent({ date: future1 });
    const occurrenceId = occurrenceIds[future1]!;
    const created = await createLink(eventId, occurrenceId, { title: 'Withdraw flag probe' });
    const itemId = created.body.item.id as string;
    await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${itemId}/post`)
      .set(writeHeaders)
      .send({});
    await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${itemId}/withdraw`)
      .set(writeHeaders)
      .send({ reason: 'Gone' })
      .expect(200);
    const withdrawnPatch = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${itemId}`)
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(withdrawnPatch.status).toBe(409);
    expect(withdrawnPatch.body.code).toBe('media_withdrawn');

    const missingActor = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${itemId}`)
      .set({ Authorization: writeHeaders.Authorization })
      .send({ allowVerifiedAnonymous: true });
    expect(missingActor.status).toBe(422);
    expect(missingActor.body.code).toBe('validation_error');

    const unknownOccurrence = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${randomUUID()}/media/${itemId}`)
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(unknownOccurrence.status).toBe(404);
    expect(unknownOccurrence.body.code).toBe('not_found');

    const scopedEvent = await newEvent({ date: future1 });
    const scopedOccurrence = await insertMemberScopedOccurrence(scopedEvent.eventId, future2);
    const scopedItem = await insertItemWithRevision(scopedOccurrence);
    const scopedPatch = await request(app)
      .patch(
        `/v1/events/${scopedEvent.eventId}/occurrences/${scopedOccurrence}/media/${scopedItem.id}`,
      )
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(scopedPatch.status).toBe(422);
    expect(scopedPatch.body.code).toBe('occurrence_not_eligible');

    const memberDate = await memberDateOccurrence();
    const memberDateItem = await insertItemWithRevision(memberDate.occurrenceId);
    const memberDatePatch = await request(app)
      .patch(
        `/v1/events/${memberDate.eventId}/occurrences/${memberDate.occurrenceId}/media/${memberDateItem.id}`,
      )
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(memberDatePatch.status).toBe(422);
    expect(memberDatePatch.body.code).toBe('occurrence_not_eligible');
  });

  it('refuses flag PATCH on archived events and cancelled occurrences and streams /m unchanged when flagged', async () => {
    const archived = await newEvent({ date: future1 });
    const archivedOcc = archived.occurrenceIds[future1]!;
    const archivedItem = await createLink(archived.eventId, archivedOcc, { title: 'Archive item' });
    await request(app)
      .post(
        `/v1/events/${archived.eventId}/occurrences/${archivedOcc}/media/${archivedItem.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await request(app).post(`/v1/events/${archived.eventId}/archive`).set(writeHeaders).expect(200);
    const archivedPatch = await request(app)
      .patch(
        `/v1/events/${archived.eventId}/occurrences/${archivedOcc}/media/${archivedItem.body.item.id}`,
      )
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(archivedPatch.status).toBe(409);
    expect(archivedPatch.body.code).toBe('event_archived');

    const cancelled = await newEvent({ date: future1 });
    const cancelledOcc = cancelled.occurrenceIds[future1]!;
    const cancelledItem = await createLink(cancelled.eventId, cancelledOcc, {
      title: 'Cancel item',
    });
    await request(app)
      .post(
        `/v1/events/${cancelled.eventId}/occurrences/${cancelledOcc}/media/${cancelledItem.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await harness.db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
      cancelledOcc,
    ]);
    const cancelledPatch = await request(app)
      .patch(
        `/v1/events/${cancelled.eventId}/occurrences/${cancelledOcc}/media/${cancelledItem.body.item.id}`,
      )
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(cancelledPatch.status).toBe(409);
    expect(cancelledPatch.body.code).toBe('occurrence_cancelled');

    // Flagging a live posted item does not change the possession-based /m route.
    const live = await newEvent({ date: future1 });
    const liveOcc = live.occurrenceIds[future1]!;
    const liveItem = await createLink(live.eventId, liveOcc, { title: 'Flagged live item' });
    const liveId = liveItem.body.item.id as string;
    const liveToken = liveItem.body.item.token as string;
    await request(app)
      .patch(`/v1/events/${live.eventId}/occurrences/${liveOcc}/media/${liveId}`)
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true })
      .expect(200);
    await request(app)
      .post(`/v1/events/${live.eventId}/occurrences/${liveOcc}/media/${liveId}/post`)
      .set(writeHeaders)
      .send({})
      .expect(200);
    const capability = await request(app).get(`/m/${liveToken}`);
    expect(capability.status).toBe(302);
    expect(capability.headers.location).toBe('https://example.org/stream');
    expect(capability.headers['cache-control']).toBe('no-store');
    const legacy = await request(app).get(`/m/${liveToken.slice(0, 16)}`);
    expect(legacy.status).toBe(302);
    const short = await request(app)
      .get(`/${(liveItem.body.item as OccurrenceMediaItem).shortToken}`)
      .set('Host', 'bit.ly');
    expect(short.status).toBe(302);
  });
});

describe('occurrence access-code routes', () => {
  it('issues a six-digit code once, stores only the HMAC hash, lists metadata newest-first with no-store and no plaintext/hash/log leak', async () => {
    const { eventId, occurrenceIds } = await newEvent({
      date: future1,
      timezone: 'Africa/Lagos',
      startTime: '09:00',
      endTime: '12:00',
    });
    const occurrenceId = occurrenceIds[future1]!;

    const issued = await issueAccessCode(eventId, occurrenceId);
    expect(issued.status).toBe(201);
    expect(issued.headers['cache-control']).toBe('no-store');
    expect(issued.body.code).toMatch(/^[0-9]{6}$/);
    const plaintext = issued.body.code as string;
    const item = issued.body.item as {
      id: string;
      occurrenceId: string;
      status: string;
      issuedBy: string;
      issuedAt: string;
      expiresAt: string;
      voidedAt: string | null;
      voidedBy: string | null;
      voidReason: string | null;
      redemptionCount: number;
      lastRedeemedAt: string | null;
      codeHint: string | null;
    };
    expect(item.occurrenceId).toBe(occurrenceId);
    expect(item.status).toBe('active');
    expect(item.issuedBy).toBe('test-admin');
    expect(item.expiresAt).toBe(
      zonedWallClockToUtc(future1, '12:00', 'Africa/Lagos').toISOString(),
    );
    expect(item.redemptionCount).toBe(0);
    expect(item.voidedAt).toBeNull();
    const expectedHint = `${plaintext.slice(0, 2)}***${plaintext.slice(5)}`;
    expect(item.codeHint).toBe(expectedHint);
    expect(item.codeHint).toMatch(/^[0-9]{2}\*{3}[0-9]$/);

    const [stored] = await harness.db.query<{ code_hash: string; code_hint: string | null }>(
      `select code_hash, code_hint from occurrence_access_codes where id = $1`,
      [item.id],
    );
    expect(stored?.code_hash).toBe(hashAccessCode(plaintext, CODE_PEPPER));
    expect(stored?.code_hash).toMatch(/^[a-f0-9]{64}$/);
    expect(stored?.code_hint).toBe(expectedHint);
    const [raw] = await harness.db.query<Record<string, unknown>>(
      `select * from occurrence_access_codes where id = $1`,
      [item.id],
    );
    expect(JSON.stringify(raw)).not.toContain(plaintext);

    const listed = await listAccessCodes(eventId, occurrenceId);
    expect(listed.status).toBe(200);
    expect(listed.headers['cache-control']).toBe('no-store');
    expect(listed.body.items).toHaveLength(1);
    expect(listed.body.items[0]).toEqual(item);
    expect(JSON.stringify(listed.body)).not.toContain(plaintext);
    expect(JSON.stringify(listed.body)).not.toMatch(/code_hash|codeHash|"code"/);

    await new Promise((resolve) => setTimeout(resolve, 20));
    const output = logLines.join('');
    expect(output).toContain('/access-codes');
    expect(output).not.toContain(plaintext);
  });

  it('returns codeHint null for a pre-existing legacy row on list/void and the masked hint for new codes', async () => {
    const { eventId, occurrenceIds } = await newEvent({ date: future1 });
    const occurrenceId = occurrenceIds[future1]!;
    const [legacy] = await harness.db.query<{ id: string }>(
      `insert into occurrence_access_codes
         (occurrence_id, code_hash, issued_by, issued_at, expires_at)
       values ($1, $2, 'legacy-officer', now(), now() + interval '1 hour')
       returning id`,
      [occurrenceId, hashAccessCode('739216', CODE_PEPPER)],
    );

    const legacyListed = await listAccessCodes(eventId, occurrenceId);
    expect(legacyListed.status).toBe(200);
    expect(legacyListed.headers['cache-control']).toBe('no-store');
    expect(legacyListed.body.items).toHaveLength(1);
    expect(legacyListed.body.items[0]).toMatchObject({
      id: legacy!.id,
      issuedBy: 'legacy-officer',
      codeHint: null,
    });

    const legacyVoid = await voidAccessCode(eventId, occurrenceId, legacy!.id);
    expect(legacyVoid.status).toBe(200);
    expect(legacyVoid.headers['cache-control']).toBe('no-store');
    expect(legacyVoid.body).toMatchObject({
      id: legacy!.id,
      status: 'voided',
      codeHint: null,
    });

    const issued = await issueAccessCode(eventId, occurrenceId);
    expect(issued.status).toBe(201);
    const plaintext = issued.body.code as string;
    const expectedHint = `${plaintext.slice(0, 2)}***${plaintext.slice(5)}`;
    expect(issued.body.item.codeHint).toBe(expectedHint);

    const listed = await listAccessCodes(eventId, occurrenceId);
    expect(listed.status).toBe(200);
    expect(listed.headers['cache-control']).toBe('no-store');
    const items = listed.body.items as Array<{ id: string; codeHint: string | null }>;
    expect(items.find((item) => item.id === legacy!.id)?.codeHint).toBeNull();
    expect(items.find((item) => item.id === issued.body.item.id)?.codeHint).toBe(expectedHint);
    expect(JSON.stringify(listed.body)).not.toContain(plaintext);
    expect(JSON.stringify(listed.body)).not.toMatch(/code_hash|codeHash|"code"/);

    const voided = await voidAccessCode(eventId, occurrenceId, issued.body.item.id);
    expect(voided.status).toBe(200);
    expect(voided.body.codeHint).toBe(expectedHint);
    expect(JSON.stringify(voided.body)).not.toContain(plaintext);
  });

  it('requires bearer and X-Actor-Id on writes', async () => {
    const { eventId, occurrenceIds } = await newEvent({ date: future1 });
    const occurrenceId = occurrenceIds[future1]!;
    const noBearerList = await request(app).get(
      `/v1/events/${eventId}/occurrences/${occurrenceId}/access-codes`,
    );
    expect(noBearerList.status).toBe(401);
    const noBearerIssue = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/access-codes`)
      .send({});
    expect(noBearerIssue.status).toBe(401);
    const noActorIssue = await issueAccessCode(
      eventId,
      occurrenceId,
      {},
      { Authorization: writeHeaders.Authorization },
    );
    expect(noActorIssue.status).toBe(422);
    expect(noActorIssue.body.code).toBe('validation_error');

    const issued = await issueAccessCode(eventId, occurrenceId);
    const noActorVoid = await voidAccessCode(
      eventId,
      occurrenceId,
      issued.body.item.id,
      {},
      { Authorization: writeHeaders.Authorization },
    );
    expect(noActorVoid.status).toBe(422);
    expect(noActorVoid.body.code).toBe('validation_error');
  });

  it('validates expiresAt and enforces default, override, cap and after-end rules', async () => {
    const { eventId, occurrenceIds } = await newEvent({ date: future1 });
    const occurrenceId = occurrenceIds[future1]!;
    const cap = new Date(zonedWallClockToUtc(future1, '12:00', 'UTC').getTime() + 7 * DAY_MS);
    const badOffset = await issueAccessCode(eventId, occurrenceId, {
      expiresAt: `${future1}T10:00:00`,
    });
    expect(badOffset.status).toBe(422);
    expect(badOffset.body.code).toBe('validation_error');
    const past = await issueAccessCode(eventId, occurrenceId, {
      expiresAt: '2001-01-01T00:00:00.000Z',
    });
    expect(past.status).toBe(422);
    expect(past.body.code).toBe('validation_error');
    const beyondCap = await issueAccessCode(eventId, occurrenceId, {
      expiresAt: new Date(cap.getTime() + 1).toISOString(),
    });
    expect(beyondCap.status).toBe(422);
    expect(beyondCap.body.code).toBe('validation_error');
    const atCap = await issueAccessCode(eventId, occurrenceId, {
      expiresAt: cap.toISOString(),
    });
    expect(atCap.status).toBe(201);
    expect(atCap.body.item.expiresAt).toBe(cap.toISOString());
    const extraField = await issueAccessCode(eventId, occurrenceId, {
      expiresAt: cap.toISOString(),
      unexpected: true,
    });
    expect(extraField.status).toBe(422);
    expect(extraField.body.code).toBe('validation_error');

    const ended = await newEvent({ date: yesterday, timezone: 'UTC', endTime: '12:00' });
    const endedOcc = ended.occurrenceIds[yesterday]!;
    const lateWithout = await issueAccessCode(ended.eventId, endedOcc);
    expect(lateWithout.status).toBe(422);
    expect(lateWithout.body.code).toBe('validation_error');
    const lateWith = await issueAccessCode(ended.eventId, endedOcc, {
      expiresAt: new Date(Date.now() + DAY_MS).toISOString(),
    });
    expect(lateWith.status).toBe(201);
    expect(lateWith.body.item.status).toBe('active');

    const tooLate = await newEvent({ date: longAgo, timezone: 'UTC', endTime: '12:00' });
    const tooLateOcc = tooLate.occurrenceIds[longAgo]!;
    const refused = await issueAccessCode(tooLate.eventId, tooLateOcc, {
      expiresAt: new Date(Date.now() + DAY_MS).toISOString(),
    });
    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('validation_error');
  });

  it('supersedes the previous active code atomically with audit, lists statuses newest-first, and voids with reason', async () => {
    const { eventId, occurrenceIds } = await newEvent({ date: future1 });
    const occurrenceId = occurrenceIds[future1]!;
    const first = await issueAccessCode(
      eventId,
      occurrenceId,
      {},
      {
        ...writeHeaders,
        'X-Actor-Id': 'officer-one',
      },
    );
    expect(first.status).toBe(201);
    const second = await issueAccessCode(
      eventId,
      occurrenceId,
      {},
      {
        ...writeHeaders,
        'X-Actor-Id': 'officer-two',
      },
    );
    expect(second.status).toBe(201);
    expect(second.body.code).not.toBe(first.body.code);
    const maskOf = (code: string): string => `${code.slice(0, 2)}***${code.slice(5)}`;
    expect(first.body.item.codeHint).toBe(maskOf(first.body.code));
    expect(second.body.item.codeHint).toBe(maskOf(second.body.code));

    const listed = await listAccessCodes(eventId, occurrenceId);
    expect(listed.status).toBe(200);
    expect(listed.body.items.map((item: { id: string }) => item.id)).toEqual([
      second.body.item.id,
      first.body.item.id,
    ]);
    expect(listed.body.items.map((item: { status: string }) => item.status)).toEqual([
      'active',
      'voided',
    ]);
    expect(listed.body.items[1]).toMatchObject({
      voidedBy: 'officer-two',
      voidReason: 'superseded',
      codeHint: maskOf(first.body.code),
    });
    expect(listed.body.items[0]).toMatchObject({
      codeHint: maskOf(second.body.code),
    });
    const auditAfterIssues = await auditRows(occurrenceId);
    expect(auditAfterIssues.filter((row) => row.action === 'code_issued')).toHaveLength(2);
    expect(auditAfterIssues.filter((row) => row.action === 'code_superseded')).toEqual([
      expect.objectContaining({
        access_code_id: first.body.item.id,
        actor: 'officer-two',
      }),
    ]);

    const blankReason = await voidAccessCode(eventId, occurrenceId, second.body.item.id, {
      reason: '   ',
    });
    expect(blankReason.status).toBe(422);
    expect(blankReason.body.code).toBe('validation_error');
    const longReason = await voidAccessCode(eventId, occurrenceId, second.body.item.id, {
      reason: 'x'.repeat(501),
    });
    expect(longReason.status).toBe(422);
    expect(longReason.body.code).toBe('validation_error');

    const voided = await voidAccessCode(
      eventId,
      occurrenceId,
      second.body.item.id,
      { reason: '  Leaked at venue  ' },
      { ...writeHeaders, 'X-Actor-Id': 'officer-three' },
    );
    expect(voided.status).toBe(200);
    expect(voided.headers['cache-control']).toBe('no-store');
    expect(voided.body).toMatchObject({
      id: second.body.item.id,
      status: 'voided',
      voidedBy: 'officer-three',
      voidReason: 'Leaked at venue',
      codeHint: maskOf(second.body.code),
    });
    expect(voided.body.voidedAt).toBeTruthy();
    expect(JSON.stringify(voided.body)).not.toContain(second.body.code);
    expect(JSON.stringify(voided.body)).not.toMatch(/code_hash|codeHash|"code"/);
    const auditAfterVoid = await auditRows(occurrenceId);
    expect(auditAfterVoid.find((row) => row.action === 'code_voided')).toMatchObject({
      access_code_id: second.body.item.id,
      actor: 'officer-three',
      reason: 'Leaked at venue',
    });
    expect(JSON.stringify(voided.body)).not.toContain('code_hash');

    const again = await voidAccessCode(eventId, occurrenceId, second.body.item.id);
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('code_not_active');

    // An expired code is listed as expired and answers code_not_active on void.
    const expiring = await issueAccessCode(eventId, occurrenceId, {
      expiresAt: new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    });
    await harness.db.query(
      `update occurrence_access_codes
          set issued_at = now() - interval '2 minutes', expires_at = now() - interval '1 minute'
        where id = $1`,
      [expiring.body.item.id],
    );
    const expiredList = await listAccessCodes(eventId, occurrenceId);
    const expiredRow = (
      expiredList.body.items as Array<{ id: string; status: string; codeHint: string | null }>
    ).find((item) => item.id === expiring.body.item.id);
    expect(expiredRow?.status).toBe('expired');
    expect(expiredRow?.codeHint).toBe(maskOf(expiring.body.code));
    const voidExpired = await voidAccessCode(eventId, occurrenceId, expiring.body.item.id);
    expect(voidExpired.status).toBe(409);
    expect(voidExpired.body.code).toBe('code_not_active');

    const unknown = await voidAccessCode(eventId, occurrenceId, randomUUID());
    expect(unknown.status).toBe(404);
    expect(unknown.body.code).toBe('not_found');

    const other = await newEvent({ date: future2 });
    const wrongOccurrence = await voidAccessCode(
      eventId,
      other.occurrenceIds[future2]!,
      second.body.item.id,
    );
    expect(wrongOccurrence.status).toBe(404);
    expect(wrongOccurrence.body.code).toBe('not_found');
  });

  it('reports eligibility and lifecycle errors per route and keeps history readable on archived/cancelled occurrences', async () => {
    const { eventId, occurrenceIds } = await newEvent({ date: future1 });
    const occurrenceId = occurrenceIds[future1]!;
    const unknownEvent = randomUUID();
    const unknownOccurrence = randomUUID();

    for (const response of [
      await listAccessCodes(unknownEvent, occurrenceId),
      await listAccessCodes(eventId, unknownOccurrence),
      await issueAccessCode(unknownEvent, occurrenceId),
      await issueAccessCode(eventId, unknownOccurrence),
      await voidAccessCode(eventId, unknownOccurrence, randomUUID()),
    ]) {
      expect(response.status).toBe(404);
      expect(response.body.code).toBe('not_found');
    }

    const scoped = await newEvent({ date: future1 });
    const scopedOccurrence = await insertMemberScopedOccurrence(scoped.eventId, future1);
    for (const response of [
      await listAccessCodes(scoped.eventId, scopedOccurrence),
      await issueAccessCode(scoped.eventId, scopedOccurrence),
      await voidAccessCode(scoped.eventId, scopedOccurrence, randomUUID()),
    ]) {
      expect(response.status).toBe(422);
      expect(response.body.code).toBe('occurrence_not_eligible');
    }

    const memberDate = await memberDateOccurrence();
    for (const response of [
      await listAccessCodes(memberDate.eventId, memberDate.occurrenceId),
      await issueAccessCode(memberDate.eventId, memberDate.occurrenceId),
      await voidAccessCode(memberDate.eventId, memberDate.occurrenceId, randomUUID()),
    ]) {
      expect(response.status).toBe(422);
      expect(response.body.code).toBe('occurrence_not_eligible');
    }

    const archived = await newEvent({ date: future1 });
    const archivedOcc = archived.occurrenceIds[future1]!;
    const archivedCode = await issueAccessCode(archived.eventId, archivedOcc);
    expect(archivedCode.status).toBe(201);
    await request(app).post(`/v1/events/${archived.eventId}/archive`).set(writeHeaders).expect(200);
    const archivedIssue = await issueAccessCode(archived.eventId, archivedOcc);
    expect(archivedIssue.status).toBe(409);
    expect(archivedIssue.body.code).toBe('event_archived');
    const archivedList = await listAccessCodes(archived.eventId, archivedOcc);
    expect(archivedList.status).toBe(200);
    expect(archivedList.body.items).toHaveLength(1);
    const archivedVoid = await voidAccessCode(
      archived.eventId,
      archivedOcc,
      archivedCode.body.item.id,
    );
    expect(archivedVoid.status).toBe(200);
    expect(archivedVoid.body.status).toBe('voided');

    const cancelled = await newEvent({ date: future1 });
    const cancelledOcc = cancelled.occurrenceIds[future1]!;
    const cancelledCode = await issueAccessCode(cancelled.eventId, cancelledOcc);
    expect(cancelledCode.status).toBe(201);
    await harness.db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
      cancelledOcc,
    ]);
    const cancelledIssue = await issueAccessCode(cancelled.eventId, cancelledOcc);
    expect(cancelledIssue.status).toBe(409);
    expect(cancelledIssue.body.code).toBe('occurrence_cancelled');
    const cancelledList = await listAccessCodes(cancelled.eventId, cancelledOcc);
    expect(cancelledList.status).toBe(200);
    expect(cancelledList.body.items).toHaveLength(1);
    const cancelledVoid = await voidAccessCode(
      cancelled.eventId,
      cancelledOcc,
      cancelledCode.body.item.id,
    );
    expect(cancelledVoid.status).toBe(200);
    expect(cancelledVoid.body.status).toBe('voided');
  });

  it('allows issuance on an audience-restricted occurrence and keeps all access-code responses no-store', async () => {
    const restricted = await newEvent({ date: future1, presbyterOnly: true });
    const occurrenceId = restricted.occurrenceIds[future1]!;
    const issued = await issueAccessCode(restricted.eventId, occurrenceId);
    expect(issued.status).toBe(201);
    expect(issued.headers['cache-control']).toBe('no-store');
    const listed = await listAccessCodes(restricted.eventId, occurrenceId);
    expect(listed.status).toBe(200);
    expect(listed.headers['cache-control']).toBe('no-store');
    const voided = await voidAccessCode(restricted.eventId, occurrenceId, issued.body.item.id);
    expect(voided.status).toBe(200);
    expect(voided.headers['cache-control']).toBe('no-store');
  });
});
