import { createHmac } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import {
  createTestApp,
  MemoryQueue,
  readHeaders,
  writeHeaders,
  type TestApp,
} from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  FakeNotificationSender,
  NotificationSendError,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';
import { registerNotificationHandlers, runNotificationTick } from '../../src/queue/handlers.js';
import { EventRepository } from '../../src/repos/events.js';
import { admitReminderChannel, deliverPledgeReminder } from '../../src/repos/reminders.js';
import type { Db, DbClient } from '../../src/db/sql.js';
import type { Queue } from '../../src/queue/port.js';

/**
 * Pledge-reminder dispatch through the notification tick (member-notifications
 * spec round 1): due rows send, gates skip with inbox rows, plan admission
 * reserves and finalises, terminal states close rows, failures wait for an
 * officer Retry.
 */

const TEST_PAYMENT_SECRET = 'test-payment-gateway-secret-16';
const REMINDER_KIND = 'notification.reminder';

let harness: TestApp;
let app: TestApp['app'];
let queue: MemoryQueue;
const presbyterNo = 'DN-9001';
let offeringId = '';
let eventId = '';
let eventTodayId = '';
let eventArchiveId = '';
let memberSeq = 0;
let keySeq = 0;

const sms = new FakeNotificationSender('sms');
const email = new FakeNotificationSender('email');
const whatsapp = new FakeNotificationSender('whatsapp');
const senders: NotificationSenders = { sms, email, whatsapp };

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** A deterministic in-window instant (12:00 UTC = 13:00 Africa/Lagos). */
function inWindow(now = new Date()): Date {
  return new Date(`${now.toISOString().slice(0, 10)}T12:00:00Z`);
}

function shiftDate(date: string, days: number): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

function nextKey(label: string): string {
  keySeq += 1;
  return `${label}-${keySeq}`;
}

