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
import { seedPlanInForce, seedTemplate } from '../helpers/notification-fixtures.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';
import { registerNotificationHandlers, runNotificationTick } from '../../src/queue/handlers.js';
import { EventRepository } from '../../src/repos/events.js';
import { generateMemberDateOccurrences } from '../../src/repos/member-date-occurrences.js';
import { deliverPledgeReminder } from '../../src/repos/reminders.js';
import { deliverNotification, fanOutInstance } from '../../src/repos/notification-deliveries.js';
import { quietHoldUntil } from '../../src/domain/notifications/quiet-hours.js';

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';
const REMINDER_KIND = 'notification.reminder';

let harness: TestApp;
let app: TestApp['app'];
let queue: MemoryQueue;
const sms = new FakeNotificationSender('sms');
const email = new FakeNotificationSender('email');
const whatsapp = new FakeNotificationSender('whatsapp');
const senders: NotificationSenders = { sms, email, whatsapp };
let seq = 0;
let nonceSeq = 0;

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function shiftDate(date: string, days: number): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

function nextNo(prefix = 'MC'): string {
  seq += 1;
  return `${prefix}-${seq}`;
}

async function createMember(
  memberNo: string,
  phones: string[] = [testPhone()],
  extra: Record<string, unknown> = {},
) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: memberNo,
      lastName: 'Calendar',
      joinedOn: '2020-01-01',
      contacts: [
        ...phones.map((value) => ({ kind: 'phone', value })),
        { kind: 'email', value: `${memberNo.toLowerCase()}@example.org` },
      ],
      ...extra,
    });
  expect(response.status).toBe(201);
  return response.body as { id: string; memberNo: string };
}

