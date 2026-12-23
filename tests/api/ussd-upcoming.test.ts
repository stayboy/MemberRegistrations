import { createHmac } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedTemplate } from '../helpers/notification-fixtures.js';
import type { Db } from '../../src/db/sql.js';

/**
 * The USSD Upcoming list (round 3): caller-only materialised scheduled sends
 * within the 90-day horizon on active events, rows of event - kind - send_at's
 * UTC date, send-time skip gates, soonest-first paging, inert rows, and the
 * silent stale return while Notifications is blocked.
 */

const USSD_SECRET = 'test-ussd-gateway-secret-16';
const USSD_PHONE_PEPPER = 'test-ussd-phone-pepper-16';
const DAY_MS = 24 * 60 * 60 * 1000;

function dateOffset(days: number): string {
  return new Date(Date.now() + days * DAY_MS).toISOString().slice(0, 10);
}

function instant(days: number, hour: number, minute = 0): string {
  return `${dateOffset(days)}T${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}:00.000Z`;
}

function compactDate(date: string): string {
  const [, m, d] = date.split('-').map(Number);
  const months = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec',
  ];
  return `${d} ${months[m! - 1]}`;
}

interface Session {
  sessionId: string;
  phone: string;
  ip: string;
  seq: number;
}

let nonceSeq = 0;

function makeUssd(app: TestApp['app']) {
  function signed(body: Record<string, unknown>, ip: string) {
    const raw = JSON.stringify(body);
    const timestamp = String(Math.floor(Date.now() / 1000));
    nonceSeq += 1;
    const nonce = `upcoming-nonce-${String(nonceSeq).padStart(8, '0')}`;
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
    return { sessionId: response.body.sessionId as string, phone, ip, seq: 2 };
  }

  async function send(session: Session, input: string) {
    const response = await signed(
      { phone: session.phone, sessionId: session.sessionId, input, seq: session.seq },
      session.ip,
    );
    session.seq += 1;
    expect(response.status).toBe(200);
    return response.body as {
      text: string;
      state: string;
      done: boolean;
      options: Array<{ key: string; label: string }>;
    };
  }

  return { start, send };
}