async function createMember(memberNo: string, firstName = 'Ada') {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Dispatch',
      joinedOn: '2020-01-01',
      contacts: [
        { kind: 'phone', value: testPhone() },
        { kind: 'email', value: `${memberNo.toLowerCase()}@example.org` },
      ],
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

interface SeededPledge {
  pledgeId: string;
  memberId: string;
  memberNo: string;
  reminderId: string;
}

/** A pledge whose −7-day default reminder is due today (expectedOn is +7). */
async function seedPledge(overrides: Record<string, unknown> = {}): Promise<SeededPledge> {
  memberSeq += 1;
  const memberNo = `DN-${memberSeq}`;
  const memberId = await createMember(memberNo);
  const targetEvent = (overrides.eventId as string | undefined) ?? eventId;
  const response = await request(app)
    .post('/v1/pledges')
    .set(writeHeaders)
    .send({
      memberNo,
      offeringId,
      eventId: targetEvent,
      amountMinor: 5000,
      expectedOn: shiftDate(todayUtc(), 7),
      followUpOfficerMemberNo: presbyterNo,
      idempotencyKey: nextKey('dispatch-pledge'),
      ...overrides,
    });
  expect(response.status).toBe(201);
  const [reminder] = await harness.db.query<{ id: string }>(
    `select id from reminders
      where pledge_id = $1 and status = 'pending' and scheduled_for = $2
      order by id limit 1`,
    [response.body.id, todayUtc()],
  );
  expect(reminder).toBeDefined();
  return { pledgeId: response.body.id, memberId, memberNo, reminderId: reminder!.id };
}

async function reminderRow(reminderId: string) {
  const [row] = await harness.db.query<{
    status: string;
    sent_at: string | null;
    reason: string | null;
    channel: string;
  }>('select status, sent_at::text as sent_at, reason, channel from reminders where id = $1', [
    reminderId,
  ]);
  return row!;
}

async function ledger(reminderId: string) {
  return harness.db.query<{
    kind: string;
    reason: string | null;
    actor: string;
    source: string;
    channel: string;
    reminder_kind: string;
  }>(
    `select kind, reason, actor, source, channel, reminder_kind
       from reminder_events where reminder_id = $1 order by at, id`,
    [`reminder:${reminderId}`],
  );
}

async function inboxRows(memberId: string) {
  return harness.db.query<{
    kind: string;
    event_id: string | null;
    instance_id: string | null;
    reminder_id: string | null;
    title: string;
    body_text: string;
  }>(
    `select kind, event_id, instance_id, reminder_id, title, body_text
       from notification_messages where member_id = $1 order by created_at desc, id desc`,
    [memberId],
  );
}

async function setChannelLimit(channel: 'sms' | 'email' | 'whatsapp', cap: number): Promise<void> {
  await harness.db.query(
    `update service_plans
        set limits = jsonb_set(limits, array[$1], to_jsonb($2::int))
      where id = 'standard'`,
    [channel, cap],
  );
}

async function restoreStandardLimits(): Promise<void> {
  await harness.db.query(
    `update service_plans
        set limits = '{
          "activeMembers": 2500, "sms": 12000, "email": 50000, "whatsapp": 2500, "ussd": 2500,
          "aiRequests": 1500, "aiMaxOutputTokens": 1500, "aiLevels": ["quick", "thoughtful"]
        }'::jsonb
      where id = 'standard'`,
  );
}

async function tick(now = inWindow()): Promise<void> {
  await runNotificationTick(harness.db, queue, now);
  await queue.drain(REMINDER_KIND);
}

beforeAll(async () => {
  queue = new MemoryQueue();
  harness = await createTestApp({
    notificationQueue: queue,
    paymentGatewaySecret: TEST_PAYMENT_SECRET,
  });
  app = harness.app;
  registerNotificationHandlers(queue, {
    db: harness.db,
    queue,
    senders,
    events: new EventRepository(harness.db),
    now: () => inWindow(),
  });

  const presbyter = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo: presbyterNo,
      firstName: 'Grace',
      lastName: 'Okafor',
      isPresbyter: true,
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(presbyter.status).toBe(201);

  const offering = await request(app).post('/v1/offerings').set(writeHeaders).send({
    name: 'Building Fund',
    purpose: 'Building fund',
    kind: 'building',
    availableUntil: '2999-12-31',
  });
  expect(offering.status).toBe(201);
  offeringId = offering.body.id;

  const seeded = await seedEvent(harness.db, {
    eventNo: 'DN-1',
    name: 'Building Sunday',
    startDate: '2999-01-01',
    endDate: '2999-01-05',
    startTime: '09:00',
    sessions: [{ date: '2999-01-01' }, { date: '2999-01-02' }, { date: '2999-01-03' }],
  });
  eventId = seeded.eventId;
  for (const event of [eventId]) {
    const attached = await request(app)
      .post(`/v1/events/${event}/offerings`)
      .set(writeHeaders)
      .send({ offeringId });
    expect(attached.status).toBe(201);
  }

  const today = await seedEvent(harness.db, {
    eventNo: 'DN-2',
    name: 'Today Gathering',
    startDate: todayUtc(),
    endDate: todayUtc(),
    startTime: '09:00',
    sessions: [{ date: todayUtc() }],
  });
  eventTodayId = today.eventId;
  expect(
    (
      await request(app)
        .post(`/v1/events/${eventTodayId}/offerings`)
        .set(writeHeaders)
        .send({ offeringId })
    ).status,
  ).toBe(201);

  const archive = await seedEvent(harness.db, {
    eventNo: 'DN-3',
    name: 'Archive Gathering',
    startDate: '2999-02-01',
    endDate: '2999-02-01',
    startTime: '09:00',
    sessions: [{ date: '2999-02-01' }],
  });
  eventArchiveId = archive.eventId;
  expect(
    (
      await request(app)
        .post(`/v1/events/${eventArchiveId}/offerings`)
        .set(writeHeaders)
        .send({ offeringId })
    ).status,
  ).toBe(201);
});

beforeEach(() => {
  queue.jobs.length = 0;
  sms.calls.length = 0;
  email.calls.length = 0;
  whatsapp.calls.length = 0;
  sms.failWith(null);
  email.failWith(null);
  whatsapp.failWith(null);
});

afterAll(async () => {
  await restoreStandardLimits();
  await harness.close();
});

describe('the tick dispatches due pledge reminders', () => {
  it('sends a due reminder, marks it sent, writes one inbox row, ledger and a finalised reservation', async () => {
    const { pledgeId, memberId, reminderId, memberNo } = await seedPledge();

    await tick();

    const row = await reminderRow(reminderId);
    expect(row.status).toBe('sent');
    expect(row.sent_at).not.toBeNull();
    expect(sms.calls).toHaveLength(1);
    expect(sms.calls[0]!.to).toMatch(/^0/);
    expect(sms.calls[0]!.payload.text).toContain('Building Fund');
    expect(sms.calls[0]!.payload.text).toContain('50.00 GHS');

    const inbox = await inboxRows(memberId);
    expect(inbox).toHaveLength(1);
    expect(inbox[0]).toMatchObject({
      kind: 'reminder',
      event_id: eventId,
      instance_id: null,
      reminder_id: `reminder:${reminderId}`,
      title: 'Building Fund',
    });
    expect(inbox[0]!.body_text).toContain('Building Fund');

    // The wire read exposes the reminder kind and its reminder id.
    const wire = await request(app).get(`/v1/members/${memberNo}/notifications`).set(readHeaders);
    expect(wire.status).toBe(200);
    const item = (wire.body.items as Array<Record<string, unknown>>).find(
      (entry) => entry.reminderId === `reminder:${reminderId}`,
    );
    expect(item).toMatchObject({ kind: 'reminder', reminderId: `reminder:${reminderId}` });

    const events = await ledger(reminderId);
    expect(events.map((entry) => entry.kind)).toEqual(expect.arrayContaining(['created', 'sent']));
    const sent = events.find((entry) => entry.kind === 'sent');
    expect(sent).toMatchObject({ actor: 'system', source: 'system', channel: 'sms' });

    const usage = await harness.db.query<{
      kind: string;
      channel: string;
      instance_ref: string;
      quantity: number;
      status: string;
      adjustment: boolean;
    }>(
      `select kind, channel, instance_ref, quantity, status, adjustment
         from service_usage where instance_ref = $1`,
      [`reminder:${reminderId}`],
    );
    expect(usage).toHaveLength(1);
    expect(usage[0]).toMatchObject({
      kind: 'channel_out',
      channel: 'sms',
      quantity: 1,
      status: 'final',
      adjustment: false,
    });

    const job = queue.ofKind(REMINDER_KIND).find((entry) => {
      const payload = entry.payload as { reminderId?: string };
      return payload.reminderId === reminderId;
    });
    expect(job?.options?.attempts).toBe(1);
    void pledgeId;
  });

  it('does not send a reminder scheduled in the future', async () => {
    const { memberId, reminderId } = await seedPledge();
    // Isolate the future-date check on the +7 pending default; the due row is
    // moved out of today so only a future row remains.
    await harness.db.query(`update reminders set scheduled_for = $2 where id = $1`, [
      reminderId,
      shiftDate(todayUtc(), 1),
    ]);

    await tick();

    expect(sms.calls).toHaveLength(0);
    expect((await reminderRow(reminderId)).status).toBe('pending');
    expect(await inboxRows(memberId)).toHaveLength(0);
  });

  it('records the default rows in the ledger with actor system at pledge creation', async () => {
    const { reminderId } = await seedPledge();
    const events = await ledger(reminderId);
    expect(events.some((entry) => entry.kind === 'created' && entry.actor === 'system')).toBe(true);
    await tick();
  });
});

describe('dispatch honours the gates and writes the inbox row', () => {
  it('skips a channel-blocked reminder without sending, writing the inbox row', async () => {
    const { memberId, reminderId } = await seedPledge();
    await harness.db.query(
      `insert into member_channel_blocks
         (member_id, channel, duration_days, expires_at, created_by, source)
       values ($1, 'sms', 30, now() + interval '30 days', 'test', 'admin')`,
      [memberId],
    );

    await tick();

    expect(sms.calls).toHaveLength(0);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'channel_blocked',
    });
    const events = await ledger(reminderId);
    expect(events.find((entry) => entry.kind === 'skipped')?.reason).toBe('channel_blocked');
    expect(await inboxRows(memberId)).toHaveLength(1);
  });

  it('skips an event-muted reminder and a period-muted reminder with their own reasons', async () => {
    const muted = await seedPledge();
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source)
       values ($1, 'event', $2, 'Building Sunday', 30, now() + interval '30 days', 'test', 'admin')`,
      [muted.memberId, eventId],
    );
    await tick();
    expect(await reminderRow(muted.reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'event_muted',
    });
    expect(sms.calls).toHaveLength(0);

    const periodEvent = await seedEvent(harness.db, {
      eventNo: 'DN-P',
      name: 'Season Gathering',
      startDate: '2999-03-01',
      endDate: '2999-03-01',
      startTime: '09:00',
      sessions: [{ date: '2999-03-01' }],
    });
    await harness.db.query(
      `update events set period_id = 'communion-week', period_name = 'Communion Week' where id = $1`,
      [periodEvent.eventId],
    );
    expect(
      (
        await request(app)
          .post(`/v1/events/${periodEvent.eventId}/offerings`)
          .set(writeHeaders)
          .send({ offeringId })
      ).status,
    ).toBe(201);
    const periodPledge = await seedPledge({ eventId: periodEvent.eventId });
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source)
       values ($1, 'period', 'communion-week', 'Communion Week', 30,
               now() + interval '30 days', 'test', 'admin')`,
      [periodPledge.memberId],
    );
    await tick();
    expect(await reminderRow(periodPledge.reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'period_muted',
    });
    expect(sms.calls).toHaveLength(0);
  });

  it('skips no_contact without writing an inbox row and without a send', async () => {
    // A member with only an email contact has no SMS destination.
    const { reminderId, memberId } = await seedPledge();
    await harness.db.query(`delete from member_contacts where member_id = $1 and kind = 'phone'`, [
      memberId,
    ]);

    await tick();

    expect(sms.calls).toHaveLength(0);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'no_contact',
    });
    expect(await inboxRows(memberId)).toHaveLength(0);
    const events = await ledger(reminderId);
    expect(events.find((entry) => entry.kind === 'skipped')?.reason).toBe('no_contact');
  });

  it('does not apply cadence filtering to a member-row reminder', async () => {
    const { memberId, reminderId } = await seedPledge();
    await harness.db.query(
      `insert into member_notification_settings (member_id, cadence, updated_by, updated_source)
       values ($1, 'minimal', 'test', 'admin')`,
      [memberId],
    );

    await tick();

    expect(sms.calls).toHaveLength(1);
    expect((await reminderRow(reminderId)).status).toBe('sent');
  });
});