async function createOffering(name: string): Promise<string> {
  const response = await request(app)
    .post('/v1/offerings')
    .set(writeHeaders)
    .send({ name, purpose: name, kind: 'building' });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function signed(body: Record<string, unknown>, ip: string) {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  nonceSeq += 1;
  const nonce = `cal-nonce-${String(nonceSeq).padStart(8, '0')}`;
  const signature = createHmac('sha256', USSD_SECRET)
    .update(`${timestamp}${nonce}${raw}`)
    .digest('hex');
  return request(app)
    .post('/ussd/session')
    .set({
      'Content-Type': 'application/json',
      'X-USSD-Timestamp': timestamp,
      'X-USSD-Nonce': nonce,
      'X-USSD-Signature': signature,
      'X-Forwarded-For': ip,
    })
    .send(raw);
}

async function start(phone: string, ip: string) {
  const response = await signed({ phone, input: '', seq: 1 }, ip);
  expect(response.status).toBe(200);
  return response.body as { sessionId: string; text: string; state: string };
}

async function frame(sessionId: string, phone: string, input: string, seq: number, ip: string) {
  const response = await signed({ phone, sessionId, input, seq }, ip);
  expect(response.status).toBe(200);
  return response.body as {
    text: string;
    state: string;
    done: boolean;
    options: Array<{ key: string; label: string }>;
  };
}

function rowKey(text: string, needle: string): string {
  const line = text.split('\n').find((candidate) => candidate.includes(needle));
  expect(line, `no row naming ${needle} in: ${text}`).toBeTruthy();
  return line!.split(' ')[0]!;
}

beforeAll(async () => {
  queue = new MemoryQueue();
  harness = await createTestApp({
    notificationQueue: queue,
    ussd: { gatewaySecret: USSD_SECRET, phonePepper: USSD_PHONE_PEPPER },
  });
  app = harness.app;
  registerNotificationHandlers(queue, {
    db: harness.db,
    queue,
    senders,
    events: new EventRepository(harness.db),
    now: () => new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
  });
});

afterAll(async () => {
  await harness.close();
});

beforeEach(() => {
  queue.jobs.length = 0;
  sms.calls.length = 0;
  email.calls.length = 0;
  whatsapp.calls.length = 0;
  sms.failWith(null);
});

describe('non-attended events', () => {
  it('creates an open-ended series event with anchors, lists it for audit and archives it', async () => {
    const response = await request(app)
      .post('/v1/events')
      .set(writeHeaders)
      .send({
        name: 'Early Bird Sunday',
        eventType: 'non_attended',
        occurrenceSource: 'series',
        startDate: shiftDate(todayUtc(), 1),
        startTime: '07:00',
        recurrence: {
          schedules: [{ effectiveFrom: shiftDate(todayUtc(), 1), rrule: 'FREQ=WEEKLY;BYDAY=SU' }],
        },
      });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      eventType: 'non_attended',
      occurrenceSource: 'series',
      memberDateField: null,
      endDate: null,
    });
    expect(response.body.occurrences.length).toBeGreaterThan(0);
    const eventId = response.body.id as string;

    const offeringId = await createOffering('Love Offering');
    const attached = await request(app)
      .post(`/v1/events/${eventId}/offerings`)
      .set(writeHeaders)
      .send({ offeringId });
    expect(attached.status).toBe(201);

    const audit = await request(app).get('/v1/events/open-ended').set(readHeaders);
    expect(audit.status).toBe(200);
    const item = (audit.body.items as Array<Record<string, unknown>>).find(
      (row) => row.id === eventId,
    );
    expect(item).toMatchObject({
      name: 'Early Bird Sunday',
      occurrenceSource: 'series',
      liveOfferingCount: 1,
      pendingPledgeCount: 0,
    });
    expect(item!.nextOccurrence).toBeTruthy();
    expect(typeof item!.ageDays).toBe('number');

    const archived = await request(app)
      .post(`/v1/events/${eventId}/archive`)
      .set(writeHeaders)
      .send({});
    expect(archived.status).toBe(200);
    expect(archived.body.status).toBe('archived');
  });

  it('refuses a second member-date event per anchor field and event-level offerings on it', async () => {
    const startDate = todayUtc();
    const first = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Birthdays',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'dob',
      startDate,
    });
    expect(first.status).toBe(201);
    expect(first.body).toMatchObject({
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'dob',
    });

    const second = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Birthdays again',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'dob',
      startDate,
    });
    expect(second.status).toBe(409);
    expect(second.body.detail).toMatch(/birthday event already exists/i);

    const offeringId = await createOffering('Birthday Gift');
    const attach = await request(app)
      .post(`/v1/events/${first.body.id}/offerings`)
      .set(writeHeaders)
      .send({ offeringId });
    expect(attach.status).toBe(409);
  });

  it('rejects attendance for a non-attended event', async () => {
    const created = await request(app)
      .post('/v1/events')
      .set(writeHeaders)
      .send({
        name: 'Project Fund',
        eventType: 'non_attended',
        occurrenceSource: 'manual',
        startDate: todayUtc(),
        startTime: '09:00',
        occurrences: [{ date: todayUtc() }],
      });
    expect(created.status).toBe(201);
    await request(app)
      .patch(`/v1/events/${created.body.id}`)
      .set(writeHeaders)
      .send({ status: 'active' });
    const memberNo = nextNo('NA');
    await createMember(memberNo);
    const attendance = await request(app)
      .post(`/v1/events/${created.body.id}/attendance`)
      .set(writeHeaders)
      .send({ memberNo, date: todayUtc() });
    expect(attendance.status).toBe(422);
    expect(attendance.body.code).toBe('non_attended_event');
  });
});

