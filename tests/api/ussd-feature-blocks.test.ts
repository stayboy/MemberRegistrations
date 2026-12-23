import { createHmac } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { USSD_DOMAINS, USSD_SCREEN_KEYS } from '../../src/ussd/screens.js';

/**
 * Admin USSD feature blocks (round 3, silent + bulk): the landing read, the
 * atomic block batch with its one required reason and per-screen audit rows,
 * the per-domain unblock with null-reason audit rows, and the member menu's
 * silent omission with renumbered keys and stale-session silent return.
 */

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';
const PHONE = '0801 600 0001';
const PHONE2 = '0801 600 0099';

let harness: TestApp;
let app: TestApp['app'];
let nonceSeq = 0;

function signed(body: Record<string, unknown>, ip: string) {
  const raw = JSON.stringify(body);
  const timestamp = String(Math.floor(Date.now() / 1000));
  nonceSeq += 1;
  const nonce = `menu-nonce-${String(nonceSeq).padStart(8, '0')}`;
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

async function start(ip: string, phone = PHONE) {
  const response = await signed({ phone, input: '', seq: 1 }, ip);
  expect(response.status).toBe(200);
  return response.body as { sessionId: string; text: string; state: string };
}

async function frame(sessionId: string, ip: string, input: string, seq: number, phone = PHONE) {
  const response = await signed({ phone, sessionId, input, seq }, ip);
  expect(response.status).toBe(200);
  return response.body as { text: string; state: string; done: boolean };
}

async function block(screenKeys: string[], reason: string | undefined, actor = 'admin-1') {
  return request(app)
    .post('/v1/ussd-menu/block')
    .set({ ...writeHeaders, 'X-Actor-Id': actor })
    .send({ screenKeys, ...(reason === undefined ? {} : { reason }) });
}

async function unblock(screenKey: string, actor = 'admin-2') {
  return request(app)
    .post('/v1/ussd-menu/unblock')
    .set({ ...writeHeaders, 'X-Actor-Id': actor })
    .send({ screenKey });
}

beforeAll(async () => {
  harness = await createTestApp({
    ussd: { gatewaySecret: USSD_SECRET, phonePepper: USSD_PHONE_PEPPER },
  });
  app = harness.app;
  const created = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo: 'M-USD-MENU',
      firstName: 'Ama',
      lastName: 'Menu',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: PHONE }],
    });
  expect(created.status).toBe(201);
  const second = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo: 'M-USD-MENU2',
      firstName: 'Akua',
      lastName: 'Menu',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: PHONE2 }],
    });
  expect(second.status).toBe(201);
});

afterAll(async () => {
  await harness.close();
});

describe('GET /v1/ussd-menu', () => {
  it('requires the bearer token', async () => {
    const response = await request(app).get('/v1/ussd-menu');
    expect(response.status).toBe(401);
  });

  it('returns the seven domains, twenty child screens and the audit, no-store', async () => {
    const response = await request(app).get('/v1/ussd-menu').set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.domains.map((domain: { key: string }) => domain.key)).toEqual(
      USSD_DOMAINS.map((domain) => domain.key),
    );
    expect(response.body.domains.map((domain: { label: string }) => domain.label)).toEqual([
      'Offerings',
      'Activities',
      'Attendance',
      'Welfare & Services',
      'Notifications',
      'My Profile',
      'Register',
    ]);
    expect(
      response.body.domains.reduce(
        (sum: number, domain: { screens: unknown[] }) => sum + domain.screens.length,
        0,
      ),
    ).toBe(20);
    expect(
      response.body.domains.flatMap((domain: { screens: Array<{ key: string }> }) =>
        domain.screens.map((screen) => screen.key),
      ),
    ).toEqual(USSD_SCREEN_KEYS);
    for (const domain of response.body.domains) {
      expect(domain).toMatchObject({ state: 'open', blockedCount: 0 });
      expect(domain.childCount).toBe(domain.screens.length);
      for (const screen of domain.screens) expect(screen.blocked).toBe(false);
    }
    expect(response.body.audit).toEqual([]);
    expect(response.body.auditTotal).toBe(0);
  });
});

