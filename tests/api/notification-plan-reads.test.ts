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
 * The plan page's two read-only tabs (AC-92; FR-19, FR-49): its **Deliveries**
 * log and its **Change notices** history.
 *
 * The deliveries read is the plan's own trace - scoped by the event's plan, not
 * by an event name, cursor-paged, with the `kind` filter the cross-event grid
 * does not carry. Unlike the cross-event grid it keeps a date its occurrence
 * cancelled (owner, U4a), which the test asserts by stamping one instance.
 *
 * The notices read has neither a stored timing nor stored per-channel counts:
 * both are derived at read. `timing` is `with_plan` when the instance's
 * `send_at` sits more than the immediate-send tolerance past `published_at`,
 * and the counts are the rows the notice reached. The fixture therefore writes
 * the row shapes a `now` and a `with_plan` send record, so the derivation is
 * asserted on realistic data.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let otherEventId: string;
let noticesEventId: string;
let capEventId: string;
let emptyEventId: string;
let reasonLabel: string;
let noticeInstanceId: string;

const senders: NotificationSenders = {
  email: new FakeNotificationSender('email'),
  sms: new FakeNotificationSender('sms'),
  whatsapp: new FakeNotificationSender('whatsapp'),
};

const DAY_MS = 24 * 60 * 60 * 1000;
const MEMBER_COUNT = 20;

function calendarDate(anchor: string, offsetDays: number): string {
  const base = Date.parse(`${anchor}T00:00:00.000Z`);
  return new Date(base + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

const today = new Date().toISOString().slice(0, 10);
const firstDate = calendarDate(today, 14);
const secondDate = calendarDate(firstDate, 2);

const REASON = {
  label: 'Cancellation - weather (roofing work)',
  about: 'date',
  content: {
    body: '{{eventName}} on {{eventDate}} is cancelled. {{reason}} Grace Chapel.',
    email: { subject: '{{eventName}} on {{eventDate}} is cancelled - {{reason}}' },
    whatsapp: {
      template: 'service_cancelled_v1',
      parameterMap: { eventName: 1, eventDate: 2, reason: 3 },
    },
  },
};

async function createMember(memberNo: string, firstName: string): Promise<void> {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'PlanRead',
      joinedOn: '2020-01-01',
      contacts: [
        { kind: 'phone', value: testPhone() },
        { kind: 'email', value: `${memberNo.toLowerCase()}@example.org` },
        { kind: 'whatsapp', value: testPhone() },
      ],
    });
  expect(response.status).toBe(201);
}

/** Fan out an instance and send every pending row, so the counts are reached rows. */
async function sendAll(instanceIds: readonly string[]): Promise<void> {
  for (const instanceId of instanceIds) {
    await fanOutInstance(
      harness.db,
      instanceId,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const rows = await harness.db.query<{ id: string; status: string }>(
      'select id, status from notification_deliveries where instance_id = $1',
      [instanceId],
    );
    for (const row of rows) {
      if (row.status === 'pending') await deliverNotification(harness.db, senders, row.id);
    }
  }
}

function planEvent(name: string, date: string) {
  return seedEvent(harness.db, {
    name,
    startDate: date,
    endDate: date,
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date }],
  });
}

function draft(body: Record<string, unknown>) {
  return request(app)
    .put(`/v1/events/${noticesEventId}/notification-plan/change-notice-draft`)
    .set(writeHeaders)
    .send(body);
}