describe('member-date occurrences', () => {
  it('generates idempotently, reconciles date edits and erases on purge', async () => {
    const startDate = todayUtc();
    const targetDate = shiftDate(todayUtc(), 10);
    const monthDay = targetDate.slice(5);
    const memberNo = nextNo('BD');
    const member = await createMember(memberNo, [testPhone()], {
      joinedOn: `2020-${monthDay}`,
    });
    const event = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Member Birthdays',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'joined_on',
      startDate,
    });
    expect(event.status).toBe(201);
    await harness.db.query(`update events set status = 'active' where id = $1`, [event.body.id]);

    const now = new Date();
    const first = await generateMemberDateOccurrences(harness.db, now);
    expect(first.generated).toBeGreaterThanOrEqual(1);
    const rows = await harness.db.query<{ date: string; member_id: string }>(
      `select date::text as date, member_id from event_occurrences
        where event_id = $1 and member_id = $2 and status = 'scheduled'`,
      [event.body.id, member.id],
    );
    expect(rows.map((row) => row.date)).toContain(targetDate);
    const second = await generateMemberDateOccurrences(harness.db, now);
    expect(second.generated).toBe(0);

    // Date edit: unannounced occurrence is deleted and regenerated under the new date.
    const movedDate = shiftDate(todayUtc(), 12);
    const moved = await request(app)
      .put(`/v1/members/${memberNo}`)
      .set(writeHeaders)
      .send({ joinedOn: `2020-${movedDate.slice(5)}` });
    expect(moved.status).toBe(200);
    const afterMove = await harness.db.query<{ date: string }>(
      `select date::text as date from event_occurrences
        where event_id = $1 and member_id = $2 and status = 'scheduled'`,
      [event.body.id, member.id],
    );
    expect(afterMove.map((row) => row.date)).toContain(movedDate);
    expect(afterMove.map((row) => row.date)).not.toContain(targetDate);

    // Cleared date: future occurrences cancel with a recorded reason.
    const cleared = await request(app)
      .put(`/v1/members/${memberNo}`)
      .set(writeHeaders)
      .send({ joinedOn: null });
    expect(cleared.status).toBe(200);
    const cancelled = await harness.db.query<{ status: string; note: string }>(
      `select status, note from event_occurrences
        where event_id = $1 and member_id = $2 and date = $3`,
      [event.body.id, member.id, movedDate],
    );
    expect(cancelled[0]).toMatchObject({ status: 'cancelled', note: 'date_cleared' });

    // Restore a date so a fresh pending occurrence exists, then purge erases it.
    await request(app)
      .put(`/v1/members/${memberNo}`)
      .set(writeHeaders)
      .send({ joinedOn: `2020-${movedDate.slice(5)}` });
    await harness.db.query(
      `insert into member_event_reminders
         (member_id, event_id, scheduled_for, channel, status, created_by)
       values ($1, $2, $3, 'sms', 'pending', 'seed')`,
      [member.id, event.body.id, targetDate],
    );
    await request(app).delete(`/v1/members/${memberNo}`).set(writeHeaders);
    const purge = await request(app)
      .post(`/v1/members/${memberNo}/purge`)
      .set(writeHeaders)
      .send({ confirm: memberNo });
    expect(purge.status).toBe(204);
    const remaining = await harness.db.query<{ count: number }>(
      `select count(*)::int as count from event_occurrences where member_id = $1`,
      [member.id],
    );
    expect(remaining[0]!.count).toBe(0);
    const reminders = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from member_event_reminders where member_id = $1',
      [member.id],
    );
    expect(reminders[0]!.count).toBe(0);
    const eventStill = await harness.db.query('select 1 from events where id = $1', [
      event.body.id,
    ]);
    expect(eventStill).toHaveLength(1);
  });
});

