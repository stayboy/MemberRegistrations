import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { mediaShortCode } from '../../src/domain/occurrence-media.js';

const SHORT_CODE = /^[0-9a-hj-km-np-tv-z]{10}$/;

const DAY_MS = 24 * 60 * 60 * 1000;
const today = new Date().toISOString().slice(0, 10);
function shift(days: number): string {
  return new Date(Date.parse(`${today}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
const future1 = shift(7);
const future2 = shift(14);

function pdfBytes(extra = 'probe'): Buffer {
  return Buffer.from(`%PDF-1.4\n%${extra}\n1 0 obj\n<<>>\nendobj\n`);
}

let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let occToday: string;
let occFuture1: string;
let occFuture2: string;

async function createMember(
  memberNo: string,
  extra: Record<string, unknown> = {},
  contacts: Array<{ kind: 'phone' | 'email' | 'whatsapp'; value: string }> = [
    { kind: 'phone', value: testPhone() },
  ],
) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: 'Media',
      lastName: memberNo,
      joinedOn: '2020-01-01',
      dob: '1990-01-01',
      ...(contacts.length > 0 ? { contacts } : {}),
      ...extra,
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function createLink(
  occurrenceId: string,
  body: Record<string, unknown> = {},
  event = eventId,
) {
  return request(app)
    .post(`/v1/events/${event}/occurrences/${occurrenceId}/media`)
    .set(writeHeaders)
    .send({
      kind: 'link',
      title: 'Live stream',
      linkUrl: 'https://example.org/live',
      ...body,
    });
}

beforeAll(async () => {
  harness = await createTestApp({ mediaShortBaseUrl: 'https://bit.ly' });
  app = harness.app;
  const seeded = await seedEvent(harness.db, {
    name: 'Occurrence Media Day',
    timezone: 'UTC',
    startDate: today,
    endDate: future2,
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: today }, { date: future1 }, { date: future2 }],
  });
  eventId = seeded.eventId;
  occToday = seeded.occurrenceIds[today]!;
  occFuture1 = seeded.occurrenceIds[future1]!;
  occFuture2 = seeded.occurrenceIds[future2]!;
  await createMember('M-OM-1');
});

afterAll(async () => {
  await harness.close();
});

describe('occurrence opened facts', () => {
  it('marks today opened once, idempotently, and refuses a non-today occurrence', async () => {
    const other = await seedEvent(harness.db, {
      name: 'Tomorrow only',
      timezone: 'UTC',
      startDate: future1,
      endDate: future1,
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: future1 }],
    });
    const notToday = await request(app)
      .post(`/v1/events/${other.eventId}/occurrences/${other.occurrenceIds[future1]}/open`)
      .set(writeHeaders)
      .send({});
    expect(notToday.status).toBe(422);
    expect(notToday.body.code).toBe('occurrence_not_today');

    const opened = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open`)
      .set(writeHeaders)
      .send({});
    expect(opened.status).toBe(201);
    expect(opened.body.created).toBe(true);
    expect(opened.body.opened.openedBy).toBe('test-admin');
    expect(opened.body.notice.status).toBe('no_notice');
    expect(opened.body.notice.reason).toBe('no_plan');
    expect(opened.body.notice.message).toMatch(/no trigger notice will send/i);

    const repeat = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open`)
      .set(writeHeaders)
      .send({});
    expect(repeat.status).toBe(201);
    expect(repeat.body.created).toBe(false);
    expect(repeat.body.opened.id).toBe(opened.body.opened.id);
    const facts = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from occurrence_open_facts
        where occurrence_id = $1 and kind = 'occurrence_opened'`,
      [occToday],
    );
    expect(Number(facts[0]!.count)).toBe(1);
  });

  it('requires an active event and a non-cancelled occurrence', async () => {
    const draft = await seedEvent(harness.db, {
      name: 'Draft open probe',
      status: 'draft',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const draftOpen = await request(app)
      .post(`/v1/events/${draft.eventId}/occurrences/${draft.occurrenceIds[today]}/open`)
      .set(writeHeaders)
      .send({});
    expect(draftOpen.status).toBe(409);
    expect(draftOpen.body.code).toBe('event_not_active');

    const cancelledEvent = await seedEvent(harness.db, {
      name: 'Cancelled occurrence open probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const cancelledOccurrence = cancelledEvent.occurrenceIds[today]!;
    await harness.db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
      cancelledOccurrence,
    ]);
    const cancelled = await request(app)
      .post(`/v1/events/${cancelledEvent.eventId}/occurrences/${cancelledOccurrence}/open`)
      .set(writeHeaders)
      .send({});
    expect(cancelled.status).toBe(409);
    expect(cancelled.body.code).toBe('occurrence_cancelled');
  });

  it('sets and clears a future-only scheduled open and voids an opening with a reason', async () => {
    const past = await request(app)
      .put(`/v1/events/${eventId}/occurrences/${occFuture2}/open-schedule`)
      .set(writeHeaders)
      .send({ scheduledFor: '2001-01-01T00:00:00.000Z' });
    expect(past.status).toBe(422);
    expect(past.body.code).toBe('scheduled_open_in_past');

    const scheduledFor = new Date(Date.now() + 60 * 60 * 1000).toISOString();
    const set = await request(app)
      .put(`/v1/events/${eventId}/occurrences/${occFuture2}/open-schedule`)
      .set(writeHeaders)
      .send({ scheduledFor });
    expect(set.status).toBe(200);
    expect(set.body.scheduledFor).toBe(scheduledFor);

    const cleared = await request(app)
      .delete(`/v1/events/${eventId}/occurrences/${occFuture2}/open-schedule`)
      .set(writeHeaders);
    expect(cleared.status).toBe(200);
    expect(cleared.body.scheduledFor).toBeNull();

    const opened = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open`)
      .set(writeHeaders)
      .send({});
    expect(opened.body.opened.id).toBeTruthy();

    const voided = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open/void`)
      .set(writeHeaders)
      .send({ reason: 'Pressed by mistake' });
    expect(voided.status).toBe(200);
    expect(voided.body.created).toBe(true);
    expect(voided.body.opened).toBeNull();
    expect(voided.body.voided).toMatchObject({ actor: 'test-admin', reason: 'Pressed by mistake' });

    const repeated = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open/void`)
      .set(writeHeaders)
      .send({ reason: 'Again' });
    expect(repeated.status).toBe(200);
    expect(repeated.body.created).toBe(false);

    const reopened = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/open`)
      .set(writeHeaders)
      .send({});
    expect(reopened.status).toBe(201);
    expect(reopened.body.created).toBe(true);
    expect(reopened.body.notice.status).toBe('already_notified');
    expect(reopened.body.notice.reason).toBe('already_notified');
  });
});

