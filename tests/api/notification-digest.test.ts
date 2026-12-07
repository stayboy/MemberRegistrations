import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, capturingSenders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { fanOutInstance } from '../../src/repos/notification-deliveries.js';
import { DeliveryUnavailableError } from '../../src/errors/domain-errors.js';
import type { EmailSender } from '../../src/messaging/senders.js';

/**
 * The on-demand failure digest (N-13, FR-33; AC-51): the same composition the
 * daily job uses, one send per call, the actor recorded, the recipient masked,
 * and `409 digest_unconfigured` when no address is set. The claim commits
 * before the send, so a send that fails leaves the stamp moved and nothing
 * re-sends silently.
 */
let harness: TestApp;
let app: TestApp['app'];
let captured: ReturnType<typeof capturingSenders>;
let eventId: string;
let instanceId: string;
let failureCount: number;

const RECIPIENT = 'officer@example.org';

/** The next email port call fails with this error once, then behaves. */
let emailFailure: DeliveryUnavailableError | null = null;

const flakyEmail: EmailSender = {
  async send(to: string, subject: string, body: string): Promise<void> {
    if (emailFailure) {
      const failure = emailFailure;
      emailFailure = null;
      throw failure;
    }
    await captured.senders.email!.send(to, subject, body);
  },
};

async function configureRecipient(value: string | null) {
  // The defaults write lands through the normal route in production; a test
  // stamps the single row directly, on both the insert and the update path.
  await harness.db.query(
    `insert into notification_defaults
       (id, slots, church_name, email_signature, failure_digest_to, updated_by)
     values ('church', '{}'::jsonb, 'The Church', '', $1, 'test')
     on conflict (id) do update set failure_digest_to = $1`,
    [value],
  );
}

beforeAll(async () => {
  captured = capturingSenders();
  harness = await createTestApp({ senders: { ...captured.senders, email: flakyEmail } });
  app = harness.app;

  const seeded = await seedEvent(harness.db, {
    name: 'Digest Source',
    startDate: '2026-12-06',
    endDate: '2026-12-06',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-06' }],
  });
  eventId = seeded.eventId;

  const member = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      memberNo: 'M-DIGEST-1',
      firstName: 'Ada',
      lastName: 'Digest',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(member.status).toBe(201);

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

  // Two dead-lettered failures and one rejected destination: the digest lists
  // the failed rows only.
  const rows = await harness.db.query<{ id: string; channel: string }>(
    `select d.id, d.channel from notification_deliveries d
      where d.instance_id = $1 order by d.channel`,
    [instanceId],
  );
  await harness.db.query(
    `update notification_deliveries
        set status = 'failed', last_error_code = 'transport_unavailable', attempts = 2
      where id = $1`,
    [rows[0]!.id],
  );
  await harness.db.query(
    `update notification_deliveries
        set status = 'failed', last_error_code = 'provider_rejected', attempts = 1
      where id = $1`,
    [rows[1]!.id],
  );
  failureCount = 2;
});

afterAll(async () => {
  await harness.close();
});

it('nothing is configured, so nothing is sent (409 digest_unconfigured)', async () => {
  const response = await request(app).post('/v1/notification-digest').set(writeHeaders).send({});
  expect(response.status).toBe(409);
  expect(response.body.code).toBe('digest_unconfigured');
  expect(captured.emails).toHaveLength(0);
});