describe('member-date plan sends', () => {
  it('targets one member per occurrence and skips on life_event_opt_out after the channel block', async () => {
    await harness.db.query(
      `update events set status = 'archived' where occurrence_source = 'member_date'`,
    );
    const targetDate = shiftDate(todayUtc(), 15);
    const monthDay = targetDate.slice(5);
    const aNo = nextNo('MDA');
    const bNo = nextNo('MDB');
    const a = await createMember(aNo, [testPhone()], { dob: `1990-${monthDay}` });
    const b = await createMember(bNo, [testPhone()], { dob: `1991-${monthDay}` });
    const event = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Plan Birthdays',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'dob',
      startDate: todayUtc(),
      startTime: '09:00',
    });
    expect(event.status).toBe(201);
    await harness.db.query(`update events set status = 'active' where id = $1`, [event.body.id]);
    await generateMemberDateOccurrences(harness.db, new Date());
    const made = await seedPlanInForce(harness.db, app, event.body.id, {
      schedule: [
        { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
      ],
      content: {
        kinds: {
          announce: {
            sms: { bodyText: '{{eventName}} happy day' },
            ussd: { bodyText: '{{eventName}} happy day' },
          },
          reminder: {
            sms: { bodyText: '{{eventName}} tomorrow' },
            ussd: { bodyText: '{{eventName}} tomorrow' },
          },
        },
      },
    });
    const [occA] = await harness.db.query<{ id: string }>(
      `select id from event_occurrences where event_id = $1 and member_id = $2`,
      [event.body.id, a.id],
    );
    const announceA = made.instances.find((instance) => instance.kind === 'announce' && true);
    const instanceRows = await harness.db.query<{ id: string; occurrence_id: string }>(
      `select id, occurrence_id from notification_slot_instances
        where plan_id = (select id from notification_plans where event_id = $1)
          and occurrence_id = $2 and kind = 'announce'`,
      [event.body.id, occA!.id],
    );
    expect(instanceRows).toHaveLength(1);
    await fanOutInstance(
      harness.db,
      instanceRows[0]!.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const messages = await harness.db.query<{ member_id: string }>(
      `select member_id from notification_messages where instance_id = $1`,
      [instanceRows[0]!.id],
    );
    expect(messages.map((row) => row.member_id)).toEqual([a.id]);
    void announceA;

    // Opt out B on the reminder occurrence; its delivery is skipped after the
    // channel block and before mutes/cadence.
    await request(app)
      .put(`/v1/members/${bNo}/notification-settings`)
      .set(writeHeaders)
      .send({ lifeEventOptOut: true });
    const [occB] = await harness.db.query<{ id: string }>(
      `select id from event_occurrences where event_id = $1 and member_id = $2`,
      [event.body.id, b.id],
    );
    const reminderB = await harness.db.query<{ id: string }>(
      `select id from notification_slot_instances
        where plan_id = (select id from notification_plans where event_id = $1)
          and occurrence_id = $2 and kind = 'reminder'`,
      [event.body.id, occB!.id],
    );
    expect(reminderB).toHaveLength(1);
    await fanOutInstance(
      harness.db,
      reminderB[0]!.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const deliveries = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries
        where instance_id = $1 and member_id = $2 and channel = 'sms'`,
      [reminderB[0]!.id, b.id],
    );
    expect(deliveries).toHaveLength(1);
    await deliverNotification(harness.db, senders, deliveries[0]!.id);
    const delivery = await harness.db.query<{ status: string; skip_reason: string }>(
      `select status, skip_reason from notification_deliveries where id = $1`,
      [deliveries[0]!.id],
    );
    expect(delivery[0]).toMatchObject({ status: 'skipped', skip_reason: 'life_event_opt_out' });
    expect(sms.calls.length).toBe(0);

    // Publish previews project member-date sends as eligible audience × slots/year,
    // with a warning above the threshold and no hard cap.
    const planPreview = await request(app)
      .get(`/v1/events/${event.body.id}/notification-plan/preview`)
      .set(readHeaders);
    expect(planPreview.status).toBe(200);
    expect(planPreview.body.projectedMemberDateSends).toBeGreaterThanOrEqual(4);
    expect(planPreview.body.projectedMemberDateSends % 2).toBe(0);
    expect(planPreview.body.memberDateSendWarning).toBe(false);
    const threshold = planPreview.body.memberDateSendWarningThreshold as number;
    expect(threshold).toBeGreaterThan(0);

    const draft = await seedTemplate(harness.db, {
      state: 'draft',
      scope: { include: [{ type: 'event', id: event.body.id }], exclude: [] },
      schedule: [
        { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
      ],
    });
    const templatePreview = await request(app)
      .get(`/v1/notification-templates/${draft.templateId}/publish-preview`)
      .set(readHeaders);
    expect(templatePreview.status).toBe(200);
    expect(templatePreview.body.projectedMemberDateSends).toBe(
      planPreview.body.projectedMemberDateSends,
    );
    expect(templatePreview.body.memberDateSendWarning).toBe(false);

    // Above the threshold: a warning appears; nothing is blocked.
    await harness.db.query(
      `insert into members (member_no, first_name, dob, created_by, updated_by)
       select 'MASS-' || g, 'Mass', '1990-06-15', 'seed', 'seed'
         from generate_series(1, 300) g`,
    );
    const warned = await request(app)
      .get(`/v1/events/${event.body.id}/notification-plan/preview`)
      .set(readHeaders);
    expect(warned.status).toBe(200);
    expect(warned.body.projectedMemberDateSends).toBeGreaterThan(threshold);
    expect(warned.body.memberDateSendWarning).toBe(true);
    const templateWarned = await request(app)
      .get(`/v1/notification-templates/${draft.templateId}/publish-preview`)
      .set(readHeaders);
    expect(templateWarned.status).toBe(200);
    expect(templateWarned.body.memberDateSendWarning).toBe(true);
  });

  it('projects wedding_on member-date sends and warns above the threshold', async () => {
    const today = new Date().toISOString().slice(0, 10);
    await createMember(nextNo('WEDP'), [testPhone()], { weddingOn: '2018-06-15' });
    await createMember(nextNo('WEDP'), [testPhone()], { weddingOn: '2019-02-20' });
    // A member with no wedding date is not eligible for the wedding stream.
    await createMember(nextNo('WEDP'), [testPhone()]);

    const event = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Wedding Anniversaries',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'wedding_on',
      startDate: today,
    });
    expect(event.status).toBe(201);

    const draft = await seedTemplate(harness.db, {
      state: 'draft',
      scope: { include: [{ type: 'event', id: event.body.id }], exclude: [] },
      schedule: [
        { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
      ],
    });
    const preview = await request(app)
      .get(`/v1/notification-templates/${draft.templateId}/publish-preview`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    expect(preview.body.projectedMemberDateSends).toBe(4);
    expect(preview.body.memberDateSendWarning).toBe(false);
    const threshold = preview.body.memberDateSendWarningThreshold as number;

    // Above the threshold: a warning appears; nothing is blocked.
    await harness.db.query(
      `insert into members (member_no, first_name, dob, wedding_on, created_by, updated_by)
       select 'MASSW-' || g, 'Mass', '1990-06-15', '2015-05-05', 'seed', 'seed'
         from generate_series(1, 300) g`,
    );
    const warned = await request(app)
      .get(`/v1/notification-templates/${draft.templateId}/publish-preview`)
      .set(readHeaders);
    expect(warned.status).toBe(200);
    expect(warned.body.projectedMemberDateSends).toBeGreaterThan(threshold);
    expect(warned.body.memberDateSendWarning).toBe(true);
  });
});

describe('quiet hours and settings', () => {
  it('refuses a >4-hour quiet window and holds a due reminder to the first opening', async () => {
    const memberNo = nextNo('QH');
    await createMember(memberNo, [testPhone()]);
    const bad = await request(app)
      .put(`/v1/members/${memberNo}/notification-settings`)
      .set(writeHeaders)
      .send({ quietFrom: '22:00', quietHours: 5 });
    expect(bad.status).toBe(422);

    const ok = await request(app)
      .put(`/v1/members/${memberNo}/notification-settings`)
      .set(writeHeaders)
      .send({ quietFrom: '22:00', quietHours: 4 });
    expect(ok.status).toBe(200);
    expect(ok.body).toMatchObject({ quietFrom: '22:00', quietHours: 4, lifeEventOptOut: false });

    const offeringId = await createOffering('Quiet Fund');
    const event = await seedEvent(harness.db, {
      name: 'Quiet Sunday',
      startDate: '2999-01-01',
      endDate: '2999-01-05',
      startTime: '09:00',
      sessions: [{ date: '2999-01-01' }],
    });
    await request(app)
      .post(`/v1/events/${event.eventId}/offerings`)
      .set(writeHeaders)
      .send({ offeringId });
    const officerNo = nextNo('OFF');
    const officer = await createMember(officerNo, [testPhone()]);
    await harness.db.query('update members set is_presbyter = true where id = $1', [officer.id]);
    const pledge = await request(app)
      .post('/v1/pledges')
      .set(writeHeaders)
      .send({
        memberNo,
        offeringId,
        eventId: event.eventId,
        amountMinor: 5000,
        expectedOn: shiftDate(todayUtc(), 7),
        followUpOfficerMemberNo: officerNo,
        idempotencyKey: nextNo('quiet-pledge'),
      });
    expect(pledge.status).toBe(201);
    const [reminder] = await harness.db.query<{ id: string }>(
      `select id from reminders where pledge_id = $1 and scheduled_for = $2`,
      [pledge.body.id, todayUtc()],
    );
    // 00:00 in Africa/Lagos on today's calendar date, inside 22-02; derived from
    // the current UTC date so the due reminder is today's whatever day the suite runs.
    const quietNow = new Date(`${shiftDate(todayUtc(), -1)}T23:00:00Z`);
    await runNotificationTick(harness.db, queue, quietNow);
    const row = await harness.db.query<{ status: string }>(
      'select status from reminders where id = $1',
      [reminder!.id],
    );
    expect(row[0]!.status).toBe('pending');
    expect(sms.calls).toHaveLength(0);
    const ledger = await harness.db.query<{ kind: string; reason: string | null }>(
      `select kind, reason from reminder_events where reminder_id = $1 order by at, id`,
      [`reminder:${reminder!.id}`],
    );
    expect(ledger.some((entry) => entry.kind === 'held')).toBe(true);
    expect(ledger.find((entry) => entry.kind === 'held')!.reason).toBe('quiet_hours');

    const opening = quietHoldUntil(
      quietNow,
      'reminder',
      { quietFrom: '22:00', quietHours: 4 },
      {
        sendMode: 'window',
        sendFrom: '08:00',
        sendTo: '20:00',
        sendHour: '14:00',
        churchTimezone: 'Africa/Lagos',
      },
    );
    await deliverPledgeReminder(harness.db, senders, reminder!.id, opening);
    const sent = await harness.db.query<{ status: string }>(
      'select status from reminders where id = $1',
      [reminder!.id],
    );
    expect(sent[0]!.status).toBe('sent');
    expect(sms.calls).toHaveLength(1);
  });
});

describe('outside the church send window', () => {
  it('holds a due reminder with quiet hours off, recording held with reason outside_window', async () => {
    const memberNo = nextNo('OW');
    const member = await createMember(memberNo, [testPhone()]);
    const offeringId = await createOffering('Outside Window Fund');
    const event = await seedEvent(harness.db, {
      name: 'Outside Window Sunday',
      startDate: '2999-01-01',
      endDate: '2999-01-05',
      startTime: '09:00',
      sessions: [{ date: '2999-01-01' }],
    });
    await request(app)
      .post(`/v1/events/${event.eventId}/offerings`)
      .set(writeHeaders)
      .send({ offeringId });
    const officerNo = nextNo('OWOFF');
    const officer = await createMember(officerNo, [testPhone()]);
    await harness.db.query('update members set is_presbyter = true where id = $1', [officer.id]);
    const pledge = await request(app)
      .post('/v1/pledges')
      .set(writeHeaders)
      .send({
        memberNo,
        offeringId,
        eventId: event.eventId,
        amountMinor: 5000,
        expectedOn: shiftDate(todayUtc(), 7),
        followUpOfficerMemberNo: officerNo,
        idempotencyKey: nextNo('ow-pledge'),
      });
    expect(pledge.status).toBe(201);
    const [reminder] = await harness.db.query<{ id: string }>(
      `select id from reminders where pledge_id = $1 and scheduled_for = $2`,
      [pledge.body.id, todayUtc()],
    );
    // 03:00 UTC is 04:00 Africa/Lagos, before the 08:00 church window opening.
    const before = new Date(`${todayUtc()}T03:00:00Z`);
    const opening = new Date(`${todayUtc()}T07:00:00Z`);
    await runNotificationTick(harness.db, queue, before);
    expect(sms.calls).toHaveLength(0);
    const row = await harness.db.query<{ status: string; reason: string | null }>(
      'select status, reason from reminders where id = $1',
      [reminder!.id],
    );
    expect(row[0]).toMatchObject({ status: 'pending', reason: 'held' });
    const ledger = await harness.db.query<{ kind: string; reason: string | null }>(
      `select kind, reason from reminder_events where reminder_id = $1 order by at, id`,
      [`reminder:${reminder!.id}`],
    );
    expect(ledger.find((entry) => entry.kind === 'held')?.reason).toBe('outside_window');
    await deliverPledgeReminder(harness.db, senders, reminder!.id, opening);
    expect(
      await harness.db.query('select 1 from reminders where id = $1 and status = $2', [
        reminder!.id,
        'sent',
      ]),
    ).toHaveLength(1);
    expect(sms.calls).toHaveLength(1);
    void member;
  });

  it('recomputes a plan slot delivery_at to the next opening at fan-out admission', async () => {
    const event = await seedEvent(harness.db, {
      name: 'Window Plan Event',
      startDate: shiftDate(todayUtc(), 20),
      endDate: shiftDate(todayUtc(), 20),
      startTime: '09:00',
      sessions: [{ date: shiftDate(todayUtc(), 20) }],
    });
    const made = await seedPlanInForce(harness.db, app, event.eventId, {
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content: {
        kinds: {
          announce: {
            sms: { bodyText: '{{eventName}} is coming' },
            ussd: { bodyText: '{{eventName}} is coming' },
          },
        },
      },
    });
    const instanceId = made.instances[0]!.id;
    const before = new Date(`${todayUtc()}T03:00:00Z`);
    const opening = new Date(`${todayUtc()}T07:00:00Z`);
    await fanOutInstance(harness.db, instanceId, {}, before);
    const held = await harness.db.query<{
      status: string;
      delivery_at: string;
    }>(
      `select status,
              to_char(delivery_at at time zone 'UTC', 'YYYY-MM-DD"T"HH24:MI:SS"Z"') as delivery_at
         from notification_slot_instances where id = $1`,
      [instanceId],
    );
    expect(held[0]!.status).toBe('scheduled');
    expect(new Date(held[0]!.delivery_at).toISOString()).toBe(opening.toISOString());
    await fanOutInstance(harness.db, instanceId, {}, opening);
    const sent = await harness.db.query<{ status: string }>(
      'select status from notification_slot_instances where id = $1',
      [instanceId],
    );
    expect(sent[0]!.status).toBe('sent');
  });
});

describe('the member reminder calendar in USSD and member-added reminders', () => {
  it('adds an event reminder in USSD, moves a pledge reminder from its detail, and the tick sends', async () => {
    const phone = testPhone();
    const phone2 = testPhone();
    const memberNo = nextNo('CAL');
    const member = await createMember(memberNo, [phone, phone2]);
    const offeringId = await createOffering('Calendar Fund');
    const event = await seedEvent(harness.db, {
      name: 'Calendar Sunday',
      startDate: todayUtc(),
      endDate: todayUtc(),
      startTime: '09:00',
      sessions: [{ date: todayUtc() }],
    });
    await request(app)
      .post(`/v1/events/${event.eventId}/offerings`)
      .set(writeHeaders)
      .send({ offeringId });
    const officerNo = nextNo('CALOFF');
    const officer = await createMember(officerNo, [testPhone()]);
    await harness.db.query('update members set is_presbyter = true where id = $1', [officer.id]);
    const pledge = await request(app)
      .post('/v1/pledges')
      .set(writeHeaders)
      .send({
        memberNo,
        offeringId,
        eventId: event.eventId,
        amountMinor: 5000,
        expectedOn: shiftDate(todayUtc(), 7),
        followUpOfficerMemberNo: officerNo,
        idempotencyKey: nextNo('cal-pledge'),
      });
    expect(pledge.status).toBe(201);

    // The reminder calendar test exercises the non-attended detail (Q5: Give +
    // Reminders), because the attended detail's signed round-3 actions are
    // Attendance summary, Give and conditional Media.
    await harness.db.query(
      `update events
          set event_type = 'non_attended', occurrence_source = 'manual',
              start_date = $2::date, end_date = $2::date
        where id = $1`,
      [event.eventId, todayUtc()],
    );

    // Event-first: Activities -> event detail -> 3 Reminders -> 4 Add a reminder.
    const ip = '10.11.0.1';
    const session = await start(phone, ip);
    const activities = await frame(session.sessionId, phone, '2', 2, ip);
    expect(activities.state).toBe('activities');
    const detail = await frame(
      session.sessionId,
      phone,
      rowKey(activities.text, 'Calendar Sunday'),
      3,
      ip,
    );
    expect(detail.state).toBe('activities.event');
    expect(detail.text).toContain('3 Reminders');
    const reminders = await frame(session.sessionId, phone, '3', 4, ip);
    expect(reminders.state).toBe('notifications.event_reminders');
    const add = await frame(session.sessionId, phone, '4', 5, ip);
    expect(add.state).toBe('notifications.reminder_add');
    const eventDate = shiftDate(todayUtc(), 2);
    const dateInput = `${eventDate.slice(8, 10)}${eventDate.slice(5, 7)}${eventDate.slice(0, 4)}`;
    const dated = await frame(session.sessionId, phone, dateInput, 6, ip);
    expect(dated.state).toBe('notifications.reminder_add');
    const channelKey = rowKey(dated.text, 'SMS');
    const chosen = await frame(session.sessionId, phone, channelKey, 7, ip);
    expect(chosen.state).toBe('notifications.reminder_add');
    const saved = await frame(session.sessionId, phone, '0', 8, ip);
    expect(saved.state).toBe('notifications.event_reminders');
    expect(saved.text).toContain('Saved');
    const [added] = await harness.db.query<{ id: string; status: string }>(
      `select id, status from member_event_reminders where member_id = $1 and event_id = $2`,
      [member.id, event.eventId],
    );
    expect(added).toBeDefined();

    // Force the reminder due today and let the tick send it.
    await harness.db.query(`update member_event_reminders set scheduled_for = $2 where id = $1`, [
      added!.id,
      todayUtc(),
    ]);
    await runNotificationTick(
      harness.db,
      queue,
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    await queue.drain(REMINDER_KIND);
    const [sentRow] = await harness.db.query<{ status: string }>(
      'select status from member_event_reminders where id = $1',
      [added!.id],
    );
    expect(sentRow!.status).toBe('sent');
    const inboxRow = await harness.db.query<{ kind: string }>(
      `select kind from notification_messages where member_id = $1 and reminder_id = $2`,
      [member.id, `member_reminder:${added!.id}`],
    );
    expect(inboxRow).toHaveLength(1);

    // Pledge detail -> 2 Reminders -> move the due-today row via supersede.
    const ip2 = '10.11.0.2';
    const session2 = await start(phone2, ip2);
    await frame(session2.sessionId, phone2, '1', 2, ip2);
    const pledges = await frame(session2.sessionId, phone2, '3', 3, ip2);
    const pledgeDetail = await frame(
      session2.sessionId,
      phone2,
      rowKey(pledges.text, 'Calendar Fund'),
      4,
      ip2,
    );
    expect(pledgeDetail.state).toBe('pledges.detail');
    expect(pledgeDetail.text).toContain('1 Pay now');
    expect(pledgeDetail.text).toContain('2 Reminders');
    const pledgeRows = await frame(session2.sessionId, phone2, '2', 5, ip2);
    expect(pledgeRows.state).toBe('notifications.pledge_reminders');
    expect(pledgeRows.text).toContain('Calendar Fund');
    const row = await frame(session2.sessionId, phone2, rowKey(pledgeRows.text, 'SMS'), 6, ip2);
    expect(row.state).toBe('notifications.reminder');
    const prompt = await frame(session2.sessionId, phone2, '1', 7, ip2);
    expect(prompt.state).toBe('notifications.reminder_date');
    const movedTo = shiftDate(todayUtc(), 3);
    const movedInput = `${movedTo.slice(8, 10)}${movedTo.slice(5, 7)}${movedTo.slice(0, 4)}`;
    const movedSaved = await frame(session2.sessionId, phone2, movedInput, 8, ip2);
    expect(movedSaved.state).toBe('notifications.pledge_reminders');
    expect(movedSaved.text).toContain('Saved');
    const moves = await harness.db.query<{ kind: string; reason: string | null }>(
      `select kind, reason from reminder_events where pledge_id = $1 and kind = 'moved'`,
      [pledge.body.id],
    );
    expect(moves).toHaveLength(1);
    expect(moves[0]!.reason).toMatch(/^superseded:/);
  });

  it('excludes a member-date event from member-added reminders and enforces the five-live cap', async () => {
    const memberNo = nextNo('CAP');
    const member = await createMember(memberNo, [testPhone()]);
    const event = await seedEvent(harness.db, {
      name: 'Capped Event',
      startDate: shiftDate(todayUtc(), 20),
      endDate: shiftDate(todayUtc(), 20),
      startTime: '09:00',
      sessions: [{ date: shiftDate(todayUtc(), 20) }],
    });
    for (let index = 0; index < 5; index += 1) {
      const response = await request(app)
        .post(`/v1/members/${memberNo}/event-reminders`)
        .set(writeHeaders)
        .send({
          eventId: event.eventId,
          scheduledFor: shiftDate(todayUtc(), 1 + index),
          channel: 'sms',
        });
      expect(response.status).toBe(201);
    }
    const sixth = await request(app)
      .post(`/v1/members/${memberNo}/event-reminders`)
      .set(writeHeaders)
      .send({
        eventId: event.eventId,
        scheduledFor: shiftDate(todayUtc(), 10),
        channel: 'sms',
      });
    expect(sixth.status).toBe(409);
    expect(sixth.body.code).toBe('reminder_cap');

    await harness.db.query(
      `update events set status = 'archived' where occurrence_source = 'member_date'`,
    );
    const birthday = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Excluded Birthdays',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'joined_on',
      startDate: todayUtc(),
    });
    expect(birthday.status).toBe(201);
    const excluded = await request(app)
      .post(`/v1/members/${memberNo}/event-reminders`)
      .set(writeHeaders)
      .send({
        eventId: birthday.body.id,
        scheduledFor: shiftDate(todayUtc(), 1),
        channel: 'sms',
      });
    expect(excluded.status).toBe(409);
    expect(excluded.body.code).toBe('member_date_excluded');
    void member;
  });
});
