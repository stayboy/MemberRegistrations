import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce } from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';
import { deliverNotification, fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * The cross-event grid and the four range counts (FR-49, AC-49, AC-53): the
 * member named beside the event, masked destinations, the server-side search,
 * channel and status filters, cursor paging, and the four counts partitioning
 * the range with `queued` covering pending and sending.
 */
let harness: TestApp;
let app: TestApp['app'];
let conventionId: string;
let serviceId: string;
/** The dead-lettered convention SMS row the retryable filter must include. */
let failedDeliveryId: string;

const senders: NotificationSenders = {
  email: new FakeNotificationSender('email'),
  sms: new FakeNotificationSender('sms'),
  whatsapp: new FakeNotificationSender('whatsapp'),
};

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
      lastName: 'Grid',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function publishAndFanOut(eventId: string, name: string): Promise<string> {
  const made = await seedPlanInForce(harness.db, app, eventId, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
    content: {
      kinds: {
        announce: {
          sms: { bodyText: `${name} is close` },
          ussd: { bodyText: `${name}` },
        },
      },
    },
  });
  const instanceId = made.instances[0]!.id;
  await fanOutInstance(
    harness.db,
    instanceId,
    {},
    new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
  );
  return instanceId;
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;
  await createMember('M-GRID-ADA', 'Ada');
  await createMember('M-GRID-KTO', 'Kofi');

  // Ada muted the second event, so her rows there are skipped (not failed).
  const seededFirst = await seedEvent(harness.db, {
    name: 'The Convention',
    startDate: '2026-12-06',
    endDate: '2026-12-06',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-06' }],
  });
  conventionId = seededFirst.eventId;
  const seededSecond = await seedEvent(harness.db, {
    name: 'Sunday Service',
    startDate: '2026-12-07',
    endDate: '2026-12-07',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-07' }],
  });
  serviceId = seededSecond.eventId;

  const [ada] = await harness.db.query<{ id: string }>(
    `select id from members where member_no = 'M-GRID-ADA'`,
  );
  await harness.db.query(
    `insert into notification_mutes
       (member_id, scope_type, scope_id, scope_name, duration_days, expires_at, created_by, source)
     values ($1, 'event', $2, 'Sunday Service', 30, now() + interval '30 days', 'test', 'admin')`,
    [ada!.id, serviceId],
  );

  const conventionInstance = await publishAndFanOut(conventionId, 'The Convention');
  const serviceInstance = await publishAndFanOut(serviceId, 'Sunday Service');

  // Deliver everything pending, letting the send path decide skips live.
  for (const instance of [conventionInstance, serviceInstance]) {
    const rows = await harness.db.query<{ id: string; status: string }>(
      'select id, status from notification_deliveries where instance_id = $1',
      [instance],
    );
    for (const row of rows) {
      if (row.status === 'pending') await deliverNotification(harness.db, senders, row.id);
    }
  }

  // Turn one convention SMS row into a dead-lettered failure for the filters.
  const [failed] = await harness.db.query<{ id: string }>(
    `select d.id from notification_deliveries d
       join notification_slot_instances i on i.id = d.instance_id
       join notification_plans p on p.id = i.plan_id
      where p.event_id = $1 and d.channel = 'sms'`,
    [conventionId],
  );
  await harness.db.query(
    `update notification_deliveries
        set status = 'failed', last_error_code = 'transport_unavailable', attempts = 1
      where id = $1`,
    [failed!.id],
  );
  failedDeliveryId = failed!.id;
});

afterAll(async () => {
  await harness.close();
});

/** One distinct `created_at` per row, so the keyset ordering is observable. */
async function spreadInstants() {
  await harness.db.query(
    `update notification_deliveries d
        set created_at = now() - (s.rn * interval '1 minute')
       from (select id, row_number() over (order by id) as rn from notification_deliveries) s
      where s.id = d.id`,
  );
}