describe('the reminder channel vocabulary', () => {
  it('refuses ussd for a manually scheduled pledge reminder', async () => {
    const { pledgeId } = await seedPledge();
    const response = await request(app)
      .post(`/v1/pledges/${pledgeId}/reminders`)
      .set(writeHeaders)
      .send({ scheduledFor: shiftDate(todayUtc(), 20), channel: 'ussd' });
    expect(response.status).toBe(422);
  });
});

describe('plan admission (SP-FR-4 fifth point)', () => {
  it('records plan_allowance when exhausted: inbox row written, no delivery, no reservation', async () => {
    await setChannelLimit('sms', 0);
    try {
      const { memberId, reminderId } = await seedPledge();
      await tick();

      expect(sms.calls).toHaveLength(0);
      expect(await reminderRow(reminderId)).toMatchObject({
        status: 'cancelled',
        reason: 'plan_allowance',
      });
      const events = await ledger(reminderId);
      expect(events.find((entry) => entry.kind === 'skipped')?.reason).toBe('plan_allowance');
      const inbox = await inboxRows(memberId);
      expect(inbox).toHaveLength(1);
      expect(inbox[0]!.kind).toBe('reminder');
      const usage = await harness.db.query('select 1 from service_usage where instance_ref = $1', [
        `reminder:${reminderId}`,
      ]);
      expect(usage).toHaveLength(0);
      expect(queue.ofKind(REMINDER_KIND)).toHaveLength(0);
    } finally {
      await restoreStandardLimits();
    }
  });

  it('lists the plan_allowance reason on the reminder row response', async () => {
    await setChannelLimit('sms', 0);
    try {
      const { pledgeId, reminderId } = await seedPledge();
      await tick();
      const list = await request(app).get(`/v1/pledges/${pledgeId}/reminders`).set(writeHeaders);
      expect(list.status).toBe(200);
      const found = (
        list.body.items as Array<{ id: string; status: string; reason: string | null }>
      ).find((item) => item.id === reminderId);
      expect(found).toMatchObject({ status: 'cancelled', reason: 'plan_allowance' });
    } finally {
      await restoreStandardLimits();
    }
  });
});

