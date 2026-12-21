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
import { testPhone } from '../helpers/member-fixtures.js';

/**
 * The five member notification writes (N-10; AC-48, AC-54): the two read marks
 * and the cadence, mute and block writes. Assertions are external: the status,
 * the response body, the persisted row, the audit row, the block's system
 * message and its one captured send, and every advertised refusal.
 */
let harness: TestApp;
let app: TestApp['app'];
let senders: CapturingSenders;
let memberNo: string;
let memberId: string;
let memberEmail: string;
let readMemberNo: string;
let readMemberId: string;
let eventId: string;

async function createMember(memberNo: string, firstName: string, email?: string): Promise<string> {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Writer',
      joinedOn: '2020-01-01',
      contacts: email ? [{ kind: 'email', value: email }] : [{ kind: 'phone', value: testPhone() }],
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function seedPendingMessage(memberId: string, title: string): Promise<string> {
  const [row] = await harness.db.query<{ id: string }>(
    `insert into notification_messages (member_id, kind, title, body_text)
     values ($1, 'system', $2, $3)
     returning id`,
    [memberId, title, `${title} body`],
  );
  return row!.id;
}

beforeAll(async () => {
  senders = capturingSenders();
  harness = await createTestApp({ senders: senders.senders });
  app = harness.app;

  memberNo = 'M-ROUTE-WRITE-1';
  memberEmail = 'route-write-1@example.test';
  memberId = await createMember(memberNo, 'Ada', memberEmail);
  readMemberNo = 'M-ROUTE-WRITE-2';
  readMemberId = await createMember(readMemberNo, 'Bisi');

  const seeded = await seedEvent(harness.db, {
    name: 'The Convention',
    startDate: '2026-12-06',
    endDate: '2026-12-06',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-06' }],
  });
  eventId = seeded.eventId;
});

afterAll(async () => {
  await harness.close();
});

describe('PUT /v1/members/{memberNo}/notification-settings', () => {
  it('sets the cadence, audits it and answers no-store', async () => {
    const response = await request(app)
      .put(`/v1/members/${memberNo}/notification-settings`)
      .set(writeHeaders)
      .send({ cadence: 'essential' });

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      memberNo,
      displayName: 'Ada Writer',
      cadence: 'essential',
      updatedAt: expect.any(String),
    });

    const [row] = await harness.db.query<Record<string, string>>(
      `select cadence, updated_source, updated_by
         from member_notification_settings where member_id = $1`,
      [memberId],
    );
    expect(row).toEqual({
      cadence: 'essential',
      updated_source: 'admin',
      updated_by: 'test-admin',
    });

    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, from_value, to_value, source, actor
         from notification_preference_events
        where member_id = $1 and field = 'cadence'`,
      [memberId],
    );
    expect(audit).toEqual({
      field: 'cadence',
      from_value: 'all',
      to_value: 'essential',
      source: 'admin',
      actor: 'test-admin',
    });
  });

  it('refuses a cadence outside the closed set with invalid_cadence', async () => {
    const response = await request(app)
      .put(`/v1/members/${memberNo}/notification-settings`)
      .set(writeHeaders)
      .send({ cadence: 'sometimes' });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('invalid_cadence');
  });

  it('leaves a wrong-typed cadence to the generic validation_error', async () => {
    const response = await request(app)
      .put(`/v1/members/${memberNo}/notification-settings`)
      .set(writeHeaders)
      .send({ cadence: 123 });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('validation_error');
  });
});

describe('POST /v1/members/{memberNo}/notification-mutes', () => {
  it('creates a 90-day event mute with the snapshotted name, audits it and answers no-store', async () => {
    const response = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({ scopeType: 'event', scopeId: eventId, durationDays: 90 });

    expect(response.status).toBe(201);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      id: expect.any(String),
      kind: 'event_mute',
      memberNo,
      displayName: 'Ada Writer',
      scopeId: eventId,
      scope: 'The Convention',
      channel: null,
      expiresAt: expect.any(String),
      source: 'admin',
    });

    const [row] = await harness.db.query<Record<string, string | number>>(
      `select scope_type, scope_id, scope_name, duration_days, source, created_by,
              extract(epoch from (expires_at - created_at))::int as span_seconds
         from notification_mutes where id = $1`,
      [response.body.id],
    );
    expect(row).toMatchObject({
      scope_type: 'event',
      scope_id: eventId,
      scope_name: 'The Convention',
      duration_days: 90,
      source: 'admin',
      created_by: 'test-admin',
      span_seconds: 90 * 86_400,
    });

    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, from_value, to_value, source, actor
         from notification_preference_events
        where member_id = $1 and field = 'mute_create'`,
      [memberId],
    );
    expect(audit).toEqual({
      field: 'mute_create',
      from_value: null,
      to_value: `event:${eventId}`,
      source: 'admin',
      actor: 'test-admin',
    });
  });

  it('refuses each named field with its own code, and two bad fields generically', async () => {
    const cases: Array<{ body: object; code: string }> = [
      {
        body: { scopeType: 'series', scopeId: eventId, durationDays: 30 },
        code: 'invalid_scope_type',
      },
      {
        body: { scopeType: 'event', scopeId: eventId, durationDays: 45 },
        code: 'invalid_duration',
      },
      {
        body: {
          scopeType: 'event',
          scopeId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
          durationDays: 30,
        },
        code: 'event_not_found',
      },
      {
        body: { scopeType: 'period', scopeId: 'not-a-period', durationDays: 30 },
        code: 'period_not_found',
      },
      // A wrong type is not a bad value in a closed set: it stays generic.
      { body: { scopeType: 123, scopeId: eventId, durationDays: 30 }, code: 'validation_error' },
    ];
    for (const entry of cases) {
      const response = await request(app)
        .post(`/v1/members/${memberNo}/notification-mutes`)
        .set(writeHeaders)
        .send(entry.body);
      expect(response.status, entry.code).toBe(422);
      expect(response.body.code, entry.code).toBe(entry.code);
    }

    // Two bad fields do not earn a named code: the plan keeps the generic one.
    const two = await request(app)
      .post(`/v1/members/${memberNo}/notification-mutes`)
      .set(writeHeaders)
      .send({ scopeType: 'series', scopeId: eventId, durationDays: 45 });
    expect(two.status).toBe(422);
    expect(two.body.code).toBe('validation_error');
  });
});