describe('with a configured recipient and failures', () => {
  beforeAll(async () => {
    await configureRecipient(RECIPIENT);
  });

  it('sends the once-daily digest on demand, audited, with the count', async () => {
    const response = await request(app).post('/v1/notification-digest').set(writeHeaders).send({});
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    // The recipient is masked like any destination (FR-35).
    expect(response.body.recipient).toBe('o***@example.org');
    expect(response.body.failureCount).toBe(failureCount);
    expect(typeof response.body.sentAt).toBe('string');

    // One email to the configured address, not to any member (FR-35 masks).
    expect(captured.emails).toHaveLength(1);
    expect(captured.emails[0]!.to).toBe(RECIPIENT);
    expect(captured.emails[0]!.subject).toContain('digest');
    expect(captured.emails[0]!.body).toContain('Digest Source');

    // The stamp moves, so the scheduled job would say "already sent".
    const [stamp] = await harness.db.query<{ last_digest_at: string | null }>(
      `select last_digest_at::text as last_digest_at from notification_defaults where id = 'church'`,
    );
    expect(stamp!.last_digest_at).not.toBeNull();

    // The audit names the actor (FR-33).
    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, actor, to_value from notification_preference_events
        where field = 'digest_send' order by at desc limit 1`,
    );
    expect(audit).toMatchObject({ field: 'digest_send', actor: 'test-admin' });
    expect(audit!.to_value).toBe(String(failureCount));
  });

  it('a second call sends nothing new: the previous digest is the watermark', async () => {
    const response = await request(app).post('/v1/notification-digest').set(writeHeaders).send({});
    expect(response.status).toBe(200);
    expect(response.body.failureCount).toBe(0);
    // A quiet window is silent rather than an empty email (N-13).
    expect(captured.emails).toHaveLength(1);
  });

  it('a fresh failure after the stamp is listed by the next send', async () => {
    // The pending WhatsApp delivery fails now; the test moves its created_at
    // forward, because the digest window is judged by the row's created_at
    // (the row records no failure instant - recorded as a gap in the round).
    const [row] = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries
        where instance_id = $1 and status = 'pending' limit 1`,
      [instanceId],
    );
    await harness.db.query(
      `update notification_deliveries
          set status = 'failed', last_error_code = 'transport_unavailable',
              attempts = 3, created_at = now()
        where id = $1`,
      [row!.id],
    );
    const response = await request(app).post('/v1/notification-digest').set(writeHeaders).send({});
    expect(response.status).toBe(200);
    expect(response.body.failureCount).toBe(1);
    expect(captured.emails).toHaveLength(2);
  });

  it('a send that fails does not resend: the claim outlives the failed send', async () => {
    // A fresh failure after the stamp again (the same created_at trick as
    // above), then the mail port fails once. The provider call is outside the
    // claim transaction: the send may fail, but the claim cannot roll back
    // around it, so the next call lists nothing new and sends nothing twice.
    const [freshFailure] = await harness.db.query<{ id: string }>(
      `select id from notification_deliveries where instance_id = $1 order by id limit 1`,
      [instanceId],
    );
    await harness.db.query(`update notification_deliveries set created_at = now() where id = $1`, [
      freshFailure!.id,
    ]);
    const [auditBefore] = await harness.db.query<{ n: string | number }>(
      `select count(*)::text as n from notification_preference_events where field = 'digest_send'`,
    );
    const [stampBefore] = await harness.db.query<{ last_digest_at: string | null }>(
      `select last_digest_at::text as last_digest_at from notification_defaults where id = 'church'`,
    );

    emailFailure = new DeliveryUnavailableError('the provider is down for this one send');
    const failed = await request(app).post('/v1/notification-digest').set(writeHeaders).send({});
    expect(failed.status).toBe(503);
    expect(failed.body.code).toBe('delivery_unavailable');
    expect(captured.emails).toHaveLength(2);

    // The claim moved the stamp even though the send failed, and no audit row
    // was written for a send that did not happen.
    const [stampAfter] = await harness.db.query<{ last_digest_at: string | null }>(
      `select last_digest_at::text as last_digest_at from notification_defaults where id = 'church'`,
    );
    expect(stampAfter!.last_digest_at).not.toBeNull();
    expect(new Date(stampAfter!.last_digest_at!).getTime()).toBeGreaterThanOrEqual(
      new Date(stampBefore!.last_digest_at!).getTime(),
    );
    expect(stampAfter!.last_digest_at).not.toBe(stampBefore!.last_digest_at);
    const [auditAfter] = await harness.db.query<{ n: string | number }>(
      `select count(*)::text as n from notification_preference_events where field = 'digest_send'`,
    );
    expect(Number(auditAfter!.n)).toBe(Number(auditBefore!.n));

    // The next call finds the stamp moved: zero failures, no second email.
    const quiet = await request(app).post('/v1/notification-digest').set(writeHeaders).send({});
    expect(quiet.status).toBe(200);
    expect(quiet.body.failureCount).toBe(0);
    expect(captured.emails).toHaveLength(2);
  });
});
