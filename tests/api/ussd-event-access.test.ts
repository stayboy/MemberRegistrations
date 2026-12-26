import { createHmac } from 'node:crypto';
import pino from 'pino';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createTestApp, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { isGsm7 } from '../../src/domain/gsm7.js';
import { mediaShortCode } from '../../src/domain/occurrence-media.js';
import { shortDate } from '../../src/ussd/format.js';
import { full, t } from '../../src/ussd/glossary.js';

/**
 * Round B slice 2: the anonymous USSD verified-access flow
 * (member-registrations-verified-anonymous-access.md Q2, Q8, Q12, Q13, Q14,
 * Q16, Q20, Q22, Q23): Event access menu entry and prompt, normalisation,
 * generic errors, attempt rate limit, aggregate redemption/idempotency, the
 * hub and lists at 182 and Nalo 120, live loss and removal, no side effects or
 * PII, unchanged anonymous Events, and member denial.
 */

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';
const NALO_USER_ID = 'NALOTest';
const DAY_MS = 24 * 60 * 60 * 1000;

const today = new Date().toISOString().slice(0, 10);
function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
const tomorrow = shiftDate(today, 1);

let harness: TestApp;
let app: TestApp['app'];
let nonceSeq = 0;
let logLines: string[] = [];

interface SeededAccessEvent {
  eventId: string;
  occurrenceId: string;
  date: string;
  code: string;
  codeId: string;
}

async function clearFrameLimits(): Promise<void> {
  await harness.db.query(`delete from auth_rate_limits where key like 'ussd:%'`);
}

function signed(body: Record<string, unknown>, ip: string) {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = `access-nonce-${String(++nonceSeq).padStart(8, '0')}`;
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

interface UssdBody {
  sessionId: string;
  text: string;
  state: string;
  done: boolean;
  options: Array<{ key: string; label: string }>;
}

async function hmacFrame(
  phone: string,
  sessionId: string | undefined,
  input: string,
  seq: number,
  ip: string,
): Promise<UssdBody> {
  await clearFrameLimits();
  const response = await signed({ phone, ...(sessionId ? { sessionId } : {}), input, seq }, ip);
  expect(response.status, response.text).toBe(200);
  return response.body as UssdBody;
}

interface SessionDriver {
  readonly sessionId: string;
  readonly seq: number;
  send(input: string): Promise<UssdBody>;
  resend(input: string, seq: number): Promise<UssdBody>;
}

function openSession(phone: string, ip: string): SessionDriver {
  let sessionId = '';
  let seq = 1;
  return {
    get sessionId() {
      return sessionId;
    },
    get seq() {
      return seq;
    },
    async send(input: string) {
      seq += 1;
      return hmacFrame(phone, sessionId, input, seq, ip);
    },
    async resend(input: string, atSeq: number) {
      return hmacFrame(phone, sessionId, input, atSeq, ip);
    },
    async open() {
      const body = await hmacFrame(phone, undefined, '', 1, ip);
      sessionId = body.sessionId;
      seq = 1;
      return body;
    },
  } as SessionDriver & { open(): Promise<UssdBody> };
}

async function openAndStart(phone: string, ip: string) {
  const driver = openSession(phone, ip) as SessionDriver & { open(): Promise<UssdBody> };
  const menu = await driver.open();
  return { driver, menu };
}

async function naloFrame(
  phone: string,
  sessionId: string,
  input: string,
  ip: string,
  first = false,
) {
  await clearFrameLimits();
  const response = await request(app).post('/ussd/nalo').set('X-Forwarded-For', ip).send({
    USERID: NALO_USER_ID,
    MSISDN: phone,
    USERDATA: input,
    MSGTYPE: first,
    NETWORK: 'test',
    SESSIONID: sessionId,
  });
  expect(response.status, response.text).toBe(200);
  return response.body as { MSG: string };
}

async function createMember(memberNo: string, phone: string) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: 'Access',
      lastName: memberNo,
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: phone }],
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function seedAccessEvent(
  name: string,
  opts: {
    date?: string;
    venue?: string;
    startTime?: string;
    endTime?: string;
  } = {},
): Promise<{ eventId: string; occurrenceId: string; date: string }> {
  const date = opts.date ?? tomorrow;
  const venue = opts.venue ?? 'Main Auditorium';
  const startTime = opts.startTime ?? '09:00';
  const endTime = opts.endTime ?? '10:30';
  const seeded = await seedEvent(harness.db, {
    name,
    timezone: 'UTC',
    startDate: date,
    endDate: date,
    startTime,
    endTime,
    venueName: venue,
    sessions: [{ date, startTime, endTime }],
  });
  const occurrenceId = seeded.occurrenceIds[date]!;
  await harness.db.query(
    `update event_occurrences set venue = $2, start_time = $3, end_time = $4 where id = $1`,
    [occurrenceId, venue, startTime, endTime],
  );
  return { eventId: seeded.eventId, occurrenceId, date };
}

async function addSubActivity(
  occurrenceId: string,
  name: string,
  startTime: string,
  endTime: string | null = null,
  status: 'scheduled' | 'cancelled' = 'scheduled',
): Promise<void> {
  await harness.db.query(
    `insert into occurrence_sub_activities
       (occurrence_id, name, start_time, end_time, status, cancelled_at, cancelled_by,
        created_by, updated_by)
     values ($1, $2, $3, $4, $5, $6, $7, 'seed', 'seed')`,
    [
      occurrenceId,
      name,
      startTime,
      endTime,
      status,
      status === 'cancelled' ? new Date().toISOString() : null,
      status === 'cancelled' ? 'seed' : null,
    ],
  );
}

interface MediaItem {
  id: string;
  token: string;
  shortToken: string;
}