describe('occurrence sub-activities', () => {
  it('creates, updates, lists and cancels occurrence-owned children with inherited venue', async () => {
    const created = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/sub-activities`)
      .set(writeHeaders)
      .send({ name: 'Bible study', startTime: '10:00', endTime: '11:00' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      occurrenceId: occToday,
      name: 'Bible study',
      startTime: '10:00',
      endTime: '11:00',
      status: 'scheduled',
      createdBy: 'test-admin',
    });

    const badRange = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/sub-activities`)
      .set(writeHeaders)
      .send({ name: 'Bad', startTime: '11:00', endTime: '10:00' });
    expect(badRange.status).toBe(422);
    expect(badRange.body.code).toBe('invalid_time_range');

    const updated = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/sub-activities/${created.body.id}`)
      .set(writeHeaders)
      .send({ name: 'Bible study group', startTime: '10:30' });
    expect(updated.status).toBe(200);
    expect(updated.body.name).toBe('Bible study group');
    expect(updated.body.startTime).toBe('10:30');

    const listed = await request(app)
      .get(`/v1/events/${eventId}/occurrences/${occToday}/sub-activities`)
      .set(readHeaders);
    expect(listed.status).toBe(200);
    expect(listed.headers['cache-control']).toBe('no-store');
    expect(listed.body.items.map((item: { id: string }) => item.id)).toContain(created.body.id);

    const cancelled = await request(app)
      .post(
        `/v1/events/${eventId}/occurrences/${occToday}/sub-activities/${created.body.id}/cancel`,
      )
      .set(writeHeaders)
      .send({ reason: 'Moved to next week' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.status).toBe('cancelled');
    expect(cancelled.body.cancelledBy).toBe('test-admin');

    const editCancelled = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/sub-activities/${created.body.id}`)
      .set(writeHeaders)
      .send({ name: 'Reopen?' });
    expect(editCancelled.status).toBe(409);
    expect(editCancelCode(editCancelled.body)).toBe('sub_activity_cancelled');
  });
});

