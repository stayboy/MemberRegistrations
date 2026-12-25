import { createHmac } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { replaceEventAudiences } from '../../src/repos/event-audiences.js';
import { mediaShortCode } from '../../src/domain/occurrence-media.js';
import { isGsm7 } from '../../src/domain/gsm7.js';
import { fanOutInstance } from '../../src/repos/notification-deliveries.js';
import {
  DEFAULT_CONTENT,
  DEFAULT_SCHEDULE,
  seedPlanInForce,
} from '../helpers/notification-fixtures.js';

/**
 * USSD occurrence media (Q20): the conditional Media action, the new
 * `activities.media` screen, visibility (audience at occurrence date, A-4
 * direct guardian, no anonymous access), paging at 182 and Nalo 120, and the
 * rendered inbox body link.
 */

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';
const NALO_USER_ID = 'NALOTest';
const DAY_MS = 24 * 60 * 60 * 1000;

const today = new Date().toISOString().slice(0, 10);
function shiftDate(date: string, days: number): string {
  return new Date(Date.parse(`${date}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}
function ddmmyyyy(iso: string): string {
  return `${iso.slice(8, 10)}${iso.slice(5, 7)}${iso.slice(0, 4)}`;
}

let harness: TestApp;
let app: TestApp['app'];
let nonceSeq = 0;

function signed(body: Record<string, unknown>, ip: string) {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  const nonce = `media-nonce-${String(++nonceSeq).padStart(8, '0')}`;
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

async function startFrame(phone: string, ip: string, seq = 1) {
  const response = await signed({ phone, input: '', seq }, ip);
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

function naloFrame(phone: string, sessionId: string, input: string, ip: string, first = false) {
  return request(app).post('/ussd/nalo').set('X-Forwarded-For', ip).send({
    USERID: NALO_USER_ID,
    MSISDN: phone,
    USERDATA: input,
    MSGTYPE: first,
    NETWORK: 'test',
    SESSIONID: sessionId,
  });
}

function rowKey(text: string, needle: string): string {
  const line = text.split('\n').find((candidate) => candidate.includes(needle));
  expect(line, `no row naming ${needle} in:\n${text}`).toBeTruthy();
  return line!.split(' ')[0]!;
}

async function createMember(
  memberNo: string,
  phone: string | undefined,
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
      firstName: 'Media',
      lastName: memberNo,
      joinedOn: '2020-01-01',
      ...(phone ? { contacts: [{ kind: 'phone', value: phone }] } : {}),
      ...extra,
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function seedMediaEvent(
  name: string,
  opts: { date?: string; presbyterOnly?: boolean; venue?: string } = {},
): Promise<{ eventId: string; occurrenceId: string; date: string }> {
  const date = opts.date ?? today;
  const seeded = await seedEvent(harness.db, {
    name,
    timezone: 'UTC',
    startDate: date,
    endDate: date,
    startTime: '09:00',
    endTime: '12:00',
    venueName: opts.venue ?? 'Main Auditorium',
    presbyterOnly: opts.presbyterOnly ?? false,
    sessions: [{ date, startTime: '09:00', endTime: '12:00' }],
  });
  const occurrenceId = seeded.occurrenceIds[date]!;
  await harness.db.query(`update event_occurrences set venue = $2 where id = $1`, [
    occurrenceId,
    opts.venue ?? 'Main Auditorium',
  ]);
  return { eventId: seeded.eventId, occurrenceId, date };
}

async function createLink(
  eventId: string,
  occurrenceId: string,
  title: string,
  linkUrl = 'https://example.org/live',
) {
  const response = await request(app)
    .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media`)
    .set(writeHeaders)
    .send({ kind: 'link', title, linkUrl });
  expect(response.status).toBe(201);
  return response.body.item as { id: string; token: string; shortToken: string };
}

async function createPdf(eventId: string, occurrenceId: string, title: string) {
  const bytes = Buffer.from(`%PDF-1.4\n%${title}\n1 0 obj\n<<>>\nendobj\n`);
  const response = await request(app)
    .post(
      `/v1/events/${eventId}/occurrences/${occurrenceId}/media?title=${encodeURIComponent(title)}`,
    )
    .set({ ...writeHeaders, 'Content-Type': 'application/pdf' })
    .send(bytes);
  expect(response.status).toBe(201);
  return response.body.item as { id: string; token: string; shortToken: string };
}

async function postMedia(eventId: string, occurrenceId: string, id: string) {
  const response = await request(app)
    .post(`/v1/events/${eventId}/occurrences/${occurrenceId}/media/${id}/post`)
    .set(writeHeaders)
    .send({});
  expect(response.status).toBe(200);
  return response.body as {
    item: { status: string };
    notice: { status: string; instanceId: string | null };
  };
}

/** Open one dated event through Activities -> 8 Date -> event row. */
async function openDatedEvent(
  phone: string,
  ip: string,
  eventName: string,
  date: string,
  anonymous = false,
) {
  const started = await startFrame(phone, ip, 1);
  const sessionId = started.sessionId;
  const listEntry = anonymous ? '3' : '2';
  const menu = await frame(sessionId, phone, listEntry, 2, ip);
  expect(menu.state).toBe('activities');
  const datePrompt = await frame(sessionId, phone, '8', 3, ip);
  expect(datePrompt.state).toBe('activities.date');
  const list = await frame(sessionId, phone, ddmmyyyy(date), 4, ip);
  expect(list.state).toBe('activities');
  const key = rowKey(list.text, eventName);
  const detail = await frame(sessionId, phone, key, 5, ip);
  expect(detail.state).toBe('activities.event');
  return { sessionId, detail };
}

beforeAll(async () => {
  harness = await createTestApp({
    ussd: { gatewaySecret: USSD_SECRET, phonePepper: USSD_PHONE_PEPPER },
    mediaShortBaseUrl: 'https://bit.ly',
  });
  app = harness.app;
});

afterAll(async () => {
  await harness.close();
});

describe('USSD occurrence media', () => {
  it('offers Media only with published items, lists titles/types/short links at 182 and Nalo 120, pages with 0 More, and stays read-only', async () => {
    const event = await seedMediaEvent('Harvest Service', { date: today });
    const pdf = await createPdf(event.eventId, event.occurrenceId, 'Order of service');
    const link = await createLink(event.eventId, event.occurrenceId, 'Watch the service live');
    const extra = await createLink(event.eventId, event.occurrenceId, 'Extra notes');
    await postMedia(event.eventId, event.occurrenceId, pdf.id);
    await postMedia(event.eventId, event.occurrenceId, link.id);
    await postMedia(event.eventId, event.occurrenceId, extra.id);
    expect(pdf.shortToken).toBe(mediaShortCode(pdf.token));
    expect(link.shortToken).toBe(mediaShortCode(link.token));

    const phone = '0811 000 9001';
    const ip = '10.70.1.1';
    await createMember('M-UM-MAIN', phone);
    const { sessionId, detail } = await openDatedEvent(phone, ip, 'Harvest Service', today);
    expect(detail.text).toContain('Harvest Service');
    expect(detail.text).toContain('Main Auditorium');
    expect(detail.text).toContain('09:00');
    expect(detail.text).toContain('1 Attendance summary');
    expect(detail.text).toContain('2 Give to an offering');
    expect(detail.text).toContain('3 Media');
    expect(detail.text).toContain('9 Back');
    expect(detail.text).not.toContain('Reminders');
    expect(detail.text).not.toContain('00 Main');
    expect(detail.options.map((option) => option.key)).toEqual(['1', '2', '3', '9']);

    const media = await frame(sessionId, phone, '3', 6, ip);
    expect(media.state).toBe('activities.media');
    expect(media.text).toContain('Media - Harvest Service');
    expect(media.text).toContain('Order of service');
    expect(media.text).toContain(`PDF - bit.ly/${pdf.shortToken}`);
    expect(media.text).toContain('Watch the service live');
    expect(media.text).toContain(`Link - bit.ly/${link.shortToken}`);
    expect(media.text).toContain('0 More');
    expect(media.text).toContain('9 Back');
    expect(media.text).not.toContain('Extra notes');
    expect(media.text).not.toContain('https://');
    expect(media.text.length).toBeLessThanOrEqual(182);
    expect(isGsm7(media.text)).toBe(true);
    expect(media.options.map((option) => option.key)).toEqual(['0', '9']);
    for (const authoring of ['Add', 'Post', 'Edit', 'Delete', 'Withdraw']) {
      expect(media.text).not.toContain(authoring);
    }

    const refused = await frame(sessionId, phone, '1', 7, ip);
    expect(refused.state).toBe('activities.media');
    expect(refused.text).toContain('Invalid');

    const secondPage = await frame(sessionId, phone, '0', 8, ip);
    expect(secondPage.state).toBe('activities.media');
    expect(secondPage.text).toContain('Extra notes');
    expect(secondPage.text).not.toContain('Order of service');
    expect(secondPage.text).not.toContain('0 More');
    expect(secondPage.text).toContain('9 Back');
    expect(secondPage.options.map((option) => option.key)).toEqual(['9']);

    const back = await frame(sessionId, phone, '9', 9, ip);
    expect(back.state).toBe('activities.event');
    expect(back.text).toContain('3 Media');

    // Nalo 120: one item a page, venue line dropped, 0 More while items remain.
    const naloPhone = '0811 000 9002';
    const naloIp = '10.70.1.2';
    await createMember('M-UM-NALO', naloPhone);
    const sid = `nalo-um-${Date.now()}`;
    const nMain = await naloFrame(naloPhone, sid, '', naloIp, true);
    expect(nMain.status).toBe(200);
    const nActivities = await naloFrame(naloPhone, sid, '2', naloIp);
    expect(nActivities.body.MSG).toContain('Harvest Service');
    const nDate = await naloFrame(naloPhone, sid, '8', naloIp);
    expect(nDate.body.MSG).toContain('Date');
    const nList = await naloFrame(naloPhone, sid, ddmmyyyy(today), naloIp);
    const nKey = rowKey(nList.body.MSG as string, 'Harvest Service');
    const nDetail = await naloFrame(naloPhone, sid, nKey, naloIp);
    expect(nDetail.body.MSG).toContain('3 Media');
    const nMedia = await naloFrame(naloPhone, sid, '3', naloIp);
    expect(nMedia.body.MSG).toContain('Media - Harvest Service');
    expect(nMedia.body.MSG).toContain('09:00');
    expect(nMedia.body.MSG).not.toContain('Main Auditorium');
    expect(nMedia.body.MSG).toContain('Order of service');
    expect(nMedia.body.MSG).toContain(`PDF - bit.ly/${pdf.shortToken}`);
    expect(nMedia.body.MSG).toContain('0 More');
    expect(nMedia.body.MSG).toContain('9 Back');
    expect(nMedia.body.MSG).not.toContain('Watch the service live');
    expect((nMedia.body.MSG as string).length).toBeLessThanOrEqual(120);
    expect(isGsm7(nMedia.body.MSG as string)).toBe(true);

    const nPage2 = await naloFrame(naloPhone, sid, '0', naloIp);
    expect(nPage2.body.MSG).toContain('Watch the service live');
    expect(nPage2.body.MSG).toContain(`Link - bit.ly/${link.shortToken}`);
    expect(nPage2.body.MSG).toContain('0 More');
    expect((nPage2.body.MSG as string).length).toBeLessThanOrEqual(120);

    const nPage3 = await naloFrame(naloPhone, sid, '0', naloIp);
    expect(nPage3.body.MSG).toContain('Extra notes');
    expect(nPage3.body.MSG).not.toContain('0 More');
    expect((nPage3.body.MSG as string).length).toBeLessThanOrEqual(120);
  });

  it('hides the Media action when there is no published non-expired item (none, draft, withdrawn, expired, cancelled, archived)', async () => {
    let phoneSeq = 0;
    const nextPhone = () => `0812 000 90${String(++phoneSeq).padStart(2, '0')}`;
    let daySeq = 1;
    const nextDate = () => shiftDate(today, daySeq++);

    // None.
    const noneDate = nextDate();
    await seedMediaEvent('None Media Service', { date: noneDate });
    const nonePhone = nextPhone();
    await createMember('M-UM-NONE', nonePhone);
    const none = await openDatedEvent(
      nonePhone,
      `10.70.2.${phoneSeq}`,
      'None Media Service',
      noneDate,
    );
    expect(none.detail.text).not.toContain('3 Media');
    const noneTry = await frame(none.sessionId, nonePhone, '3', 6, `10.70.2.${phoneSeq}`);
    expect(noneTry.state).toBe('activities.event');
    expect(noneTry.text).toContain('Invalid');

    // Draft only.
    const draftDate = nextDate();
    const draftEvent = await seedMediaEvent('Draft Media Service', { date: draftDate });
    await createLink(draftEvent.eventId, draftEvent.occurrenceId, 'Unposted brochure');
    const draftPhone = nextPhone();
    await createMember('M-UM-DRAFT', draftPhone);
    const draft = await openDatedEvent(
      draftPhone,
      `10.70.2.${phoneSeq}`,
      'Draft Media Service',
      draftDate,
    );
    expect(draft.detail.text).not.toContain('3 Media');
    expect(draft.detail.text).not.toContain('Unposted brochure');

    // Withdrawn.
    const withdrawnDate = nextDate();
    const withdrawnEvent = await seedMediaEvent('Withdrawn Media Service', {
      date: withdrawnDate,
    });
    const withdrawnItem = await createLink(
      withdrawnEvent.eventId,
      withdrawnEvent.occurrenceId,
      'Withdrawn brochure',
    );
    await postMedia(withdrawnEvent.eventId, withdrawnEvent.occurrenceId, withdrawnItem.id);
    await request(app)
      .post(
        `/v1/events/${withdrawnEvent.eventId}/occurrences/${withdrawnEvent.occurrenceId}/media/${withdrawnItem.id}/withdraw`,
      )
      .set(writeHeaders)
      .send({ reason: 'Stale' })
      .expect(200);
    const withdrawnPhone = nextPhone();
    await createMember('M-UM-WD', withdrawnPhone);
    const withdrawn = await openDatedEvent(
      withdrawnPhone,
      `10.70.2.${phoneSeq}`,
      'Withdrawn Media Service',
      withdrawnDate,
    );
    expect(withdrawn.detail.text).not.toContain('3 Media');

    // Expired at read time.
    const expiredDate = nextDate();
    const expiredEvent = await seedMediaEvent('Expired Media Service', { date: expiredDate });
    const expiredItem = await createLink(
      expiredEvent.eventId,
      expiredEvent.occurrenceId,
      'Expired brochure',
    );
    await postMedia(expiredEvent.eventId, expiredEvent.occurrenceId, expiredItem.id);
    await request(app)
      .patch(
        `/v1/events/${expiredEvent.eventId}/occurrences/${expiredEvent.occurrenceId}/media/${expiredItem.id}`,
      )
      .set(writeHeaders)
      .send({ visibleUntil: '2001-01-01T00:00:00.000Z' })
      .expect(200);
    const expiredPhone = nextPhone();
    await createMember('M-UM-EXP', expiredPhone);
    const expired = await openDatedEvent(
      expiredPhone,
      `10.70.2.${phoneSeq}`,
      'Expired Media Service',
      expiredDate,
    );
    expect(expired.detail.text).not.toContain('3 Media');

    // Cancelled occurrence is not listed; archived event is not listed.
    const cancelledDate = nextDate();
    const cancelledEvent = await seedMediaEvent('Cancelled Media Service', {
      date: cancelledDate,
    });
    const cancelledItem = await createLink(
      cancelledEvent.eventId,
      cancelledEvent.occurrenceId,
      'Cancelled brochure',
    );
    await postMedia(cancelledEvent.eventId, cancelledEvent.occurrenceId, cancelledItem.id);
    await request(app)
      .post(
        `/v1/events/${cancelledEvent.eventId}/occurrences/${cancelledEvent.occurrenceId}/cancel`,
      )
      .set(writeHeaders)
      .send({ note: 'Weather' })
      .expect(200);
    const cancelledPhone = nextPhone();
    await createMember('M-UM-CANCEL', cancelledPhone);
    const cancelledStart = await startFrame(cancelledPhone, `10.70.2.${phoneSeq}`);
    await frame(cancelledStart.sessionId, cancelledPhone, '2', 2, `10.70.2.${phoneSeq}`);
    await frame(cancelledStart.sessionId, cancelledPhone, '8', 3, `10.70.2.${phoneSeq}`);
    const cancelledList = await frame(
      cancelledStart.sessionId,
      cancelledPhone,
      ddmmyyyy(cancelledDate),
      4,
      `10.70.2.${phoneSeq}`,
    );
    expect(cancelledList.text).not.toContain('Cancelled Media Service');

    const archivedDate = nextDate();
    const archivedEvent = await seedMediaEvent('Archived Media Service', {
      date: archivedDate,
    });
    const archivedItem = await createLink(
      archivedEvent.eventId,
      archivedEvent.occurrenceId,
      'Archived brochure',
    );
    await postMedia(archivedEvent.eventId, archivedEvent.occurrenceId, archivedItem.id);
    await request(app)
      .post(`/v1/events/${archivedEvent.eventId}/archive`)
      .set(writeHeaders)
      .expect(200);
    const archivedPhone = nextPhone();
    await createMember('M-UM-ARCH', archivedPhone);
    const archivedStart = await startFrame(archivedPhone, `10.70.2.${phoneSeq}`);
    await frame(archivedStart.sessionId, archivedPhone, '2', 2, `10.70.2.${phoneSeq}`);
    await frame(archivedStart.sessionId, archivedPhone, '8', 3, `10.70.2.${phoneSeq}`);
    const archivedList = await frame(
      archivedStart.sessionId,
      archivedPhone,
      ddmmyyyy(archivedDate),
      4,
      `10.70.2.${phoneSeq}`,
    );
    expect(archivedList.text).not.toContain('Archived Media Service');
  });

  it('gives anonymous callers no Media action or read, and lets a direct guardian see a minor child occurrence media (A-4)', async () => {
    const anonymousDate = shiftDate(today, 20);
    const publicEvent = await seedMediaEvent('Public Media Service', {
      date: anonymousDate,
    });
    const publicItem = await createLink(
      publicEvent.eventId,
      publicEvent.occurrenceId,
      'Public brochure',
    );
    await postMedia(publicEvent.eventId, publicEvent.occurrenceId, publicItem.id);

    const anonymousPhone = '0899 000 9111';
    const anonymousIp = '10.70.3.1';
    const anonymous = await openDatedEvent(
      anonymousPhone,
      anonymousIp,
      'Public Media Service',
      anonymousDate,
      true,
    );
    expect(anonymous.detail.text).not.toContain('3 Media');
    expect(anonymous.detail.text).not.toContain('Public brochure');
    expect(anonymous.detail.options.map((option) => option.key)).not.toContain('3');
    const anonymousTry = await frame(anonymous.sessionId, anonymousPhone, '3', 6, anonymousIp);
    expect(anonymousTry.state).toBe('activities.event');
    expect(anonymousTry.text).toContain('Invalid');

    const guardianDate = shiftDate(today, 21);
    const guardianEvent = await seedMediaEvent('Youth Elders Media', {
      date: guardianDate,
      presbyterOnly: true,
    });
    const childItem = await createLink(
      guardianEvent.eventId,
      guardianEvent.occurrenceId,
      "Child's youth stream",
    );
    await postMedia(guardianEvent.eventId, guardianEvent.occurrenceId, childItem.id);

    const childDob = new Date(Date.now() - 10 * 365 * DAY_MS).toISOString().slice(0, 10);
    const guardianPhone = '0813 000 9001';
    const outsiderPhone = '0813 000 9002';
    const guardianId = await createMember('M-UM-GUARD', guardianPhone);
    await createMember('M-UM-CHILD', undefined, {
      dob: childDob,
      guardianMemberNo: 'M-UM-GUARD',
      isPresbyter: true,
    });
    void guardianId;
    await createMember('M-UM-OUT', outsiderPhone);

    const guardian = await openDatedEvent(
      guardianPhone,
      '10.70.3.2',
      'Youth Elders Media',
      guardianDate,
    );
    expect(guardian.detail.text).toContain('3 Media');
    const guardianMedia = await frame(guardian.sessionId, guardianPhone, '3', 6, '10.70.3.2');
    expect(guardianMedia.state).toBe('activities.media');
    expect(guardianMedia.text).toContain("Child's youth stream");
    expect(guardianMedia.text).toContain(`Link - bit.ly/${childItem.shortToken}`);

    const outsiderStart = await startFrame(outsiderPhone, '10.70.3.3');
    await frame(outsiderStart.sessionId, outsiderPhone, '2', 2, '10.70.3.3');
    await frame(outsiderStart.sessionId, outsiderPhone, '8', 3, '10.70.3.3');
    const outsiderList = await frame(
      outsiderStart.sessionId,
      outsiderPhone,
      ddmmyyyy(guardianDate),
      4,
      '10.70.3.3',
    );
    expect(outsiderList.text).not.toContain('Youth Elders Media');
  });

  it('hides the Media action and refuses activities.media when the occurrence visibility is hidden (member media read 404 mapped to empty)', async () => {
    const hiddenDate = shiftDate(today, 23);
    const event = await seedMediaEvent('Hidden Media Service', { date: hiddenDate });
    const item = await createLink(event.eventId, event.occurrenceId, 'Hidden brochure');
    await postMedia(event.eventId, event.occurrenceId, item.id);

    const phone = '0815 000 9001';
    const ip = '10.70.5.1';
    await createMember('M-UM-HIDDEN', phone);
    const started = await startFrame(phone, ip, 1);
    const menu = await frame(started.sessionId, phone, '2', 2, ip);
    expect(menu.state).toBe('activities');
    const datePrompt = await frame(started.sessionId, phone, '8', 3, ip);
    expect(datePrompt.state).toBe('activities.date');
    const list = await frame(started.sessionId, phone, ddmmyyyy(hiddenDate), 4, ip);
    expect(list.text).toContain('Hidden Media Service');
    const key = rowKey(list.text, 'Hidden Media Service');

    // Hide the occurrence by moving its event to a presbyter-only audience
    // after the list was read; opening the stale row enters the real USSD
    // service -> member media read path, which answers 404 for the now-hidden
    // occurrence and maps it to an empty list.
    const [presbyters] = await harness.db.query<{ id: string }>(
      `select id from audiences where system_key = 'presbyters'`,
    );
    await replaceEventAudiences(harness.db, event.eventId, [presbyters!.id]);
    const detail = await frame(started.sessionId, phone, key, 5, ip);
    expect(detail.state).toBe('activities.event');
    expect(detail.text).toContain('Hidden Media Service');
    expect(detail.text).not.toContain('3 Media');
    expect(detail.text).not.toContain('Hidden brochure');
    expect(detail.text).not.toContain('bit.ly');
    expect(detail.options.map((option) => option.key)).not.toContain('3');

    const refused = await frame(started.sessionId, phone, '3', 6, ip);
    expect(refused.state).toBe('activities.event');
    expect(refused.text).toContain('Invalid');
    expect(refused.text).not.toContain('Hidden brochure');

    // The same hidden occurrence answers 404 on the member-scoped media read.
    const read = await request(app)
      .get(`/v1/members/M-UM-HIDDEN/occurrences/${event.occurrenceId}/media`)
      .set(readHeaders);
    expect(read.status).toBe(404);

    // A fresh Activities read no longer lists the hidden event either.
    const freshStart = await startFrame(phone, '10.70.5.2', 1);
    const freshMenu = await frame(freshStart.sessionId, phone, '2', 2, '10.70.5.2');
    await frame(freshStart.sessionId, phone, '8', 3, '10.70.5.2');
    const freshList = await frame(
      freshStart.sessionId,
      phone,
      ddmmyyyy(hiddenDate),
      4,
      '10.70.5.2',
    );
    expect(freshMenu.state).toBe('activities');
    expect(freshList.text).not.toContain('Hidden Media Service');
  });

  it('renders the occurrence-media trigger inbox body with the title and short host/path (no scheme) at 182 and Nalo 120', async () => {
    const date = shiftDate(today, 22);
    const event = await seedMediaEvent('Inbox Media', { date });
    await createMember('M-UM-INBOX', '0814 000 9001');
    await createMember('M-UM-INBOX-N', '0814 000 9002');
    await seedPlanInForce(harness.db, app, event.eventId, {
      schedule: DEFAULT_SCHEDULE,
      content: {
        kinds: {
          ...DEFAULT_CONTENT.kinds,
          media_posted: {
            sms: { bodyText: '{{mediaTitle}} {{mediaUrl}}' },
            ussd: { bodyText: '{{mediaTitle}}\n{{mediaUrl}}' },
          },
        },
      },
    });
    const item = await createLink(event.eventId, event.occurrenceId, 'Order of service');
    const posted = await postMedia(event.eventId, event.occurrenceId, item.id);
    expect(posted.notice.status).toBe('queued');
    expect(posted.notice.instanceId).toBeTruthy();
    await fanOutInstance(
      harness.db,
      posted.notice.instanceId!,
      { publicBaseUrl: 'https://api.example.test', mediaShortBaseUrl: 'https://bit.ly' },
      new Date(`${today}T12:00:00.000Z`),
    );
    const [message] = await harness.db.query<{ body_text: string }>(
      `select m.body_text
         from notification_messages m
         join members mem on mem.id = m.member_id
        where m.instance_id = $1 and mem.member_no = 'M-UM-INBOX'`,
      [posted.notice.instanceId],
    );
    expect(message?.body_text).toContain('Order of service');
    expect(message?.body_text).toContain(`bit.ly/${item.shortToken}`);
    expect(message?.body_text).not.toContain('https://');

    const phone = '0814 000 9001';
    const ip = '10.70.4.1';
    const session = await startFrame(phone, ip);
    const inbox = await frame(session.sessionId, phone, '5', 2, ip);
    expect(inbox.state).toBe('notifications');
    const key = rowKey(inbox.text, 'Inbox Media');
    const summary = await frame(session.sessionId, phone, key, 3, ip);
    expect(summary.state).toBe('notifications.item');
    const body = await frame(session.sessionId, phone, '1', 4, ip);
    expect(body.state).toBe('notifications.body');
    expect(body.text).toContain('Order of service');
    expect(body.text).toContain(`bit.ly/${item.shortToken}`);
    expect(body.text).not.toContain('https://');
    expect(body.text.length).toBeLessThanOrEqual(182);
    expect(isGsm7(body.text)).toBe(true);

    // Nalo 120 keeps the same title and short link on one page.
    const naloPhone = '0814 000 9002';
    const sid = `nalo-inbox-${Date.now()}`;
    await naloFrame(naloPhone, sid, '', '10.70.4.2', true);
    const nInbox = await naloFrame(naloPhone, sid, '5', '10.70.4.2');
    expect(nInbox.body.MSG).toContain('Inbox Media');
    const nKey = rowKey(nInbox.body.MSG as string, 'Inbox Media');
    const nSummary = await naloFrame(naloPhone, sid, nKey, '10.70.4.2');
    expect(nSummary.body.MSG).toContain('1 Open');
    const nBody = await naloFrame(naloPhone, sid, '1', '10.70.4.2');
    expect(nBody.body.MSG).toContain('Order of service');
    expect(nBody.body.MSG).toContain(`bit.ly/${item.shortToken}`);
    expect(nBody.body.MSG).not.toContain('https://');
    expect((nBody.body.MSG as string).length).toBeLessThanOrEqual(120);
    expect(isGsm7(nBody.body.MSG as string)).toBe(true);
  });
});
