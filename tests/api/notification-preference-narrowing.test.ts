import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  capturingSenders,
  createTestApp,
  readHeaders,
  writeHeaders,
  type CapturingSenders,
  type TestApp,
} from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce } from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { deliverNotification, fanOutInstance } from '../../src/repos/notification-deliveries.js';
import {
  FakeNotificationSender,
  type NotificationSenders,
} from '../../src/messaging/notification-sender.js';

/**
 * The narrowed mute and the officer's creates (N-10, FR-27, FR-28, FR-50;
 * AC-107): kinds beside a selected event, the pair on an officer's create, the
 * refusals, the replacement, and the engine's own rule - a narrowed mute skips
 * its kinds only and never a change notice.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let senders: CapturingSenders;

const DAY_MS = 86_400_000;

/** A UTC calendar date `offsetDays` from today (AGENTS §4: backend dates are UTC). */
function calendarDate(offsetDays: number): string {
  const base = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  return new Date(base + offsetDays * DAY_MS).toISOString().slice(0, 10);
}

const anchorDate = calendarDate(14);

/** A member with a phone and an email contact, a gender and a date of birth. */
async function createMember(memberNo: string, firstName: string, dob: string): Promise<string> {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Narrow',
      joinedOn: '2020-01-01',
      gender: 'female',
      dob,
      contacts: [
        { kind: 'phone', value: testPhone() },
        { kind: 'email', value: `${memberNo.toLowerCase()}@example.test` },
      ],
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function memberId(memberNo: string): Promise<string> {
  const [row] = await harness.db.query<{ id: string }>(
    `select id from members where member_no = $1`,
    [memberNo],
  );
  return row!.id;
}

beforeAll(async () => {
  senders = capturingSenders();
  harness = await createTestApp({ senders: senders.senders });
  app = harness.app;

  const seeded = await seedEvent(harness.db, {
    name: 'The Convention',
    startDate: anchorDate,
    endDate: anchorDate,
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: anchorDate }],
  });
  eventId = seeded.eventId;
});

afterAll(async () => {
  await harness.close();
});

