import { createHmac } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  capturingSenders,
  createTestApp,
  writeHeaders,
  type CapturingSenders,
  type TestApp,
} from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce } from '../helpers/notification-fixtures.js';
import { fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * The USSD notification screens (N-11, AC-20/AC-31): the member menu's entry,
 * the inbox and its pending head, the item summary and body, the shared
 * duration, the settings screens, and the mute and block writes. Assertions are
 * external: the frames, the persisted rows, the audit actor, the block's system
 * message and its one send, and the two refusals the repository raises.
 */

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';

let harness: TestApp;
let app: TestApp['app'];
let senders: CapturingSenders;
let nonceSeq = 0;

const PHONE = {
  inboxA: '0801 500 0001',
  inboxB: '0801 500 1001',
  readA: '0801 500 0002',
  readB: '0801 500 1002',
  muteA: '0801 500 0003',
  muteB: '0801 500 1003',
  muteC: '0801 500 2003',
  blockA: '0801 500 0004',
  blockB: '0801 500 1004',
  blockC: '0801 500 2004',
  ended: '0801 500 0005',
} as const;

let communionEventId: string;
let youthEventId: string;

function signed(body: Record<string, unknown>, ip: string) {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  nonceSeq += 1;
  const nonce = `notif-nonce-${String(nonceSeq).padStart(8, '0')}`;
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

async function createMember(memberNo: string, phones: string[], email?: string) {
  const contacts: Array<{ kind: string; value: string }> = phones.map((value) => ({
    kind: 'phone',
    value,
  }));
  if (email) contacts.push({ kind: 'email', value: email });
  const response = await request(app).post('/v1/members').set(writeHeaders).send({
    gender: 'female',
    dob: '1990-01-01',
    placeOfResidence: 'Accra',
    memberNo,
    firstName: memberNo,
    lastName: 'Reader',
    joinedOn: '2020-01-01',
    contacts,
  });
  expect(response.status).toBe(201);
  return response.body as { id: string; memberNo: string };
}

async function memberId(memberNo: string): Promise<string> {
  const [row] = await harness.db.query<{ id: string }>(
    `select id from members where member_no = $1`,
    [memberNo],
  );
  return row!.id;
}

/** One pending (or read) system notice, dated explicitly so the order is fixed. */
async function seedSystem(
  memberNo: string,
  title: string,
  createdAt: string,
  read = false,
): Promise<string> {
  const [row] = await harness.db.query<{ id: string }>(
    `insert into notification_messages (member_id, kind, title, body_text, created_at, read_at)
     values ($1, 'system', $2, $3, $4, $5)
     returning id`,
    [await memberId(memberNo), title, `${title} body`, createdAt, read ? createdAt : null],
  );
  return row!.id;
}

/** The leading key of the line containing `needle`, e.g. `2` from `2 Communion Week - ...`. */
function rowKey(text: string, needle: string): string {
  const line = text.split('\n').find((candidate) => candidate.includes(needle));
  expect(line, `no row naming ${needle} in: ${text}`).toBeTruthy();
  return line!.split(' ')[0]!;
}

beforeAll(async () => {
  senders = capturingSenders();
  harness = await createTestApp({
    ussd: { gatewaySecret: USSD_SECRET, phonePepper: USSD_PHONE_PEPPER },
    senders: senders.senders,
  });
  app = harness.app;

  // The mute fixture's owner is created before the plan fans out, so it is the
  // only member the two event notifications reach. Each member carries more
  // than one owned number: the session rate limit is per phone hash, and a long
  // walk would otherwise trip it.
  await createMember('M-USD-MUTE', [PHONE.muteA, PHONE.muteB, PHONE.muteC]);

  const communion = await seedEvent(harness.db, {
    name: 'Communion Service',
    startDate: '2026-12-06',
    endDate: '2026-12-06',
    startTime: '09:00',
    endTime: '12:00',
    sessions: [{ date: '2026-12-06' }],
  });
  communionEventId = communion.eventId;
  // The summary's `3 Mute this period` exists only when the event carries one.
  await harness.db.query(
    `update events set period_id = 'communion-week', period_name = 'Communion Week' where id = $1`,
    [communionEventId],
  );
  const youth = await seedEvent(harness.db, {
    name: 'Youth Night',
    startDate: '2026-12-07',
    endDate: '2026-12-07',
    startTime: '18:00',
    endTime: '20:00',
    sessions: [{ date: '2026-12-07' }],
  });
  youthEventId = youth.eventId;

  for (const [eventId, name] of [
    [communionEventId, 'Communion Service'],
    [youthEventId, 'Youth Night'],
  ] as const) {
    const made = await seedPlanInForce(harness.db, app, eventId, {
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content: {
        kinds: {
          announce: {
            sms: { bodyText: `${name} is on at the main hall.` },
            ussd: { bodyText: `${name} is on at the main hall. Bring a friend.` },
          },
        },
      },
    });
    await fanOutInstance(
      harness.db,
      made.instances[0]!.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
  }

  // Fix the order: the Communion message is the newest pending row.
  const muteMember = await memberId('M-USD-MUTE');
  await harness.db.query(
    `update notification_messages set created_at = '2026-12-08T10:00:00Z'
      where member_id = $1 and event_id = $2`,
    [muteMember, communionEventId],
  );
  await harness.db.query(
    `update notification_messages set created_at = '2026-12-07T10:00:00Z'
      where member_id = $1 and event_id = $2`,
    [muteMember, youthEventId],
  );

  await createMember('M-USD-INBOX', [PHONE.inboxA, PHONE.inboxB]);
  await createMember('M-USD-READ', [PHONE.readA, PHONE.readB]);
  await createMember(
    'M-USD-BLOCK',
    [PHONE.blockA, PHONE.blockB, PHONE.blockC],
    'ussd-block@example.test',
  );
  await createMember('M-USD-ENDED', [PHONE.ended]);
});

afterAll(async () => {
  await harness.close();
});

describe('the member menu', () => {
  it('puts Notifications before My Profile and keeps it off the anonymous menu', async () => {
    const member = await start(PHONE.inboxA, '10.9.0.1');
    expect(member.state).toBe('main');
    expect(member.text).toContain('4 Welfare');
    expect(member.text).toContain('5 Notifications');
    expect(member.text).toContain('6 Profile');
    expect(member.text).toContain('7 Exit');

    const anonymous = await start('0899 500 9001', '10.9.0.2');
    expect(anonymous.text).toContain('1 Register');
    expect(anonymous.text).not.toContain('Notifications');
  });
});

describe('the inbox', () => {
  beforeAll(async () => {
    // Five pending notices: the inbox trims to the two-row shape at both budgets.
    for (let index = 0; index < 5; index += 1) {
      await seedSystem('M-USD-INBOX', `Notice ${index + 1}`, `2026-12-0${index + 1}T09:00:00Z`);
    }
  });

  it('lists two rows, carries the pending head and pages with 0 More', async () => {
    const phone = PHONE.inboxA;
    const ip = '10.9.1.1';
    const session = await start(phone, ip);
    const inbox = await frame(session.sessionId, phone, '5', 2, ip);

    expect(inbox.state).toBe('notifications');
    expect(inbox.text.split('\n')[0]).toBe('Notifications - 5 new');
    expect(inbox.text).toContain('1 Notice 5 - 5 Dec');
    expect(inbox.text).toContain('2 Notice 4 - 4 Dec');
    expect(inbox.text).not.toContain('Notice 3 -');
    expect(inbox.text).toContain('0 More');
    expect(inbox.text).toContain('7 Upcoming');
    expect(inbox.text).toContain('8 Profile');

    const next = await frame(session.sessionId, phone, '0', 3, ip);
    expect(next.state).toBe('notifications');
    expect(next.text).toContain('1 Notice 3 - 3 Dec');
    expect(next.text).toContain('2 Notice 2 - 2 Dec');
    expect(next.text).toContain('0 More');

    const last = await frame(session.sessionId, phone, '0', 4, ip);
    expect(last.state).toBe('notifications');
    expect(last.text).toContain('1 Notice 1 - 1 Dec');
    expect(last.text).not.toContain('0 More');
    expect(last.text.length).toBeLessThanOrEqual(182);
  });

  it('drops the pending count to a plain Notifications head at zero', async () => {
    const phone = PHONE.inboxB;
    const ip = '10.9.1.2';
    await harness.db.query(
      `update notification_messages set read_at = now() where member_id = $1 and read_at is null`,
      [await memberId('M-USD-INBOX')],
    );
    const session = await start(phone, ip);
    const inbox = await frame(session.sessionId, phone, '5', 2, ip);
    expect(inbox.text.split('\n')[0]).toBe('Notifications');
    expect(inbox.text).not.toContain(' new');
  });
});

describe('the item summary and body', () => {
  it('renders a reminder kind like an event row with the mute actions', async () => {
    const phone = '0801 500 0099';
    const ip = '10.9.2.99';
    const member = await createMember('M-USD-REM', [phone]);
    await harness.db.query(
      `insert into notification_messages
         (member_id, kind, event_id, title, body_text, reminder_id, created_at)
       values ($1, 'reminder', $2, 'Building Fund', 'Pledge reminder body',
               'reminder:test-ussd', '2026-12-10T09:00:00Z')`,
      [member.id, communionEventId],
    );
    const session = await start(phone, ip);
    const inbox = await frame(session.sessionId, phone, '5', 2, ip);
    expect(inbox.state).toBe('notifications');
    const row = rowKey(inbox.text, 'Communion Service');
    const summary = await frame(session.sessionId, phone, row, 3, ip);
    expect(summary.state).toBe('notifications.item');
    expect(summary.text).toContain('2 Mute event');
    expect(summary.text).toContain('3 Mute period');
    expect(summary.text).toContain('4 Read');
  });

  it('marks read on Open, hides 4 afterwards and keeps the pending head honest', async () => {
    const phone = PHONE.readA;
    const ip = '10.9.2.1';
    const messageId = await seedSystem('M-USD-READ', 'First notice', '2026-12-06T09:00:00Z');
    const session = await start(phone, ip);

    const inbox = await frame(session.sessionId, phone, '5', 2, ip);
    expect(inbox.text.split('\n')[0]).toBe('Notifications - 1 new');

    const summary = await frame(session.sessionId, phone, '1', 3, ip);
    expect(summary.state).toBe('notifications.item');
    expect(summary.text).toContain('1 Open');
    expect(summary.text).toContain('4 Read');

    const body = await frame(session.sessionId, phone, '1', 4, ip);
    expect(body.state).toBe('notifications.body');
    expect(body.text).toContain('First notice body');

    const [row] = await harness.db.query<{ read_at: string | null }>(
      'select read_at::text as read_at from notification_messages where id = $1',
      [messageId],
    );
    expect(row!.read_at).not.toBeNull();

    const refreshed = await frame(session.sessionId, phone, '9', 5, ip);
    expect(refreshed.state).toBe('notifications');
    expect(refreshed.text.split('\n')[0]).toBe('Notifications');

    const again = await frame(session.sessionId, phone, '1', 6, ip);
    expect(again.state).toBe('notifications.item');
    expect(again.text).not.toContain('4 Read');
  });

  it('answers Gone when the message vanished between the list and the open', async () => {
    const phoneGone = PHONE.readB;
    const gone = await seedSystem('M-USD-READ', 'Doomed notice', '2026-12-09T09:00:00Z');
    const session = await start(phoneGone, '10.9.2.2');

    await frame(session.sessionId, phoneGone, '5', 2, '10.9.2.2');
    const summary = await frame(session.sessionId, phoneGone, '1', 3, '10.9.2.2');
    expect(summary.state).toBe('notifications.item');

    await harness.db.query('delete from notification_messages where id = $1', [gone]);
    const refused = await frame(session.sessionId, phoneGone, '1', 4, '10.9.2.2');

    expect(refused.state).toBe('notifications');
    expect(refused.text.split('\n')[0]).toBe('Gone');
  });
});

describe('the mute', () => {
  it('offers this period only when the event has one', async () => {
    const phone = PHONE.muteA;
    const ip = '10.9.3.9';
    // A fresh session's page 0: row 1 is Communion (with a period), row 2 is Youth Night (without).
    const fresh = await start(phone, ip);
    const inbox = await frame(fresh.sessionId, phone, '5', 2, ip);
    const youthRow = rowKey(inbox.text, 'Youth Night');
    const youth = await frame(fresh.sessionId, phone, youthRow, 3, ip);
    expect(youth.state).toBe('notifications.item');
    expect(youth.text).toContain('2 Mute event');
    expect(youth.text).not.toContain('Mute period');
  });

  it("mutes the event's period for 30 days with the USSD actor", async () => {
    const phone = PHONE.muteB;
    const ip = '10.9.3.1';
    const session = await start(phone, ip);
    await frame(session.sessionId, phone, '5', 2, ip);

    const summary = await frame(session.sessionId, phone, '1', 3, ip);
    expect(summary.state).toBe('notifications.item');
    expect(summary.text).toContain('2 Mute event');
    expect(summary.text).toContain('3 Mute period');
    expect(summary.text).toContain('4 Read');

    const duration = await frame(session.sessionId, phone, '3', 4, ip);
    expect(duration.state).toBe('notifications.duration');
    expect(duration.text).toContain('1 30 days');
    expect(duration.text).toContain('2 90 days');
    expect(duration.text).toContain('3 Year');

    const confirmed = await frame(session.sessionId, phone, '1', 5, ip);
    expect(confirmed.state).toBe('notifications.muted');
    expect(confirmed.text).toContain('Muted');
    expect(confirmed.text).toContain('Communion Week');

    const id = await memberId('M-USD-MUTE');
    const [mute] = await harness.db.query<Record<string, string | number>>(
      `select scope_type, scope_id, scope_name, duration_days, source, created_by
         from notification_mutes where member_id = $1 order by created_at desc limit 1`,
      [id],
    );
    expect(mute).toMatchObject({
      scope_type: 'period',
      scope_id: 'communion-week',
      scope_name: 'Communion Week',
      duration_days: 30,
      source: 'ussd',
      created_by: `member:M-USD-MUTE`,
    });

    const [audit] = await harness.db.query<Record<string, string | null>>(
      `select field, to_value, source, actor from notification_preference_events
        where member_id = $1 and field = 'mute_create' order by at desc limit 1`,
      [id],
    );
    expect(audit).toEqual({
      field: 'mute_create',
      to_value: 'period:communion-week',
      source: 'ussd',
      actor: 'member:M-USD-MUTE',
    });
  });

  it('unmutes from the muted list and records the self lift with no pair', async () => {
    const phone = PHONE.muteC;
    const ip = '10.9.3.2';
    const session = await start(phone, ip);
    await frame(session.sessionId, phone, '5', 2, ip);
    const profile = await frame(session.sessionId, phone, '8', 3, ip);
    expect(profile.state).toBe('profile');
    expect(profile.text).toContain('2 Muted notifications');
    const settings = await frame(session.sessionId, phone, '2', 4, ip);
    expect(settings.state).toBe('notifications.settings');
    expect(settings.text).toContain('1 Muted');
    expect(settings.text).toContain('2 Blocked');

    const mutes = await frame(session.sessionId, phone, '1', 5, ip);
    expect(mutes.state).toBe('notifications.muted_items');
    expect(mutes.text).toContain('Communion Week');
    const key = rowKey(mutes.text, 'Communion Week');

    const detail = await frame(session.sessionId, phone, key, 6, ip);
    expect(detail.state).toBe('notifications.mute');
    expect(detail.text).toContain('1 Unmute');

    const back = await frame(session.sessionId, phone, '1', 7, ip);
    expect(back.state).toBe('notifications.muted_items');
    expect(back.text).not.toContain('Communion Week');

    const id = await memberId('M-USD-MUTE');
    const [mute] = await harness.db.query<Record<string, string | null>>(
      `select revoked_at::text as revoked_at, revoked_by from notification_mutes
        where member_id = $1 and scope_id = 'communion-week'`,
      [id],
    );
    expect(mute!.revoked_at).not.toBeNull();
    expect(mute!.revoked_by).toBe('member:M-USD-MUTE');

    const [lift] = await harness.db.query<Record<string, string | null>>(
      `select field, source, actor, authorised_via, reference
         from notification_preference_events
        where member_id = $1 and field = 'mute_lift' order by at desc limit 1`,
      [id],
    );
    expect(lift).toEqual({
      field: 'mute_lift',
      source: 'ussd',
      actor: 'member:M-USD-MUTE',
      authorised_via: null,
      reference: null,
    });
  });

  it('answers Ended when a mute is lifted after it has expired', async () => {
    const ended = 'M-USD-ENDED';
    const phone = PHONE.ended;
    const ip = '10.9.3.3';
    const id = await memberId(ended);
    const [event] = await harness.db.query<{ id: string }>(
      'select id from events where name = $1',
      ['Youth Night'],
    );
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at, created_by, source)
       values ($1, 'event', $2, 'Youth Night', 30, now() + interval '30 days', $3, 'ussd')`,
      [id, event!.id, `member:${ended}`],
    );

    const session = await start(phone, ip);
    await frame(session.sessionId, phone, '5', 2, ip);
    await frame(session.sessionId, phone, '8', 3, ip);
    await frame(session.sessionId, phone, '2', 4, ip);
    const mutes = await frame(session.sessionId, phone, '1', 5, ip);
    const detail = await frame(session.sessionId, phone, rowKey(mutes.text, 'Youth Night'), 6, ip);
    expect(detail.state).toBe('notifications.mute');

    await harness.db.query(
      `update notification_mutes set expires_at = now() - interval '1 day'
        where member_id = $1 and revoked_at is null`,
      [id],
    );

    const refused = await frame(session.sessionId, phone, '1', 7, ip);
    expect(refused.state).toBe('notifications.muted_items');
    expect(refused.text.split('\n')[0]).toBe('Ended');
  });
});

describe('the settings and a block', () => {
  it('lists the two settings entries and no cadence picker', async () => {
    const phone = PHONE.blockB;
    const ip = '10.9.4.1';
    const session = await start(phone, ip);
    await frame(session.sessionId, phone, '5', 2, ip);
    await frame(session.sessionId, phone, '8', 3, ip);
    const settings = await frame(session.sessionId, phone, '2', 4, ip);
    expect(settings.state).toBe('notifications.settings');
    expect(settings.text).toContain('1 Muted');
    expect(settings.text).toContain('2 Blocked');
    expect(settings.text).not.toContain('Cadence');
    expect(settings.options.map((option) => option.key)).toEqual(['1', '2', '9', '00']);
  });

  it('blocks a channel, writes the system notice and sends it once', async () => {
    const phone = PHONE.blockA;
    const ip = '10.9.4.2';
    const before = senders.emails.length;
    const session = await start(phone, ip);
    await frame(session.sessionId, phone, '5', 2, ip);
    await frame(session.sessionId, phone, '8', 3, ip);
    await frame(session.sessionId, phone, '2', 4, ip);

    const blocked = await frame(session.sessionId, phone, '2', 5, ip);
    expect(blocked.state).toBe('notifications.blocked');
    expect(blocked.text).toContain('1 Add block');
    expect(blocked.text).toContain('None');

    const channels = await frame(session.sessionId, phone, '1', 6, ip);
    expect(channels.state).toBe('notifications.block_channel');
    expect(channels.text).toContain('1 Email');
    expect(channels.text).toContain('2 WhatsApp');
    expect(channels.text).toContain('3 SMS');
    expect(channels.text).not.toContain('USSD');

    const duration = await frame(session.sessionId, phone, '3', 7, ip);
    expect(duration.state).toBe('notifications.duration');
    const done = await frame(session.sessionId, phone, '1', 8, ip);
    expect(done.state).toBe('notifications.block_done');
    expect(done.text).toContain('SMS');
    expect(done.text).toContain('Blocked');
    expect(done.text).toContain('Inbox stays');

    const id = await memberId('M-USD-BLOCK');
    const [block] = await harness.db.query<Record<string, string | number>>(
      `select channel, duration_days, source, created_by,
              extract(epoch from (expires_at - created_at))::int as span_seconds
         from member_channel_blocks where member_id = $1`,
      [id],
    );
    expect(block).toMatchObject({
      channel: 'sms',
      duration_days: 30,
      source: 'ussd',
      created_by: 'member:M-USD-BLOCK',
      span_seconds: 30 * 86_400,
    });

    const [notice] = await harness.db.query<Record<string, string | null>>(
      `select kind, title, body_text, event_id, instance_id from notification_messages
        where member_id = $1 and kind = 'system'`,
      [id],
    );
    expect(notice).toMatchObject({ kind: 'system', title: 'SMS blocked', event_id: null });
    expect(notice!.body_text).toContain('Inbox messages still arrive');
    expect(notice!.body_text).toContain('blocked until');

    // One send, on the unblocked email channel, carrying the same sentence.
    expect(senders.emails.length - before).toBe(1);
    expect(senders.emails.at(-1)).toMatchObject({
      to: 'ussd-block@example.test',
      subject: 'SMS blocked',
    });
    expect(senders.emails.at(-1)!.body).toBe(notice!.body_text);

    // The back from the confirmation re-reads the inbox, so the notice is a row.
    const inbox = await frame(session.sessionId, phone, '9', 9, ip);
    expect(inbox.state).toBe('notifications');
    expect(inbox.text).toContain('SMS blocked');
  });

  it('unblocks from the blocked list', async () => {
    const phone = PHONE.blockC;
    const ip = '10.9.4.3';
    const session = await start(phone, ip);
    await frame(session.sessionId, phone, '5', 2, ip);
    await frame(session.sessionId, phone, '8', 3, ip);
    await frame(session.sessionId, phone, '2', 4, ip);
    const blocked = await frame(session.sessionId, phone, '2', 5, ip);
    expect(blocked.text).toContain('SMS');
    const key = rowKey(blocked.text, 'SMS');
    expect(key).toBe('2');

    const detail = await frame(session.sessionId, phone, key, 6, ip);
    expect(detail.state).toBe('notifications.block');
    expect(detail.text).toContain('1 Unblock');

    const back = await frame(session.sessionId, phone, '1', 7, ip);
    expect(back.state).toBe('notifications.blocked');
    expect(back.text).toContain('None');

    const id = await memberId('M-USD-BLOCK');
    const [block] = await harness.db.query<Record<string, string | null>>(
      'select revoked_at::text as revoked_at, revoked_by from member_channel_blocks where member_id = $1',
      [id],
    );
    expect(block!.revoked_at).not.toBeNull();
    expect(block!.revoked_by).toBe('member:M-USD-BLOCK');

    const [lift] = await harness.db.query<Record<string, string | null>>(
      `select field, source, actor, authorised_via from notification_preference_events
        where member_id = $1 and field = 'block_lift'`,
      [id],
    );
    expect(lift).toEqual({
      field: 'block_lift',
      source: 'ussd',
      actor: 'member:M-USD-BLOCK',
      authorised_via: null,
    });
  });
});