describe('GET /v1/notification-deliveries', () => {
  it('names the member and the event beside the masked destination, with no-store', async () => {
    const response = await request(app).get('/v1/notification-deliveries').set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.items.length).toBeGreaterThan(0);
    for (const item of response.body.items) {
      expect(item).toMatchObject({
        channel: expect.stringMatching(/^(email|sms|whatsapp)$/),
        status: expect.stringMatching(/^(pending|sending|sent|failed|skipped)$/),
        displayName: expect.stringContaining('Grid'),
        eventName: expect.any(String),
        eventId: expect.any(String),
        // AC-53 names the kind beside the member, event, channel and status.
        kind: expect.stringMatching(/^(announce|reminder|starts|last|change)$/),
        // A delivery that was not sent has no member read to report (FR-51).
        readAt: null,
      });
      // Destinations stay masked: no raw contact value ever rides the grid.
      if (item.destinationMasked !== null && item.channel === 'sms') {
        expect(item.destinationMasked).toMatch(/^\*\*\*\d{4}$/);
      }
      if (item.destinationMasked !== null && item.channel === 'email') {
        expect(item.destinationMasked).toMatch(/^[^@\s]{1,2}\*\*\*@[^@\s]+$/);
      }
    }
    // Both events are named, so the grid is the cross-event listing.
    const names = new Set(response.body.items.map((item: { eventName: string }) => item.eventName));
    expect(names.has('The Convention')).toBe(true);
    expect(names.has('Sunday Service')).toBe(true);
  });

  it('filters by channel and status, and searches event name and member number server-side', async () => {
    const smsOnly = await request(app)
      .get('/v1/notification-deliveries?channel=sms')
      .set(readHeaders);
    expect(smsOnly.status).toBe(200);
    expect(smsOnly.body.items.every((item: { channel: string }) => item.channel === 'sms')).toBe(
      true,
    );

    const failedOnly = await request(app)
      .get('/v1/notification-deliveries?status=failed')
      .set(readHeaders);
    expect(failedOnly.status).toBe(200);
    expect(failedOnly.body.items.length).toBeGreaterThan(0);
    expect(
      failedOnly.body.items.every((item: { status: string }) => item.status === 'failed'),
    ).toBe(true);

    const byEvent = await request(app)
      .get('/v1/notification-deliveries?q=Convention')
      .set(readHeaders);
    expect(byEvent.status).toBe(200);
    expect(byEvent.body.items.length).toBeGreaterThan(0);
    expect(
      byEvent.body.items.every(
        (item: { eventName: string }) => item.eventName === 'The Convention',
      ),
    ).toBe(true);

    const byMember = await request(app)
      .get('/v1/notification-deliveries?q=M-GRID-ADA')
      .set(readHeaders);
    expect(byMember.status).toBe(200);
    expect(byMember.body.items.length).toBeGreaterThan(0);
    expect(
      byMember.body.items.every((item: { memberNo: string }) => item.memberNo === 'M-GRID-ADA'),
    ).toBe(true);
  });

  it('orders newest first across pages', async () => {
    // Spread the created instants so the order is observable.
    await spreadInstants();
    const first = await request(app).get('/v1/notification-deliveries').set(readHeaders);
    expect(first.status).toBe(200);
    expect(first.body.items.length).toBeGreaterThan(0);
    const times = first.body.items.map((item: { createdAt: string }) =>
      new Date(item.createdAt).getTime(),
    );
    for (let index = 1; index < times.length; index += 1) {
      expect(times[index - 1]!).toBeGreaterThanOrEqual(times[index]!);
    }
  });

  it('walks a full cursor chain without repeating or losing a row', async () => {
    // Give the keyset distinct instants, then walk the whole list in pages.
    await spreadInstants();
    const all: unknown[] = [];
    let cursor: string | undefined;
    for (let page = 0; page < 100; page += 1) {
      const url = cursor
        ? `/v1/notification-deliveries?cursor=${encodeURIComponent(cursor)}`
        : '/v1/notification-deliveries';
      const response = await request(app).get(url).set(readHeaders);
      expect(response.status).toBe(200);
      all.push(...response.body.items);
      cursor = response.body.nextCursor;
      if (!cursor) break;
    }
    const [count] = await harness.db.query<{ n: string | number }>(
      'select count(*)::text as n from notification_deliveries',
    );
    expect(all.length).toBe(Number(count!.n));
    const ids = new Set(all.map((item) => (item as { id: string }).id));
    expect(ids.size).toBe(all.length);
  });

  it('refuses an unknown query value', async () => {
    const response = await request(app)
      .get('/v1/notification-deliveries?channel=fax')
      .set(readHeaders);
    expect(response.status).toBe(422);
  });

  it('serves the derived queued and retryable options, never a terminal failure as retryable', async () => {
    const [queuedRow] = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries where status = 'sent' order by id limit 1`,
    );
    await harness.db.query(`update notification_deliveries set status = 'sending' where id = $1`, [
      queuedRow!.id,
    ]);
    const [terminalRow] = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries
        where status = 'sent' and id <> $1 order by id limit 1`,
      [queuedRow!.id],
    );
    await harness.db.query(
      `update notification_deliveries
          set status = 'failed', last_error_code = 'provider_rejected'
        where id = $1`,
      [terminalRow!.id],
    );

    try {
      const queued = await request(app)
        .get('/v1/notification-deliveries?status=queued')
        .set(readHeaders);
      expect(queued.status).toBe(200);
      expect(queued.body.items.length).toBeGreaterThan(0);
      expect(
        queued.body.items.every((item: { status: string }) =>
          ['pending', 'sending'].includes(item.status),
        ),
      ).toBe(true);
      expect(queued.body.items.map((item: { id: string }) => item.id)).toContain(queuedRow!.id);

      const retryable = await request(app)
        .get('/v1/notification-deliveries?status=retryable')
        .set(readHeaders);
      expect(retryable.status).toBe(200);
      expect(retryable.body.items.length).toBeGreaterThan(0);
      expect(
        retryable.body.items.every(
          (item: { status: string; lastErrorCode: string | null }) =>
            item.status === 'failed' && item.lastErrorCode === 'transport_unavailable',
        ),
      ).toBe(true);
      const retryableIds = retryable.body.items.map((item: { id: string }) => item.id);
      expect(retryableIds).not.toContain(terminalRow!.id);
      expect(retryableIds).toContain(failedDeliveryId);

      // The terminal failure is still a stored `failed` row, so `failed` names it.
      const failedOnly = await request(app)
        .get('/v1/notification-deliveries?status=failed')
        .set(readHeaders);
      expect(failedOnly.status).toBe(200);
      expect(failedOnly.body.items.map((item: { id: string }) => item.id)).toContain(
        terminalRow!.id,
      );
    } finally {
      await harness.db.query(`update notification_deliveries set status = 'sent' where id = $1`, [
        queuedRow!.id,
      ]);
      await harness.db.query(
        `update notification_deliveries
            set status = 'sent', last_error_code = null
          where id = $1`,
        [terminalRow!.id],
      );
    }
  });

  it('scopes the list to the summary’s range', async () => {
    const summary = await request(app).get('/v1/notification-summary').set(readHeaders);
    const { from, to } = summary.body as { from: string; to: string };
    const overall = summary.body.overall as Record<string, number>;
    const total = overall.sent + overall.skipped + overall.failed + overall.queued;

    const seen: Array<{ status: string; createdAt: string }> = [];
    let cursor: string | undefined;
    for (let page = 0; page < 10; page += 1) {
      const href = `/v1/notification-deliveries?from=${from}&to=${to}${
        cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''
      }`;
      const response = await request(app).get(href).set(readHeaders);
      expect(response.status).toBe(200);
      seen.push(...(response.body.items as Array<{ status: string; createdAt: string }>));
      cursor = response.body.nextCursor;
      if (!cursor) break;
    }
    expect(seen).toHaveLength(total);
    // Every row sits on a UTC date inside the range.
    for (const row of seen) {
      const day = row.createdAt.slice(0, 10);
      expect(day >= from && day <= to).toBe(true);
    }

    // A closed range with nothing in it answers an empty page, not an error.
    const empty = await request(app)
      .get('/v1/notification-deliveries?from=2020-01-01&to=2020-01-02')
      .set(readHeaders);
    expect(empty.status).toBe(200);
    expect(empty.body.items).toEqual([]);
  });

  it('refuses a malformed range', async () => {
    const response = await request(app)
      .get('/v1/notification-deliveries?from=not-a-date')
      .set(readHeaders);
    expect(response.status).toBe(422);
  });

  it('refuses a hand-made cursor whose value is not the key’s type', async () => {
    // The keys are right, so the key check alone would admit it; `::uuid` would
    // then answer 500 at the bind. The decode refuses it as `cursor_not_valid`.
    const cursor = Buffer.from(
      JSON.stringify({ c: '2026-12-07T10:00:00.000Z', i: 'a7f4e2c1' }),
      'utf8',
    ).toString('base64url');
    const response = await request(app)
      .get(`/v1/notification-deliveries?cursor=${encodeURIComponent(cursor)}`)
      .set(readHeaders);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('cursor_not_valid');
  });
});

