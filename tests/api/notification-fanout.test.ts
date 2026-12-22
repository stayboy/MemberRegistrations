import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce, type TemplateSeed } from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';
import { deliverNotification, fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * Fan-out: inbox before any provider call, destination resolution, the fixed
 * skip precedence and cadence per occurrence (N-4..N-6; FR-7..FR-11).
 * AC-2, AC-3, AC-4, AC-6, AC-7, AC-8, AC-9, AC-14, AC-44.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let instanceId: string;
let memberA: string;
let memberB: string;
let memberC: string;
let memberD: string;
let memberG: string;
let verifiedEmailId: string;
let aPhoneValue: string;

const DAY_MS = 24 * 60 * 60 * 1000;

/** A UTC calendar date `offsetDays` from `anchor` (AGENTS §4: backend dates are UTC). */
function calendarDate(anchor: string, offsetDays: number): string {
  const base = Date.parse(`${anchor}T00:00:00.000Z`);
  return new Date(base + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

/**
 * Dates drift relative to "now", so the fixture takes its calendar from today:
 * a seeded slot at or before the publish instant is dropped by the horizon,
 * which is what made a hardcoded date a time bomb.
 */
const anchorDate = calendarDate(new Date().toISOString().slice(0, 10), 14);

const senders: NotificationSenders = {
  email: new FakeNotificationSender('email'),
  sms: new FakeNotificationSender('sms'),
  whatsapp: new FakeNotificationSender('whatsapp'),
};

async function createMember(
  memberNo: string,
  firstName: string,
  contacts: Array<{ kind: 'phone' | 'email' | 'whatsapp'; value: string }>,
  guardianMemberNo?: string,
) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Fanout',
      joinedOn: '2020-01-01',
      dob: '1985-01-01',
      contacts,
      ...(guardianMemberNo ? { guardianMemberNo } : {}),
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function deliveryRows(instance: string) {
  return harness.db.query<{
    id: string;
    member_id: string;
    channel: string;
    status: string;
    skip_reason: string | null;
    routed_via: string;
    message_id: string | null;
    contact_id: string | null;
    destination_masked: string | null;
  }>(
    `select id, member_id, channel, status, skip_reason, routed_via, message_id,
            contact_id, destination_masked
       from notification_deliveries where instance_id = $1`,
    [instance],
  );
}

async function deliverAll(instance: string) {
  const rows = await deliveryRows(instance);
  for (const row of rows) {
    if (row.status === 'pending' || row.status === 'failed') {
      await deliverNotification(harness.db, senders, row.id);
    }
  }
}

function calls() {
  return {
    email: (senders.email as FakeNotificationSender).calls,
    sms: (senders.sms as FakeNotificationSender).calls,
    whatsapp: (senders.whatsapp as FakeNotificationSender).calls,
  };
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  const seeded = await seedEvent(harness.db, {
    name: 'The Convention',
    startDate: anchorDate,
    endDate: anchorDate,
    startTime: '09:00',
    endTime: '12:00',
    venueName: 'The Auditorium',
    sessions: [{ date: anchorDate }],
  });
  eventId = seeded.eventId;

  aPhoneValue = testPhone();
  memberA = await createMember('M-FAN-A', 'Ada', [
    { kind: 'phone', value: aPhoneValue },
    { kind: 'email', value: 'a.unverified@example.org' },
    { kind: 'email', value: 'a.verified@example.org' },
  ]);
  memberB = await createMember('M-FAN-B', 'Boateng', [{ kind: 'phone', value: testPhone() }]);
  memberG = await createMember('M-FAN-G', 'Grace', [{ kind: 'phone', value: testPhone() }]);
  memberC = await createMember('M-FAN-C', 'Child', [], 'M-FAN-G');
  memberD = await createMember('M-FAN-D', 'Dede', [{ kind: 'phone', value: testPhone() }]);

  const [emailRow] = await harness.db.query<{ id: string }>(
    `select id from member_contacts where member_id = $1 and value = 'a.verified@example.org'`,
    [memberA],
  );
  verifiedEmailId = emailRow!.id;
  await harness.db.query(`update member_contacts set verified_at = now() where id = $1`, [
    verifiedEmailId,
  ]);

  // B blocked SMS and muted the event; D chose minimal cadence.
  await harness.db.query(
    `insert into member_channel_blocks
       (member_id, channel, duration_days, expires_at, created_by, source)
     values ($1,'sms',30, now() + interval '30 days', 'test', 'admin')`,
    [memberB],
  );
  await harness.db.query(
    `insert into notification_mutes
       (member_id, scope_type, scope_id, scope_name, duration_days, expires_at, created_by, source)
     values ($1,'event',$2,'The Convention',30, now() + interval '30 days', 'test', 'admin')`,
    [memberB, eventId],
  );
  await harness.db.query(
    `insert into member_notification_settings (member_id, cadence, updated_by, updated_source)
     values ($1,'minimal','test','admin')`,
    [memberD],
  );

  const made = await seedPlanInForce(harness.db, app, eventId);
  // The announce slot is the first instance; fan out that one.
  instanceId = made.instances.find((instance) => instance.kind === 'announce')!.id;
});

afterAll(async () => {
  await harness.close();
});

describe('fan-out', () => {
  it('writes the inbox before any provider call, and only for members owning a contact', async () => {
    await fanOutInstance(
      harness.db,
      instanceId,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    expect(calls().email).toHaveLength(0);
    expect(calls().sms).toHaveLength(0);
    expect(calls().whatsapp).toHaveLength(0);

    const messages = await harness.db.query<{ member_id: string }>(
      'select member_id from notification_messages where instance_id = $1',
      [instanceId],
    );
    expect(messages).toHaveLength(4);
    expect(messages.map((row) => row.member_id)).not.toContain(memberC);
    expect(messages.map((row) => row.member_id)).toEqual(
      expect.arrayContaining([memberA, memberB, memberD, memberG]),
    );

    const rows = await deliveryRows(instanceId);
    expect(rows).toHaveLength(15); // five recipients, three channels
    expect(rows.every((row) => row.status === 'pending')).toBe(true);
  });

  it('creates no duplicate on a re-run (AC-14)', async () => {
    await fanOutInstance(
      harness.db,
      instanceId,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const [messages] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_messages where instance_id = $1',
      [instanceId],
    );
    const [deliveries] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_deliveries where instance_id = $1',
      [instanceId],
    );
    expect(Number(messages!.count)).toBe(4);
    expect(Number(deliveries!.count)).toBe(15);
    expect(calls().email).toHaveLength(0);
  });

  it('pages the inbox in batches, one transaction each, and resumes a partial run', async () => {
    // The production batch is 500 rows; the seam lowers it so the loop is exercised rather than
    // assumed. A fresh instance is materialised so the earlier fan-out's rows cannot mask a
    // missing batch.
    const [fresh] = await harness.db.query<{ id: string }>(
      `with src as (select * from notification_slot_instances where id = $1),
       newslot as (
         insert into notification_plan_slots
           (plan_id, revision, slot_id, kind, anchor, offset_minutes, sort_order,
            position_in_kind, kind_count)
         select plan_id, revision, 'slot_announce_copy', kind, anchor, offset_minutes,
                sort_order + 100, position_in_kind, kind_count
           from notification_plan_slots
          where id = (select slot_id from src)
         returning id)
       insert into notification_slot_instances
         (plan_id, slot_id, kind, revision, occurrence_date, send_at, status)
       select s.plan_id, newslot.id, s.kind, s.revision, s.occurrence_date,
              s.send_at + interval '1 day', 'scheduled'
         from src s, newslot
       returning id`,
      [instanceId],
    );

    await fanOutInstance(
      harness.db,
      fresh!.id,
      { batchSize: 2 },
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );

    const [messages] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_messages where instance_id = $1',
      [fresh!.id],
    );
    expect(Number(messages!.count)).toBe(4);

    // A second run with the same batch size adds nothing: each batch inserts under
    // `unique (instance_id, member_id)` and the resume is the rows that do not yet exist.
    await fanOutInstance(
      harness.db,
      fresh!.id,
      { batchSize: 2 },
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const [again] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_messages where instance_id = $1',
      [fresh!.id],
    );
    expect(Number(again!.count)).toBe(4);
  });

  it('records the skip precedence at delivery time and sends the permitted channels', async () => {
    await deliverAll(instanceId);
    const rows = await deliveryRows(instanceId);

    const find = (member: string, channel: string) =>
      rows.find((row) => row.member_id === member && row.channel === channel)!;

    // B: SMS is blocked; every other channel is muted by the event mute, which
    // precedes no_contact.
    expect(find(memberB, 'sms')).toMatchObject({
      status: 'skipped',
      skip_reason: 'channel_blocked',
    });
    expect(find(memberB, 'email')).toMatchObject({ status: 'skipped', skip_reason: 'event_muted' });
    expect(find(memberB, 'whatsapp')).toMatchObject({
      status: 'skipped',
      skip_reason: 'event_muted',
    });

    // The verified email beats the lower display order, and the row is masked.
    expect(find(memberA, 'email')).toMatchObject({
      status: 'sent',
      contact_id: verifiedEmailId,
      destination_masked: 'a***@example.org',
    });
    expect(find(memberA, 'email').destination_masked).not.toContain('a.verified');
    expect(find(memberA, 'sms')).toMatchObject({ status: 'sent' });
    expect(find(memberA, 'sms').destination_masked).toMatch(/^\*\*\*\d{4}$/);

    // C is reachable only through G: no inbox row, a guardian-routed delivery
    // with a null message_id and G's contact.
    const [child] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_messages where instance_id = $1 and member_id = $2',
      [instanceId, memberC],
    );
    expect(Number(child!.count)).toBe(0);
    expect(find(memberC, 'sms')).toMatchObject({
      status: 'sent',
      routed_via: 'guardian',
      message_id: null,
    });
    expect(find(memberC, 'sms').contact_id).not.toBeNull();
    expect(find(memberC, 'email')).toMatchObject({
      status: 'skipped',
      skip_reason: 'no_contact',
      message_id: null,
    });

    // No raw value reached a stored mask.
    for (const row of rows) {
      if (row.destination_masked) expect(row.destination_masked).not.toContain(aPhoneValue);
    }
  });

  it('applies cadence per occurrence: minimal keeps starts and last, the inbox keeps all', async () => {
    const published = await request(app)
      .get(`/v1/events/${eventId}/notification-plan/instances`)
      .set(readHeaders);
    const instances = published.body.instances as Array<{ id: string; kind: string }>;

    for (const instance of instances) {
      await fanOutInstance(
        harness.db,
        instance.id,
        {},
        new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
      );
      await deliverAll(instance.id);
    }

    const rows = await harness.db.query<{
      kind: string;
      channel: string;
      status: string;
      skip_reason: string | null;
    }>(
      `select i.kind, d.channel, d.status, d.skip_reason
         from notification_deliveries d
         join notification_slot_instances i on i.id = d.instance_id
        where d.member_id = $1`,
      [memberD],
    );
    for (const row of rows) {
      if (row.kind === 'starts' || row.kind === 'last') {
        if (row.channel === 'sms') {
          expect(row.status).toBe('sent');
        } else {
          expect(row.status).toBe('skipped');
          expect(row.skip_reason).toBe('no_contact');
        }
      } else {
        expect(row.status).toBe('skipped');
        expect(row.skip_reason).toBe('cadence_filtered');
      }
    }

    // The inbox holds every instance for the minimal member.
    const [messages] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_messages where member_id = $1',
      [memberD],
    );
    expect(Number(messages!.count)).toBe(instances.length);
  });
});

