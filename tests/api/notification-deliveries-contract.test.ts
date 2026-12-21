import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce } from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';

/**
 * The delivery reads' contract (FR-49, FR-51, AC-49, AC-53, AC-55).
 *
 * A cursor built from a millisecond-truncated `created_at` places the page
 * boundary after a row written later in the same millisecond, so page two
 * silently loses it. Both reads share `pageGrid`, so both are exercised here
 * against one deterministic table: 49 rows with distinct later instants, a pair
 * 400 microseconds apart on the same millisecond, and three older rows. The
 * first page ends on the newer pair row; the older one is the row a truncated
 * cursor skips.
 *
 * The same suite covers the row's `kind` and `readAt` and the malformed-cursor
 * refusal - a right-shaped cursor PostgreSQL cannot bind must answer
 * `422 cursor_not_valid`, never a 500.
 */

let harness: TestApp;
let app: TestApp['app'];
const memberNo = 'M-CTRACT-1';
let memberId: string;

/** Every delivery id, newest first, as the keyset orders it. */
let expectedIds: string[] = [];
/** The older row of the same-millisecond pair - the one a truncated cursor loses. */
let olderPairId: string;
/** The message behind `olderPairId`, so a member read can set its `readAt`. */
let olderPairMessageId: string;

const PAGE = 50;
const CHANNELS = ['email', 'sms', 'whatsapp'] as const;

function cursorOf(payload: Record<string, unknown>): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
}

async function walk(url: string): Promise<Array<Record<string, unknown>>> {
  const all: Array<Record<string, unknown>> = [];
  let cursor: string | undefined;
  for (let page = 0; page < 10; page += 1) {
    const href = cursor ? `${url}?cursor=${encodeURIComponent(cursor)}` : url;
    const response = await request(app).get(href).set(readHeaders);
    expect(response.status).toBe(200);
    all.push(...(response.body.items as Array<Record<string, unknown>>));
    cursor = response.body.nextCursor;
    if (!cursor) break;
  }
  return all;
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  const created = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: 'Ada',
      lastName: 'Cursor',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(created.status).toBe(201);
  memberId = created.body.id as string;

  const seeded = await seedEvent(harness.db, {
    name: 'Cursor Service',
    startDate: '2026-12-10',
    endDate: '2026-12-10',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-10' }],
  });
  const eventId = seeded.eventId;

  const made = await seedPlanInForce(harness.db, app, eventId, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
    content: {
      kinds: { announce: { sms: { bodyText: 'Cursor' }, ussd: { bodyText: 'Cursor' } } },
    },
  });
  const baseInstance = made.instances[0]!.id;
  const [base] = await harness.db.query<{
    plan_id: string;
    slot_id: string;
    revision: number;
  }>(`select plan_id, slot_id, revision from notification_slot_instances where id = $1`, [
    baseInstance,
  ]);

  // 18 instances: 18 x 3 channels = 54 deliveries, one unit per row.
  const instanceIds: string[] = [baseInstance];
  for (let n = 1; n < 18; n += 1) {
    const [row] = await harness.db.query<{ id: string }>(
      `insert into notification_slot_instances
         (plan_id, slot_id, kind, revision, occurrence_date, send_at, status)
       values ($1, $2, 'announce', $3,
               ('2026-12-09'::date + ($4 * interval '1 day'))::date,
               '2026-12-09T00:00:00.000Z'::timestamptz + ($4 * interval '1 minute'), 'sent')
       returning id`,
      [base!.plan_id, base!.slot_id, base!.revision, n],
    );
    instanceIds.push(row!.id);
  }

  // One message per instance, so an `own` delivery always has its message.
  const messageByInstance = new Map<string, string>();
  for (const instanceId of instanceIds) {
    const [message] = await harness.db.query<{ id: string }>(
      `insert into notification_messages
         (kind, instance_id, event_id, member_id, title, body_text)
       values ('event', $1, $2, $3, 'Cursor Service (announce)', 'Cursor')
       returning id`,
      [instanceId, eventId, memberId],
    );
    messageByInstance.set(instanceId, message!.id);
  }

  // 49 distinct later instants, the same-millisecond pair, then three older
  // rows - ordered newest first, exactly as the keyset reads them.
  const instants: string[] = [];
  for (let n = 0; n < 49; n += 1) {
    instants.push(new Date(Date.UTC(2026, 11, 10, 9, 0, n)).toISOString());
  }
  instants.push('2026-12-10T08:00:00.123900Z');
  instants.push('2026-12-10T08:00:00.123400Z');
  instants.push('2026-12-10T07:00:00.000000Z');
  instants.push('2026-12-10T06:00:00.000000Z');
  instants.push('2026-12-10T05:00:00.000000Z');

  const units: Array<{ instanceId: string; channel: (typeof CHANNELS)[number] }> = [];
  for (const instanceId of instanceIds) {
    for (const channel of CHANNELS) units.push({ instanceId, channel });
  }
  expect(units).toHaveLength(instants.length);

  const rows: Array<{ id: string; createdAt: string }> = [];
  for (const [index, instant] of instants.entries()) {
    const unit = units[index]!;
    const [inserted] = await harness.db.query<{ id: string }>(
      `insert into notification_deliveries
         (instance_id, member_id, message_id, channel, routed_via, status, sent_at, created_at)
       values ($1, $2, $3, $4, 'own', 'sent', $5::timestamptz, $5::timestamptz)
       returning id`,
      [unit.instanceId, memberId, messageByInstance.get(unit.instanceId), unit.channel, instant],
    );
    rows.push({ id: inserted!.id, createdAt: instant });
  }

  rows.sort((a, b) => (a.createdAt < b.createdAt ? 1 : a.createdAt > b.createdAt ? -1 : 0));
  expectedIds = rows.map((row) => row.id);

  // The older pair row is the fifty-first newest: page two's first row.
  olderPairId = expectedIds[PAGE]!;
  const olderPair = units[PAGE]!;
  olderPairMessageId = messageByInstance.get(olderPair.instanceId)!;
  expect(olderPairId).toBeTruthy();
});