async function addMedia(
  eventId: string,
  occurrenceId: string,
  title: string,
  kind: 'link' | 'pdf' = 'link',
  opts: { allow?: boolean; post?: boolean } = {},
): Promise<MediaItem> {
  let created;
  if (kind === 'pdf') {
    const bytes = Buffer.from(`%PDF-1.4\n%${title}\n1 0 obj\n<<>>\nendobj\n`);
    created = await request(app)
      .post(
        `/v1/events/${eventId}/occurrences/${occurrenceId}/media?title=${encodeURIComponent(title)}`,
      )
      .set({ ...writeHeaders, 'Content-Type': 'application/pdf' })
      .send(bytes);
  } else {
    created = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media`)
      .set(writeHeaders)
      .send({ kind: 'link', title, linkUrl: `https://example.org/${encodeURIComponent(title)}` });
  }
  expect(created.status).toBe(201);
  const item = created.body.item as MediaItem;
  if (opts.allow !== false) {
    const flagged = await request(app)
      .patch(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}`)
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: true });
    expect(flagged.status).toBe(200);
  }
  if (opts.post !== false) {
    const posted = await request(app)
      .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${item.id}/post`)
      .set(writeHeaders)
      .send({});
    expect(posted.status).toBe(200);
  }
  expect(item.shortToken).toBe(mediaShortCode(item.token));
  return item;
}

async function issueCode(
  eventId: string,
  occurrenceId: string,
  body: Record<string, unknown> = {},
): Promise<{ code: string; item: { id: string } }> {
  const response = await request(app)
    .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/access-codes`)
    .set(writeHeaders)
    .send(body);
  expect(response.status, response.text).toBe(201);
  return response.body as { code: string; item: { id: string } };
}

async function voidCode(eventId: string, occurrenceId: string, codeId: string) {
  const response = await request(app)
    .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/access-codes/${codeId}/void`)
    .set(writeHeaders)
    .send({});
  expect(response.status, response.text).toBe(200);
  return response.body;
}

async function codeRow(codeId: string) {
  const [row] = await harness.db.query<{
    redemption_count: number | string;
    last_redeemed_at: Date | string | null;
    expires_at: Date | string;
  }>(
    `select redemption_count, last_redeemed_at, expires_at
       from occurrence_access_codes where id = $1`,
    [codeId],
  );
  return row!;
}

async function sessionRow(sessionId: string) {
  const [row] = await harness.db.query<{ state: string; context: Record<string, unknown> }>(
    `select state, context from ussd_sessions where id = $1`,
    [sessionId],
  );
  return row!;
}

function whenLine(date: string): string {
  return `${shortDate(date)} - 09:00`;
}

async function openAtEvent(phone: string, ip: string) {
  const { driver, menu } = await openAndStart(phone, ip);
  const prompt = await driver.send('5');
  expect(prompt.state).toBe('access.code');
  return { driver, menu, prompt };
}

let harvest: SeededAccessEvent;
let harvestPdf: MediaItem;
let harvestLink: MediaItem;
let harvestLongSubName: string;

beforeAll(async () => {
  const logger = pino(
    { level: 'info' },
    {
      write(line: string) {
        logLines.push(line);
      },
    },
  );
  harness = await createTestApp({
    logger,
    mediaShortBaseUrl: 'https://bit.ly',
    ussd: {
      gatewaySecret: USSD_SECRET,
      phonePepper: USSD_PHONE_PEPPER,
      naloUserId: NALO_USER_ID,
    },
  });
  app = harness.app;

  const seeded = await seedAccessEvent('Harvest Service');
  harvestLongSubName = 'A very long closing prayer and blessing';
  await addSubActivity(seeded.occurrenceId, 'Welcome and notices', '09:00', '09:10');
  await addSubActivity(seeded.occurrenceId, 'Sermon', '09:45', '10:30');
  await addSubActivity(seeded.occurrenceId, harvestLongSubName, '10:30', null);
  harvestPdf = await addMedia(seeded.eventId, seeded.occurrenceId, 'Order of service', 'pdf');
  harvestLink = await addMedia(seeded.eventId, seeded.occurrenceId, 'Watch the service live');
  await addMedia(seeded.eventId, seeded.occurrenceId, 'Members only notes', 'link', {
    allow: false,
  });
  const issued = await issueCode(seeded.eventId, seeded.occurrenceId);
  harvest = {
    ...seeded,
    code: issued.code,
    codeId: issued.item.id,
  };
});

afterAll(async () => {
  await harness.close();
});

beforeEach(async () => {
  logLines = [];
  await harness.db.query(`delete from auth_rate_limits where key like 'event-access:%'`);
});

describe('USSD Event access menu and prompt', () => {
  it('shows Event access only on the anonymous menu and opens the code prompt', async () => {
    const phone = '0801 300 0001';
    const { driver, menu } = await openAndStart(phone, '10.80.1.1');
    expect(menu.text.split('\n')).toEqual([
      'Main',
      '1 Register',
      '2 Offerings',
      '3 Events',
      '4 Attendance',
      '5 Event access',
      '6 Exit',
    ]);
    expect(menu.text).not.toContain('Activities');

    const prompt = await driver.send('5');
    expect(prompt.state).toBe('access.code');
    expect(prompt.text).toBe(['Event access', 'Enter event code', '9 Back', '00 Main'].join('\n'));
    expect(prompt.options.map((option) => option.key)).toEqual(['9', '00']);
    expect(isGsm7(prompt.text)).toBe(true);

    const back = await driver.send('9');
    expect(back.state).toBe('main');
    const again = await driver.send('5');
    expect(again.state).toBe('access.code');
    const home = await driver.send('00');
    expect(home.state).toBe('main');

    const memberPhone = '0801 300 0002';
    await createMember('M-ACC-MENU', memberPhone);
    const member = await openAndStart(memberPhone, '10.80.1.2');
    expect(member.menu.text.split('\n')).toEqual([
      'Main',
      '1 Offerings',
      '2 Events',
      '3 Attendance',
      '4 Welfare',
      '5 Notifications',
      '6 Profile',
      '7 Exit',
    ]);
    expect(member.menu.text).not.toContain('Event access');
    // The member's 5 stays Notifications; the verified flow is unreachable.
    const notifications = await member.driver.send('5');
    expect(notifications.state).toBe('notifications');
    expect(notifications.state.startsWith('access.')).toBe(false);
  });
});