describe('the inbox body a slot sends (FR-70, AC-85, AC-90)', () => {
  async function fanOutAnnounce(
    content: NonNullable<TemplateSeed['content']>,
  ): Promise<{ body: string | null; inboxSkipped: boolean }> {
    const seeded = await seedEvent(harness.db, {
      name: 'The Inbox Event',
      startDate: anchorDate,
      endDate: anchorDate,
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: anchorDate }],
    });
    const made = await seedPlanInForce(harness.db, app, seeded.eventId, {
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content,
    });
    const announce = made.instances.find((instance) => instance.kind === 'announce')!;
    await fanOutInstance(
      harness.db,
      announce.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const [message] = await harness.db.query<{ body_text: string }>(
      'select body_text from notification_messages where instance_id = $1 and member_id = $2',
      [announce.id, memberA],
    );
    const [instance] = await harness.db.query<{ inbox_skipped: boolean }>(
      'select inbox_skipped from notification_slot_instances where id = $1',
      [announce.id],
    );
    return { body: message?.body_text ?? null, inboxSkipped: instance!.inbox_skipped };
  }

  it('stores the customised ussd body, not the SMS body it inherits', async () => {
    const { body } = await fanOutAnnounce({
      kinds: {
        announce: {
          sms: { bodyText: 'The SMS body' },
          ussd: { bodyText: 'The customised inbox body' },
        },
      },
    });
    // Before the one helper, the inbox row stored the SMS body and the customised
    // ussd body was previewed but never sent.
    expect(body).toBe('The customised inbox body');
  });

  it('stores the SMS body when the slot carries no ussd body', async () => {
    const { body } = await fanOutAnnounce({
      kinds: { announce: { sms: { bodyText: 'The SMS body' } } },
    });
    expect(body).toBe('The SMS body');
  });

  it('writes no inbox row and records inbox_skipped when the slot carries neither', async () => {
    const { body, inboxSkipped } = await fanOutAnnounce({ kinds: { announce: {} } });
    expect(body).toBeNull();
    expect(inboxSkipped).toBe(true);
  });
});