afterAll(async () => {
  await harness.close();
});

describe('the delivery reads’ microsecond-exact cursor', () => {
  it('walks the cross-event grid without skipping the same-millisecond row', async () => {
    const all = await walk('/v1/notification-deliveries');
    expect(all).toHaveLength(expectedIds.length);
    expect(new Set(all.map((item) => item.id)).size).toBe(all.length);
    expect(all.map((item) => item.id)).toEqual(expectedIds);
    expect(all.map((item) => item.id)).toContain(olderPairId);
  });

  it('walks the member drawer read the same way', async () => {
    const all = await walk(`/v1/members/${memberNo}/notification-deliveries`);
    expect(all).toHaveLength(expectedIds.length);
    expect(all.map((item) => item.id)).toEqual(expectedIds);

    // The boundary lands on the newer pair row; the older one opens page two.
    const first = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries`)
      .set(readHeaders);
    expect(first.body.items).toHaveLength(PAGE);
    expect(first.body.items.at(-1)!.id).not.toBe(olderPairId);
    const second = await request(app)
      .get(
        `/v1/members/${memberNo}/notification-deliveries?cursor=${encodeURIComponent(first.body.nextCursor)}`,
      )
      .set(readHeaders);
    expect(second.body.items[0].id).toBe(olderPairId);
  });

  it('refuses a right-shaped cursor PostgreSQL cannot bind with 422 cursor_not_valid', async () => {
    // The keys and the calendar shape are right, so only the value's lower
    // bound is wrong; a 500 at the `::timestamptz` bind would be the bug.
    const cursor = cursorOf({
      c: '0000-01-01T00:00:00.000Z',
      i: expectedIds[0],
    });
    for (const url of [
      '/v1/notification-deliveries',
      `/v1/members/${memberNo}/notification-deliveries`,
    ]) {
      const response = await request(app)
        .get(`${url}?cursor=${encodeURIComponent(cursor)}`)
        .set(readHeaders);
      expect(response.status, url).toBe(422);
      expect(response.body.code, url).toBe('cursor_not_valid');
    }
  });
});

describe('the delivery row’s kind and readAt', () => {
  it('carries the instance kind on every row', async () => {
    const all = await walk('/v1/notification-deliveries');
    expect(all.length).toBeGreaterThan(0);
    expect(all.every((item) => item.kind === 'announce')).toBe(true);
  });

  it('reads null until the member reads, then the message’s read instant', async () => {
    const first = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries`)
      .set(readHeaders);
    expect(first.status).toBe(200);
    const cursor = first.body.nextCursor as string;
    const secondPage = `/v1/members/${memberNo}/notification-deliveries?cursor=${encodeURIComponent(cursor)}`;

    const before = await request(app).get(secondPage).set(readHeaders);
    expect(before.body.items[0].id).toBe(olderPairId);
    expect(before.body.items[0].readAt).toBeNull();

    const read = await request(app)
      .post(`/v1/members/${memberNo}/notifications/${olderPairMessageId}/read`)
      .set(writeHeaders);
    expect(read.status).toBe(200);
    expect(typeof read.body.readAt).toBe('string');

    const after = await request(app).get(secondPage).set(readHeaders);
    expect(after.body.items[0].id).toBe(olderPairId);
    expect(after.body.items[0].readAt).toBe(read.body.readAt);
  });
});