async function createMember(
  app: TestApp['app'],
  memberNo: string,
  phone: string,
  extra: { email?: string; guardianMemberNo?: string; morePhones?: string[] } = {},
) {
  const contacts = phone ? [{ kind: 'phone', value: phone }] : [];
  for (const value of extra.morePhones ?? []) contacts.push({ kind: 'phone', value });
  if (extra.email) contacts.push({ kind: 'email', value: extra.email });
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: memberNo,
      lastName: 'Upcoming',
      joinedOn: '2020-01-01',
      contacts,
      ...(extra.guardianMemberNo ? { guardianMemberNo: extra.guardianMemberNo } : {}),
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function seedPlan(db: Db, eventId: string) {
  const template = await seedTemplate(db);
  const [plan] = await db.query<{ id: string }>(
    `insert into notification_plans (event_id, created_by, updated_by)
     values ($1, 'seed', 'seed') returning id`,
    [eventId],
  );
  await db.query(
    `insert into notification_plan_revisions
       (plan_id, revision, status, template_id, template_revision, made_in_force_by, created_by, updated_by)
     values ($1, 1, 'in_force', $2, $3, 'seed', 'seed', 'seed')`,
    [plan!.id, template.templateId, template.revision],
  );
  const [slot] = await db.query<{ id: string }>(
    `insert into notification_plan_slots
       (plan_id, revision, kind, anchor, offset_minutes, sort_order, slot_id, position_in_kind, kind_count)
     values ($1, 1, 'announce', 'revision', 0, 0, 'slot_announce', 1, 1) returning id`,
    [plan!.id],
  );
  return { planId: plan!.id, slotId: slot!.id };
}

interface InstanceInput {
  planId: string;
  slotId?: string;
  kind: 'announce' | 'reminder' | 'starts' | 'last' | 'change';
  sendAt: string;
  occurrenceId?: string;
  occurrenceDate?: string;
  status?: string;
}

async function addInstance(db: Db, input: InstanceInput): Promise<string> {
  if (input.kind === 'change') {
    const [notice] = await db.query<{ id: string }>(
      `insert into notification_change_notices (plan_id, title, body_text, published_by)
       values ($1, 'Changed', 'The event changed.', 'seed') returning id`,
      [input.planId],
    );
    const [row] = await db.query<{ id: string }>(
      `insert into notification_slot_instances
         (plan_id, change_notice_id, kind, revision, occurrence_id, occurrence_date, send_at, status)
       values ($1, $2, 'change', 1, $3, $4, $5, $6) returning id`,
      [
        input.planId,
        notice!.id,
        input.occurrenceId ?? null,
        input.occurrenceDate ?? input.sendAt.slice(0, 10),
        input.sendAt,
        input.status ?? 'scheduled',
      ],
    );
    return row!.id;
  }
  const [row] = await db.query<{ id: string }>(
    `insert into notification_slot_instances
       (plan_id, slot_id, kind, revision, occurrence_id, occurrence_date, send_at, status)
     values ($1, $2, $3, 1, $4, $5, $6, $7) returning id`,
    [
      input.planId,
      input.slotId,
      input.kind,
      input.occurrenceId ?? null,
      input.occurrenceDate ?? input.sendAt.slice(0, 10),
      input.sendAt,
      input.status ?? 'scheduled',
    ],
  );
  return row!.id;
}

async function openUpcoming(
  ussd: ReturnType<typeof makeUssd>,
  phone: string,
  ip: string,
): Promise<{
  session: Session;
  inbox: { text: string; state: string };
  upcoming: { text: string; state: string };
}> {
  const session = await ussd.start(phone, ip);
  const inbox = await ussd.send(session, '5');
  expect(inbox.state).toBe('notifications');
  expect(inbox.text).toContain('7 Upcoming');
  expect(inbox.text).toContain('8 Profile');
  const upcoming = await ussd.send(session, '7');
  expect(upcoming.state).toBe('notifications.upcoming');
  return { session, inbox, upcoming };
}

async function allPages(
  ussd: ReturnType<typeof makeUssd>,
  session: Session,
  first?: { text: string; state: string },
): Promise<string[]> {
  const pages: string[] = [];
  let current = first ?? (await ussd.send(session, '7'));
  pages.push(current.text);
  while (current.text.split('\n').includes('0 More')) {
    current = await ussd.send(session, '0');
    pages.push(current.text);
  }
  return pages;
}

describe('Upcoming content, caller targeting, ordering and paging', () => {
  let harness: TestApp;
  let ussd: ReturnType<typeof makeUssd>;
  const PHONE = {
    a: '0801 700 0001',
    a2: '0801 700 0011',
    a3: '0801 700 0021',
    b: '0801 700 0002',
    empty: '0801 700 0003',
  };
  const dates = {
    tie: dateOffset(3),
    starts: dateOffset(4),
    last: dateOffset(5),
    change: dateOffset(6),
    birthdayA: dateOffset(7),
    birthdayB: dateOffset(8),
    birthdayD: dateOffset(9),
  };

  beforeAll(async () => {
    harness = await createTestApp({
      ussd: { gatewaySecret: USSD_SECRET, phonePepper: USSD_PHONE_PEPPER },
    });
    const app = harness.app;
    ussd = makeUssd(app);
    const memberA = await createMember(app, 'M-UP-A', PHONE.a, {
      morePhones: [PHONE.a2, PHONE.a3],
    });
    await createMember(app, 'M-UP-B', PHONE.b);
    await createMember(app, 'M-UP-D', '', { guardianMemberNo: 'M-UP-A' });
    await createMember(app, 'M-UP-EMPTY', PHONE.empty);
    // The empty caller joined after every seeded event date, so no ordinary
    // audience includes them and their Upcoming list is genuinely empty.
    await harness.db.query(`update members set joined_on = $1 where member_no = 'M-UP-EMPTY'`, [
      dateOffset(60),
    ]);

    const harvest = await seedEvent(harness.db, {
      name: 'Annual Harvest Gathering',
      startDate: dateOffset(20),
      endDate: dateOffset(20),
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date: dateOffset(20) }],
    });
    const harvestPlan = await seedPlan(harness.db, harvest.eventId);
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'announce',
      sendAt: instant(2, 10),
    });
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'reminder',
      sendAt: instant(3, 10),
    });
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'starts',
      sendAt: instant(4, 10),
    });
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'last',
      sendAt: instant(5, 10),
    });
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'change',
      sendAt: instant(6, 10),
    });
    // Not listed: sent, cancelled, failed, past, beyond the 90-day horizon.
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'reminder',
      sendAt: instant(2, 11),
      status: 'sent',
    });
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'reminder',
      sendAt: instant(2, 12),
      status: 'cancelled',
    });
    await addInstance(harness.db, {
      ...harvestPlan,
      kind: 'reminder',
      sendAt: instant(2, 13),
      status: 'failed',
    });
    await addInstance(harness.db, { ...harvestPlan, kind: 'reminder', sendAt: instant(-1, 10) });
    await addInstance(harness.db, { ...harvestPlan, kind: 'reminder', sendAt: instant(120, 10) });

    // Same send_at as the harvest reminder: 'Alpha Event' sorts before it.
    const alpha = await seedEvent(harness.db, {
      name: 'Alpha Event',
      startDate: dateOffset(21),
      endDate: dateOffset(21),
      sessions: [{ date: dateOffset(21) }],
    });
    const alphaPlan = await seedPlan(harness.db, alpha.eventId);
    await addInstance(harness.db, { ...alphaPlan, kind: 'announce', sendAt: instant(3, 10) });

    const presbyters = await seedEvent(harness.db, {
      name: 'Presbyters Only',
      startDate: dateOffset(20),
      endDate: dateOffset(20),
      presbyterOnly: true,
      sessions: [{ date: dateOffset(20) }],
    });
    const presbytersPlan = await seedPlan(harness.db, presbyters.eventId);
    await addInstance(harness.db, { ...presbytersPlan, kind: 'announce', sendAt: instant(2, 15) });

    const archived = await seedEvent(harness.db, {
      name: 'Archived Event',
      startDate: dateOffset(20),
      endDate: dateOffset(20),
      status: 'archived',
      sessions: [{ date: dateOffset(20) }],
    });
    const archivedPlan = await seedPlan(harness.db, archived.eventId);
    await addInstance(harness.db, { ...archivedPlan, kind: 'announce', sendAt: instant(2, 20) });

    // Member-date event: only the caller's own occurrence appears.
    const birthdays = await seedEvent(harness.db, {
      name: 'Birthdays',
      startDate: dateOffset(20),
      endDate: dateOffset(20),
      sessions: [{ date: dateOffset(20) }],
    });
    await harness.db.query(
      `update events
          set event_type = 'non_attended', occurrence_source = 'member_date',
              member_date_field = 'dob', start_date = $2, end_date = null
        where id = $1`,
      [birthdays.eventId, dateOffset(1)],
    );
    await harness.db.query('delete from event_occurrences where event_id = $1', [
      birthdays.eventId,
    ]);
    const [memberB] = await harness.db.query<{ id: string }>(
      `select id from members where member_no = 'M-UP-B'`,
    );
    const [memberD] = await harness.db.query<{ id: string }>(
      `select id from members where member_no = 'M-UP-D'`,
    );
    const birthdayRows = [
      { memberId: memberA, date: dates.birthdayA, sendAt: instant(7, 10) },
      { memberId: memberB!.id, date: dates.birthdayB, sendAt: instant(8, 10) },
      { memberId: memberD!.id, date: dates.birthdayD, sendAt: instant(9, 10) },
    ];
    const birthdayPlan = await seedPlan(harness.db, birthdays.eventId);
    for (const row of birthdayRows) {
      const [occurrence] = await harness.db.query<{ id: string }>(
        `insert into event_occurrences (event_id, date, status, member_id)
         values ($1, $2, 'scheduled', $3) returning id`,
        [birthdays.eventId, row.date, row.memberId],
      );
      await addInstance(harness.db, {
        ...birthdayPlan,
        kind: 'announce',
        sendAt: row.sendAt,
        occurrenceId: occurrence!.id,
        occurrenceDate: row.date,
      });
    }
  });

  afterAll(async () => {
    await harness.close();
  });

  it('lists the caller-only rows soonest first with deterministic ties, 0 More at 182, and inert rows', async () => {
    const { session, upcoming } = await openUpcoming(ussd, PHONE.a, '10.12.0.1');
    const expectedPages = [
      [
        'Upcoming',
        `Annual Harvest... - Notice - ${compactDate(dateOffset(2))}`,
        `Alpha Event - Notice - ${compactDate(dates.tie)}`,
        `Annual Harvest... - Reminder - ${compactDate(dates.tie)}`,
        '0 More',
        '9 Back',
        '00 Main',
      ],
      [
        'Upcoming',
        `Annual Harvest... - Starts - ${compactDate(dates.starts)}`,
        `Annual Harvest... - Last call - ${compactDate(dates.last)}`,
        `Annual Harvest... - Change - ${compactDate(dates.change)}`,
        '0 More',
        '9 Back',
        '00 Main',
      ],
      ['Upcoming', `Birthdays - Notice - ${compactDate(dates.birthdayA)}`, '9 Back', '00 Main'],
    ];
    expect(upcoming.text).toBe(expectedPages[0]!.join('\n'));
    expect(upcoming.text).not.toMatch(/\d{1,2}:\d{2}/);

    const pages = [upcoming.text];
    let page = await ussd.send(session, '0');
    expect(page.state).toBe('notifications.upcoming');
    pages.push(page.text);
    expect(page.text).toBe(expectedPages[1]!.join('\n'));
    page = await ussd.send(session, '0');
    expect(page.state).toBe('notifications.upcoming');
    pages.push(page.text);
    expect(page.text).toBe(expectedPages[2]!.join('\n'));
    expect(page.text).not.toContain('0 More');

    // Every non-scheduled, archived, presbyter-only and another member's
    // member-date row is absent from the whole list.
    const text = pages.join('\n');
    expect(text).not.toContain('Presbyters Only');
    expect(text).not.toContain('Archived Event');
    expect(
      pages.flatMap((entry) => entry.split('\n')).filter((line) => line.startsWith('Birthdays')),
    ).toHaveLength(1);
    expect(text).not.toContain('Other birthday');

    // Inert rows: pressing a row key answers Invalid and stays on Upcoming.
    const inert = await ussd.send(session, '1');
    expect(inert.state).toBe('notifications.upcoming');
    expect(inert.text).toContain('Invalid');
    expect(inert.options.some((option) => option.key === '1')).toBe(false);
  });

  it('returns to the inbox with 9 and to the main menu with 00', async () => {
    const { session } = await openUpcoming(ussd, PHONE.a2, '10.12.0.2');
    const back = await ussd.send(session, '9');
    expect(back.state).toBe('notifications');
    const main = await ussd.send(session, '00');
    expect(main.state).toBe('main');
  });

  it('shows Upcoming + Nothing upcoming with the standard footer only for an empty caller', async () => {
    const { upcoming } = await openUpcoming(ussd, PHONE.empty, '10.12.0.3');
    expect(upcoming.text).toBe(['Upcoming', 'Nothing upcoming', '9 Back', '00 Main'].join('\n'));
  });

  it('returns a stale Upcoming frame silently to the main menu when Notifications is blocked', async () => {
    const { session } = await openUpcoming(ussd, PHONE.a3, '10.12.0.4');
    const blocked = await request(harness.app)
      .post('/v1/ussd-menu/block')
      .set(writeHeaders)
      .send({
        screenKeys: [
          'notifications.inbox',
          'notifications.item',
          'notifications.settings',
          'notifications.upcoming',
        ],
        reason: 'Carrier budget',
      });
    expect(blocked.status).toBe(200);
    const stale = await ussd.send(session, '1');
    expect(stale.state).toBe('main');
    expect(stale.text.split('\n')).toEqual([
      'Main',
      '1 Offerings',
      '2 Activities',
      '3 Attendance',
      '4 Welfare',
      '5 Profile',
      '6 Exit',
    ]);
    expect(stale.text).not.toContain('Upcoming');
    expect(stale.text).not.toContain('Invalid');
    expect(stale.text).not.toContain('Carrier');
  });
});