describe('USSD Event access redemption', () => {
  it('normalises spaces and hyphens, stores only verified ids in context, increments the aggregate once and is idempotent', async () => {
    const phone = '0801 300 0011';
    const ip = '10.80.2.1';
    const { driver, prompt } = await openAtEvent(phone, ip);
    expect(prompt.text).toContain('Enter event code');

    const formatted = `${harvest.code.slice(0, 2)}-${harvest.code.slice(2, 4)} ${harvest.code.slice(4)}`;
    const hub = await driver.send(formatted);
    expect(hub.state).toBe('access.event');
    expect(hub.text).toContain('Harvest Service');
    expect(JSON.stringify(hub)).not.toContain(harvest.code);
    expect(JSON.stringify(hub)).not.toContain('8013000011');

    const first = await codeRow(harvest.codeId);
    expect(Number(first.redemption_count)).toBeGreaterThanOrEqual(1);
    const countAfterFirst = Number(first.redemption_count);
    expect(first.last_redeemed_at).not.toBeNull();

    const stored = await sessionRow(driver.sessionId);
    expect(stored.state).toBe('access.event');
    expect(stored.context.accessCodeId).toBe(harvest.codeId);
    expect(stored.context.accessOccurrenceId).toBe(harvest.occurrenceId);
    const serialized = JSON.stringify(stored.context);
    expect(serialized).not.toContain(harvest.code);
    expect(serialized).not.toContain('8013000011');
    expect(serialized).not.toContain('08013000011');

    // A repeated frame returns the same live hub and never increments again.
    const atSeq = driver.seq;
    const repeated = await driver.resend(formatted, atSeq);
    expect(repeated.state).toBe('access.event');
    expect(repeated.text).toBe(hub.text);
    expect(Number((await codeRow(harvest.codeId)).redemption_count)).toBe(countAfterFirst);

    // An opening frame re-reads live without counting a redemption.
    const opening = await driver.send('');
    expect(opening.state).toBe('access.event');
    expect(Number((await codeRow(harvest.codeId)).redemption_count)).toBe(countAfterFirst);

    // 9 Back to main, then 5 Event access re-enters the live hub directly.
    const main = await driver.send('9');
    expect(main.state).toBe('main');
    const direct = await driver.send('5');
    expect(direct.state).toBe('access.event');
    expect(direct.text).toContain('Harvest Service');
    expect(Number((await codeRow(harvest.codeId)).redemption_count)).toBe(countAfterFirst);

    // 00 Main also keeps the same-session verification for live re-entry.
    const home = await driver.send('00');
    expect(home.state).toBe('main');
    const reentered = await driver.send('5');
    expect(reentered.state).toBe('access.event');
    expect(Number((await codeRow(harvest.codeId)).redemption_count)).toBe(countAfterFirst);
  });

  it('answers the generic Bad code for malformed, unknown, expired, voided and superseded codes and occurrence ineligibility', async () => {
    let seq = 0;
    const nextPhone = () => `0801 300 01${String(++seq).padStart(2, '0')}`;
    const ip = '10.80.3.1';
    const invalidCode = t('error.code_invalid');
    const attempt = async (phone: string, input: string) => {
      const { driver } = await openAtEvent(phone, ip);
      const response = await driver.send(input);
      expect(response.state).toBe('access.code');
      expect(response.text).toContain(invalidCode);
      expect(isGsm7(response.text)).toBe(true);
      return response;
    };

    for (const malformed of ['12a456', '12345', '1234567', '-', '12 34']) {
      const response = await attempt(nextPhone(), malformed);
      expect(response.text).not.toContain(malformed);
      expect(response.text).not.toContain('Harvest Service');
    }

    const unknown = harvest.code === '000000' ? '000001' : '000000';
    const unknownResponse = await attempt(nextPhone(), unknown);
    expect(unknownResponse.text).not.toContain('Harvest Service');

    // Expired.
    const expired = await seedAccessEvent('Expired Access Event');
    const expiredCode = await issueCode(expired.eventId, expired.occurrenceId);
    await harness.db.query(
      `update occurrence_access_codes
          set issued_at = now() - interval '2 hours',
              expires_at = now() - interval '1 hour'
        where id = $1`,
      [expiredCode.item.id],
    );
    const expiredResponse = await attempt(nextPhone(), expiredCode.code);
    expect(expiredResponse.text).not.toContain('Expired Access Event');

    // Voided.
    const voided = await seedAccessEvent('Voided Access Event');
    const voidedCode = await issueCode(voided.eventId, voided.occurrenceId);
    await voidCode(voided.eventId, voided.occurrenceId, voidedCode.item.id);
    const voidedResponse = await attempt(nextPhone(), voidedCode.code);
    expect(voidedResponse.text).not.toContain('Voided Access Event');

    // Superseded by a newer active code.
    const superseded = await seedAccessEvent('Superseded Access Event');
    const firstCode = await issueCode(superseded.eventId, superseded.occurrenceId);
    const secondCode = await issueCode(superseded.eventId, superseded.occurrenceId);
    const supersededResponse = await attempt(nextPhone(), firstCode.code);
    expect(supersededResponse.text).not.toContain('Superseded Access Event');
    const secondPhone = nextPhone();
    const { driver: secondDriver } = await openAtEvent(secondPhone, ip);
    const live = await secondDriver.send(secondCode.code);
    expect(live.state).toBe('access.event');
    expect(Number((await codeRow(secondCode.item.id)).redemption_count)).toBe(1);
    expect(Number((await codeRow(firstCode.item.id)).redemption_count)).toBe(0);

    // Occurrence cancelled after issuance.
    const cancelled = await seedAccessEvent('Cancelled Access Event');
    const cancelledCode = await issueCode(cancelled.eventId, cancelled.occurrenceId);
    await harness.db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
      cancelled.occurrenceId,
    ]);
    await attempt(nextPhone(), cancelledCode.code);

    // Occurrence becomes member-scoped.
    const scoped = await seedAccessEvent('Scoped Access Event');
    const scopedCode = await issueCode(scoped.eventId, scoped.occurrenceId);
    const [member] = await harness.db.query<{ id: string }>(
      `insert into members (member_no, created_by, updated_by)
       values ('M-ACC-SCOPED', 'seed', 'seed') returning id`,
    );
    await harness.db.query(`update event_occurrences set member_id = $2 where id = $1`, [
      scoped.occurrenceId,
      member!.id,
    ]);
    await attempt(nextPhone(), scopedCode.code);

    // Event archived after issuance.
    const archived = await seedAccessEvent('Archived Access Event');
    const archivedCode = await issueCode(archived.eventId, archived.occurrenceId);
    await harness.db.query(
      `update events set status = 'archived', archived_at = now() where id = $1`,
      [archived.eventId],
    );
    await attempt(nextPhone(), archivedCode.code);
  });

  it('limits redemption attempts to five per phone hash per window without a per-code lockout', async () => {
    const event = await seedAccessEvent('Rate Limit Event');
    const issued = await issueCode(event.eventId, event.occurrenceId);
    const phone = '0801 300 0021';
    const ip = '10.80.4.1';
    const { driver } = await openAtEvent(phone, ip);
    const wrong = issued.code === '000000' ? '000001' : '000000';

    for (let attempt = 1; attempt <= 5; attempt += 1) {
      const response = await driver.send(wrong);
      expect(response.state, `attempt ${attempt}`).toBe('access.code');
      expect(response.text).toContain(t('error.code_invalid'));
    }
    // The sixth attempt is over the limit and does not check the code.
    const sixth = await driver.send(issued.code);
    expect(sixth.state).toBe('access.code');
    expect(sixth.text).toContain(t('error.too_many_tries'));
    expect(Number((await codeRow(issued.item.id)).redemption_count)).toBe(0);

    const normalized = phone.replace(/\D/g, '').replace(/^0+/, '');
    const phoneHash = createHmac('sha256', USSD_PHONE_PEPPER).update(normalized).digest('hex');
    const [limitRow] = await harness.db.query<{ count: number | string }>(
      `select count from auth_rate_limits where key = $1`,
      [`event-access:${phoneHash}`],
    );
    expect(Number(limitRow!.count)).toBeGreaterThanOrEqual(6);

    // There is no per-code global lockout: another phone still redeems the code.
    const otherPhone = '0801 300 0022';
    const { driver: otherDriver } = await openAtEvent(otherPhone, '10.80.4.2');
    const live = await otherDriver.send(issued.code);
    expect(live.state).toBe('access.event');
    expect(Number((await codeRow(issued.item.id)).redemption_count)).toBe(1);

    // A later limit hit on the same phone hash does not end the already-verified session.
    await harness.db.query(`delete from auth_rate_limits where key = $1`, [
      `event-access:${phoneHash}`,
    ]);
    const verifiedPhone = '0801 300 0023';
    const { driver: verified } = await openAtEvent(verifiedPhone, '10.80.4.3');
    const verifiedHub = await verified.send(issued.code);
    expect(verifiedHub.state).toBe('access.event');
    const verifiedHash = createHmac('sha256', USSD_PHONE_PEPPER)
      .update(verifiedPhone.replace(/\D/g, '').replace(/^0+/, ''))
      .digest('hex');
    const second = await openAtEvent(verifiedPhone, '10.80.4.4');
    for (let attempt = 1; attempt <= 6; attempt += 1) {
      await second.driver.send(wrong);
    }
    const stillLive = await verified.send('');
    expect(stillLive.state).toBe('access.event');
    expect(stillLive.text).toContain('Rate Limit Event');
    expect(Number((await codeRow(issued.item.id)).redemption_count)).toBe(2);
    const [verifiedLimit] = await harness.db.query<{ count: number | string }>(
      `select count from auth_rate_limits where key = $1`,
      [`event-access:${verifiedHash}`],
    );
    expect(Number(verifiedLimit!.count)).toBeGreaterThanOrEqual(6);
  });
});