describe('the officer create pair (FR-50, AC-107)', () => {
  it('records the pair and the actor on an officer mute create', async () => {
    const memberNo = 'M-NAR-PAIR-1';
    await createMember(memberNo, 'Ada', '1990-04-12');

    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 90,
        authorisedVia: 'in_person',
        reference: 'Asked at the desk after the service',
      });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({
      kind: 'event_mute',
      memberNo,
      scope: 'The Convention',
      kinds: null,
      source: 'admin',
    });

    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, from_value, to_value, source, actor, authorised_via, reference
         from notification_preference_events
        where member_id = $1 and field = 'mute_create'`,
      [await memberId(memberNo)],
    );
    expect(audit).toEqual({
      field: 'mute_create',
      from_value: null,
      to_value: `event:${eventId}`,
      source: 'admin',
      actor: 'test-admin',
      authorised_via: 'in_person',
      reference: 'Asked at the desk after the service',
    });
  });

  it('records the pair on an officer block create, and the notice still goes out', async () => {
    const memberNo = 'M-NAR-PAIR-2';
    await createMember(memberNo, 'Bisi', '1988-02-03');

    const before = { emails: senders.emails.length, messages: senders.messages.length };
    const response = await request(app)
      .post(`/v1/members/${memberNo}/channel-blocks`)
      .set(writeHeaders)
      .send({
        channel: 'sms',
        durationDays: 30,
        reason: 'Roaming',
        authorisedVia: 'phone',
        reference: 'Called the member on 12 Dec',
      });
    expect(response.status).toBe(201);
    expect(response.body).toMatchObject({ kind: 'channel_block', channel: 'sms' });

    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, to_value, source, actor, authorised_via, reference
         from notification_preference_events
        where member_id = $1 and field = 'block_create'`,
      [await memberId(memberNo)],
    );
    expect(audit).toMatchObject({
      field: 'block_create',
      to_value: 'sms',
      source: 'admin',
      actor: 'test-admin',
      authorised_via: 'phone',
      reference: 'Called the member on 12 Dec',
    });

    // The system message is the notice's record, and one best-effort send went
    // out on the best unblocked channel.
    const [message] = await harness.db.query<Record<string, unknown>>(
      `select kind, title, instance_id, event_id from notification_messages where member_id = $1`,
      [await memberId(memberNo)],
    );
    expect(message).toMatchObject({ kind: 'system', title: 'SMS blocked' });
    expect(message!.instance_id).toBeNull();
    expect(message!.event_id).toBeNull();
    expect(
      senders.emails.length + senders.messages.length - (before.emails + before.messages),
    ).toBe(1);
  });

  it('refuses a half pair with the generic validation_error', async () => {
    const memberNo = 'M-NAR-PAIR-3';
    await createMember(memberNo, 'Kofi', '1992-06-06');

    const missingReference = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        authorisedVia: 'in_person',
      });
    expect(missingReference.status).toBe(422);
    expect(missingReference.body.code).toBe('validation_error');

    const missingMethod = await request(app)
      .post(`/v1/members/${memberNo}/channel-blocks`)
      .set(writeHeaders)
      .send({ channel: 'sms', durationDays: 30, reference: 'Asked' });
    expect(missingMethod.status).toBe(422);
    expect(missingMethod.body.code).toBe('validation_error');
  });

  it('sends nothing at all for a mute create', async () => {
    const memberNo = 'M-NAR-PAIR-4';
    await createMember(memberNo, 'Yaa', '1994-01-09');

    const before = { emails: senders.emails.length, messages: senders.messages.length };
    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        authorisedVia: 'phone',
        reference: 'Asked',
      });
    expect(response.status).toBe(201);

    expect(senders.emails.length - before.emails).toBe(0);
    expect(senders.messages.length - before.messages).toBe(0);
    const [count] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_messages where member_id = $1`,
      [await memberId(memberNo)],
    );
    expect(count!.n).toBe(0);
  });
});

describe('the narrowing (N-10, FR-27, AC-107)', () => {
  it('stores the kinds beside a selected event and reads them back', async () => {
    const memberNo = 'M-NAR-KIND-1';
    await createMember(memberNo, 'Ama', '1993-03-03');

    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        kinds: ['reminder'],
        authorisedVia: 'in_person',
        reference: 'Only the reminders',
      });
    expect(response.status).toBe(201);
    expect(response.body.kinds).toEqual(['reminder']);

    const list = await request(app).get('/v1/notification-preferences').set(readHeaders);
    expect(list.status).toBe(200);
    const row = (list.body.items as Array<Record<string, unknown>>).find(
      (item) => item.memberNo === memberNo,
    );
    expect(row).toMatchObject({ kinds: ['reminder'] });
  });

  it('refuses kinds on a period mute with invalid_mute_narrowing', async () => {
    const memberNo = 'M-NAR-KIND-2';
    await createMember(memberNo, 'Esi', '1995-05-05');

    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'period',
        scopeId: 'home-cells',
        durationDays: 30,
        kinds: ['reminder'],
        authorisedVia: 'in_person',
        reference: 'Asked',
      });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('invalid_mute_narrowing');
  });

  it('refuses an empty kinds list with invalid_kinds', async () => {
    const memberNo = 'M-NAR-KIND-3';
    await createMember(memberNo, 'Kojo', '1996-06-06');

    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        kinds: [],
        authorisedVia: 'in_person',
        reference: 'Asked',
      });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('invalid_kinds');
  });

  it('stores no narrowing when every muteable kind is given', async () => {
    const memberNo = 'M-NAR-KIND-4';
    await createMember(memberNo, 'Adwoa', '1997-07-07');

    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        kinds: [
          'announce',
          'reminder',
          'starts',
          'last',
          'occurrence_opened',
          'activity_start',
          'media_posted',
        ],
        authorisedVia: 'in_person',
        reference: 'Asked',
      });
    expect(response.status).toBe(201);
    expect(response.body.kinds).toBeNull();

    const [stored] = await harness.db.query<{ kinds: string[] | null }>(
      `select kinds from notification_mutes where id = $1`,
      [response.body.id],
    );
    expect(stored!.kinds).toBeNull();
  });

  it('replaces a narrowed mute with a whole-event one, and the other way round', async () => {
    const memberNo = 'M-NAR-KIND-5';
    await createMember(memberNo, 'Nana', '1998-08-08');
    const id = await memberId(memberNo);

    const narrowed = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        kinds: ['reminder'],
        authorisedVia: 'in_person',
        reference: 'Asked',
      });
    expect(narrowed.status).toBe(201);

    const whole = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        authorisedVia: 'in_person',
        reference: 'Asked again',
      });
    expect(whole.status).toBe(201);
    expect(whole.body.kinds).toBeNull();
    expect(whole.body.id).not.toBe(narrowed.body.id);

    const rows = await harness.db.query<{ revoked_at: string | null; kinds: string[] | null }>(
      `select revoked_at, kinds from notification_mutes
        where member_id = $1 and scope_type = 'event' and scope_id = $2
        order by created_at`,
      [id, eventId],
    );
    expect(rows).toHaveLength(2);
    expect(rows[0]!.revoked_at).not.toBeNull();
    expect(rows[0]!.kinds).toEqual(['reminder']);
    expect(rows[1]!.revoked_at).toBeNull();
    expect(rows[1]!.kinds).toBeNull();

    // And back again: the narrowed row replaces the whole-event one.
    const again = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        kinds: ['starts'],
        authorisedVia: 'in_person',
        reference: 'Only the start',
      });
    expect(again.status).toBe(201);
    expect(again.body.kinds).toEqual(['starts']);

    const [live] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_mutes
        where member_id = $1 and revoked_at is null`,
      [id],
    );
    expect(live!.n).toBe(1);
  });

  it('never carries kinds on a channel block', async () => {
    const memberNo = 'M-NAR-KIND-6';
    await createMember(memberNo, 'Kwame', '1999-09-09');

    const response = await request(app)
      .post(`/v1/members/${memberNo}/channel-blocks`)
      .set(writeHeaders)
      .send({
        channel: 'email',
        durationDays: 30,
        authorisedVia: 'in_person',
        reference: 'Asked',
      });
    expect(response.status).toBe(201);
    expect(response.body.kinds).toBeNull();
  });
});

