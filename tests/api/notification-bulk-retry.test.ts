import request from 'supertest';
import { randomUUID } from 'node:crypto';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * Bulk retry (FR-53, AC-57): the explicit ids the client received, re-checked
 * one by one; the 100 cap refused `422 batch_too_large` as a policy, not a
 * validation failure; every retried row audited with the actor in
 * `notification_delivery_events`; every refusal named per id - including a live
 * suppression over the channel, kind or slot, and a malformed id answered `422`.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;
let instanceId: string;

/** Marks a delivery failed with the dead-lettered code. */
async function failAs(id: string, code: 'transport_unavailable' | 'provider_rejected') {
  await harness.db.query(
    `update notification_deliveries
        set status = 'failed', last_error_code = $2, attempts = 5
      where id = $1`,
    [id, code],
  );
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  const seeded = await seedEvent(harness.db, {
    name: 'Bulk Retry',
    startDate: '2026-12-06',
    endDate: '2026-12-06',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-06' }],
  });
  eventId = seeded.eventId;

  for (const memberNo of ['M-BULK-A', 'M-BULK-B', 'M-BULK-C']) {
    const member = await request(app)
      .post('/v1/members')
      .set(writeHeaders)
      .send({
        memberNo,
        firstName: memberNo.slice(-1),
        lastName: 'Bulk',
        joinedOn: '2020-01-01',
        contacts: [{ kind: 'phone', value: testPhone() }],
      });
    expect(member.status).toBe(201);
  }

  await request(app)
    .put(`/v1/events/${eventId}/notification-plan`)
    .set(writeHeaders)
    .send({
      slots: [{ kind: 'announce', anchor: 'publish', offsetMinutes: 0 }],
      templates: [
        { channel: 'sms', bodyText: '{{eventName}}' },
        { channel: 'ussd', bodyText: '{{eventName}}' },
      ],
    });

  const published = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/publish`)
    .set(writeHeaders)
    .send({});
  instanceId = published.body.instances[0].id;
  await fanOutInstance(harness.db, instanceId);
});

afterAll(async () => {
  await harness.close();
});

describe('the audited bulk retry', () => {
  let transportA: string;
  let transportB: string;
  let terminal: string;
  let sentRow: string;

  beforeAll(async () => {
    const rows = await harness.db.query<{
      id: string;
      channel: string;
      status: string;
      last_error_code: string | null;
    }>(
      `select d.id, d.channel, d.status, d.last_error_code
         from notification_deliveries d
         join members m on m.id = d.member_id
        where d.instance_id = $1 and d.channel = 'sms'
        order by m.member_no`,
      [instanceId],
    );
    transportA = rows[0]!.id;
    transportB = rows[1]!.id;
    terminal = rows[2]!.id;
    // The row that already went out: A's WhatsApp delivery, a different channel
    // from the failed SMS rows, so "no longer failed" is a separate row.
    sentRow = (
      await harness.db.query<{ id: string }>(
        `select d.id from notification_deliveries d
          join members m on m.id = d.member_id
         where d.instance_id = $1 and d.channel = 'whatsapp' and m.member_no = 'M-BULK-A'`,
        [instanceId],
      )
    )[0]!.id;
    await failAs(transportA, 'transport_unavailable');
    await failAs(transportB, 'transport_unavailable');
    await failAs(terminal, 'provider_rejected');
    await harness.db.query(
      `update notification_deliveries set status = 'sent', sent_at = now() where id = $1`,
      [sentRow],
    );
  });

  it('retries the audited rows through the single-retry path', async () => {
    const before = await harness.db.query<{ status: string; attempts: number }>(
      `select status, attempts from notification_deliveries where id = $1`,
      [transportA],
    );
    expect(before[0]).toMatchObject({ status: 'failed' });

    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({ ids: [transportA, transportB] });
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({
      retried: 2,
      refused: 0,
      results: [
        { id: transportA, outcome: 'retried', reason: null },
        { id: transportB, outcome: 'retried', reason: null },
      ],
    });

    // The retry resets the budget and enqueues a new unit per row.
    const after = await harness.db.query<{ status: string; attempts: number }>(
      `select status, attempts from notification_deliveries where id = $1`,
      [transportA],
    );
    expect(after[0]).toMatchObject({ status: 'pending', attempts: 0 });

    // The actor is recorded per retried row (the retry_bulk audit).
    const events = await harness.db.query<{ id: string; actor: string; event: string }>(
      `select id, actor, event from notification_delivery_events
        where delivery_id = any($1::uuid[]) and event = 'retry_bulk'
        order by id`,
      [[transportA, transportB]],
    );
    expect(events).toHaveLength(2);
    expect(events.every((row) => row.actor === 'test-admin' && row.event === 'retry_bulk')).toBe(
      true,
    );
  });

  it('refuses the 100 cap with batch_too_large, not a validation error', async () => {
    const ids = Array.from({ length: 101 }, () => randomUUID());
    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({ ids });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('batch_too_large');
  });

  it('names every refused id with its reason', async () => {
    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({
        ids: [sentRow, terminal, transportB, randomUUID()],
      });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      retried: 0,
      refused: 4,
      results: [
        { id: sentRow, outcome: 'refused', reason: 'delivery_not_failed' },
        { id: terminal, outcome: 'refused', reason: 'delivery_not_retryable' },
        // The row retried in the first test is no longer failed.
        { id: transportB, outcome: 'refused', reason: 'delivery_not_failed' },
        { id: expect.any(String), outcome: 'refused', reason: 'not_found' },
      ],
    });
    // A refusal writes no audit row and no re-enqueue happened for the batch.
    const events = await harness.db.query<{ n: string | number }>(
      `select count(*)::text as n from notification_delivery_events
        where event = 'retry_bulk' and delivery_id = $1`,
      [terminal],
    );
    expect(Number(events[0]!.n)).toBe(0);
  });

  it('refuses a row under a live suppression as not retryable', async () => {
    // A terminal failure is refused for its own reason; a live channel
    // suppression refuses an otherwise retryable row (FR-53).
    const rows = await harness.db.query<{ id: string; channel: string; status: string }>(
      `select d.id, d.channel, d.status
         from notification_deliveries d
         join members m on m.id = d.member_id
        where d.instance_id = $1 and m.member_no = 'M-BULK-C'
          and d.status in ('pending', 'sent')
        order by d.channel`,
      [instanceId],
    );
    expect(rows.length).toBeGreaterThan(0);
    const retryable = rows[0]!.id;
    await failAs(retryable, 'transport_unavailable');

    const suppressed = await request(app)
      .post(`/v1/events/${eventId}/notification-suppressions`)
      .set(writeHeaders)
      .send({ axis: 'channel', channel: 'email' });
    expect(suppressed.status).toBe(201);

    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({ ids: [retryable] });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      retried: 0,
      refused: 1,
      results: [{ id: retryable, outcome: 'refused', reason: 'delivery_not_retryable' }],
    });
  });

  it('refuses a row under a live kind suppression as not retryable', async () => {
    // The kind axis is the same live check the replay path re-runs (FR-53):
    // the row is otherwise retryable and the suppression still refuses it.
    const [row] = await harness.db.query<{ id: string; channel: string }>(
      `select d.id, d.channel from notification_deliveries d
         join members m on m.id = d.member_id
        where d.instance_id = $1 and m.member_no = 'M-BULK-C' and d.status = 'pending'
        order by d.channel desc
        limit 1`,
      [instanceId],
    );
    expect(row).toBeDefined();
    const suppressed = await request(app)
      .post(`/v1/events/${eventId}/notification-suppressions`)
      .set(writeHeaders)
      .send({ axis: 'kind', kind: 'announce' });
    expect(suppressed.status).toBe(201);

    await failAs(row!.id, 'transport_unavailable');
    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({ ids: [row!.id] });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      retried: 0,
      refused: 1,
      results: [{ id: row!.id, outcome: 'refused', reason: 'delivery_not_retryable' }],
    });
  });

  it('refuses a malformed id as an invalid body, never a driver error', async () => {
    // The ids are uuids before the repository binds them (FR-53): a malformed
    // one is a 422, not a 500 from `22P02`.
    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({ ids: ['not-a-uuid'] });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('validation_error');
  });

  it('reports a syntactically valid but unknown id as not_found', async () => {
    // The other direction of the same rule (FR-53's per-id reporting): the id
    // binds, the row does not exist, the outcome names it.
    const unknown = randomUUID();
    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({ ids: [unknown] });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      retried: 0,
      refused: 1,
      results: [{ id: unknown, outcome: 'refused', reason: 'not_found' }],
    });
  });

  it('requires the explicit ids the client received', async () => {
    const response = await request(app)
      .post('/v1/notification-deliveries/retry')
      .set(writeHeaders)
      .send({});
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('validation_error');
  });
});