describe('failed sends and the officer Retry', () => {
  it('marks a provider failure failed, finalises the reservation to 0, and never auto-resends', async () => {
    const { memberId, reminderId } = await seedPledge();
    sms.failWith(new NotificationSendError('transport_unavailable'));

    await tick();

    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'failed',
      reason: 'transport_unavailable',
    });
    const events = await ledger(reminderId);
    expect(events.find((entry) => entry.kind === 'failed')?.reason).toBe('transport_unavailable');
    expect(await inboxRows(memberId)).toHaveLength(1);
    const [usage] = await harness.db.query<{ status: string; quantity: number }>(
      `select status, quantity from service_usage where instance_ref = $1`,
      [`reminder:${reminderId}`],
    );
    expect(usage).toMatchObject({ status: 'final', quantity: 0 });

    // The tick never auto-resends a failed row.
    sms.failWith(null);
    await tick();
    expect(sms.calls).toHaveLength(0);
    expect((await reminderRow(reminderId)).status).toBe('failed');
  });

  it('retries only a failed row, records retried, and a successful retry keeps one inbox row', async () => {
    const { pledgeId, memberId, reminderId } = await seedPledge();
    sms.failWith(new NotificationSendError('provider_rejected'));
    await tick();
    expect((await reminderRow(reminderId)).status).toBe('failed');
    sms.failWith(null);

    const retry = await request(app)
      .post(`/v1/pledges/${pledgeId}/reminders/${reminderId}/retry`)
      .set(writeHeaders)
      .send({});
    expect(retry.status).toBe(200);
    expect(retry.body).toMatchObject({ id: reminderId, status: 'pending' });
    const eventsAfterRetry = await ledger(reminderId);
    expect(eventsAfterRetry.find((entry) => entry.kind === 'retried')).toMatchObject({
      actor: 'test-admin',
      source: 'admin',
    });
    // The retry job shares the tick's unit key so the two can never be live together.
    const retryJobs = queue.ofKind(REMINDER_KIND).filter((entry) => {
      const payload = entry.payload as { reminderId?: string };
      return payload.reminderId === reminderId;
    });
    expect(retryJobs.at(-1)?.options?.singletonKey).toBe(`reminder:${reminderId}`);

    await queue.drain(REMINDER_KIND);
    expect((await reminderRow(reminderId)).status).toBe('sent');
    expect(sms.calls).toHaveLength(1);
    expect(await inboxRows(memberId)).toHaveLength(1);

    const usage = await harness.db.query<{
      status: string;
      quantity: number;
      adjustment: boolean;
    }>(
      `select status, quantity, adjustment from service_usage
        where instance_ref = $1 order by created_at, id`,
      [`reminder:${reminderId}`],
    );
    expect(usage).toHaveLength(2);
    expect(usage[0]).toMatchObject({ status: 'final', quantity: 0, adjustment: false });
    expect(usage[1]).toMatchObject({ status: 'final', quantity: 1, adjustment: true });

    // A sent row is not retryable.
    const again = await request(app)
      .post(`/v1/pledges/${pledgeId}/reminders/${reminderId}/retry`)
      .set(writeHeaders)
      .send({});
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('reminder_not_failed');
  });

  it('answers a retry with a plan_allowance-cancelled row when the allowance is exhausted', async () => {
    const { pledgeId, memberId, reminderId } = await seedPledge();
    sms.failWith(new NotificationSendError('provider_rejected'));
    await tick();
    expect((await reminderRow(reminderId)).status).toBe('failed');
    sms.failWith(null);
    queue.jobs.length = 0;
    await setChannelLimit('sms', 0);
    try {
      const retry = await request(app)
        .post(`/v1/pledges/${pledgeId}/reminders/${reminderId}/retry`)
        .set(writeHeaders)
        .send({});
      expect(retry.status).toBe(200);
      expect(retry.body).toMatchObject({
        id: reminderId,
        status: 'cancelled',
        reason: 'plan_allowance',
      });
      expect(await reminderRow(reminderId)).toMatchObject({
        status: 'cancelled',
        reason: 'plan_allowance',
      });
      const events = await ledger(reminderId);
      expect(events.some((entry) => entry.kind === 'retried')).toBe(true);
      expect(events.find((entry) => entry.kind === 'skipped')?.reason).toBe('plan_allowance');
      expect(queue.ofKind(REMINDER_KIND)).toHaveLength(0);
      expect(sms.calls).toHaveLength(0);
      expect(await inboxRows(memberId)).toHaveLength(1);
    } finally {
      await restoreStandardLimits();
    }
  });

  it('claims a reminder atomically so two concurrent dispatches send once', async () => {
    const { reminderId } = await seedPledge();
    const slow = new FakeNotificationSender('sms');
    const originalSend = slow.send.bind(slow);
    slow.send = async (to, payload) => {
      await new Promise((resolve) => setTimeout(resolve, 25));
      await originalSend(to, payload);
    };
    const originalSms = senders.sms;
    senders.sms = slow;
    try {
      await Promise.all([
        deliverPledgeReminder(harness.db, senders, reminderId, inWindow()),
        deliverPledgeReminder(harness.db, senders, reminderId, inWindow()),
      ]);
    } finally {
      senders.sms = originalSms;
    }
    expect(slow.calls).toHaveLength(1);
    expect((await reminderRow(reminderId)).status).toBe('sent');
  });
});