/**
 * FR-14/N-9 after the 2026-12-12 amendment: email draws the poster through
 * `{{flierImage}}` in the body and attaches nothing; SMS carries the short
 * first-party `/f/{token}` link; WhatsApp's header is the absolute long form.
 */
describe('the flier variables at fan-out (FR-14, N-9)', () => {
  function tinyPng(): Buffer {
    return Buffer.concat([
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
      Buffer.alloc(64, 9),
    ]);
  }

  it('renders the poster inline, attaches nothing, and shortens the SMS link', async () => {
    const local = await createTestApp();
    const seeded = await seedEvent(local.db, {
      name: 'Poster Convention',
      startDate: anchorDate,
      endDate: anchorDate,
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: anchorDate }],
    });
    const member = await request(local.app)
      .post('/v1/members')
      .set(writeHeaders)
      .send({
        gender: 'female',
        dob: '1990-01-01',
        placeOfResidence: 'Accra',
        memberNo: 'M-FAN-P',
        firstName: 'Poster',
        lastName: 'Fanout',
        joinedOn: '2020-01-01',
        contacts: [
          { kind: 'phone', value: testPhone() },
          { kind: 'email', value: 'poster@example.org' },
          { kind: 'whatsapp', value: testPhone() },
        ],
      });
    expect(member.status).toBe(201);
    await local.db.query(
      `update member_contacts set verified_at = now() where member_id = $1 and value = 'poster@example.org'`,
      [member.body.id],
    );

    const made = await seedPlanInForce(local.db, local.app, seeded.eventId, {
      schedule: [{ kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 }],
      content: {
        kinds: {
          starts: {
            email: {
              subject: '{{eventName}}',
              body: {
                type: 'doc',
                content: [
                  { type: 'paragraph', content: [{ type: 'text', text: '{{flierImage}}' }] },
                ],
              },
              bodyText: 'See {{flierUrl}}',
            },
            sms: { bodyText: 'Starts soon: {{flierUrl}}' },
            whatsapp: { templateName: 'event_starts', parameterMap: { firstName: 1 } },
          },
        },
      },
    });
    const design = await request(local.app)
      .put(`/v1/events/${seeded.eventId}/notification-plan/designs/starts-1`)
      .set(writeHeaders)
      .set('Content-Type', 'image/png')
      .send(tinyPng());
    expect(design.status).toBe(201);

    const instance = made.instances.find((entry) => entry.kind === 'starts')!;
    await fanOutInstance(
      local.db,
      instance.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const rows = await local.db.query<{ id: string; channel: string }>(
      `select id, channel from notification_deliveries where instance_id = $1 and member_id = $2`,
      [instance.id, member.body.id],
    );
    const email = new FakeNotificationSender('email');
    const sms = new FakeNotificationSender('sms');
    const whatsapp = new FakeNotificationSender('whatsapp');
    const senders = { email, sms, whatsapp };
    for (const row of rows) await deliverNotification(local.db, senders, row.id);

    const poster = email.calls[0]!.payload;
    expect(poster.html).toContain('<img src="http://localhost:3000/fliers/');
    expect(poster.html).not.toContain('{{flierImage}}');
    expect(poster.text).toMatch(/http:\/\/localhost:3000\/fliers\/[a-f0-9]{64}/);
    expect(poster.attachments).toBeUndefined();

    expect(sms.calls[0]!.payload.text).toMatch(/http:\/\/localhost:3000\/f\/[a-f0-9]{16}$/);
    expect(sms.calls[0]!.payload.text).not.toContain('{{');
    expect(whatsapp.calls[0]!.payload.mediaUrl).toMatch(/^http:\/\/localhost:3000\/fliers\//);

    await local.close();
  });
});