describe('POST /v1/members/{memberNo}/channel-blocks', () => {
  it('creates the block, the system message and the one email, audits it and answers no-store', async () => {
    const before = senders.emails.length;
    const response = await request(app)
      .post(`/v1/members/${memberNo}/channel-blocks`)
      .set(writeHeaders)
      .send({ channel: 'sms', durationDays: 30, reason: '  Asked by phone  ' });

    expect(response.status).toBe(201);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      id: expect.any(String),
      kind: 'channel_block',
      memberNo,
      displayName: 'Ada Writer',
      scopeId: null,
      scope: null,
      channel: 'sms',
      expiresAt: expect.any(String),
      source: 'admin',
    });

    const [row] = await harness.db.query<Record<string, string | number | null>>(
      `select channel, reason, duration_days, source, created_by,
              extract(epoch from (expires_at - created_at))::int as span_seconds
         from member_channel_blocks where id = $1`,
      [response.body.id],
    );
    expect(row).toEqual({
      channel: 'sms',
      reason: 'Asked by phone',
      duration_days: 30,
      source: 'admin',
      created_by: 'test-admin',
      span_seconds: 30 * 86_400,
    });

    const messages = await harness.db.query<Record<string, unknown>>(
      `select kind, title, body_text, instance_id, event_id
         from notification_messages where member_id = $1`,
      [memberId],
    );
    expect(messages).toHaveLength(1);
    expect(messages[0]).toMatchObject({
      kind: 'system',
      title: 'SMS blocked',
      instance_id: null,
      event_id: null,
    });
    expect(messages[0]!.body_text).toMatch(
      /^Your SMS notifications are blocked until \d{1,2} [A-Z][a-z]{2} \d{4}\. Reason: Asked by phone\. Inbox messages still arrive\.$/,
    );

    // Exactly one send, on email (the first unblocked channel), carrying the same sentence.
    expect(senders.emails.length - before).toBe(1);
    expect(senders.emails.at(-1)).toEqual({
      to: memberEmail,
      subject: 'SMS blocked',
      body: messages[0]!.body_text,
    });

    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, from_value, to_value, source, actor
         from notification_preference_events
        where member_id = $1 and field = 'block_create'`,
      [memberId],
    );
    expect(audit).toEqual({
      field: 'block_create',
      from_value: null,
      to_value: 'sms',
      source: 'admin',
      actor: 'test-admin',
    });
  });

  it('refuses each named field with its own code', async () => {
    const cases: Array<{ body: object; code: string }> = [
      { body: { channel: 'ussd', durationDays: 30 }, code: 'invalid_channel' },
      { body: { channel: 'sms', durationDays: 45 }, code: 'invalid_duration' },
      {
        body: { channel: 'sms', durationDays: 30, reason: 'x'.repeat(201) },
        code: 'reason_too_long',
      },
      // A wrong type is not a bad value in a closed set: it stays generic.
      { body: { channel: 'sms', durationDays: 30, reason: null }, code: 'validation_error' },
    ];
    for (const entry of cases) {
      const response = await request(app)
        .post(`/v1/members/${memberNo}/channel-blocks`)
        .set(writeHeaders)
        .send(entry.body);
      expect(response.status, entry.code).toBe(422);
      expect(response.body.code, entry.code).toBe(entry.code);
    }
  });
});

describe('the two read marks', () => {
  beforeAll(async () => {
    await seedPendingMessage(readMemberId, 'First notice');
    await seedPendingMessage(readMemberId, 'Second notice');
    await seedPendingMessage(readMemberId, 'Third notice');
  });

  it('marks one message read idempotently, without an audit row', async () => {
    const [pending] = await harness.db.query<{ id: string }>(
      `select id from notification_messages
        where member_id = $1 and read_at is null
        order by created_at, id limit 1`,
      [readMemberId],
    );

    const first = await request(app)
      .post(`/v1/members/${readMemberNo}/notifications/${pending!.id}/read`)
      .set(readHeaders);
    expect(first.status).toBe(200);
    expect(first.headers['cache-control']).toBe('no-store');
    expect(first.body).toMatchObject({ id: pending!.id, readAt: expect.any(String) });

    const again = await request(app)
      .post(`/v1/members/${readMemberNo}/notifications/${pending!.id}/read`)
      .set(readHeaders);
    expect(again.status).toBe(200);
    expect(again.body.readAt).toBe(first.body.readAt);

    const [stored] = await harness.db.query<{ read_at: Date | string | null }>(
      `select read_at from notification_messages where id = $1`,
      [pending!.id],
    );
    expect(stored!.read_at).not.toBeNull();

    const [audit] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_preference_events where member_id = $1`,
      [readMemberId],
    );
    expect(audit!.n).toBe(0);
  });

  it('marks every remaining pending message read, then zero', async () => {
    const first = await request(app)
      .post(`/v1/members/${readMemberNo}/notifications/read-all`)
      .set(readHeaders);
    expect(first.status).toBe(200);
    expect(first.headers['cache-control']).toBe('no-store');
    expect(first.body).toEqual({ marked: 2 });

    const again = await request(app)
      .post(`/v1/members/${readMemberNo}/notifications/read-all`)
      .set(readHeaders);
    expect(again.status).toBe(200);
    expect(again.body).toEqual({ marked: 0 });

    const [pending] = await harness.db.query<{ n: number }>(
      `select count(*)::int as n from notification_messages
        where member_id = $1 and read_at is null`,
      [readMemberId],
    );
    expect(pending!.n).toBe(0);
  });

  it('404s an unknown message of a known member', async () => {
    const response = await request(app)
      .post(`/v1/members/${readMemberNo}/notifications/1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d/read`)
      .set(readHeaders);
    expect(response.status).toBe(404);
  });
});

describe('the unknown member', () => {
  it('404s every write and both read marks', async () => {
    const unknown = 'M-ROUTE-NOBODY';
    const writes = [
      request(app)
        .put(`/v1/members/${unknown}/notification-settings`)
        .set(writeHeaders)
        .send({ cadence: 'all' }),
      request(app)
        .post(`/v1/members/${unknown}/notification-mutes`)
        .set(writeHeaders)
        .send({ scopeType: 'event', scopeId: eventId, durationDays: 30 }),
      request(app)
        .post(`/v1/members/${unknown}/channel-blocks`)
        .set(writeHeaders)
        .send({ channel: 'sms', durationDays: 30 }),
      request(app).post(`/v1/members/${unknown}/notifications/read-all`).set(readHeaders),
      request(app)
        .post(`/v1/members/${unknown}/notifications/1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d/read`)
        .set(readHeaders),
    ];
    for (const response of await Promise.all(writes)) {
      expect(response.status).toBe(404);
    }
  });
});
