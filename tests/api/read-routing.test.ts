import { createHmac } from 'node:crypto';
import pino from 'pino';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { NullMailer } from '../../src/authn/mailer.js';
import { createApp } from '../../src/create-app.js';
import { createFallbackReadDb } from '../../src/db/read.js';
import type { ReadDb } from '../../src/db/sql.js';
import { createTestApp, readHeaders, TOKEN, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';

interface ReadCall {
  text: string;
  params?: readonly unknown[];
}

let harness: TestApp;
let readCalls: ReadCall[] = [];
let nonceSeq = 0;

function signed(app: TestApp['app'], body: Record<string, unknown>, ip: string): request.Test {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  nonceSeq += 1;
  const nonce = `read-routing-nonce-${String(nonceSeq).padStart(8, '0')}`;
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

beforeAll(async () => {
  harness = await createTestApp({
    ussd: {
      enabled: true,
      gatewaySecret: USSD_SECRET,
      phonePepper: USSD_PHONE_PEPPER,
    },
    readDb: (db): ReadDb => ({
      async query(text, params) {
        readCalls.push({ text, params });
        return db.query(text, params);
      },
    }),
  });
});

beforeEach(() => {
  readCalls = [];
});

afterAll(async () => {
  await harness.close();
});

describe('ReadDb routing with a spy read handle', () => {
  it('routes an allowlisted portal GET read to ReadDb', async () => {
    const response = await request(harness.app).get('/v1/offerings').set(readHeaders);
    expect(response.status).toBe(200);
    expect(readCalls.length).toBeGreaterThan(0);
    expect(readCalls.some((call) => /from offerings o/i.test(call.text))).toBe(true);
  });

  it('keeps /health on the write database', async () => {
    const response = await request(harness.app).get('/health');
    expect(response.status).toBe(200);
    expect(readCalls).toHaveLength(0);
  });

  it('never routes auth (magic-link request) paths to ReadDb', async () => {
    const response = await request(harness.app)
      .post('/auth/magic-link')
      .send({ email: 'routing-check@church.org' });
    expect(response.status).toBe(202);
    expect(readCalls).toHaveLength(0);
  });

  it('keeps USSD identity, rate limits and session rows on write, then routes the domain read', async () => {
    const phone = '0898 555 0001';
    const opening = await signed(harness.app, { phone, input: '', seq: 1 }, '10.9.0.1');
    expect(opening.status).toBe(200);
    expect(opening.body.state).toBe('main');
    // No member is identified for this phone, so the opening frame is only the
    // write-side nonce/rate-limit/identity/session path.
    expect(readCalls).toHaveLength(0);

    // Anonymous main menu order is register(1), offerings(2), activities(3), attendance(4).
    const offerings = await signed(
      harness.app,
      { phone, sessionId: opening.body.sessionId, input: '2', seq: 2 },
      '10.9.0.1',
    );
    expect(offerings.status).toBe(200);
    expect(readCalls.some((call) => /from events e/i.test(call.text))).toBe(true);
    for (const call of readCalls) {
      expect(call.text).not.toMatch(/ussd_sessions|ussd_nonces|auth_rate_limits|magic_link/i);
    }
  });

  it('never routes a write request or its response to ReadDb', async () => {
    const response = await request(harness.app).post('/v1/offerings').set(writeHeaders).send({
      name: 'Read routing offering',
      purpose: 'Routing test purpose',
      kind: 'freewill',
      currency: 'GHS',
      availableUntil: '2999-12-31',
    });
    expect(response.status).toBe(201);
    expect(readCalls).toHaveLength(0);
  });

  it('keeps contribution idempotency lookup, replay and commit on write', async () => {
    // Setup writes also stay on write; clear before exercising the seam.
    const offering = await request(harness.app).post('/v1/offerings').set(writeHeaders).send({
      name: 'Idempotency offering',
      purpose: 'Idempotency routing purpose',
      kind: 'freewill',
      currency: 'GHS',
      availableUntil: '2999-12-31',
    });
    expect(offering.status).toBe(201);

    const sessionDate = '2999-01-01';
    const seeded = await seedEvent(harness.db, {
      eventNo: 'READ-ROUTE-1',
      name: 'Read routing event',
      startDate: sessionDate,
      endDate: sessionDate,
      startTime: '09:00',
      sessions: [{ date: sessionDate, startTime: '09:00', endTime: null, status: 'scheduled' }],
    });
    const attachResponse = await request(harness.app)
      .post(`/v1/events/${seeded.eventId}/offerings`)
      .set(writeHeaders)
      .send({ offeringId: offering.body.id });
    expect(attachResponse.status).toBe(201);

    const member = await request(harness.app)
      .post('/v1/members')
      .set(writeHeaders)
      .send({
        gender: 'female',
        dob: '1990-01-01',
        placeOfResidence: 'Accra',
        memberNo: 'ROUTE-1',
        firstName: 'Route',
        lastName: 'Member',
        contacts: [{ kind: 'phone', value: '0808 555 0101' }],
      });
    expect(member.status).toBe(201);
    readCalls = [];

    const body = {
      memberNo: 'ROUTE-1',
      offeringId: offering.body.id,
      eventId: seeded.eventId,
      sessionDate,
      amountMinor: 5000,
      channel: 'manual',
      status: 'paid',
      idempotencyKey: 'read-routing-idempotency-1',
    };
    const first = await request(harness.app).post('/v1/contributions').set(writeHeaders).send(body);
    expect(first.status).toBe(201);
    const replay = await request(harness.app)
      .post('/v1/contributions')
      .set(writeHeaders)
      .send(body);
    expect(replay.status).toBe(200);
    expect(replay.body.id).toBe(first.body.id);
    expect(readCalls).toHaveLength(0);
  });
});

describe('ReadDb fallback when the replica throws', () => {
  it('still answers an allowlisted read from the write database and logs a fallback line', async () => {
    const lines: string[] = [];
    const logger = pino(
      { level: 'warn' },
      {
        write(message: string) {
          lines.push(message);
        },
      },
    );
    // Reuse the migrated PGlite handle; only the read seam is swapped.
    const app = createApp({
      db: harness.db,
      readDb: createFallbackReadDb({
        writeDb: harness.db,
        replica: {
          async query() {
            throw new Error('replica down');
          },
        },
        logger,
        queryTimeoutMs: 50,
      }),
      bearerToken: TOKEN,
      logger: pino({ level: 'silent' }),
      mailer: new NullMailer(),
      ussd: { enabled: false },
    });
    const response = await request(app).get('/v1/offerings').set(readHeaders);
    expect(response.status).toBe(200);
    expect(Array.isArray(response.body.items)).toBe(true);
    expect(lines.join('\n')).toMatch(/falling back to the write database/);
    const health = await request(app).get('/health');
    expect(health.status).toBe(200);
  });
});