describe('POST /v1/ussd-menu/block', () => {
  it('refuses a missing, blank or over-long reason with the settled codes and zero writes', async () => {
    const before = await request(app).get('/v1/ussd-menu').set(readHeaders);
    const missing = await block(['offerings.give'], undefined);
    expect(missing.status).toBe(422);
    expect(missing.body.code).toBe('reason_required');
    const blank = await block(['offerings.give'], '   ');
    expect(blank.status).toBe(422);
    expect(blank.body.code).toBe('reason_required');
    const tooLong = await block(['offerings.give'], 'x'.repeat(501));
    expect(tooLong.status).toBe(422);
    expect(tooLong.body.code).toBe('reason_too_long');
    const after = await request(app).get('/v1/ussd-menu').set(readHeaders);
    expect(after.body.domains).toEqual(before.body.domains);
    expect(after.body.audit).toEqual([]);
  });

  it('blocks a whole domain and one child in one batch: one audit row per screen sharing reason, actor and time', async () => {
    const response = await block(
      [
        'offerings.give',
        'offerings.pledge',
        'offerings.pledges',
        'offerings.payments',
        'notifications.upcoming',
      ],
      '  Carrier budget: trim menus  ',
      'admin-1',
    );
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.blocked).toEqual([
      'offerings.give',
      'offerings.pledge',
      'offerings.pledges',
      'offerings.payments',
      'notifications.upcoming',
    ]);
    expect(response.body.batchId).toMatch(/^[0-9a-f-]{36}$/);

    const landing = await request(app).get('/v1/ussd-menu').set(readHeaders);
    expect(landing.body.auditTotal).toBe(5);
    expect(landing.body.audit).toHaveLength(5);
    expect(
      landing.body.audit.every((row: { batchId: string }) => row.batchId === response.body.batchId),
    ).toBe(true);
    expect(new Set(landing.body.audit.map((row: { actor: string }) => row.actor))).toEqual(
      new Set(['admin-1']),
    );
    expect(new Set(landing.body.audit.map((row: { reason: string }) => row.reason))).toEqual(
      new Set(['Carrier budget: trim menus']),
    );
    expect(new Set(landing.body.audit.map((row: { at: string }) => row.at)).size).toBe(1);
    expect(new Set(landing.body.audit.map((row: { blocked: boolean }) => row.blocked))).toEqual(
      new Set([true]),
    );
    const offerings = landing.body.domains.find(
      (domain: { key: string }) => domain.key === 'offerings',
    );
    expect(offerings).toMatchObject({ state: 'blocked', blockedCount: 4, childCount: 4 });
    expect(offerings.screens.every((screen: { blocked: boolean }) => screen.blocked)).toBe(true);
    const notifications = landing.body.domains.find(
      (domain: { key: string }) => domain.key === 'notifications',
    );
    expect(notifications).toMatchObject({ state: 'partial', blockedCount: 1, childCount: 4 });
    expect(
      notifications.screens.find(
        (screen: { key: string }) => screen.key === 'notifications.upcoming',
      ).blocked,
    ).toBe(true);
    const auditRows = await harness.db.query<{
      screen_key: string;
      blocked: boolean;
      reason: string;
    }>('select screen_key, blocked, reason from ussd_feature_block_events order by screen_key');
    expect(auditRows).toHaveLength(5);
    expect(new Set(auditRows.map((row) => row.screen_key))).toEqual(
      new Set([
        'offerings.give',
        'offerings.pledge',
        'offerings.pledges',
        'offerings.payments',
        'notifications.upcoming',
      ]),
    );
  });

  it('refuses the whole batch atomically with 409 stale_selection when any key is blocked or unknown', async () => {
    const before = await request(app).get('/v1/ussd-menu').set(readHeaders);
    const alreadyBlocked = await block(['activities.today', 'offerings.give'], 'One more');
    expect(alreadyBlocked.status).toBe(409);
    expect(alreadyBlocked.body.code).toBe('stale_selection');
    const unknown = await block(['activities.today', 'no.such.screen'], 'One more');
    expect(unknown.status).toBe(409);
    expect(unknown.body.code).toBe('stale_selection');
    const after = await request(app).get('/v1/ussd-menu').set(readHeaders);
    expect(after.body.domains).toEqual(before.body.domains);
    expect(after.body.auditTotal).toBe(before.body.auditTotal);
    const activities = after.body.domains.find(
      (domain: { key: string }) => domain.key === 'activities',
    );
    expect(activities.blockedCount).toBe(0);
  });

  it('hides a blocked domain from the member menu silently, renumbering the remaining keys', async () => {
    const menu = await start('10.11.0.1');
    expect(menu.text).not.toContain('Offerings');
    expect(menu.text).not.toContain('blocked');
    expect(menu.text).not.toContain('Carrier');
    const lines = menu.text.split('\n');
    expect(lines).toEqual([
      'Main',
      '1 Activities',
      '2 Attendance',
      '3 Welfare',
      '4 Notifications',
      '5 Profile',
      '6 Exit',
    ]);
  });

  it('returns a stale session inside a blocked parent or child silently to the main menu', async () => {
    // A session opened before the block: eventually we also test a child.
    const fresh = await start('10.11.0.2');
    const notificationsOpen = await frame(fresh.sessionId, '10.11.0.2', '4', 2);
    expect(notificationsOpen.state).toBe('notifications');
    // Notifications is partial: 7 Upcoming is hidden, 8 Profile remains.
    expect(notificationsOpen.text).not.toContain('7 Upcoming');
    expect(notificationsOpen.text).toContain('8 Profile');
    const upcomingBlockedInput = await frame(fresh.sessionId, '10.11.0.2', '7', 3);
    expect(upcomingBlockedInput.state).toBe('notifications');
    expect(upcomingBlockedInput.text).toContain('Invalid');

    // An event detail screen in Activities: block Activities wholly while the
    // session sits on a child screen; the next input returns to main silently.
    const child = await frame(fresh.sessionId, '10.11.0.2', '9', 4);
    expect(child.state).toBe('main');
    const activities = await frame(fresh.sessionId, '10.11.0.2', '1', 5);
    expect(activities.state).toBe('activities');
    const blockedActivities = await block(
      ['activities.today', 'activities.week', 'activities.date'],
      'Pause',
    );
    expect(blockedActivities.status).toBe(200);
    const stale = await frame(fresh.sessionId, '10.11.0.2', '1', 6);
    expect(stale.state).toBe('main');
    expect(stale.text.split('\n')).toEqual([
      'Main',
      '1 Attendance',
      '2 Welfare',
      '3 Notifications',
      '4 Profile',
      '5 Exit',
    ]);
    expect(stale.text).not.toContain('Invalid');
    expect(stale.text).not.toContain('Pause');
    expect(stale.text).not.toContain('Activities');
  });

  it('returns a stale session inside a blocked child screen silently to main', async () => {
    const phone = '0801 600 0002';
    const created = await request(app)
      .post('/v1/members')
      .set(writeHeaders)
      .send({
        gender: 'female',
        dob: '1990-01-01',
        placeOfResidence: 'Accra',
        memberNo: 'M-USD-CHILD',
        firstName: 'Ada',
        lastName: 'Child',
        joinedOn: '2020-01-01',
        contacts: [{ kind: 'phone', value: phone }],
      });
    expect(created.status).toBe(201);
    const session = await start('10.11.0.3', phone);
    expect(session.text.split('\n')).toEqual([
      'Main',
      '1 Attendance',
      '2 Welfare',
      '3 Notifications',
      '4 Profile',
      '5 Exit',
    ]);
    // Notifications is partial: open the inbox (4), then sit on a message item
    // while blocking the Inbox child itself.
    const inbox = await frame(session.sessionId, '10.11.0.3', '3', 2, phone);
    expect(inbox.state).toBe('notifications');
    const blocked = await block(
      ['notifications.inbox', 'notifications.item', 'notifications.settings'],
      'Pause notices',
    );
    expect(blocked.status).toBe(200);
    const stale = await frame(session.sessionId, '10.11.0.3', '0', 3, phone);
    expect(stale.state).toBe('main');
    expect(stale.text.split('\n')).toEqual([
      'Main',
      '1 Attendance',
      '2 Welfare',
      '3 Profile',
      '4 Exit',
    ]);
    expect(stale.text).not.toContain('Invalid');
    expect(stale.text).not.toContain('Pause');
    expect(stale.text).not.toContain('Notifications');
  });
});