function send(body: Record<string, unknown>) {
  return request(app)
    .post(`/v1/events/${noticesEventId}/notification-plan/change`)
    .set(writeHeaders)
    .send(body);
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  for (let index = 1; index <= MEMBER_COUNT; index += 1) {
    await createMember(`M-U4A-${String(index).padStart(2, '0')}`, `Member${index}`);
  }

  // Two events with plans, for the plan scope and the no-leak assertion.
  const seeded = await planEvent('The Convention', firstDate);
  eventId = seeded.eventId;
  const other = await planEvent('Sunday Service', firstDate);
  otherEventId = other.eventId;

  const made = await seedPlanInForce(harness.db, app, eventId, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
  });
  const madeOther = await seedPlanInForce(harness.db, app, otherEventId, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
  });
  await sendAll(made.instances.map((instance) => instance.id));
  await sendAll(madeOther.instances.map((instance) => instance.id));

  // The change-notice fixture's event: two dates and a plan in force.
  const notices = await seedEvent(harness.db, {
    name: 'Harvest Service',
    startDate: firstDate,
    endDate: secondDate,
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: firstDate }, { date: secondDate }],
  });
  noticesEventId = notices.eventId;
  await seedPlanInForce(harness.db, app, noticesEventId, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
  });

  // An event that exists but was never revised: its reads are empty, not 404.
  emptyEventId = (await planEvent('Never Revised', firstDate)).eventId;

  // An event whose notice history is filled directly, for the 50 cap.
  capEventId = (await planEvent('Cap Service', firstDate)).eventId;
  await seedPlanInForce(harness.db, app, capEventId, {
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
  });

  const defaults = await request(app)
    .put('/v1/notification-defaults')
    .set(writeHeaders)
    .send({ whatsappTemplates: { change: 'service_cancelled_v1' } });
  expect(defaults.status).toBe(200);

  const created = await request(app)
    .post('/v1/notification-change-reasons')
    .set(writeHeaders)
    .send(REASON);
  expect(created.status).toBe(201);
  reasonLabel = created.body.label as string;

  // Notice 1: `now`, with a reason, fanned out and delivered - the counts are
  // what it reached. Notice 2: `now`, a sent reason text, not fanned out.
  // Notice 3: `with_plan`, moved to the row shape a deferred send records.
  const drafted1 = await draft({
    occurrenceDate: firstDate,
    reasonId: created.body.id,
    reason: 'Roofing work is still under way.',
  });
  expect(drafted1.status).toBe(200);
  const sent1 = await send({
    draftId: drafted1.body.draftId,
    composeEtag: drafted1.body.composeEtag,
    occurrenceDate: firstDate,
    reasonId: created.body.id,
    reason: 'Roofing work is still under way.',
    title: drafted1.body.title,
    document: drafted1.body.document,
    timing: 'now',
  });
  expect(sent1.status).toBe(201);
  noticeInstanceId = sent1.body.instance.id as string;
  await sendAll([noticeInstanceId]);

  const drafted2 = await draft({
    occurrenceDate: secondDate,
    title: 'The hall is flooded',
    content: { body: 'The hall is flooded. {{firstName}}, sorry.' },
    reason: 'Heavy rain overnight.',
  });
  expect(drafted2.status).toBe(200);
  const sent2 = await send({
    draftId: drafted2.body.draftId,
    composeEtag: drafted2.body.composeEtag,
    occurrenceDate: secondDate,
    title: drafted2.body.title,
    document: drafted2.body.document,
    reason: 'Heavy rain overnight.',
    timing: 'now',
  });
  expect(sent2.status).toBe(201);

  const drafted3 = await draft({
    occurrenceDate: firstDate,
    reasonId: created.body.id,
    reason: 'Roofing work is still under way.',
  });
  const sent3 = await send({
    draftId: drafted3.body.draftId,
    composeEtag: drafted3.body.composeEtag,
    occurrenceDate: firstDate,
    reasonId: created.body.id,
    reason: 'Roofing work is still under way.',
    title: drafted3.body.title,
    document: drafted3.body.document,
    timing: 'with_plan',
  });
  expect(sent3.status).toBe(201);

  // Put the three notices on distinct published instants (the order the tab
  // reads), then write each instance's `send_at` as its own send recorded it: a
  // `now` send records both instants equal, a `with_plan` send records the
  // plan's later tick. This is the only way to make the order and the derived
  // timing deterministic across the clock.
  const noticeIds = [sent1.body.noticeId, sent2.body.noticeId, sent3.body.noticeId] as string[];
  const offsets = ['3 minutes', '2 minutes', '1 minute'];
  for (const [index, noticeId] of noticeIds.entries()) {
    await harness.db.query(
      `update notification_change_notices
          set published_at = now() - $2::interval
        where id = $1`,
      [noticeId, offsets[index]],
    );
  }
  await harness.db.query(
    `update notification_slot_instances i
        set send_at = n.published_at
       from notification_change_notices n
      where n.id = $1 and i.change_notice_id = n.id`,
    [sent1.body.noticeId],
  );
  await harness.db.query(
    `update notification_slot_instances i
        set send_at = n.published_at
       from notification_change_notices n
      where n.id = $1 and i.change_notice_id = n.id`,
    [sent2.body.noticeId],
  );
  await harness.db.query(
    `update notification_slot_instances i
        set send_at = n.published_at + interval '2 hours'
       from notification_change_notices n
      where n.id = $1 and i.change_notice_id = n.id`,
    [sent3.body.noticeId],
  );
});

afterAll(async () => {
  await harness.close();
});