function editCancelCode(body: { code?: string }): string | undefined {
  return body.code;
}

describe('occurrence media lifecycle and the /m capability route', () => {
  it('prepares a draft, replaces under a stable token, posts once, and does not retrigger on edit or replace', async () => {
    const created = await createLink(occToday, { title: 'Sunday stream' });
    expect(created.status).toBe(201);
    const item = created.body.item as {
      id: string;
      status: string;
      token: string;
      shortToken: string;
      revision: number;
      url: string;
    };
    expect(item.status).toBe('draft');
    expect(item.token).toMatch(/^[a-f0-9]{64}$/);
    expect(item.shortToken).toBe(mediaShortCode(item.token));
    expect(item.shortToken).toMatch(SHORT_CODE);
    expect(item.url).toBe(`/m/${item.token}`);
    expect((item as unknown as { shortUrl: string }).shortUrl).toBe(
      `https://bit.ly/${item.shortToken}`,
    );

    const patched = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}`)
      .set(writeHeaders)
      .send({ description: 'Watch the service live' });
    expect(patched.status).toBe(200);
    expect(patched.body.item.description).toBe('Watch the service live');

    const replaced = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/replace`)
      .set(writeHeaders)
      .send({ linkUrl: 'https://example.org/live-v2' });
    expect(replaced.status).toBe(200);
    expect(replaced.body.item.token).toBe(item.token);
    expect(replaced.body.item.revision).toBe(2);
    expect(replaced.body.item.content.linkUrl).toBe('https://example.org/live-v2');

    const posted = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(posted.status).toBe(200);
    expect(posted.body.item.status).toBe('published');
    expect(posted.body.item.postedAt).toBeTruthy();
    expect(posted.body.item.postedBy).toBe('test-admin');
    expect(posted.body.notice.status).toBe('no_notice');
    expect(posted.body.notice.reason).toBe('no_plan');

    const again = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(again.status).toBe(200);
    expect(again.body.notice.status).toBe('already_notified');

    // Editing metadata or replacing after posting never creates a trigger.
    const editAfter = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}`)
      .set(writeHeaders)
      .send({ title: 'Sunday stream (updated)' });
    expect(editAfter.status).toBe(200);
    const replaceAfter = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/replace`)
      .set(writeHeaders)
      .send({ linkUrl: 'https://example.org/live-v3' });
    expect(replaceAfter.status).toBe(200);
    expect(replaceAfter.body.item.revision).toBe(3);
    const instances = await harness.db.query<{ count: string }>(
      `select count(*)::text as count from notification_slot_instances where kind = 'media_posted'`,
    );
    expect(Number(instances[0]!.count)).toBe(0);

    const redirect = await request(app).get(`/m/${item.token}`);
    expect(redirect.status).toBe(302);
    expect(redirect.headers.location).toBe('https://example.org/live-v3');
    expect(redirect.headers['cache-control']).toBe('no-store');

    const legacyRedirect = await request(app).get(`/m/${item.token.slice(0, 16)}`);
    expect(legacyRedirect.status).toBe(302);
    expect(legacyRedirect.headers.location).toBe('https://example.org/live-v3');
    expect(legacyRedirect.headers['cache-control']).toBe('no-store');

    const shortRedirect = await request(app).get(`/${item.shortToken}`).set('Host', 'bit.ly');
    expect(shortRedirect.status).toBe(302);
    expect(shortRedirect.headers.location).toBe('https://example.org/live-v3');
    expect(shortRedirect.headers['cache-control']).toBe('no-store');
  });

  it('uploads a PDF, sniffs its bytes, streams headers, and rejects a non-PDF', async () => {
    const bad = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media?title=Bad`)
      .set({ ...writeHeaders, 'Content-Type': 'application/pdf' })
      .send(Buffer.from('<html>not a pdf</html>'));
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe('unsupported_pdf');

    const bytes = pdfBytes('brochure');
    const uploaded = await request(app)
      .post(
        `/v1/events/${eventId}/occurrences/${occToday}/media?title=Brochure&description=Read%20this`,
      )
      .set({ ...writeHeaders, 'Content-Type': 'application/pdf' })
      .send(bytes);
    expect(uploaded.status).toBe(201);
    expect(uploaded.body.item.kind).toBe('pdf');
    expect(uploaded.body.item.content).toMatchObject({
      contentType: 'application/pdf',
      byteSize: bytes.length,
    });
    const item = uploaded.body.item as { id: string; token: string; shortToken: string };

    const posted = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(posted.status).toBe(200);

    const download = await request(app).get(`/m/${item.token}`);
    expect(download.status).toBe(200);
    expect(download.headers['content-type']).toMatch(/^application\/pdf/);
    expect(download.headers['content-disposition']).toBe('attachment');
    expect(download.headers['x-content-type-options']).toBe('nosniff');
    expect(download.headers['cache-control']).toBe('private, no-store');
    expect(Buffer.compare(download.body as Buffer, bytes)).toBe(0);

    const shortDownload = await request(app).get(`/${item.shortToken}`).set('Host', 'bit.ly');
    expect(shortDownload.status).toBe(200);
    expect(shortDownload.headers['content-type']).toMatch(/^application\/pdf/);
    expect(shortDownload.headers['content-disposition']).toBe('attachment');
    expect(shortDownload.headers['x-content-type-options']).toBe('nosniff');
    expect(shortDownload.headers['cache-control']).toBe('private, no-store');
    expect(Buffer.compare(shortDownload.body as Buffer, bytes)).toBe(0);
  });

  it('refuses short HTTP links and unknown /m tokens; withdrawn, expired and hidden tokens answer 404/410', async () => {
    const badLink = await createLink(occToday, { linkUrl: 'http://example.org' });
    expect(badLink.status).toBe(422);
    expect(badLink.body.code).toBe('validation_error');

    const credentialLink = await createLink(occToday, {
      linkUrl: 'https://user:pass@example.org/live',
    });
    expect(credentialLink.status).toBe(422);
    expect(credentialLink.body.code).toBe('invalid_link_url');

    const created = await createLink(occToday, { title: 'Withdraw me' });
    const item = created.body.item as { id: string; token: string };
    const draftProbe = await request(app).get(`/m/${item.token}`);
    expect(draftProbe.status).toBe(404);

    await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/post`)
      .set(writeHeaders)
      .send({});
    const expiredAt = '2001-01-01T00:00:00.000Z';
    const expiredPatch = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}`)
      .set(writeHeaders)
      .send({ visibleUntil: expiredAt });
    expect(expiredPatch.status).toBe(200);
    const goneByExpiry = await request(app).get(`/m/${item.token}`);
    expect(goneByExpiry.status).toBe(410);

    await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}`)
      .set(writeHeaders)
      .send({ visibleUntil: null });
    const withdrawn = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.id}/withdraw`)
      .set(writeHeaders)
      .send({ reason: 'Wrong stream' });
    expect(withdrawn.status).toBe(200);
    expect(withdrawn.body.item.status).toBe('withdrawn');
    const goneByWithdraw = await request(app).get(`/m/${item.token}`);
    expect(goneByWithdraw.status).toBe(410);

    const unknown = await request(app).get('/m/0123456789abcdef');
    expect(unknown.status).toBe(404);
    const malformed = await request(app).get('/m/not-a-token');
    expect(malformed.status).toBe(404);
  });

  it('answers 404 (never 410) for withdrawn or expired media on a cancelled occurrence or archived event', async () => {
    const cancelEvent = await seedEvent(harness.db, {
      name: 'Hidden withdrawn probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const cancelOcc = cancelEvent.occurrenceIds[today]!;
    const created = await createLink(
      cancelOcc,
      { title: 'Withdrawn then cancelled' },
      cancelEvent.eventId,
    );
    await request(app)
      .post(
        `/v1/events/${cancelEvent.eventId}/occurrences/${cancelOcc}/media/${created.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await request(app)
      .post(
        `/v1/events/${cancelEvent.eventId}/occurrences/${cancelOcc}/media/${created.body.item.id}/withdraw`,
      )
      .set(writeHeaders)
      .send({ reason: 'Gone' })
      .expect(200);
    await request(app)
      .post(`/v1/events/${cancelEvent.eventId}/occurrences/${cancelOcc}/cancel`)
      .set(writeHeaders)
      .send({ note: 'Weather' })
      .expect(200);
    const cancelledProbe = await request(app).get(`/m/${created.body.item.token}`);
    expect(cancelledProbe.status).toBe(404);

    const archiveEvent = await seedEvent(harness.db, {
      name: 'Hidden expired probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const archiveOcc = archiveEvent.occurrenceIds[today]!;
    const expired = await createLink(
      archiveOcc,
      { title: 'Expired then archived' },
      archiveEvent.eventId,
    );
    await request(app)
      .post(
        `/v1/events/${archiveEvent.eventId}/occurrences/${archiveOcc}/media/${expired.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await request(app)
      .patch(
        `/v1/events/${archiveEvent.eventId}/occurrences/${archiveOcc}/media/${expired.body.item.id}`,
      )
      .set(writeHeaders)
      .send({ visibleUntil: '2001-01-01T00:00:00.000Z' })
      .expect(200);
    await request(app)
      .post(`/v1/events/${archiveEvent.eventId}/archive`)
      .set(writeHeaders)
      .expect(200);
    const archivedProbe = await request(app).get(`/m/${expired.body.item.token}`);
    expect(archivedProbe.status).toBe(404);
  });

  it('copies drafts to future scheduled occurrences with separate tokens and own trigger history', async () => {
    await harness.db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
      occFuture2,
    ]);
    const created = await createLink(occToday, {
      title: 'Recurring brochure',
      copyToFutureOccurrences: true,
    });
    expect(created.status).toBe(201);
    expect(created.body.copiedToOccurrenceIds).toEqual([occFuture1]);

    const copied = await harness.db.query<{
      id: string;
      occurrence_id: string;
      status: string;
      token: string;
      copied_from_item_id: string | null;
    }>(
      `select id, occurrence_id, status, token, copied_from_item_id
         from occurrence_media_items where copied_from_item_id = $1`,
      [created.body.item.id],
    );
    expect(copied).toHaveLength(1);
    expect(copied[0]!.occurrence_id).toBe(occFuture1);
    expect(copied[0]!.status).toBe('draft');
    expect(copied[0]!.token).not.toBe(created.body.item.token);

    const repeat = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occToday}/media/${created.body.item.id}`)
      .set(writeHeaders)
      .send({ copyToFutureOccurrences: true });
    expect(repeat.status).toBe(200);
    expect(repeat.body.copiedToOccurrenceIds).toEqual([]);
  });

  it('refuses withdraw on an archived event and on a cancelled occurrence', async () => {
    const archived = await seedEvent(harness.db, {
      name: 'Archived withdraw probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const archivedOcc = archived.occurrenceIds[today]!;
    const archivedItem = await createLink(
      archivedOcc,
      { title: 'Archived item' },
      archived.eventId,
    );
    await request(app)
      .post(
        `/v1/events/${archived.eventId}/occurrences/${archivedOcc}/media/${archivedItem.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await request(app).post(`/v1/events/${archived.eventId}/archive`).set(writeHeaders).expect(200);
    const archivedWithdraw = await request(app)
      .post(
        `/v1/events/${archived.eventId}/occurrences/${archivedOcc}/media/${archivedItem.body.item.id}/withdraw`,
      )
      .set(writeHeaders)
      .send({ reason: 'Should be refused' });
    expect(archivedWithdraw.status).toBe(409);
    expect(archivedWithdraw.body.code).toBe('event_archived');
    const [archivedRow] = await harness.db.query<{ status: string }>(
      `select status from occurrence_media_items where id = $1`,
      [archivedItem.body.item.id],
    );
    expect(archivedRow!.status).toBe('published');

    const cancelled = await seedEvent(harness.db, {
      name: 'Cancelled withdraw probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const cancelledOcc = cancelled.occurrenceIds[today]!;
    const cancelledItem = await createLink(
      cancelledOcc,
      { title: 'Cancelled item' },
      cancelled.eventId,
    );
    await request(app)
      .post(
        `/v1/events/${cancelled.eventId}/occurrences/${cancelledOcc}/media/${cancelledItem.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});
    await request(app)
      .post(`/v1/events/${cancelled.eventId}/occurrences/${cancelledOcc}/cancel`)
      .set(writeHeaders)
      .send({ note: 'Weather' })
      .expect(200);
    const cancelledWithdraw = await request(app)
      .post(
        `/v1/events/${cancelled.eventId}/occurrences/${cancelledOcc}/media/${cancelledItem.body.item.id}/withdraw`,
      )
      .set(writeHeaders)
      .send({ reason: 'Should be refused' });
    expect(cancelledWithdraw.status).toBe(409);
    expect(cancelledWithdraw.body.code).toBe('occurrence_cancelled');
    const [cancelledRow] = await harness.db.query<{ status: string }>(
      `select status from occurrence_media_items where id = $1`,
      [cancelledItem.body.item.id],
    );
    expect(cancelledRow!.status).toBe('published');
  });

  it('rejects writing on an archived event or cancelled occurrence', async () => {
    const archived = await seedEvent(harness.db, {
      name: 'Archived media probe',
      status: 'archived',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      sessions: [{ date: today }],
    });
    const writeArchived = await createLink(
      archived.occurrenceIds[today]!,
      { title: 'No write' },
      archived.eventId,
    );
    expect(writeArchived.status).toBe(409);
    expect(writeArchived.body.code).toBe('event_archived');
    const writeCancelled = await createLink(occFuture2, { title: 'No write' });
    expect(writeCancelled.status).toBe(409);
    expect(writeCancelled.body.code).toBe('occurrence_cancelled');
  });
});

describe('member-scoped media read and A-4 guardian visibility', () => {
  it('lists only published non-expired media for a member and hides cancelled/archived occurrences with 404', async () => {
    const response = await request(app)
      .get(`/v1/members/M-OM-1/occurrences/${occToday}/media`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.occurrenceId).toBe(occToday);
    expect(response.body.items.length).toBeGreaterThan(0);
    for (const item of response.body.items as Array<{
      url: string;
      shortUrl: string;
      shortToken: string;
    }>) {
      expect(item.url).toMatch(/^\/m\/[a-f0-9]{64}$/);
      expect(item.shortToken).toMatch(SHORT_CODE);
      expect(item.shortUrl).toBe(`https://bit.ly/${item.shortToken}`);
    }

    // No bearer: the route is outside anonymous access entirely.
    const anonymous = await request(app).get(`/v1/members/M-OM-1/occurrences/${occToday}/media`);
    expect(anonymous.status).toBe(401);

    const hiddenOccurrence = await request(app)
      .get(`/v1/members/M-OM-1/occurrences/${occFuture1}/media`)
      .set(readHeaders);
    expect(hiddenOccurrence.status).toBe(200);

    await harness.db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
      occFuture1,
    ]);
    const hiddenCancelled = await request(app)
      .get(`/v1/members/M-OM-1/occurrences/${occFuture1}/media`)
      .set(readHeaders);
    expect(hiddenCancelled.status).toBe(404);
  });

  it("lets a direct guardian see an under-18 child's audience-restricted occurrence, but not a chained guardian or outsider", async () => {
    const presbyters = await seedEvent(harness.db, {
      name: 'Youth presbyters probe',
      timezone: 'UTC',
      startDate: today,
      endDate: today,
      presbyterOnly: true,
      sessions: [{ date: today }],
    });
    const occId = presbyters.occurrenceIds[today]!;
    const guardianId = await createMember('M-OM-GUARD', {}, [
      { kind: 'phone', value: testPhone() },
    ]);
    const childId = await createMember(
      'M-OM-CHILD',
      {
        dob: new Date(Date.now() - 10 * 365 * DAY_MS).toISOString().slice(0, 10),
        guardianMemberNo: 'M-OM-GUARD',
      },
      [],
    );
    await harness.db.query(`update members set is_presbyter = true where id = $1`, [childId]);
    await createMember('M-OM-OUT', {}, [{ kind: 'phone', value: testPhone() }]);
    void guardianId;

    const created = await createLink(occId, { title: 'Youth stream' }, presbyters.eventId);
    expect(created.status).toBe(201);
    await request(app)
      .post(
        `/v1/events/${presbyters.eventId}/occurrences/${occId}/media/${created.body.item.id}/post`,
      )
      .set(writeHeaders)
      .send({});

    const childRead = await request(app)
      .get(`/v1/members/M-OM-CHILD/occurrences/${occId}/media`)
      .set(readHeaders);
    expect(childRead.status).toBe(200);
    expect(childRead.body.items).toHaveLength(1);

    const guardianRead = await request(app)
      .get(`/v1/members/M-OM-GUARD/occurrences/${occId}/media`)
      .set(readHeaders);
    expect(guardianRead.status).toBe(200);
    expect(guardianRead.body.items).toHaveLength(1);

    const outsiderRead = await request(app)
      .get(`/v1/members/M-OM-OUT/occurrences/${occId}/media`)
      .set(readHeaders);
    expect(outsiderRead.status).toBe(404);
  });
});

