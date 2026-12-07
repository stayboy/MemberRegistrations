import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, TOKEN, writeHeaders, MemoryQueue, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';
import { deliverNotification, fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * Replay (FR-52, AC-56): one new delivery row pointing at its original through
 * `replay_of`, the original untouched, at most one replay per original, the
 * actor and the original id audited in `notification_delivery_events`, and
 * every refusal named in one `409 replay_not_valid`.
 */
let harness: TestApp;
let app: TestApp['app'];
let queue: MemoryQueue;
let eventId: string;
let instanceId: string;
let planId: string;
let memberId: string;
let smsDelivery: string;
let pendingDelivery: string;

const anchor = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);

const senders: NotificationSenders = {
  email: new FakeNotificationSender('email'),
  sms: new FakeNotificationSender('sms'),
  whatsapp: new FakeNotificationSender('whatsapp'),
};

async function delivery(id: string) {
  const [row] = await harness.db.query<{
    id: string;
    instance_id: string;
    member_id: string;
    channel: string;
    status: string;
    replay_of: string | null;
    message_id: string | null;
  }>(
    `select id, instance_id, member_id, channel, status, replay_of, message_id
       from notification_deliveries where id = $1`,
    [id],
  );
  return row!;
}

beforeAll(async () => {
  queue = new MemoryQueue();
  harness = await createTestApp({ notificationQueue: queue });
  app = harness.app;

  const seeded = await seedEvent(harness.db, {
    name: 'Replay Target',
    startDate: anchor,
    endDate: anchor,
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: anchor }],
  });
  eventId = seeded.eventId;

  const member = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      memberNo: 'M-REP-1',
      firstName: 'Ada',
      lastName: 'Replay',
      joinedOn: '2020-01-01',
      contacts: [
        { kind: 'phone', value: testPhone() },
        { kind: 'email', value: 'ada.replay@example.org' },
      ],
    });
  expect(member.status).toBe(201);
  memberId = member.body.id as string;

  await request(app)
    .put(`/v1/events/${eventId}/notification-plan`)
    .set(writeHeaders)
    .send({
      slots: [{ kind: 'announce', anchor: 'publish', offsetMinutes: 0 }],
      templates: [
        {
          channel: 'email',
          subject: '{{eventName}}',
          body: {
            type: 'doc',
            content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{firstName}}' }] }],
          },
          bodyText: '{{firstName}}, see you.',
        },
        { channel: 'sms', bodyText: '{{eventName}}' },
        { channel: 'ussd', bodyText: '{{eventName}}' },
      ],
    });

  const published = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/publish`)
    .set(writeHeaders)
    .send({});
  expect(published.status).toBe(200);
  instanceId = published.body.instances[0].id;
  const [plan] = await harness.db.query<{ id: string }>(
    'select id from notification_plans where event_id = $1',
    [eventId],
  );
  planId = plan!.id;

  await fanOutInstance(harness.db, instanceId);
  const rows = await harness.db.query<{ id: string; channel: string; status: string }>(
    'select id, channel, status from notification_deliveries where instance_id = $1',
    [instanceId],
  );
  for (const row of rows) {
    // The WhatsApp row is left pending on purpose: it is the non-sent row the
    // replay refusal test reads.
    if (row.status === 'pending' && row.channel !== 'whatsapp') {
      await deliverNotification(harness.db, senders, row.id);
    }
  }
  const sent = await harness.db.query<{ id: string; channel: string; status: string }>(
    `select id, channel, status from notification_deliveries
      where instance_id = $1 order by channel`,
    [instanceId],
  );
  smsDelivery = sent.find((row) => row.channel === 'sms' && row.status === 'sent')!.id;
  const pending = sent.find((row) => row.channel === 'whatsapp');
  expect(pending?.status).toBe('pending');
  pendingDelivery = pending!.id;
});

afterAll(async () => {
  await harness.close();
});

it('replays a sent delivery once, with the row pointing at its original', async () => {
  const before = await delivery(smsDelivery);

  const response = await request(app)
    .post(`/v1/notification-deliveries/${smsDelivery}/replay`)
    .set(writeHeaders);
  expect(response.status).toBe(201);
  expect(response.headers['cache-control']).toBe('no-store');
  expect(response.body).toMatchObject({
    instanceId: instanceId,
    memberId: memberId,
    channel: 'sms',
    routedVia: 'own',
    status: 'pending',
    attempts: 0,
    replayOf: smsDelivery,
  });
  // The original is untouched: still sent, still pointing at nothing.
  const original = await delivery(smsDelivery);
  expect(original.status).toBe('sent');
  expect(original.replay_of).toBeNull();

  // The replay row sits beside its original: the partial unit key admits the
  // pair - one original and this one replay.
  const [pair] = await harness.db.query<{ pairs: string | number }>(
    `select count(*)::text as pairs from notification_deliveries
      where instance_id = $1 and member_id = $2 and channel = 'sms'`,
    [instanceId, memberId],
  );
  expect(Number(pair!.pairs)).toBe(2);
  const replay = await delivery(response.body.id as string);
  expect(replay.instance_id).toBe(before.instance_id);
  expect(replay.message_id).toBe(before.message_id);
  expect(replay.replay_of).toBe(smsDelivery);

  // The replay is enqueued for the send path like any new pending row.
  const enqueued = queue
    .ofKind('notification.send')
    .filter((job) => (job.payload as { deliveryId: string }).deliveryId === replay.id);
  expect(enqueued).toHaveLength(1);

  // The actor and the original id are recorded (AC-56).
  const [event] = await harness.db.query<{
    actor: string;
    event: string;
    replay_of: string | null;
    delivery_id: string;
  }>(
    `select actor, event, replay_of, delivery_id
       from notification_delivery_events where delivery_id = $1`,
    [replay.id],
  );
  expect(event).toMatchObject({
    actor: 'test-admin',
    event: 'replay',
    replay_of: smsDelivery,
    delivery_id: replay.id,
  });
});

it('refuses a second replay of the same original, naming the check', async () => {
  const response = await request(app)
    .post(`/v1/notification-deliveries/${smsDelivery}/replay`)
    .set(writeHeaders);
  expect(response.status).toBe(409);
  expect(response.body.code).toBe('replay_not_valid');
  expect(response.body.detail).toContain('already_replayed');
  const [count] = await harness.db.query<{ n: string | number }>(
    `select count(*)::text as n from notification_delivery_events where event = 'replay'
       and replay_of = $1`,
    [smsDelivery],
  );
  expect(Number(count!.n)).toBe(1);
});

it('refuses to replay a replay', async () => {
  const [replayRow] = await harness.db.query<{ id: string }>(
    'select id from notification_deliveries where replay_of = $1',
    [smsDelivery],
  );
  const response = await request(app)
    .post(`/v1/notification-deliveries/${replayRow!.id}/replay`)
    .set(writeHeaders);
  expect(response.status).toBe(409);
  expect(response.body.code).toBe('replay_not_valid');
  expect(response.body.detail).toContain('not_an_original');
});

it('refuses a row that is not a sent or lifted-skipped delivery', async () => {
  const response = await request(app)
    .post(`/v1/notification-deliveries/${pendingDelivery}/replay`)
    .set(writeHeaders);
  expect(response.status).toBe(409);
  expect(response.body.code).toBe('replay_not_valid');
  expect(response.body.detail).toContain('not_replayable');
});

describe('a change notice is never replayed', () => {
  let noticeDelivery: string;

  beforeAll(async () => {
    const [notice] = await harness.db.query<{ id: string }>(
      `insert into notification_change_notices (plan_id, title, body_text, published_by)
       values ($1, 'Moved to the hall', 'The venue has changed.', 'test')
       returning id`,
      [planId],
    );
    const [instance] = await harness.db.query<{ id: string }>(
      `insert into notification_slot_instances
         (plan_id, change_notice_id, kind, revision, send_at, status)
       values ($1, $2, 'change', 1, now(), 'sent')
       returning id`,
      [planId, notice!.id],
    );
    const [message] = await harness.db.query<{ id: string }>(
      `insert into notification_messages
         (kind, instance_id, event_id, member_id, title, body_text)
       values ('event', $1, $2, $3, 'Moved to the hall', 'The venue has changed.')
       returning id`,
      [instance!.id, eventId, memberId],
    );
    const [inserted] = await harness.db.query<{ id: string }>(
      `insert into notification_deliveries
         (instance_id, member_id, message_id, channel, routed_via, destination_masked, status, sent_at)
       values ($1, $2, $3, 'sms', 'own', '***1042', 'sent', now())
       returning id`,
      [instance!.id, memberId, message!.id],
    );
    noticeDelivery = inserted!.id;
  });

  it('refuses with the change_notice check', async () => {
    const response = await request(app)
      .post(`/v1/notification-deliveries/${noticeDelivery}/replay`)
      .set(writeHeaders);
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('replay_not_valid');
    expect(response.body.detail).toContain('change_notice');
    // No row, no audit: a refusal writes nothing (AC-56).
    const [count] = await harness.db.query<{ n: string | number }>(
      `select count(*)::text as n from notification_deliveries where replay_of = $1`,
      [noticeDelivery],
    );
    expect(Number(count!.n)).toBe(0);
  });
});

describe('two replays of one original racing', () => {
  let racedOriginal: string;

  beforeAll(async () => {
    // A sent original of its own, built raw: announce (the kind the happy path
    // replays), its own live message, a distinct instant so the instance key
    // admits it.
    const [slot] = await harness.db.query<{ id: string }>(
      `insert into notification_plan_slots
         (plan_id, revision, kind, anchor, offset_minutes, sort_order)
       values ($1, 1, 'announce', 'publish', 60, 19)
       returning id`,
      [planId],
    );
    const [instance] = await harness.db.query<{ id: string }>(
      `insert into notification_slot_instances
         (plan_id, slot_id, kind, revision, send_at, status)
       values ($1, $2, 'announce', 1, now() + interval '1 hour', 'sent')
       returning id`,
      [planId, slot!.id],
    );
    const [message] = await harness.db.query<{ id: string }>(
      `insert into notification_messages
         (kind, instance_id, event_id, member_id, title, body_text)
       values ('event', $1, $2, $3, 'Race reminder', 'The race reminder body.')
       returning id`,
      [instance!.id, eventId, memberId],
    );
    const [delivery] = await harness.db.query<{ id: string }>(
      `insert into notification_deliveries
         (instance_id, member_id, message_id, channel, routed_via, destination_masked, status, sent_at)
       values ($1, $2, $3, 'sms', 'own', '***1042', 'sent', now())
       returning id`,
      [instance!.id, memberId, message!.id],
    );
    racedOriginal = delivery!.id;
  });

  it('answers one 201 and one 409 replay_not_valid, never internal_error', async () => {
    // Both requests pass the pre-checks before either insert commits; the
    // `replay_of` partial unique index refuses one of the two. The loser's
    // refusal is FR-52's, naming the check - not a 500 from `23505`.
    const [first, second] = await Promise.all([
      request(app).post(`/v1/notification-deliveries/${racedOriginal}/replay`).set(writeHeaders),
      request(app).post(`/v1/notification-deliveries/${racedOriginal}/replay`).set(writeHeaders),
    ]);

    expect([first.status, second.status].sort()).toEqual([201, 409]);
    const refused = first.status === 409 ? first : second;
    expect(refused.body.code).toBe('replay_not_valid');
    expect(refused.body.detail).toContain('already_replayed');

    // Exactly one replay row and one audit event exist for the original.
    const [rows] = await harness.db.query<{ n: string | number }>(
      `select count(*)::text as n from notification_deliveries where replay_of = $1`,
      [racedOriginal],
    );
    expect(Number(rows!.n)).toBe(1);
    const [events] = await harness.db.query<{ n: string | number }>(
      `select count(*)::text as n from notification_delivery_events
        where event = 'replay' and replay_of = $1`,
      [racedOriginal],
    );
    expect(Number(events!.n)).toBe(1);
  });
});

describe('a cancelled instance is not replayable', () => {
  let cancelledDelivery: string;

  beforeAll(async () => {
    const [slot] = await harness.db.query<{ id: string }>(
      `insert into notification_plan_slots
         (plan_id, revision, kind, anchor, offset_minutes, sort_order)
       values ($1, 1, 'reminder', 'occurrence_start', 0, 9)
       returning id`,
      [planId],
    );
    const [instance] = await harness.db.query<{ id: string }>(
      `insert into notification_slot_instances
         (plan_id, slot_id, kind, revision, send_at, status, cancellation_code,
          cancellation_reason, cancelled_at, cancelled_by)
       values ($1, $2, 'reminder', 1, now(), 'cancelled', 'occurrence_cancelled',
               'The date was cancelled', now(), 'test')
       returning id`,
      [planId, slot!.id],
    );
    const [message] = await harness.db.query<{ id: string }>(
      `insert into notification_messages
         (kind, instance_id, event_id, member_id, title, body_text)
       values ('event', $1, $2, $3, 'Reminder', 'Brought forward.')
       returning id`,
      [instance!.id, eventId, memberId],
    );
    const [inserted] = await harness.db.query<{ id: string }>(
      `insert into notification_deliveries
         (instance_id, member_id, message_id, channel, routed_via, destination_masked, status, sent_at)
       values ($1, $2, $3, 'sms', 'own', '***1042', 'sent', now())
       returning id`,
      [instance!.id, memberId, message!.id],
    );
    cancelledDelivery = inserted!.id;
  });

  it('refuses with the instance_cancelled check', async () => {
    const response = await request(app)
      .post(`/v1/notification-deliveries/${cancelledDelivery}/replay`)
      .set(writeHeaders);
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('replay_not_valid');
    expect(response.body.detail).toContain('instance_cancelled');
  });
});

it('refuses a missing delivery with the plain 404', async () => {
  const response = await request(app)
    .post('/v1/notification-deliveries/3f2c1a9e-0000-4000-8000-000000000001/replay')
    .set(writeHeaders);
  expect(response.status).toBe(404);
});

it('requires the actor header, like every write', async () => {
  const response = await request(app)
    .post(`/v1/notification-deliveries/${smsDelivery}/replay`)
    .set('Authorization', `Bearer ${TOKEN}`)
    .send();
  expect(response.status).toBe(422);
});