/**
 * FR-78/AC-85: a send renders the revision's frozen `default_snapshot`, so the
 * provider `reply_to` and the email footer keep the church values that were live
 * when the revision was made in force, even after the live defaults change.
 */
describe('the frozen defaults at fan-out (FR-78, AC-85)', () => {
  it('carries the revision’s frozen reply-to and church name on the email payload', async () => {
    const local = await createTestApp();
    const configured = await request(local.app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ churchName: 'Frozen Assembly', emailReplyTo: 'events@example.org' });
    expect(configured.status).toBe(200);

    const seeded = await seedEvent(local.db, {
      name: 'Frozen Defaults',
      startDate: anchorDate,
      endDate: anchorDate,
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: anchorDate }],
    });
    const member = await request(local.app)
      .post('/v1/members')
      .set(writeHeaders)
      .send({
        gender: 'female',
        dob: '1990-01-01',
        placeOfResidence: 'Accra',
        memberNo: 'M-FAN-R',
        firstName: 'Frozen',
        lastName: 'Fanout',
        joinedOn: '2020-01-01',
        contacts: [{ kind: 'email', value: 'frozen@example.org' }],
      });
    expect(member.status).toBe(201);
    await local.db.query(
      `update member_contacts set verified_at = now()
        where member_id = $1 and value = 'frozen@example.org'`,
      [member.body.id],
    );

    const made = await seedPlanInForce(local.db, local.app, seeded.eventId, {
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
    });

    // The revision froze the values above; the live row moves on.
    const changed = await request(local.app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ churchName: 'Changed Assembly', emailReplyTo: 'later@example.org' });
    expect(changed.status).toBe(200);

    const instance = made.instances.find((entry) => entry.kind === 'announce')!;
    await fanOutInstance(
      local.db,
      instance.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const rows = await local.db.query<{ id: string; channel: string }>(
      `select id, channel from notification_deliveries
        where instance_id = $1 and member_id = $2`,
      [instance.id, member.body.id],
    );
    const email = new FakeNotificationSender('email');
    const sms = new FakeNotificationSender('sms');
    const whatsapp = new FakeNotificationSender('whatsapp');
    for (const row of rows) await deliverNotification(local.db, { email, sms, whatsapp }, row.id);

    const payload = email.calls[0]!.payload;
    expect(payload.replyTo).toBe('events@example.org');
    expect(payload.html).toContain('Frozen Assembly<br>Manage alerts in USSD');
    expect(payload.html).not.toContain('Changed Assembly');

    await local.close();
  });
});