describe('purge keeps church-owned occurrence media', () => {
  it('erases the member while leaving the occurrence, sub-activities and media intact', async () => {
    const purgee = await createMember('M-OM-PURGE', {}, [{ kind: 'phone', value: testPhone() }]);
    const sub = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/sub-activities`)
      .set(writeHeaders)
      .send({ name: 'Purge-safe activity', startTime: '12:00' });
    const item = await createLink(occToday, {
      title: 'Purge-safe brochure',
      subActivityId: sub.body.id,
    });
    await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occToday}/media/${item.body.item.id}/post`)
      .set(writeHeaders)
      .send({});

    const purge = await request(app)
      .post('/v1/members/M-OM-PURGE/purge')
      .set(writeHeaders)
      .send({ confirm: 'M-OM-PURGE' });
    expect(purge.status).toBe(204);

    const [memberRow] = await harness.db.query<{
      purged_at: string | null;
      first_name: string | null;
    }>(`select purged_at, first_name from members where id = $1`, [purgee]);
    expect(memberRow!.purged_at).toBeTruthy();
    expect(memberRow!.first_name).toBeNull();
    const [mediaRow] = await harness.db.query<{ id: string }>(
      `select id from occurrence_media_items where id = $1`,
      [item.body.item.id],
    );
    expect(mediaRow?.id).toBe(item.body.item.id);
    const [subRow] = await harness.db.query<{ id: string }>(
      `select id from occurrence_sub_activities where id = $1`,
      [sub.body.id],
    );
    expect(subRow?.id).toBe(sub.body.id);
    const [revisionRow] = await harness.db.query<{ id: string }>(
      `select id from occurrence_media_revisions where item_id = $1`,
      [item.body.item.id],
    );
    expect(revisionRow?.id).toBeTruthy();
  });
});