describe('GET /v1/notification-summary', () => {
  /** The skipped delivery whose instance its occurrence cancelled (EC-2). */
  let cancelledRowId: string;

  beforeAll(async () => {
    // Build the EC-2 shape inside the default range: an occurrence cancelled
    // after fan-out, its instance stamped `occurrence_cancelled`, its delivery
    // skipped - the row FR-49's counts must exclude.
    const seeded = await seedEvent(harness.db, {
      name: 'Rained Out',
      startDate: '2026-12-07',
      endDate: '2026-12-07',
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: '2026-12-07' }],
    });
    const made = await seedPlanInForce(harness.db, app, seeded.eventId, {
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content: {
        kinds: { announce: { sms: { bodyText: 'Rained Out' }, ussd: { bodyText: 'Rained Out' } } },
      },
    });
    const instanceId = made.instances[0]!.id;
    await fanOutInstance(
      harness.db,
      instanceId,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );

    await harness.db.query(
      `update notification_slot_instances
          set status = 'cancelled', cancellation_code = 'occurrence_cancelled',
              cancellation_reason = 'The date was rained out', cancelled_at = now(),
              cancelled_by = 'test'
        where id = $1`,
      [instanceId],
    );
    const rows = await harness.db.query<{ id: string }>(
      `update notification_deliveries
          set status = 'skipped', skip_reason = 'occurrence_cancelled'
        where instance_id = $1 and status = 'pending'
        returning id`,
      [instanceId],
    );
    expect(rows.length).toBeGreaterThan(0);
    cancelledRowId = rows[0]!.id;
  });

  it('partitions the range with the four counts, excluding a delivery cancelled by its occurrence', async () => {
    const response = await request(app).get('/v1/notification-summary').set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');

    // The rule, not the same expression: classify the range's deliveries per
    // EC-2/FR-49 - every row in range is exactly one of the four counts, unless
    // its instance carries `occurrence_cancelled`, which is in none of them.
    const rows = await harness.db.query<{
      status: string;
      channel: string;
      cancellation_code: string | null;
      last_error_code: string | null;
    }>(
      `select d.status, d.channel, d.last_error_code, i.cancellation_code
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
        where d.created_at::date >= $1::date and d.created_at::date <= $2::date`,
      [response.body.from, response.body.to],
    );
    const excluded = rows.filter((row) => row.cancellation_code === 'occurrence_cancelled');
    expect(excluded.length).toBeGreaterThan(0);
    const bucket = (status: string) =>
      status === 'sent'
        ? 'sent'
        : status === 'skipped'
          ? 'skipped'
          : status === 'failed'
            ? 'failed'
            : 'queued';
    const counted = { sent: 0, skipped: 0, failed: 0, queued: 0 };
    for (const row of rows) {
      if (row.cancellation_code === 'occurrence_cancelled') continue;
      counted[bucket(row.status)] += 1;
    }
    // The excluded row is in every count: the four total exactly the counted
    // rows, so the cancelled one cannot be inside any of them.
    expect(counted.sent + counted.skipped + counted.failed + counted.queued).toBe(
      rows.length - excluded.length,
    );
    const overall = response.body.overall as Record<string, number>;
    expect(overall).toEqual(counted);
    // `queued` covers pending+sending and a skipped row is never a failure.
    expect(counted.skipped).toBeGreaterThan(0);

    // The list's meta total over the same range is that same population: the
    // occurrence-cancelled row is in neither, so the two agree exactly (FR-49,
    // AC-49; the drawer keeps the row - N-12, FR-51).
    const listed: Array<{ id: string }> = [];
    let listCursor: string | undefined;
    for (let page = 0; page < 10; page += 1) {
      const href = `/v1/notification-deliveries?from=${response.body.from}&to=${
        response.body.to
      }${listCursor ? `&cursor=${encodeURIComponent(listCursor)}` : ''}`;
      const listPage = await request(app).get(href).set(readHeaders);
      expect(listPage.status).toBe(200);
      listed.push(...(listPage.body.items as Array<{ id: string }>));
      listCursor = listPage.body.nextCursor;
      if (!listCursor) break;
    }
    expect(listed).toHaveLength(counted.sent + counted.skipped + counted.failed + counted.queued);
    expect(listed.find((item) => item.id === cancelledRowId)).toBeUndefined();

    // `retryableFailed` is a sub-count of `failed`: the failed rows whose
    // failure is `transport_unavailable` (FR-45), never a fifth partition.
    const retryable = rows.filter(
      (row) =>
        row.cancellation_code !== 'occurrence_cancelled' &&
        row.status === 'failed' &&
        row.last_error_code === 'transport_unavailable',
    ).length;
    expect(response.body.retryableFailed).toBe(retryable);
    expect(retryable).toBeGreaterThan(0);
    expect(retryable).toBeLessThanOrEqual(counted.failed);

    // Every channel's counts sum back into the overall, and the rail is the
    // three delivery channels.
    const channels = response.body.channels as Array<Record<string, string | number>>;
    const channelSet = new Set(channels.map((channel) => channel.channel));
    expect(channelSet).toEqual(new Set(['email', 'sms', 'whatsapp']));
    const sum = (key: string) =>
      channels.reduce((total, channel) => total + (channel[key] as number), 0);
    expect(sum('sent')).toBe(overall.sent);
    expect(sum('skipped')).toBe(overall.skipped);
    expect(sum('failed')).toBe(overall.failed);
    expect(sum('queued')).toBe(overall.queued);

    // The grid applies the counts' own exclusion (N-12, FR-49): the row is in
    // neither the summary nor the list, so the list's total is the summary's
    // population. The drawer keeps the member's full history (FR-51).
    const grid = await request(app)
      .get('/v1/notification-deliveries?status=skipped&q=Rained')
      .set(readHeaders);
    expect(grid.status).toBe(200);
    const items = grid.body.items as Array<Record<string, unknown>>;
    expect(items.find((item) => item.id === cancelledRowId)).toBeUndefined();

    const [owner] = await harness.db.query<{ member_no: string }>(
      `select m.member_no from notification_deliveries d
         join members m on m.id = d.member_id
        where d.id = $1`,
      [cancelledRowId],
    );
    const drawerRows: Array<Record<string, unknown>> = [];
    let drawerCursor: string | undefined;
    for (let page = 0; page < 10; page += 1) {
      const href = `/v1/members/${owner!.member_no}/notification-deliveries${
        drawerCursor ? `?cursor=${encodeURIComponent(drawerCursor)}` : ''
      }`;
      const drawer = await request(app).get(href).set(readHeaders);
      expect(drawer.status).toBe(200);
      drawerRows.push(...(drawer.body.items as Array<Record<string, unknown>>));
      drawerCursor = drawer.body.nextCursor;
      if (!drawerCursor) break;
    }
    expect(drawerRows.find((item) => item.id === cancelledRowId)).toMatchObject({
      status: 'skipped',
      skipReason: 'occurrence_cancelled',
    });
  });

  it('defaults to the last seven days and honours an explicit range', async () => {
    const def = await request(app).get('/v1/notification-summary').set(readHeaders);
    const today = new Date().toISOString().slice(0, 10);
    expect(def.body.to).toBe(today);

    // A closed range that excludes today's rows answers zeros for the range.
    const old = await request(app)
      .get('/v1/notification-summary?from=2026-11-01&to=2026-11-10')
      .set(readHeaders);
    expect(old.status).toBe(200);
    expect(old.body.from).toBe('2026-11-01');
    expect(old.body.to).toBe('2026-11-10');
    expect(old.body.overall).toEqual({ sent: 0, skipped: 0, failed: 0, queued: 0 });
    expect(old.body.retryableFailed).toBe(0);
  });

  it('buckets the range by UTC, not the session timezone', async () => {
    // 13:00 UTC on 15 January is already 16 January in UTC+14. The old
    // `created_at::date` resolved in the session's timezone and moved the row;
    // the explicit `at time zone 'UTC'` keeps it on the 15th (AGENTS §4).
    const seeded = await seedEvent(harness.db, {
      name: 'Boundary',
      startDate: '2026-01-15',
      endDate: '2026-01-15',
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: '2026-01-15' }],
    });
    const instanceId = await publishAndFanOut(seeded.eventId, 'Boundary');
    const [delivery] = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries where instance_id = $1 order by id limit 1`,
      [instanceId],
    );
    expect(delivery).toBeDefined();
    await harness.db.query(
      `update notification_deliveries
          set status = 'sent', created_at = '2026-01-15T13:00:00.000Z'
        where id = $1`,
      [delivery!.id],
    );

    await harness.db.exec(`set timezone = 'Pacific/Kiritimati'`);
    const [session] = await harness.db.query<{ zone: string }>(
      `select current_setting('TimeZone') as zone`,
    );
    expect(session!.zone).toBe('Pacific/Kiritimati');
    try {
      const fifteenth = await request(app)
        .get('/v1/notification-summary?from=2026-01-15&to=2026-01-15')
        .set(readHeaders);
      expect(fifteenth.status).toBe(200);
      expect(fifteenth.body.overall.sent).toBeGreaterThanOrEqual(1);

      const sixteenth = await request(app)
        .get('/v1/notification-summary?from=2026-01-16&to=2026-01-16')
        .set(readHeaders);
      expect(sixteenth.status).toBe(200);
      expect(sixteenth.body.overall).toEqual({ sent: 0, skipped: 0, failed: 0, queued: 0 });
      expect(sixteenth.body.retryableFailed).toBe(0);
    } finally {
      await harness.db.exec(`set timezone = 'UTC'`);
    }
  });

  it('refuses a malformed range', async () => {
    const response = await request(app)
      .get('/v1/notification-summary?from=not-a-date')
      .set(readHeaders);
    expect(response.status).toBe(422);
  });
});