describe('dispatch resilience and admission races', () => {
  it('continues the sweep when one candidate cannot be enqueued', async () => {
    const first = await seedPledge();
    const second = await seedPledge();
    let threw = false;
    const handled: string[] = [];
    const flakyQueue = {
      async enqueue(kind: string, payload: unknown) {
        if (kind === REMINDER_KIND) {
          if (!threw) {
            threw = true;
            throw new Error('synthetic enqueue failure');
          }
          handled.push((payload as { reminderId: string }).reminderId);
          return 'flaky-job';
        }
        return null;
      },
      work() {},
      async start() {},
      async stop() {},
    } as unknown as Queue;
    try {
      await expect(
        runNotificationTick(harness.db, flakyQueue, inWindow()),
      ).resolves.toBeGreaterThanOrEqual(1);
      expect(handled).toHaveLength(1);
      expect([first.reminderId, second.reminderId]).toContain(handled[0]);
    } finally {
      await harness.db.query(
        `update reminders set status = 'cancelled', reason = 'test_cleanup'
          where pledge_id = any($1::uuid[])`,
        [[first.pledgeId, second.pledgeId]],
      );
    }
  });

  it('reuses the existing reservation when a racing admission hits the unique index', async () => {
    const { reminderId } = await seedPledge();
    expect(await admitReminderChannel(harness.db, reminderId)).toBe(true);

    // Simulate the check-then-insert race: the racing admission sees neither
    // the reserved row nor the non-adjustment row, then the insert conflicts.
    let transactions = 0;
    const racingDb: Db = {
      ...harness.db,
      transaction<T>(fn: (tx: DbClient) => Promise<T>): Promise<T> {
        transactions += 1;
        const racing = transactions === 1;
        return harness.db.transaction((tx) =>
          fn({
            ...tx,
            async query<R extends Record<string, unknown> = Record<string, unknown>>(
              text: string,
              params?: readonly unknown[],
            ): Promise<R[]> {
              if (
                racing &&
                text.includes('from service_usage') &&
                (text.includes("status = 'reserved'") || text.includes('adjustment = false'))
              ) {
                return [];
              }
              return tx.query<R>(text, params);
            },
          }),
        );
      },
    };

    expect(await admitReminderChannel(racingDb, reminderId)).toBe(true);
    const rows = await harness.db.query<{ id: string; adjustment: boolean }>(
      `select id, adjustment from service_usage
        where kind = 'channel_out' and instance_ref = $1`,
      [`reminder:${reminderId}`],
    );
    expect(rows).toHaveLength(1);
    expect(rows[0]!.adjustment).toBe(false);
    await harness.db.query(`update reminders set status = 'cancelled' where id = $1`, [reminderId]);
  });
});

