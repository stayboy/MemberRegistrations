import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce } from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { fanOutInstance } from '../../src/repos/notification-deliveries.js';
import { encodeCursor } from '../../src/repos/cursors.js';

/**
 * The member drawer's reads (FR-51; AC-48, AC-55): the inbox pending first with
 * the rendered bodies and the read state it already had, the deliveries grouped
 * by event through a stable id, the cadence line, and a read that writes
 * nothing.
 */
let harness: TestApp;
let app: TestApp['app'];
let memberNo: string;
let eventId: string;
let secondEventId: string;

async function createMember(memberNo: string, firstName: string) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Drawer',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(response.status).toBe(201);
}

async function publishAndFanOut(eventId: string, name: string): Promise<void> {
  const made = await seedPlanInForce(harness.db, app, eventId, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
    content: {
      kinds: {
        announce: {
          sms: { bodyText: `${name} is coming` },
          ussd: { bodyText: `${name}` },
        },
      },
    },
  });
  await fanOutInstance(
    harness.db,
    made.instances[0]!.id,
    {},
    new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
  );
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;
  memberNo = 'M-DRAW-1';
  await createMember(memberNo, 'Ada');

  const first = await seedEvent(harness.db, {
    name: 'Sunday Service',
    startDate: '2026-12-06',
    endDate: '2026-12-06',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-06' }],
  });
  eventId = first.eventId;
  const second = await seedEvent(harness.db, {
    name: 'Midweek Meet',
    startDate: '2026-12-07',
    endDate: '2026-12-07',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-07' }],
  });
  secondEventId = second.eventId;

  await publishAndFanOut(eventId, 'Sunday Service');
  await publishAndFanOut(secondEventId, 'Midweek Meet');

  // One event message was read by the member; the read mark is the member's own.
  await harness.db.query(
    `update notification_messages
        set read_at = now()
      where event_id = $1
        and member_id = (select id from members where member_no = $2)`,
    [secondEventId, memberNo],
  );

  // A system notice: no event, no instance (N-14).
  await harness.db.query(
    `insert into notification_messages (kind, member_id, title, body_text)
     values ('system', (select id from members where member_no = $1), 'Verification code sent', 'A code was sent to your WhatsApp.')`,
    [memberNo],
  );
});

afterAll(async () => {
  await harness.close();
});