describe('Upcoming send-time skip gates', () => {
  let harness: TestApp;
  let ussd: ReturnType<typeof makeUssd>;
  const PHONE = {
    gate: '0801 800 0001',
    cad: '0801 800 0002',
    opt: '0801 800 0003',
  };

  beforeAll(async () => {
    harness = await createTestApp({
      ussd: { gatewaySecret: USSD_SECRET, phonePepper: USSD_PHONE_PEPPER },
    });
    const app = harness.app;
    ussd = makeUssd(app);
    const gate = await createMember(app, 'M-GATE', PHONE.gate, {
      email: 'gate@example.test',
    });
    const cad = await createMember(app, 'M-CAD', PHONE.cad);
    const opt = await createMember(app, 'M-OPT', PHONE.opt);

    await harness.db.query(
      `insert into member_notification_settings
         (member_id, quiet_from, quiet_hours, updated_by, updated_source)
       values ($1, '00:00', 4, 'seed', 'admin')`,
      [gate],
    );
    await harness.db.query(
      `insert into member_notification_settings
         (member_id, cadence, updated_by, updated_source)
       values ($1, 'essential', 'seed', 'admin')`,
      [cad],
    );
    await harness.db.query(
      `insert into member_notification_settings
         (member_id, life_event_opt_out, updated_by, updated_source)
       values ($1, true, 'seed', 'admin')`,
      [opt],
    );

    const eventWith = async (name: string) => {
      const seeded = await seedEvent(harness.db, {
        name,
        startDate: dateOffset(20),
        endDate: dateOffset(20),
        sessions: [{ date: dateOffset(20) }],
      });
      return { eventId: seeded.eventId, ...(await seedPlan(harness.db, seeded.eventId)) };
    };

    // Visible: the event mute and the SMS block both expire BEFORE send_at;
    // the email destination is unblocked, so the send is shown.
    const visible = await eventWith('Visible Event');
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source)
       values ($1, 'event', $2, 'Visible Event', 30, $3, 'seed', 'admin')`,
      [gate, visible.eventId, instant(2, 9)],
    );
    await harness.db.query(
      `insert into member_channel_blocks
         (member_id, channel, duration_days, expires_at, created_by, source)
       values ($1, 'sms', 30, $2, 'seed', 'admin')`,
      [gate, instant(2, 9)],
    );
    await addInstance(harness.db, { ...visible, kind: 'announce', sendAt: instant(2, 10) });

    // Muted after the send instant: dropped.
    const muted = await eventWith('Muted Event');
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source)
       values ($1, 'event', $2, 'Muted Event', 30, $3, 'seed', 'admin')`,
      [gate, muted.eventId, instant(3, 10)],
    );
    await addInstance(harness.db, { ...muted, kind: 'announce', sendAt: instant(2, 10) });

    // Period mute after the send instant: dropped.
    const period = await eventWith('Period Event');
    await harness.db.query(
      `update events set period_id = 'gate-period', period_name = 'Gate Period' where id = $1`,
      [period.eventId],
    );
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source)
       values ($1, 'period', 'gate-period', 'Gate Period', 30, $2, 'seed', 'admin')`,
      [gate, instant(3, 10)],
    );
    await addInstance(harness.db, { ...period, kind: 'announce', sendAt: instant(2, 10) });

    // Every reachable channel blocked at send: the SMS block (expires day 2 at
    // 09:00) and a live email block cover this day-1 send; both have expired by
    // the day-2 Visible Event send, which therefore stays visible.
    const blocked = await eventWith('Blocked Event');
    await harness.db.query(
      `insert into member_channel_blocks
         (member_id, channel, duration_days, expires_at, created_by, source)
       values ($1, 'email', 30, $2, 'seed', 'admin')`,
      [gate, instant(1, 20)],
    );
    await addInstance(harness.db, { ...blocked, kind: 'announce', sendAt: instant(1, 12) });

    // Quiet-held: remains on the slot's send_at date with no marker.
    const quiet = await eventWith('Quiet Event');
    await addInstance(harness.db, { ...quiet, kind: 'announce', sendAt: instant(2, 1) });

    // Narrowed event mute: announce stays, reminder is dropped.
    const narrow = await eventWith('Narrow Mute Event');
    await harness.db.query(
      `insert into notification_mutes
         (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
          created_by, source, kinds)
       values ($1, 'event', $2, 'Narrow Mute Event', 30, $3, 'seed', 'admin',
               array['reminder'])`,
      [gate, narrow.eventId, instant(20, 10)],
    );
    await addInstance(harness.db, { ...narrow, kind: 'announce', sendAt: instant(14, 10) });
    await addInstance(harness.db, { ...narrow, kind: 'reminder', sendAt: instant(14, 11) });

    // Cadence: essential drops the reminder, keeps the announce.
    const cadence = await eventWith('Cadence Event');
    await addInstance(harness.db, { ...cadence, kind: 'announce', sendAt: instant(2, 11) });
    await addInstance(harness.db, { ...cadence, kind: 'reminder', sendAt: instant(2, 12) });

    // Member-date opt-out: the caller's own birthday notice is dropped.
    const optEvent = await eventWith('Opt Out Birthdays');
    await harness.db.query(
      `update events
          set event_type = 'non_attended', occurrence_source = 'member_date',
              member_date_field = 'dob', start_date = $2, end_date = null
        where id = $1`,
      [optEvent.eventId, dateOffset(1)],
    );
    await harness.db.query('delete from event_occurrences where event_id = $1', [optEvent.eventId]);
    const [occurrence] = await harness.db.query<{ id: string }>(
      `insert into event_occurrences (event_id, date, status, member_id)
       values ($1, $2, 'scheduled', $3) returning id`,
      [optEvent.eventId, dateOffset(5), opt],
    );
    await addInstance(harness.db, {
      ...optEvent,
      kind: 'announce',
      sendAt: instant(5, 10),
      occurrenceId: occurrence!.id,
      occurrenceDate: dateOffset(5),
    });
  });

  afterAll(async () => {
    await harness.close();
  });

  it('evaluates every skip gate at the send instant and keeps quiet-held rows on their date', async () => {
    const { session, upcoming } = await openUpcoming(ussd, PHONE.gate, '10.13.0.1');
    const pages = await allPages(ussd, session, {
      text: upcoming.text,
      state: 'notifications.upcoming',
    });
    const allText = pages.join('\n');
    expect(pages[0]!.split('\n')).toEqual([
      'Upcoming',
      `Quiet Event - Notice - ${compactDate(dateOffset(2))}`,
      `Visible Event - Notice - ${compactDate(dateOffset(2))}`,
      `Cadence Event - Notice - ${compactDate(dateOffset(2))}`,
      '0 More',
      '9 Back',
      '00 Main',
    ]);
    expect(allText).toContain('Cadence Event - Reminder');
    expect(allText).toContain('Narrow Mute Event - Notice');
    expect(allText).not.toContain('Narrow Mute Event - Reminder');
    expect(allText).not.toContain('Muted Event');
    expect(allText).not.toContain('Period Event');
    expect(allText).not.toContain('Blocked Event');
    expect(allText).not.toContain('Opt Out Birthdays');
    // Quiet-held row stays on its slot date with no marker or channel.
    const quietLine = pages[0]!.split('\n').find((line) => line.startsWith('Quiet Event'))!;
    expect(quietLine).toBe(`Quiet Event - Notice - ${compactDate(dateOffset(2))}`);
  });

  it('filters a reminder for an essential-cadence member while keeping the announce', async () => {
    const { session, upcoming } = await openUpcoming(ussd, PHONE.cad, '10.13.0.2');
    const pages = await allPages(ussd, session, {
      text: upcoming.text,
      state: 'notifications.upcoming',
    });
    const allText = pages.join('\n');
    expect(allText).toContain('Cadence Event - Notice');
    expect(allText).not.toContain('Cadence Event - Reminder');
    expect(allText).toContain('Visible Event - Notice');
  });

  it('drops the member-date notice for a caller with life_event_opt_out', async () => {
    const { session, upcoming } = await openUpcoming(ussd, PHONE.opt, '10.13.0.3');
    const pages = await allPages(ussd, session, {
      text: upcoming.text,
      state: 'notifications.upcoming',
    });
    const allText = pages.join('\n');
    expect(allText).toContain('Visible Event - Notice');
    expect(allText).not.toContain('Opt Out Birthdays');
  });
});