describe('USSD Event access screens', () => {
  it('drives the hub and lists at 182 with pagination, truncation, filtering and no member actions', async () => {
    const phone = '0801 300 0031';
    const ip = '10.80.5.1';
    const { driver, menu } = await openAtEvent(phone, ip);
    expect(menu.text).toContain('5 Event access');
    const hub = await driver.send(harvest.code);
    expect(hub.state).toBe('access.event');
    expect(hub.text).toBe(
      [
        'Event access',
        'Harvest Service',
        whenLine(harvest.date),
        'Main Auditorium',
        '',
        '1 Activities',
        '2 Media',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(hub.text.length).toBeLessThanOrEqual(182);
    expect(hub.options.map((option) => option.key)).toEqual(['1', '2', '9', '00']);
    expect(isGsm7(hub.text)).toBe(true);
    for (const forbidden of ['Attendance', 'Give to', 'Reminders', 'Notifications', 'Join']) {
      expect(hub.text).not.toContain(forbidden);
    }

    const activities = await driver.send('1');
    expect(activities.state).toBe('access.activities');
    expect(activities.text).toBe(
      [
        'Activities',
        'Harvest Service',
        whenLine(harvest.date),
        '',
        'Welcome and notices 09:00-09:10',
        'Sermon 09:45-10:30',
        '0 More',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(activities.text.length).toBeLessThanOrEqual(182);
    expect(activities.options.map((option) => option.key)).toEqual(['0', '9', '00']);

    const refused = await driver.send('1');
    expect(refused.state).toBe('access.activities');
    expect(refused.text).toContain(t('error.invalid_choice'));

    const secondPage = await driver.send('0');
    expect(secondPage.state).toBe('access.activities');
    expect(secondPage.text).toContain(`${harvestLongSubName.slice(0, 21)}... 10:30`);
    expect(secondPage.text).not.toContain(harvestLongSubName);
    expect(secondPage.text).not.toContain('0 More');
    expect(secondPage.options.map((option) => option.key)).toEqual(['9', '00']);
    expect(isGsm7(secondPage.text)).toBe(true);

    const backHub = await driver.send('9');
    expect(backHub.state).toBe('access.event');

    const media = await driver.send('2');
    expect(media.state).toBe('access.media');
    expect(media.text).toBe(
      [
        'Media - Harvest Service',
        whenLine(harvest.date),
        'Main Auditorium',
        '',
        'Order of service',
        `PDF - bit.ly/${harvestPdf.shortToken}`,
        'Watch the service live',
        `Link - bit.ly/${harvestLink.shortToken}`,
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(media.text.length).toBeLessThanOrEqual(182);
    expect(media.text).not.toContain('Members only notes');
    expect(media.text).not.toContain('Link sent by SMS');
    expect(media.text).not.toContain('Link by SMS');
    expect(media.text).not.toContain('https://');
    expect(media.options.map((option) => option.key)).toEqual(['9', '00']);

    const mediaRefused = await driver.send('1');
    expect(mediaRefused.state).toBe('access.media');
    expect(mediaRefused.text).toContain(t('error.invalid_choice'));

    const mediaBack = await driver.send('9');
    expect(mediaBack.state).toBe('access.event');
    const main = await driver.send('9');
    expect(main.state).toBe('main');
  });

  it('drives the same flow at Nalo 120 with venue dropped, one row per page and 0 More', async () => {
    const phone = '0801 300 0041';
    const ip = '10.80.6.1';
    const sid = `nalo-access-${Date.now()}`;
    const menu = await naloFrame(phone, sid, '', ip, true);
    expect(menu.MSG).toContain('5 Event access');
    expect(menu.MSG).toContain('6 Exit');
    expect(menu.MSG).not.toContain('Activities');
    const prompt = await naloFrame(phone, sid, '5', ip);
    expect(prompt.MSG).toContain('Event access');
    expect(prompt.MSG).toContain('Enter event code');
    expect(prompt.MSG.length).toBeLessThanOrEqual(120);

    const hub = await naloFrame(phone, sid, harvest.code, ip);
    expect(hub.MSG).toContain('Event access');
    expect(hub.MSG).toContain('Harvest Service');
    expect(hub.MSG).toContain(whenLine(harvest.date));
    expect(hub.MSG).not.toContain('Main Auditorium');
    expect(hub.MSG).toContain('1 Activities');
    expect(hub.MSG).toContain('2 Media');
    expect(hub.MSG).toContain('9 Back');
    expect(hub.MSG).toContain('00 Main');
    expect(hub.MSG.length).toBeLessThanOrEqual(120);
    expect(isGsm7(hub.MSG)).toBe(true);

    const act1 = await naloFrame(phone, sid, '1', ip);
    expect(act1.MSG).toBe(
      [
        'Activities',
        'Harvest Service',
        whenLine(harvest.date),
        '',
        'Welcome and notices 09:00-09:10',
        '0 More',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(act1.MSG.length).toBeLessThanOrEqual(120);
    const act2 = await naloFrame(phone, sid, '0', ip);
    expect(act2.MSG).toContain('Sermon 09:45-10:30');
    expect(act2.MSG).toContain('0 More');
    expect(act2.MSG.length).toBeLessThanOrEqual(120);
    const act3 = await naloFrame(phone, sid, '0', ip);
    expect(act3.MSG).toContain(`${harvestLongSubName.slice(0, 21)}... 10:30`);
    expect(act3.MSG).not.toContain('0 More');
    expect(act3.MSG.length).toBeLessThanOrEqual(120);
    const backHub = await naloFrame(phone, sid, '9', ip);
    expect(backHub.MSG).toContain('Event access');

    const med1 = await naloFrame(phone, sid, '2', ip);
    expect(med1.MSG).toBe(
      [
        'Media - Harvest Service',
        whenLine(harvest.date),
        '',
        'Order of service',
        `PDF - bit.ly/${harvestPdf.shortToken}`,
        '0 More',
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(med1.MSG.length).toBeLessThanOrEqual(120);
    expect(med1.MSG).not.toContain('Link by SMS');
    const med2 = await naloFrame(phone, sid, '0', ip);
    expect(med2.MSG).toContain('Watch the service live');
    expect(med2.MSG).toContain(`Link - bit.ly/${harvestLink.shortToken}`);
    expect(med2.MSG).not.toContain('0 More');
    expect(med2.MSG.length).toBeLessThanOrEqual(120);
    await naloFrame(phone, sid, '9', ip);
    const main = await naloFrame(phone, sid, '9', ip);
    expect(main.MSG).toContain('Main');
  });

  it('shows conditional hub actions and the honest empty hub copy', async () => {
    const ip = '10.80.7.1';
    const subOnly = await seedAccessEvent('Sub Activities Only');
    await addSubActivity(subOnly.occurrenceId, 'Opening prayer', '09:00', '09:15');
    const subCode = await issueCode(subOnly.eventId, subOnly.occurrenceId);
    const { driver: subDriver } = await openAtEvent('0801 300 0051', ip);
    const subHub = await subDriver.send(subCode.code);
    expect(subHub.state).toBe('access.event');
    expect(subHub.text).toContain('1 Activities');
    expect(subHub.text).not.toContain('2 Media');
    expect(subHub.options.map((option) => option.key)).toEqual(['1', '9', '00']);
    const noMedia = await subDriver.send('2');
    expect(noMedia.state).toBe('access.event');
    expect(noMedia.text).toContain(t('error.invalid_choice'));

    const mediaOnly = await seedAccessEvent('Media Only Event');
    await addMedia(mediaOnly.eventId, mediaOnly.occurrenceId, 'Single link');
    const mediaCode = await issueCode(mediaOnly.eventId, mediaOnly.occurrenceId);
    const { driver: mediaDriver } = await openAtEvent('0801 300 0052', ip);
    const mediaHub = await mediaDriver.send(mediaCode.code);
    expect(mediaHub.state).toBe('access.event');
    expect(mediaHub.text).toContain('2 Media');
    expect(mediaHub.text).not.toContain('1 Activities');
    expect(mediaHub.options.map((option) => option.key)).toEqual(['2', '9', '00']);

    const emptyEvent = await seedAccessEvent('Empty Hub Event');
    const emptyCode = await issueCode(emptyEvent.eventId, emptyEvent.occurrenceId);
    const { driver: emptyDriver } = await openAtEvent('0801 300 0053', ip);
    const empty = await emptyDriver.send(emptyCode.code);
    expect(empty.state).toBe('access.event');
    expect(empty.text).toBe(
      [
        'Event access',
        'Empty Hub Event',
        whenLine(emptyEvent.date),
        'Main Auditorium',
        '',
        full('access.empty'),
        '9 Back',
        '00 Main',
      ].join('\n'),
    );
    expect(empty.text.length).toBeLessThanOrEqual(182);
    expect(empty.text).not.toContain('1 Activities');
    expect(empty.text).not.toContain('2 Media');
    expect(empty.options.map((option) => option.key)).toEqual(['9', '00']);
  });

  it('shows the truthful Ask office fallback and never truncates a link when a long short host cannot fit', async () => {
    const local = await createTestApp({
      mediaShortBaseUrl: 'https://a-very-long-short-host-for-verified-access.example',
      ussd: {
        gatewaySecret: USSD_SECRET,
        phonePepper: USSD_PHONE_PEPPER,
        naloUserId: NALO_USER_ID,
      },
    });
    try {
      const seeded = await seedEvent(local.db, {
        name: 'Long Host Event',
        timezone: 'UTC',
        startDate: tomorrow,
        endDate: tomorrow,
        startTime: '09:00',
        endTime: '10:30',
        venueName: 'Main Auditorium',
        sessions: [{ date: tomorrow, startTime: '09:00', endTime: '10:30' }],
      });
      const occurrenceId = seeded.occurrenceIds[tomorrow]!;
      await local.db.query(
        `update event_occurrences set venue = $2, start_time = $3, end_time = $4 where id = $1`,
        [occurrenceId, 'Main Auditorium', '09:00', '10:30'],
      );
      const created = await request(local.app)
        .post(`/v1/events/${seeded.eventId}/occurrences/${occurrenceId}/media`)
        .set(writeHeaders)
        .send({
          kind: 'link',
          title: 'A long title that shrinks',
          linkUrl: 'https://example.org/x',
        });
      expect(created.status).toBe(201);
      const item = created.body.item as MediaItem;
      await request(local.app)
        .patch(`/v1/events/${seeded.eventId}/occurrences/${occurrenceId}/media/${item.id}`)
        .set(writeHeaders)
        .send({ allowVerifiedAnonymous: true })
        .expect(200);
      await request(local.app)
        .post(`/v1/events/${seeded.eventId}/occurrences/${occurrenceId}/media/${item.id}/post`)
        .set(writeHeaders)
        .send({})
        .expect(200);
      const issued = await request(local.app)
        .post(`/v1/events/${seeded.eventId}/occurrences/${occurrenceId}/access-codes`)
        .set(writeHeaders)
        .send({});
      expect(issued.status).toBe(201);
      const code = issued.body.code as string;

      const phone = '0801 300 0061';
      const ip = '10.80.8.1';
      const sid = `nalo-fallback-${Date.now()}`;
      const frame = async (input: string, first = false) => {
        await local.db.query(`delete from auth_rate_limits where key like 'ussd:%'`);
        const response = await request(local.app)
          .post('/ussd/nalo')
          .set('X-Forwarded-For', ip)
          .send({
            USERID: NALO_USER_ID,
            MSISDN: phone,
            USERDATA: input,
            MSGTYPE: first,
            NETWORK: 'test',
            SESSIONID: sid,
          });
        expect(response.status, response.text).toBe(200);
        return response.body as { MSG: string };
      };
      await frame('', true);
      await frame('5');
      const hub = await frame(code);
      expect(hub.MSG).toContain('Long Host Event');
      const media = await frame('2');
      expect(media.MSG.length).toBeLessThanOrEqual(120);
      expect(media.MSG).toContain('Ask office');
      expect(media.MSG).not.toContain('Link by SMS');
      expect(media.MSG).not.toContain('Link sent by SMS');
      expect(media.MSG).not.toContain('a-very-long-short-host');
      expect(isGsm7(media.MSG)).toBe(true);
    } finally {
      await local.close();
    }
  });
});

describe('USSD Event access live loss and item removal', () => {
  async function verifiedEvent(name: string, phone: string, ip: string) {
    const event = await seedAccessEvent(name);
    await addSubActivity(event.occurrenceId, 'Opening prayer', '09:00', '09:15');
    const media = await addMedia(event.eventId, event.occurrenceId, `${name} link`);
    const issued = await issueCode(event.eventId, event.occurrenceId);
    const { driver } = await openAtEvent(phone, ip);
    const hub = await driver.send(issued.code);
    expect(hub.state).toBe('access.event');
    return { event, media, code: issued.code, codeId: issued.item.id, driver };
  }

  async function expectLost(
    harnessEvent: Awaited<ReturnType<typeof verifiedEvent>>,
    input: string,
    removedNames: string[],
  ) {
    const before = await codeRow(harnessEvent.codeId);
    const response = await harnessEvent.driver.send(input);
    expect(response.state).toBe('access.code');
    expect(response.text).toContain(t('error.code_invalid'));
    expect(response.text).toContain('Enter event code');
    for (const name of removedNames) {
      expect(response.text).not.toContain(name);
    }
    expect(JSON.stringify(response)).not.toContain(harnessEvent.event.eventId);
    const stored = await sessionRow(harnessEvent.driver.sessionId);
    expect(stored.state).toBe('access.code');
    expect(stored.context.accessCodeId).toBeUndefined();
    expect(stored.context.accessOccurrenceId).toBeUndefined();
    expect(stored.context.accessVerified).toBeUndefined();
    const after = await codeRow(harnessEvent.codeId);
    expect(Number(after.redemption_count)).toBe(Number(before.redemption_count));
  }

  it('clears verified context on void (opening frame), expiry, supersession, occurrence ineligibility and code loss', async () => {
    const ip = '10.80.9.1';

    // Voided while verified, caught on a synchronous opening frame (input '').
    const voided = await verifiedEvent('Void Loss Event', '0801 300 0071', ip);
    await voidCode(voided.event.eventId, voided.event.occurrenceId, voided.codeId);
    await expectLost(voided, '', ['Void Loss Event', 'Opening prayer']);

    // Expired while verified.
    const expired = await verifiedEvent('Expire Loss Event', '0801 300 0072', ip);
    await harness.db.query(
      `update occurrence_access_codes
          set issued_at = now() - interval '2 hours',
              expires_at = now() - interval '1 hour'
        where id = $1`,
      [expired.codeId],
    );
    await expectLost(expired, '1', ['Expire Loss Event', 'Opening prayer']);

    // Superseded by a new active code while verified.
    const superseded = await verifiedEvent('Supersede Loss Event', '0801 300 0073', ip);
    await issueCode(superseded.event.eventId, superseded.event.occurrenceId);
    await expectLost(superseded, '2', ['Supersede Loss Event', 'Opening prayer']);

    // Occurrence cancelled while verified.
    const cancelled = await verifiedEvent('Cancelled Loss Event', '0801 300 0074', ip);
    await harness.db.query(`update event_occurrences set status = 'cancelled' where id = $1`, [
      cancelled.event.occurrenceId,
    ]);
    await expectLost(cancelled, '1', ['Cancelled Loss Event', 'Opening prayer']);

    // Event archived while verified.
    const archived = await verifiedEvent('Archived Loss Event', '0801 300 0075', ip);
    await harness.db.query(
      `update events set status = 'archived', archived_at = now() where id = $1`,
      [archived.event.eventId],
    );
    await expectLost(archived, '1', ['Archived Loss Event', 'Opening prayer']);

    // Event draft while verified.
    const draft = await verifiedEvent('Draft Loss Event', '0801 300 0076', ip);
    await harness.db.query(`update events set status = 'draft' where id = $1`, [
      draft.event.eventId,
    ]);
    await expectLost(draft, '1', ['Draft Loss Event', 'Opening prayer']);

    // Occurrence becomes member-scoped.
    const scoped = await verifiedEvent('Scoped Loss Event', '0801 300 0077', ip);
    const [member] = await harness.db.query<{ id: string }>(
      `insert into members (member_no, created_by, updated_by)
       values ('M-ACC-LOSS', 'seed', 'seed') returning id`,
    );
    await harness.db.query(`update event_occurrences set member_id = $2 where id = $1`, [
      scoped.event.occurrenceId,
      member!.id,
    ]);
    await expectLost(scoped, '1', ['Scoped Loss Event', 'Opening prayer']);

    // Event becomes non-attended member_date.
    const memberDate = await verifiedEvent('Member Date Loss Event', '0801 300 0078', ip);
    await harness.db.query(
      `update events
          set event_type = 'non_attended',
              occurrence_source = 'member_date',
              member_date_field = 'dob',
              start_date = $2::date,
              end_date = null,
              start_time = null,
              end_time = null
        where id = $1`,
      [memberDate.event.eventId, memberDate.event.date],
    );
    await expectLost(memberDate, '1', ['Member Date Loss Event', 'Opening prayer']);
  });

  it('drops unflag, unpublish, withdraw and cancelled sub-activity from the list and shows the empty hub', async () => {
    const ip = '10.80.10.1';
    const event = await seedAccessEvent('Live List Event');
    await addSubActivity(event.occurrenceId, 'Welcome and notices', '09:00', '09:10');
    const mediaA = await addMedia(event.eventId, event.occurrenceId, 'Flagged item');
    const mediaB = await addMedia(event.eventId, event.occurrenceId, 'Draft item');
    const mediaC = await addMedia(event.eventId, event.occurrenceId, 'Withdrawn item');
    const issued = await issueCode(event.eventId, event.occurrenceId);
    const phone = '0801 300 0081';
    const { driver } = await openAtEvent(phone, ip);
    const hub = await driver.send(issued.code);
    expect(hub.state).toBe('access.event');
    expect(hub.text).toContain('1 Activities');
    expect(hub.text).toContain('2 Media');
    expect(hub.text).not.toContain('Flagged item');

    const media = await driver.send('2');
    expect(media.state).toBe('access.media');
    expect(media.text).toContain('Flagged item');
    expect(media.text).toContain('Draft item');
    expect(media.text).not.toContain('Withdrawn item');
    expect(media.text).toContain('0 More');
    const mediaPage2 = await driver.send('0');
    expect(mediaPage2.text).toContain('Withdrawn item');
    const backHub = await driver.send('9');
    expect(backHub.state).toBe('access.event');

    // Unflag: only that item disappears at the next read.
    const unflag = await request(app)
      .patch(`/v1/events/${event.eventId}/occurrences/${event.occurrenceId}/media/${mediaA.id}`)
      .set(writeHeaders)
      .send({ allowVerifiedAnonymous: false });
    expect(unflag.status).toBe(200);
    const reopenedMedia = await driver.send('2');
    expect(reopenedMedia.text).toContain('Draft item');
    expect(reopenedMedia.text).toContain('Withdrawn item');
    expect(reopenedMedia.text).not.toContain('Flagged item');
    expect(reopenedMedia.text).not.toContain('0 More');

    // Unpublish (status back to draft): disappears at the next read.
    await harness.db.query(
      `update occurrence_media_items
          set status = 'draft', posted_at = null, posted_by = null
        where id = $1`,
      [mediaB.id],
    );
    const afterUnpublish = await driver.send('');
    expect(afterUnpublish.state).toBe('access.media');
    expect(afterUnpublish.text).not.toContain('Draft item');
    expect(afterUnpublish.text).toContain('Withdrawn item');
    expect(afterUnpublish.text).not.toContain('0 More');

    // Withdraw: disappears at the next read; back to the hub the Media action is gone.
    const withdraw = await request(app)
      .post(
        `/v1/events/${event.eventId}/occurrences/${event.occurrenceId}/media/${mediaC.id}/withdraw`,
      )
      .set(writeHeaders)
      .send({});
    expect(withdraw.status).toBe(200);
    const afterWithdraw = await driver.send('');
    expect(afterWithdraw.state).toBe('access.media');
    expect(afterWithdraw.text).not.toContain('Withdrawn item');
    expect(afterWithdraw.text).not.toContain('Flagged item');
    const hubWithoutMedia = await driver.send('9');
    expect(hubWithoutMedia.state).toBe('access.event');
    expect(hubWithoutMedia.text).toContain('1 Activities');
    expect(hubWithoutMedia.text).not.toContain('2 Media');

    // Cancel the only scheduled sub-activity: the hub shows the honest empty copy.
    await harness.db.query(
      `update occurrence_sub_activities
          set status = 'cancelled', cancelled_at = now(), cancelled_by = 'seed'
        where occurrence_id = $1 and name = 'Welcome and notices'`,
      [event.occurrenceId],
    );
    const emptyHub = await driver.send('');
    expect(emptyHub.state).toBe('access.event');
    expect(emptyHub.text).toContain(full('access.empty'));
    expect(emptyHub.text).not.toContain('1 Activities');
    expect(emptyHub.text).not.toContain('2 Media');
    expect(emptyHub.text).not.toContain('Welcome and notices');
    expect(emptyHub.options.map((option) => option.key)).toEqual(['9', '00']);
  });
});

describe('USSD Event access boundaries', () => {
  it('creates no member, registration, attendance, headcount, contribution or notification rows and leaks no phone or code in context, responses or logs', async () => {
    const event = await seedAccessEvent('No Write Event');
    await addSubActivity(event.occurrenceId, 'Welcome and notices', '09:00', '09:10');
    const media = await addMedia(event.eventId, event.occurrenceId, 'Order of service', 'pdf');
    const issued = await issueCode(event.eventId, event.occurrenceId);
    const phone = '0801 300 0091';
    const ip = '10.80.11.1';
    const normalized = phone.replace(/\D/g, '').replace(/^0+/, '');
    const tables = [
      'members',
      'registration_requests',
      'attendance',
      'event_session_headcounts',
      'contributions',
      'notification_slot_instances',
      'notification_messages',
    ];
    const snapshot = async () => {
      const result: Record<string, number> = {};
      for (const table of tables) {
        const [row] = await harness.db.query<{ count: number | string }>(
          `select count(*)::int as count from ${table}`,
        );
        result[table] = Number(row!.count);
      }
      return result;
    };

    logLines = [];
    const { driver } = await openAtEvent(phone, ip);
    const before = await snapshot();
    const responses: unknown[] = [];
    const hub = await driver.send(issued.code);
    expect(hub.state).toBe('access.event');
    responses.push(hub);
    const activities = await driver.send('1');
    expect(activities.state).toBe('access.activities');
    expect(activities.text).toContain('Welcome and notices');
    responses.push(activities);
    await driver.send('9');
    const mediaList = await driver.send('2');
    expect(mediaList.state).toBe('access.media');
    expect(mediaList.text).toContain(`PDF - bit.ly/${media.shortToken}`);
    responses.push(mediaList);
    await driver.send('9');
    await driver.send('9');
    const after = await snapshot();
    expect(after).toEqual(before);

    const stored = await sessionRow(driver.sessionId);
    const contextText = JSON.stringify(stored.context);
    expect(contextText).not.toContain(issued.code);
    expect(contextText).not.toContain(normalized);
    expect(contextText).not.toContain(phone);
    const responsesText = JSON.stringify(responses);
    expect(responsesText).not.toContain(issued.code);
    expect(responsesText).not.toContain(normalized);
    expect(responsesText).not.toContain(phone);
    const logs = logLines.join('\n');
    expect(logs).not.toContain(issued.code);
    expect(logs).not.toContain(normalized);
    expect(logs).not.toContain(phone);
  });

  it('keeps the ordinary anonymous Events list Everyone-only with no Media action, sub-activity schedule or code entry', async () => {
    const event = await seedAccessEvent('Public Today Service', { date: today });
    await addSubActivity(event.occurrenceId, 'Hidden Sub Activity', '09:00', '09:15');
    await addMedia(event.eventId, event.occurrenceId, 'Hidden Media Item');
    const phone = '0801 300 0004';
    const ip = '10.80.12.1';
    const { driver, menu } = await openAndStart(phone, ip);
    expect(menu.text).toContain('5 Event access');
    const list = await driver.send('3');
    expect(list.state).toBe('activities');
    expect(list.text).toContain('Events');
    expect(list.text).toContain('Public Today Service');
    expect(list.text).not.toContain('Hidden Sub Activity');
    const line = list.text
      .split('\n')
      .find((candidate) => candidate.includes('Public Today Service'));
    expect(line).toBeTruthy();
    const key = line!.split(' ')[0]!;
    const detail = await driver.send(key);
    expect(detail.state).toBe('activities.event');
    expect(detail.text).toContain('Public Today Service');
    expect(detail.text).toContain('Main Auditorium');
    expect(detail.text).not.toContain('Media');
    expect(detail.text).not.toContain('Hidden Sub Activity');
    expect(detail.text).not.toContain('Hidden Media Item');
    expect(detail.text).not.toContain('Event access');
    expect(detail.options.map((option) => option.key)).toEqual(['1', '2', '9']);
  });
});