describe('POST /v1/ussd-menu/unblock', () => {
  it('unblocks one screen per unit, writing a null-reason audit row', async () => {
    const first = await unblock('offerings.give', 'admin-2');
    expect(first.status).toBe(200);
    expect(first.body.unblocked).toEqual(['offerings.give']);
    expect(first.body.batchId).toMatch(/^[0-9a-f-]{36}$/);

    const landing = await request(app).get('/v1/ussd-menu').set(readHeaders);
    const offerings = landing.body.domains.find(
      (domain: { key: string }) => domain.key === 'offerings',
    );
    expect(offerings).toMatchObject({ state: 'partial', blockedCount: 3, childCount: 4 });
    expect(
      offerings.screens.find((screen: { key: string }) => screen.key === 'offerings.give').blocked,
    ).toBe(false);
    const unblockedRows = landing.body.audit.filter(
      (row: { blocked: boolean; batchId: string }) =>
        row.blocked === false && row.batchId === first.body.batchId,
    );
    expect(unblockedRows).toHaveLength(1);
    expect(unblockedRows[0]).toMatchObject({
      screenKey: 'offerings.give',
      domain: 'offerings',
      reason: null,
      actor: 'admin-2',
      blocked: false,
    });
    // The newest entry is the unblock row, so the audit is newest first.
    expect(landing.body.audit[0].batchId).toBe(first.body.batchId);
    expect(landing.body.audit[0].blocked).toBe(false);

    // Unblock the remaining three screens of Offerings one by one.
    for (const screenKey of ['offerings.pledge', 'offerings.pledges', 'offerings.payments']) {
      const response = await unblock(screenKey, 'admin-2');
      expect(response.status).toBe(200);
      expect(response.body.unblocked).toEqual([screenKey]);
    }
    const after = await request(app).get('/v1/ussd-menu').set(readHeaders);
    const reopened = after.body.domains.find(
      (domain: { key: string }) => domain.key === 'offerings',
    );
    expect(reopened).toMatchObject({ state: 'open', blockedCount: 0 });

    const menu = await start('10.11.0.5', PHONE2);
    expect(menu.text.split('\n')).toEqual([
      'Main',
      '1 Offerings',
      '2 Attendance',
      '3 Welfare',
      '4 Profile',
      '5 Exit',
    ]);
  });

  it('refuses an unknown screen with 422 and a clean one with 409 stale_selection', async () => {
    const unknown = await unblock('not-a-screen');
    expect(unknown.status).toBe(422);
    const clean = await unblock('welfare.list');
    expect(clean.status).toBe(409);
    expect(clean.body.code).toBe('stale_selection');
  });
});

describe('the landing audit limit', () => {
  it('returns the latest 50 changes newest first', async () => {
    await harness.db.query('delete from ussd_feature_block_events');
    for (let index = 0; index < 55; index += 1) {
      const at = new Date(Date.UTC(2026, 11, 1, 0, 0, index)).toISOString();
      await harness.db.query(
        `insert into ussd_feature_block_events
           (screen_key, domain, blocked, actor, reason, batch_id, at)
         values ('profile.profile', 'profile', true, 'seeder', $1,
                 gen_random_uuid(), $2)`,
        [`reason-${index}`, at],
      );
    }
    const landing = await request(app).get('/v1/ussd-menu').set(readHeaders);
    expect(landing.body.audit).toHaveLength(50);
    expect(landing.body.auditTotal).toBe(55);
    expect(landing.body.audit[0].reason).toBe('reason-54');
    expect(landing.body.audit[49].reason).toBe('reason-5');
    expect(landing.body.audit[0].domainLabel).toBe('My Profile');
    expect(landing.body.audit[0].screenLabel).toBe('Profile');
  });
});