describe('GET /v1/events/{eventId}/notification-plan/deliveries', () => {
  it('requires the bearer token', async () => {
    const response = await request(app).get(`/v1/events/${eventId}/notification-plan/deliveries`);
    expect(response.status).toBe(401);
  });

  it('answers 404 for an event that does not exist', async () => {
    const response = await request(app)
      .get('/v1/events/00000000-0000-4000-8000-000000000000/notification-plan/deliveries')
      .set(readHeaders);
    expect(response.status).toBe(404);
  });

  it('reads an empty page for an event that was never revised', async () => {
    const response = await request(app)
      .get(`/v1/events/${emptyEventId}/notification-plan/deliveries`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.items).toEqual([]);
    expect(response.body.nextCursor).toBeUndefined();
  });

  it('scopes to the plan, newest first, rows carrying instanceId and kind', async () => {
    const response = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    // 20 members x three channels x one announce instance.
    expect(response.body.items).toHaveLength(50);
    for (const row of response.body.items) {
      expect(row.eventId).toBe(eventId);
      expect(row).toHaveProperty('instanceId');
      expect(row.kind).toBe('announce');
      expect(row.destinationMasked).not.toBeNull();
    }
  });

  it('pages by cursor across the boundary without a gap or an overlap', async () => {
    const first = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .set(readHeaders);
    expect(first.body.items).toHaveLength(50);
    expect(typeof first.body.nextCursor).toBe('string');

    const second = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ cursor: first.body.nextCursor })
      .set(readHeaders);
    expect(second.body.items).toHaveLength(10);
    expect(second.body.nextCursor).toBeUndefined();

    const ids = new Set<string>([
      ...first.body.items.map((row: { id: string }) => row.id),
      ...second.body.items.map((row: { id: string }) => row.id),
    ]);
    const [all] = await harness.db.query<{ count: number }>(
      `select count(*)::int as count
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1`,
      [eventId],
    );
    expect(ids.size).toBe(Number(all!.count));
  });

  it('refuses a cursor it did not issue', async () => {
    const response = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ cursor: 'not-a-cursor' })
      .set(readHeaders);
    expect(response.status).toBe(422);
    expect(JSON.stringify(response.body)).toContain('cursor_not_valid');
  });

  it('filters by kind, and by the derived retryable status', async () => {
    // All rows are the announce instance; a kind the plan has no rows for is
    // an empty page, not a 404.
    const change = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ kind: 'change' })
      .set(readHeaders);
    expect(change.status).toBe(200);
    expect(change.body.items).toEqual([]);

    const announce = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ kind: 'announce' })
      .set(readHeaders);
    expect(announce.body.items.length).toBeGreaterThan(0);
    for (const row of announce.body.items) expect(row.kind).toBe('announce');

    // One dead-lettered row, exactly what `retryable` means.
    const [failed] = await harness.db.query<{ id: string; member_no: string }>(
      `select d.id, m.member_no
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
         join notification_plans p on p.id = i.plan_id
         join members m on m.id = d.member_id
        where p.event_id = $1 and d.channel = 'sms'
        order by m.member_no
        limit 1`,
      [eventId],
    );
    await harness.db.query(
      `update notification_deliveries
          set status = 'failed', last_error_code = 'transport_unavailable', attempts = 1
        where id = $1`,
      [failed!.id],
    );

    const retryable = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ status: 'retryable' })
      .set(readHeaders);
    expect(retryable.body.items).toHaveLength(1);
    expect(retryable.body.items[0].id).toBe(failed!.id);
    expect(retryable.body.items[0].lastErrorCode).toBe('transport_unavailable');

    const sent = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ status: 'sent' })
      .set(readHeaders);
    expect(sent.body.items.some((row: { id: string }) => row.id === failed!.id)).toBe(false);

    const search = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ q: failed!.member_no })
      .set(readHeaders);
    expect(search.body.items.length).toBeGreaterThan(0);
    for (const row of search.body.items) expect(row.memberNo).toBe(failed!.member_no);

    // The plan log is one event, so its `q` is the member number only: the
    // cross-event grid's event-name half would otherwise return every row for
    // a needle equal to the event's own name.
    const eventNameSearch = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/deliveries`)
      .query({ q: 'The Convention' })
      .set(readHeaders);
    expect(eventNameSearch.status).toBe(200);
    expect(eventNameSearch.body.items).toEqual([]);
  });

  it('keeps a cancelled date’s rows, because it is the plan’s own log (owner, U4a)', async () => {
    // Stamp the other event's instance as an occurrence-cancelled one. The plan
    // page's log keeps those rows; the cross-event grid is what excludes them.
    await harness.db.query(
      `update notification_slot_instances i
          set cancellation_code = 'occurrence_cancelled'
        from notification_plans p
       where p.id = i.plan_id and p.event_id = $1`,
      [otherEventId],
    );
    const [expected] = await harness.db.query<{ count: number }>(
      `select count(*)::int as count
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1`,
      [otherEventId],
    );
    const response = await request(app)
      .get(`/v1/events/${otherEventId}/notification-plan/deliveries`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.body.items.length).toBe(50);
    expect(Number(expected!.count)).toBeGreaterThan(50);
  });
});

describe('GET /v1/events/{eventId}/notification-plan/change-notices', () => {
  it('requires the bearer token', async () => {
    const response = await request(app).get(
      `/v1/events/${noticesEventId}/notification-plan/change-notices`,
    );
    expect(response.status).toBe(401);
  });

  it('answers 404 for an event that does not exist', async () => {
    const response = await request(app)
      .get('/v1/events/00000000-0000-4000-8000-000000000000/notification-plan/change-notices')
      .set(readHeaders);
    expect(response.status).toBe(404);
  });

  it('reads an empty list for an event that was never revised', async () => {
    const response = await request(app)
      .get(`/v1/events/${emptyEventId}/notification-plan/change-notices`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.notices).toEqual([]);
  });

  it('lists newest first with the derived timing, counts, reason, author and instant', async () => {
    const response = await request(app)
      .get(`/v1/events/${noticesEventId}/notification-plan/change-notices`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');

    const notices = response.body.notices as Array<Record<string, unknown>>;
    expect(notices).toHaveLength(3);

    // Newest first: the with_plan notice was published last.
    expect(notices[0]).toMatchObject({
      occurrenceDate: firstDate,
      title: REASON.label,
      timing: 'with_plan',
      status: 'scheduled',
      counts: { inbox: 0, email: 0, whatsapp: 0, sms: 0 },
      recipients: 0,
      reason: reasonLabel,
      author: 'test-admin',
    });

    // A `now` notice that has not fanned out: a sent reason text and zero reach.
    expect(notices[1]).toMatchObject({
      occurrenceDate: secondDate,
      title: 'The hall is flooded',
      timing: 'now',
      status: 'scheduled',
      reason: 'Heavy rain overnight.',
    });

    // The delivered notice: what it reached, per channel, over its audience.
    expect(notices[2]).toMatchObject({
      occurrenceDate: firstDate,
      title: REASON.label,
      timing: 'now',
      status: 'sent',
      counts: {
        inbox: MEMBER_COUNT,
        email: MEMBER_COUNT,
        whatsapp: MEMBER_COUNT,
        sms: MEMBER_COUNT,
      },
      recipients: MEMBER_COUNT,
      reason: reasonLabel,
      author: 'test-admin',
    });

    // The instant is the stored published instant, not a derived one.
    const [stored] = await harness.db.query<{ published_at: Date | string }>(
      `select n.published_at
         from notification_change_notices n
         join notification_plans p on p.id = n.plan_id
        where p.event_id = $1
        order by n.published_at asc
        limit 1`,
      [noticesEventId],
    );
    expect(notices[2]!.sentAt).toBe(new Date(stored!.published_at).toISOString());
  });

  it('shows the notice’s deliveries on the plan’s delivery log, kind=change', async () => {
    const response = await request(app)
      .get(`/v1/events/${noticesEventId}/notification-plan/deliveries`)
      .query({ kind: 'change' })
      .set(readHeaders);
    expect(response.status).toBe(200);
    // Only the delivered notice has rows: 20 members x three channels, one page.
    expect(response.body.items).toHaveLength(50);
    expect(typeof response.body.nextCursor).toBe('string');
    for (const row of response.body.items) {
      expect(row.kind).toBe('change');
      expect(row.instanceId).toBe(noticeInstanceId);
    }

    const [total] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_deliveries where instance_id = $1',
      [noticeInstanceId],
    );
    expect(Number(total!.count)).toBe(MEMBER_COUNT * 3);
  });

  it('caps the history at the newest 50, no pager this round', async () => {
    const [plan] = await harness.db.query<{ id: string }>(
      'select id from notification_plans where event_id = $1',
      [capEventId],
    );
    for (let index = 1; index <= 51; index += 1) {
      const [notice] = await harness.db.query<{ id: string }>(
        `insert into notification_change_notices
           (plan_id, title, body_text, published_by, published_at, occurrence_date)
         values ($1, $2, 'body', 'cap-actor', now() - $3::interval, $4)
         returning id`,
        [plan!.id, `Cap notice ${index}`, `${index} minutes`, firstDate],
      );
      await harness.db.query(
        `insert into notification_slot_instances
           (plan_id, change_notice_id, kind, revision, occurrence_date, send_at, status)
         values ($1, $2, 'change', 1, $4, now() - $3::interval, 'scheduled')`,
        [plan!.id, notice!.id, `${index} minutes`, firstDate],
      );
    }

    const response = await request(app)
      .get(`/v1/events/${capEventId}/notification-plan/change-notices`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.body.notices).toHaveLength(50);
    expect(response.body.notices[0].title).toBe('Cap notice 1');
    expect(response.body.notices[49].title).toBe('Cap notice 50');
    expect(
      response.body.notices.some((notice: { title: string }) => notice.title === 'Cap notice 51'),
    ).toBe(false);
  });
});