describe('the live list carries the identity and the narrowing (N-12, FR-44)', () => {
  it('names the gender and the age in UTC years beside the narrowing', async () => {
    const memberNo = 'M-NAR-LIST-1';
    await createMember(memberNo, 'Efua', '1990-06-15');

    await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        kinds: ['announce', 'reminder'],
        authorisedVia: 'in_person',
        reference: 'Asked',
      })
      .expect(201);

    const response = await request(app).get('/v1/notification-preferences').set(readHeaders);
    expect(response.status).toBe(200);
    const row = (response.body.items as Array<Record<string, unknown>>).find(
      (item) => item.memberNo === memberNo,
    );
    expect(row).toMatchObject({ gender: 'female', kinds: ['announce', 'reminder'] });
    expect(typeof row!.age).toBe('number');
    expect(Number(row!.age)).toBeGreaterThan(30);
  });

  it('reads a member without a date of birth as a null age', async () => {
    const memberNo = 'M-NAR-LIST-2';
    const response = await request(app)
      .post('/v1/members')
      .set(writeHeaders)
      .send({
        dob: '1990-01-01',
        placeOfResidence: 'Accra',
        memberNo,
        firstName: 'No dob',
        lastName: 'Narrow',
        joinedOn: '2020-01-01',
        gender: 'male',
        contacts: [{ kind: 'phone', value: testPhone() }],
      });
    expect(response.status).toBe(201);
    // The test's subject is the legacy row without a date of birth, which the
    // create contract no longer accepts; the read's null-age rule still applies.
    await harness.db.query('update members set dob = null where member_no = $1', [memberNo]);

    await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        authorisedVia: 'in_person',
        reference: 'Asked',
      })
      .expect(201);

    const list = await request(app).get('/v1/notification-preferences').set(readHeaders);
    const row = (list.body.items as Array<Record<string, unknown>>).find(
      (item) => item.memberNo === memberNo,
    );
    expect(row).toMatchObject({ gender: 'male', age: null });
  });
});