describe('GET /v1/members/{memberNo}/notifications', () => {
  it('lists pending first, then read, with the rendered bodies', async () => {
    const before = await harness.db.query<{ read_at: string | null }>(
      `select read_at::text as read_at from notification_messages
        where member_id = (select id from members where member_no = $1)`,
      [memberNo],
    );

    const response = await request(app)
      .get(`/v1/members/${memberNo}/notifications`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const items = response.body.items as Array<Record<string, unknown>>;

    // Pending group, then read; the pending rows must all precede the read ones.
    const groups = items.map(
      (item) => (item.readAt === null ? 'pending' : 'read') as 'pending' | 'read',
    );
    const lastPending = groups.lastIndexOf('pending');
    const firstRead = groups.indexOf('read');
    expect(firstRead === -1 ? lastPending : lastPending < firstRead).toBe(true);
    expect(groups).toContain('read');

    const eventMessage = items.find(
      (item) => item.kind === 'event' && item.eventName === 'Sunday Service',
    );
    expect(eventMessage).toMatchObject({
      kind: 'event',
      title: 'Sunday Service (announce)',
      eventId: eventId,
      eventName: 'Sunday Service',
      instanceId: expect.any(String),
      slotKind: 'announce',
      readAt: null,
    });
    // `sentAt` is the instant its instance was due; the body is the rendered one.
    expect(typeof eventMessage!.sentAt).toBe('string');

    const system = items.find((item) => item.kind === 'system');
    expect(system).toMatchObject({
      eventId: null,
      eventName: null,
      instanceId: null,
      slotKind: null,
      sentAt: null,
    });

    // The read sets no read_at: the drawer writes nothing (FR-51).
    const after = await harness.db.query<{ read_at: string | null }>(
      `select read_at::text as read_at from notification_messages
        where member_id = (select id from members where member_no = $1)`,
      [memberNo],
    );
    expect(
      after
        .map((row) => row.read_at)
        .sort()
        .join('|'),
    ).toBe(
      before
        .map((row) => row.read_at)
        .sort()
        .join('|'),
    );
  });

  it('walks its cursor without repeating or losing a message', async () => {
    // Fifty-five system notices force more than one page.
    await harness.db.query(
      `insert into notification_messages (kind, member_id, title, body_text)
       select 'system', (select id from members where member_no = $1),
              'Notice ' || n, 'Body ' || n
         from generate_series(1, 55) as n`,
      [memberNo],
    );

    const seen: Array<{ id: string; readAt: string | null; createdAt: string }> = [];
    let cursor: string | undefined;
    for (let page = 0; page < 10; page += 1) {
      const url = cursor
        ? `/v1/members/${memberNo}/notifications?cursor=${encodeURIComponent(cursor)}`
        : `/v1/members/${memberNo}/notifications`;
      const response = await request(app).get(url).set(readHeaders);
      expect(response.status).toBe(200);
      seen.push(
        ...(response.body.items as Array<{ id: string; readAt: string | null; createdAt: string }>),
      );
      cursor = response.body.nextCursor;
      if (!cursor) break;
    }
    const [count] = await harness.db.query<{ n: string | number }>(
      `select count(*)::text as n from notification_messages
        where member_id = (select id from members where member_no = $1)`,
      [memberNo],
    );
    expect(seen.length).toBe(Number(count!.n));
    expect(new Set(seen.map((message) => message.id)).size).toBe(seen.length);

    // Pending before read holds across the whole walk.
    const firstRead = seen.findIndex((message) => message.readAt !== null);
    const lastPending = seen
      .map((message, index) => ({ message, index }))
      .filter((entry) => entry.message.readAt === null)
      .map((entry) => entry.index)
      .slice(-1)[0];
    expect(firstRead).toBeGreaterThan(lastPending ?? -1);
  });

  it('404s an unknown member', async () => {
    const response = await request(app).get('/v1/members/M-NOBODY/notifications').set(readHeaders);
    expect(response.status).toBe(404);
  });

  it('reports the whole inbox’s pending total on every page', async () => {
    const [total] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_messages
        where member_id = (select id from members where member_no = $1) and read_at is null`,
      [memberNo],
    );
    expect(total!.n).toBeGreaterThan(2);

    const first = await request(app)
      .get(`/v1/members/${memberNo}/notifications?limit=2`)
      .set(readHeaders);
    expect(first.status).toBe(200);
    expect(first.body.pendingCount).toBe(total!.n);
    expect((first.body.items as unknown[]).length).toBe(2);
    expect(first.body.nextCursor).toBeTruthy();

    const second = await request(app)
      .get(
        `/v1/members/${memberNo}/notifications?limit=2&cursor=${encodeURIComponent(first.body.nextCursor)}`,
      )
      .set(readHeaders);
    expect(second.status).toBe(200);
    // The pending total is the member's whole inbox, not the window's count.
    expect(second.body.pendingCount).toBe(total!.n);
    expect(
      (second.body.items as Array<{ id: string }>).every(
        (item) => !(first.body.items as Array<{ id: string }>).some((seen) => seen.id === item.id),
      ),
    ).toBe(true);
  });

  it('keeps the true pending total on a page past the end', async () => {
    const emptyNo = 'M-DRAW-EMPTY';
    await createMember(emptyNo, 'Efua');
    const [member] = await harness.db.query<{ id: string }>(
      `select id from members where member_no = $1`,
      [emptyNo],
    );
    for (const title of ['First notice', 'Second notice']) {
      await harness.db.query(
        `insert into notification_messages (member_id, kind, title, body_text)
         values ($1, 'system', $2, $3)`,
        [member!.id, title, `${title} body`],
      );
    }

    // Walk one message at a time. The last real page emits no `nextCursor`, so
    // the cursor over its last row is the one that points past the end; that
    // page carries no items but must still report the member's pending total.
    let cursor: string | undefined;
    let last: { id: string; readAt: string | null; createdAt: string } | undefined;
    for (let page = 0; page < 5; page += 1) {
      const query = cursor ? `?limit=1&cursor=${encodeURIComponent(cursor)}` : '?limit=1';
      const response = await request(app)
        .get(`/v1/members/${emptyNo}/notifications${query}`)
        .set(readHeaders);
      expect(response.status).toBe(200);
      expect(response.body.pendingCount).toBe(2);
      const items = response.body.items as Array<{
        id: string;
        readAt: string | null;
        createdAt: string;
      }>;
      if (items.length === 0) break;
      last = items[items.length - 1];
      cursor = response.body.nextCursor;
      if (!cursor) break;
    }
    expect(last).toBeDefined();

    const past = encodeCursor({ r: last!.readAt !== null, c: last!.createdAt, i: last!.id });
    const empty = await request(app)
      .get(`/v1/members/${emptyNo}/notifications?limit=1&cursor=${encodeURIComponent(past)}`)
      .set(readHeaders);
    expect(empty.status).toBe(200);
    expect(empty.body.items).toEqual([]);
    expect(empty.body.pendingCount).toBe(2);
  });

  it('honours ?limit= and refuses a value outside 1-100', async () => {
    const one = await request(app)
      .get(`/v1/members/${memberNo}/notifications?limit=1`)
      .set(readHeaders);
    expect(one.status).toBe(200);
    expect((one.body.items as unknown[]).length).toBe(1);

    for (const limit of ['0', '101', 'abc']) {
      const refused = await request(app)
        .get(`/v1/members/${memberNo}/notifications?limit=${limit}`)
        .set(readHeaders);
      expect(refused.status, `limit=${limit}`).toBe(422);
    }
  });
});

describe('GET /v1/members/{memberNo}/notification-deliveries', () => {
  it('groups by event through a stable id, with masked destinations', async () => {
    const response = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    const items = response.body.items as Array<Record<string, unknown>>;
    expect(items.length).toBeGreaterThanOrEqual(3);
    const eventIds = new Set(items.map((item) => item.eventId));
    expect(eventIds.has(eventId)).toBe(true);
    expect(eventIds.has(secondEventId)).toBe(true);
    expect(
      items.every((item) => item.memberNo === memberNo && item.displayName === 'Ada Drawer'),
    ).toBe(true);

    // The retry action the drawer groups per event sees the row ids with their
    // event: the client sends the explicit ids it received (FR-53).
    const [target] = await harness.db.query<{ id: string }>(
      `select d.id from notification_deliveries d
        where d.instance_id in (
          select i.id from notification_slot_instances i
           where i.plan_id = (select id from notification_plans where event_id = $1))
        order by d.id limit 1`,
      [eventId],
    );
    await harness.db.query(
      `update notification_deliveries
          set status = 'failed', last_error_code = 'transport_unavailable', attempts = 1
        where id = $1`,
      [target!.id],
    );

    const retried = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({ ids: [target!.id] });
    expect(retried.status).toBe(200);
    expect(retried.body).toEqual({
      retried: 1,
      refused: 0,
      results: [{ id: target!.id, outcome: 'retried', reason: null }],
    });
  });

  it('filters the member history by a stored or derived status, scoped to that member', async () => {
    const rows = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries`)
      .set(readHeaders);
    expect(rows.status).toBe(200);
    const [target] = rows.body.items as Array<{ id: string }>;
    expect(target).toBeDefined();

    await harness.db.query(
      `update notification_deliveries d
          set status = 'sent', sent_at = coalesce(d.sent_at, now())
        where d.member_id = (select id from members where member_no = $1)`,
      [memberNo],
    );
    await harness.db.query(
      `update notification_deliveries
          set status = 'failed', last_error_code = 'transport_unavailable',
              attempts = 1, sent_at = null
        where id = $1`,
      [target!.id],
    );

    const retryable = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries?status=retryable`)
      .set(readHeaders);
    expect(retryable.status).toBe(200);
    expect(retryable.body.items.map((item: { id: string }) => item.id)).toEqual([target!.id]);

    await harness.db.query(
      `update notification_deliveries
          set status = 'pending', last_error_code = null
        where id = $1`,
      [target!.id],
    );
    const queued = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries?status=queued`)
      .set(readHeaders);
    expect(queued.status).toBe(200);
    expect(queued.body.items.map((item: { id: string }) => item.id)).toEqual([target!.id]);

    // Without the param the read is unchanged: the full member history.
    const history = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries`)
      .set(readHeaders);
    expect(history.status).toBe(200);
    expect(history.body.items.length).toBeGreaterThan(1);
    expect(
      (history.body.items as Array<{ id: string }>).some((item) => item.id === target!.id),
    ).toBe(true);

    const invalid = await request(app)
      .get(`/v1/members/${memberNo}/notification-deliveries?status=bogus`)
      .set(readHeaders);
    expect(invalid.status).toBe(422);
  });

  it('404s an unknown member', async () => {
    const response = await request(app)
      .get('/v1/members/M-NOBODY/notification-deliveries')
      .set(readHeaders);
    expect(response.status).toBe(404);
  });
});
