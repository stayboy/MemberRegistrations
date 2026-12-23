import { createHmac } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';

/**
 * A-4 guardian visibility gap reconciliation (event-occurrence-media round 1,
 * auth/visibility gate): a direct guardian sees a minor's audience-restricted
 * shared occurrence on the USSD Activities list, while a plain member does not.
 */

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';
const guardianPhone = '0851 000 1111';
const plainPhone = '0853 000 3333';

let harness: TestApp;
let nonceSeq = 0;
const today = new Date().toISOString().slice(0, 10);
const eventName = 'Youth Elders Gathering';

function signed(body: Record<string, unknown>, ip: string) {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = `guardian-nonce-${String(++nonceSeq).padStart(8, '0')}`;
  const signature = createHmac('sha256', USSD_SECRET)
    .update(`${timestamp}${nonce}${raw}`)
    .digest('hex');
  return request(harness.app)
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

async function activitiesText(phone: string, ip: string): Promise<string> {
  const started = await signed({ phone, input: '', seq: 1 }, ip);
  const sessionId = started.body.sessionId as string;
  const response = await signed({ phone, sessionId, input: '2', seq: 2 }, ip);
  expect(response.body.state).toBe('activities');
  return response.body.text as string;
}

async function createMember(memberNo: string, extra: Record<string, unknown> = {}, phone?: string) {
  const response = await request(harness.app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: 'Guardian',
      lastName: memberNo,
      joinedOn: '2020-01-01',
      dob: '1990-01-01',
      ...(phone ? { contacts: [{ kind: 'phone', value: phone }] } : {}),
      ...extra,
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

beforeAll(async () => {
  harness = await createTestApp({
    ussd: { gatewaySecret: USSD_SECRET, phonePepper: USSD_PHONE_PEPPER },
  });
  await createMember('M-GUARD-1', {}, guardianPhone);
  const childDob = new Date(Date.now() - 10 * 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const childId = await createMember(
    'M-GUARD-CHILD',
    { dob: childDob, guardianMemberNo: 'M-GUARD-1', isPresbyter: true },
    undefined,
  );
  void childId;
  await createMember('M-GUARD-PLAIN', {}, plainPhone);
  await seedEvent(harness.db, {
    name: eventName,
    timezone: 'UTC',
    startDate: today,
    endDate: today,
    startTime: '09:00',
    endTime: '12:00',
    presbyterOnly: true,
    sessions: [{ date: today }],
  });
});

afterAll(async () => {
  await harness.close();
});

describe('USSD Activities guardian visibility (A-4)', () => {
  it("shows a minor's presbyter-restricted shared occurrence to the direct guardian but not to a plain member", async () => {
    const guardianText = await activitiesText(guardianPhone, '10.60.1.1');
    expect(guardianText).toContain(eventName);
    const plainText = await activitiesText(plainPhone, '10.60.1.2');
    expect(plainText).not.toContain(eventName);
  });
});