describe('the engine skips only the narrowed kinds (N-10, FR-27)', () => {
  const engineSenders: NotificationSenders = {
    email: new FakeNotificationSender('email'),
    sms: new FakeNotificationSender('sms'),
    whatsapp: new FakeNotificationSender('whatsapp'),
  };

  /** Every delivery of the instance for one member, delivered so the reason is recorded. */
  async function deliverAndRead(instanceId: string, member: string): Promise<Array<string | null>> {
    const rows = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries where instance_id = $1 and member_id = $2`,
      [instanceId, member],
    );
    for (const row of rows) {
      await deliverNotification(harness.db, engineSenders, row.id);
    }
    const reasons = await harness.db.query<{ skip_reason: string | null }>(
      `select skip_reason from notification_deliveries
        where instance_id = $1 and member_id = $2`,
      [instanceId, member],
    );
    return reasons.map((row) => row.skip_reason);
  }

  it('skips the reminder and keeps the announcement', async () => {
    const memberNo = 'M-NAR-ENGINE-1';
    await createMember(memberNo, 'Grace', '1991-04-04');
    const id = await memberId(memberNo);

    // A plan with a reminder and an announcement, both carrying an SMS body.
    const plan = await seedPlanInForce(harness.db, app, eventId, {
      name: 'Narrowing engine template',
      schedule: [
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: -1440 },
      ],
    });

    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source, kinds)
       values ($1, 'event', $2, 'The Convention', 30, now() + interval '30 days',
               'test', 'admin', array['reminder'])`,
      [id, eventId],
    );

    const [reminderInstance] = plan.instances.filter((row) => row.kind === 'reminder');
    const [announceInstance] = plan.instances.filter((row) => row.kind === 'announce');
    expect(reminderInstance).toBeTruthy();
    expect(announceInstance).toBeTruthy();

    await fanOutInstance(
      harness.db,
      announceInstance!.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    await fanOutInstance(
      harness.db,
      reminderInstance!.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );

    // The reminder is muted as `event_muted` on every channel.
    expect(await deliverAndRead(reminderInstance!.id, id)).toEqual([
      'event_muted',
      'event_muted',
      'event_muted',
    ]);
    // The announcement is not: the narrowing covers the reminder only.
    expect(await deliverAndRead(announceInstance!.id, id)).not.toContain('event_muted');
  });
});

describe('the narrowed mute lifts like any other (N-11, FR-50)', () => {
  it('revokes the narrowed row and records the pair', async () => {
    const memberNo = 'M-NAR-LIFT-1';
    await createMember(memberNo, 'Grace', '1991-04-04');

    const created = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({
        scopeType: 'event',
        scopeId: eventId,
        durationDays: 30,
        kinds: ['reminder'],
        authorisedVia: 'in_person',
        reference: 'Asked',
      })
      .expect(201);

    const lifted = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes/${created.body.id}/revoke`)
      .set(writeHeaders)
      .send({ authorisedVia: 'in_person', reference: 'They changed their mind' });
    expect(lifted.status).toBe(200);
    expect(lifted.body).toMatchObject({ id: created.body.id, revokedBy: 'test-admin' });

    const [row] = await harness.db.query<{ revoked_at: string | null; kinds: string[] | null }>(
      `select revoked_at, kinds from notification_mutes where id = $1`,
      [created.body.id],
    );
    expect(row!.revoked_at).not.toBeNull();
    expect(row!.kinds).toEqual(['reminder']);
  });
});