describe('terminal states close pending reminders in-transaction', () => {
  it('honor cancels pending rows with a ledger cancellation and no dispatch', async () => {
    const { pledgeId, memberId, reminderId } = await seedPledge();
    const honor = await request(app)
      .post(`/v1/pledges/${pledgeId}/honor`)
      .set(writeHeaders)
      .send({});
    expect(honor.status).toBe(200);

    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'pledge_honored',
    });
    const events = await ledger(reminderId);
    expect(events.find((entry) => entry.kind === 'cancelled')?.reason).toBe('pledge_honored');

    await tick();
    expect(sms.calls).toHaveLength(0);
    expect(await inboxRows(memberId)).toHaveLength(0);
  });

  it('dishonor cancels pending rows', async () => {
    const { pledgeId, reminderId } = await seedPledge();
    const response = await request(app)
      .post(`/v1/pledges/${pledgeId}/dishonor`)
      .set(writeHeaders)
      .send({ reason: 'Moved away' });
    expect(response.status).toBe(200);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'pledge_dishonored',
    });
  });

  it('settlement cancels pending rows', async () => {
    const { pledgeId, memberNo, reminderId } = await seedPledge();
    const contribution = await request(app)
      .post('/v1/contributions')
      .set(writeHeaders)
      .send({
        memberNo,
        offeringId,
        eventId,
        sessionDate: '2999-01-01',
        amountMinor: 5000,
        currency: 'GHS',
        channel: 'manual',
        status: 'paid',
        idempotencyKey: nextKey('settle-contribution'),
      });
    expect(contribution.status).toBe(201);
    const settle = await request(app)
      .post(`/v1/pledges/${pledgeId}/settle`)
      .set(writeHeaders)
      .send({ contributionId: contribution.body.id });
    expect(settle.status).toBe(200);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'pledge_settled',
    });
  });

  it('USSD redemption (paid pledge group callback) cancels pending rows', async () => {
    const { pledgeId, memberNo, reminderId } = await seedPledge({
      eventId: eventTodayId,
      sessionDate: todayUtc(),
    });
    const group = await request(app)
      .post('/v1/contributions/groups')
      .set(writeHeaders)
      .send({
        memberNo,
        pledgeId,
        eventId: eventTodayId,
        sessionDate: todayUtc(),
        idempotencyKey: nextKey('redeem-group'),
        items: [{ offeringId, amountMinor: 5000 }],
      });
    expect(group.status).toBe(201);
    const payload = {
      reference: group.body.group.reference,
      status: 'paid',
      amountMinor: group.body.group.totalMinor,
      currency: group.body.group.currency,
      occurredAt: new Date().toISOString(),
    };
    const raw = JSON.stringify(payload);
    const signature = createHmac('sha256', TEST_PAYMENT_SECRET).update(raw).digest('hex');
    const paid = await request(app)
      .post('/v1/payments/callback')
      .set({ 'Content-Type': 'application/json', 'X-Payment-Signature': signature })
      .send(raw);
    expect(paid.status).toBe(200);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'pledge_settled',
    });
  });

  it('event archive cancels pending rows on the event', async () => {
    const { reminderId } = await seedPledge({ eventId: eventArchiveId });
    const response = await request(app)
      .post(`/v1/events/${eventArchiveId}/archive`)
      .set(writeHeaders)
      .send({});
    expect(response.status).toBe(200);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'event_archived',
    });
  });

  it('cancelling the event’s last live occurrence cancels pending rows', async () => {
    const cancelled = await seedEvent(harness.db, {
      eventNo: 'DN-4',
      name: 'Cancel Gathering',
      startDate: '2999-04-01',
      endDate: '2999-04-01',
      startTime: '09:00',
      sessions: [{ date: '2999-04-01' }],
    });
    expect(
      (
        await request(app)
          .post(`/v1/events/${cancelled.eventId}/offerings`)
          .set(writeHeaders)
          .send({ offeringId })
      ).status,
    ).toBe(201);
    const { reminderId } = await seedPledge({ eventId: cancelled.eventId });
    const response = await request(app)
      .post(`/v1/events/${cancelled.eventId}/occurrences/2999-04-01/cancel`)
      .set(writeHeaders)
      .send({ note: 'Venue closed' });
    expect(response.status).toBe(200);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'event_cancelled',
    });
  });

  it('member archive cancels pending rows on the member', async () => {
    const { memberNo, reminderId } = await seedPledge();
    const response = await request(app).delete(`/v1/members/${memberNo}`).set(writeHeaders).send();
    expect(response.status).toBe(204);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'member_archived',
    });
  });

  it('member purge cancels pending rows with the purge reason', async () => {
    const { memberNo, reminderId } = await seedPledge();
    const response = await request(app)
      .post(`/v1/members/${memberNo}/purge`)
      .set(writeHeaders)
      .send({ confirm: memberNo });
    expect(response.status).toBe(204);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'member_purged',
    });
    const events = await ledger(reminderId);
    expect(events.find((entry) => entry.kind === 'cancelled')?.reason).toBe('member_purged');
  });

  it('dispatch re-checks status at send time after the job was enqueued', async () => {
    const { pledgeId, memberId, reminderId } = await seedPledge();
    await runNotificationTick(harness.db, queue, inWindow());
    expect(queue.ofKind(REMINDER_KIND)).toHaveLength(1);

    const honor = await request(app)
      .post(`/v1/pledges/${pledgeId}/honor`)
      .set(writeHeaders)
      .send({});
    expect(honor.status).toBe(200);
    const [afterCancel] = await harness.db.query<{ status: string; quantity: number }>(
      `select status, quantity from service_usage where instance_ref = $1`,
      [`reminder:${reminderId}`],
    );
    expect(afterCancel).toMatchObject({ status: 'final', quantity: 0 });
    await queue.drain(REMINDER_KIND);

    expect(sms.calls).toHaveLength(0);
    expect(await reminderRow(reminderId)).toMatchObject({
      status: 'cancelled',
      reason: 'pledge_honored',
    });
    expect(await inboxRows(memberId)).toHaveLength(0);
  });

  it('finalises a stale reservation to 0 when the handler sees a non-pending row', async () => {
    const { memberId, reminderId } = await seedPledge();
    await runNotificationTick(harness.db, queue, inWindow());
    // A cancellation outside the helper leaves the reserved row behind; the
    // handler's non-pending path must still finalise it to 0.
    await harness.db.query(
      `update reminders set status = 'cancelled', reason = 'test_cancelled' where id = $1`,
      [reminderId],
    );
    await queue.drain(REMINDER_KIND);

    expect(sms.calls).toHaveLength(0);
    expect(await inboxRows(memberId)).toHaveLength(0);
    const [usage] = await harness.db.query<{ status: string; quantity: number }>(
      `select status, quantity from service_usage where instance_ref = $1`,
      [`reminder:${reminderId}`],
    );
    expect(usage).toMatchObject({ status: 'final', quantity: 0 });
  });
});
