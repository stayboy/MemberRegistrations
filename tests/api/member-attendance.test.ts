import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { reachableContacts } from '../helpers/member-fixtures.js';

let harness: TestApp;
let app: TestApp['app'];
const summaryEvent = new Map<number, string>();
const profileEvent = new Map<number, string>();
let ministryEventId: string;
let headcountEventId: string;

function day(offset: number): string {
  const now = new Date();
  const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  date.setUTCDate(date.getUTCDate() + offset);
  return date.toISOString().slice(0, 10);
}

async function createMember(
  memberNo: string,
  extra: Record<string, unknown> = {},
): Promise<string> {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: 'Member',
      lastName: memberNo,
      gender: 'female',
      joinedOn: day(-60),
      contacts: reachableContacts(),
      ...extra,
    });
  expect(response.status).toBe(201);
  return response.body.id as string;
}

async function createEvent(
  date: string,
  name: string,
  extra: Record<string, unknown> = {},
): Promise<string> {
  const response = await request(app)
    .post('/v1/events')
    .set(writeHeaders)
    .send({
      name,
      startTime: '09:00',
      venueType: 'auditorium',
      occurrences: [{ date }],
      ...extra,
    });
  expect(response.status).toBe(201);
  const id = response.body.id as string;
  await harness.db.query("update events set status = 'active' where id = $1", [id]);
  return id;
}

/**
 * Seeds a historical attendance row. Per-member writes are accepted only for a
 * session dated today, so history is inserted directly; the read paths under
 * test never go through the write rule.
 */
async function seedAttendance(eventId: string, memberNo: string, date: string): Promise<void> {
  const [member] = await harness.db.query<{ id: string }>(
    'select id from members where member_no = $1',
    [memberNo],
  );
  const [inserted] = await harness.db.query<{ id: string }>(
    `insert into attendance (member_id, occurrence_id, source, created_by)
     values ($1, (select id from event_occurrences where event_id = $2 and date = $3), 'manual','seed')
     on conflict (occurrence_id, member_id) do nothing
     returning id`,
    [member!.id, eventId, date],
  );
  expect(inserted).toBeTruthy();
}

async function summary(memberNo: string, from: string, to: string) {
  return request(app)
    .get(`/v1/members/${memberNo}/attendance/summary`)
    .query({ from, to })
    .set(readHeaders)
    .expect(200);
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  for (const offset of [-50, -40, -30, -20, -10]) {
    summaryEvent.set(offset, await createEvent(day(offset), `Summary ${offset}`));
  }

  const series = await request(app)
    .post('/v1/series')
    .set(writeHeaders)
    .send({
      name: 'Ministry attendance series',
      ministryCode: 'CHOIR',
      schedule: { effectiveFrom: day(-60), rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: day(-20) },
    })
    .expect(201);
  ministryEventId = series.body.id as string;
  await seedEvent(harness.db, {
    eventId: ministryEventId,
    name: 'Ministry attendance series',
    ministryCode: 'CHOIR',
    startDate: day(-25),
    endDate: day(-25),
    series: true,
    sessions: [{ date: day(-25), startTime: '09:00' }],
  });

  headcountEventId = await createEvent(day(-15), 'Headcount-only rally', {
    tracksMembers: false,
  });
  await createEvent(day(0), 'Headcount-only today', { tracksMembers: false });
  await createMember('ATT-HEADCOUNT', { joinedOn: day(0) });

  await createMember('ATT-MAIN');
  await seedAttendance(summaryEvent.get(-50)!, 'ATT-MAIN', day(-50));
  await seedAttendance(summaryEvent.get(-30)!, 'ATT-MAIN', day(-30));
  await seedAttendance(summaryEvent.get(-10)!, 'ATT-MAIN', day(-10));

  await createMember('ATT-JOINED', { joinedOn: day(-25) });

  for (const offset of [-9, -8, -7, -6, -5, -4, -3]) {
    profileEvent.set(offset, await createEvent(day(offset), `Profile ${offset}`));
  }

  await createMember('PROFILE-REG', { joinedOn: day(-8) });
  await createMember('PROFILE-NON', { joinedOn: day(-8) });
  await createMember('PROFILE-FEW', { joinedOn: day(-4) });
  await createMember('PROFILE-WINDOW', { joinedOn: day(-10) });

  for (const offset of [-7, -6, -5]) {
    await seedAttendance(profileEvent.get(offset)!, 'PROFILE-REG', day(offset));
  }
  for (const offset of [-7, -6]) {
    await seedAttendance(profileEvent.get(offset)!, 'PROFILE-NON', day(offset));
  }
  // Seven held sessions are in scope; the oldest and the two newest are attended.
  for (const offset of [-9, -4, -3]) {
    await seedAttendance(profileEvent.get(offset)!, 'PROFILE-WINDOW', day(offset));
  }
});

afterAll(async () => {
  await harness.close();
});

describe('attendance summary', () => {
  it('counts held general sessions and lists attended rows newest first', async () => {
    const response = await summary('ATT-MAIN', day(-60), day(-10));

    expect(response.body.from).toBe(day(-60));
    expect(response.body.to).toBe(day(-10));
    expect(response.body.expected).toBe(5);
    expect(response.body.attended).toBe(3);
    expect(response.body.events.map((event: { sessionDate: string }) => event.sessionDate)).toEqual(
      [day(-10), day(-30), day(-50)],
    );
  });

  it('windows the expected set without fabricating absences', async () => {
    const response = await summary('ATT-MAIN', day(-35), day(-15));

    expect(response.body.expected).toBe(2);
    expect(response.body.attended).toBe(1);
    expect(response.body.events).toEqual([
      expect.objectContaining({ eventId: summaryEvent.get(-30), sessionDate: day(-30) }),
    ]);
  });

  it('applies the join-date floor', async () => {
    const response = await summary('ATT-JOINED', day(-60), day(-10));
    expect(response.body.expected).toBe(2);
    expect(response.body.attended).toBe(0);
    expect(response.body.events).toEqual([]);
  });

  it('drops headcount-only events from the summary and profile', async () => {
    expect(headcountEventId).toBeTruthy();
    const response = await summary('ATT-MAIN', day(-16), day(-14));
    expect(response.body.expected).toBe(0);
    expect(response.body.attended).toBe(0);

    const today = await summary('ATT-HEADCOUNT', day(0), day(0));
    expect(today.body.expected).toBe(0);
    expect(today.body.attended).toBe(0);

    const profile = await request(app)
      .get('/v1/members/ATT-HEADCOUNT/profile')
      .set(readHeaders)
      .expect(200);
    expect(profile.body.attendance).toEqual({
      status: 'not_enough_data',
      attended: 0,
      expected: 0,
      window: 5,
      lastAttendedOn: null,
    });
  });

  it('scopes a ministry event to current ministry membership, with no assignment floor', async () => {
    const before = await summary('ATT-MAIN', day(-60), day(-10));
    expect(before.body.expected).toBe(5);

    const memberId = await createMember('ATT-MINISTRY');

    await request(app)
      .post('/v1/members/ATT-MINISTRY/ministries')
      .set(writeHeaders)
      .send({ code: 'CHOIR' })
      .expect(201);

    // Ministry membership is current, with no history: the assignment is dated
    // today and still puts the earlier ministry session in scope. The retired
    // `assigned_on` floor would have dropped it (AGENTS/spec 2026-11-24).
    const included = await summary('ATT-MINISTRY', day(-60), day(-10));
    expect(included.body.expected).toBe(6);

    await harness.db.query(
      `update member_ministries mm
          set assigned_on = $2
        from ministries mi
       where mm.ministry_id = mi.id and mm.member_id = $1 and mi.code = 'CHOIR'`,
      [memberId, day(0)],
    );

    const unfloored = await summary('ATT-MINISTRY', day(-60), day(-10));
    expect(unfloored.body.expected).toBe(6);

    await seedAttendance(ministryEventId, 'ATT-MINISTRY', day(-25));
    const attended = await summary('ATT-MINISTRY', day(-60), day(-10));
    expect(attended.body.attended).toBe(1);
    expect(attended.body.events[0]).toMatchObject({
      eventId: ministryEventId,
      name: 'Ministry attendance series',
      sessionDate: day(-25),
    });
  });
});

describe('member profile', () => {
  it('reports not enough data below three held sessions', async () => {
    const response = await request(app)
      .get('/v1/members/PROFILE-FEW/profile')
      .set(readHeaders)
      .expect(200);

    expect(response.body.attendance).toEqual({
      status: 'not_enough_data',
      attended: 0,
      expected: 2,
      window: 5,
      lastAttendedOn: null,
    });
  });

  it('reports regular at 60 percent and non-regular below it', async () => {
    const regular = await request(app)
      .get('/v1/members/PROFILE-REG/profile')
      .set(readHeaders)
      .expect(200);
    expect(regular.body.attendance).toEqual({
      status: 'regular',
      attended: 3,
      expected: 5,
      window: 5,
      lastAttendedOn: day(-5),
    });

    const nonRegular = await request(app)
      .get('/v1/members/PROFILE-NON/profile')
      .set(readHeaders)
      .expect(200);
    expect(nonRegular.body.attendance).toMatchObject({
      status: 'non_regular',
      attended: 2,
      expected: 5,
      lastAttendedOn: day(-6),
    });
  });

  it('keeps exactly the five most recent scoped sessions', async () => {
    const response = await request(app)
      .get('/v1/members/PROFILE-WINDOW/profile')
      .set(readHeaders)
      .expect(200);

    // Seven held sessions are in scope; the window is the newest five
    // (-7..-3), so the oldest attendance (-9) is outside it and the two newest
    // (-4, -3) are inside. A first-five window would instead report one
    // attendance, dated -9.
    expect(response.body.attendance).toEqual({
      status: 'non_regular',
      attended: 2,
      expected: 5,
      window: 5,
      lastAttendedOn: day(-3),
    });
  });

  it('returns at most three ministries and the active shepherd', async () => {
    await createMember('PROFILE-OFFICER', {
      isPresbyter: true,
      joinedOn: day(-60),
    });
    await request(app)
      .post('/v1/shepherding/assignments')
      .set(writeHeaders)
      .send({ officerMemberNo: 'PROFILE-OFFICER', memberNo: 'PROFILE-REG' })
      .expect(201);

    await request(app)
      .post('/v1/members/PROFILE-REG/ministries')
      .set(writeHeaders)
      .send({ code: 'PEMEM' })
      .expect(201);
    await request(app)
      .post('/v1/members/PROFILE-REG/ministries')
      .set(writeHeaders)
      .send({ code: 'WOMEN' })
      .expect(201);
    await request(app)
      .post('/v1/members/PROFILE-REG/ministries')
      .set(writeHeaders)
      .send({ code: 'CHOIR' })
      .expect(201);
    await request(app)
      .post('/v1/members/PROFILE-REG/ministries')
      .set(writeHeaders)
      .send({ code: 'PRAYER' })
      .expect(201);

    const response = await request(app)
      .get('/v1/members/PROFILE-REG/profile')
      .set(readHeaders)
      .expect(200);

    expect(response.body.ministries).toEqual(['Choir', 'PEMEM', 'Prayer']);
    expect(response.body.shepherd).toMatchObject({
      memberNo: 'PROFILE-OFFICER',
      name: 'Member PROFILE-OFFICER',
    });
  });
});

describe('presbyter rank', () => {
  it('is accepted on create and appears only on the member detail', async () => {
    const created = await request(app)
      .post('/v1/members')
      .set(writeHeaders)
      .send({
        gender: 'female',
        dob: '1990-01-01',
        placeOfResidence: 'Accra',
        memberNo: 'RANK-1',
        firstName: 'Rank',
        lastName: 'One',
        isPresbyter: true,
        presbyterRank: 2,
        contacts: reachableContacts(),
      })
      .expect(201);
    expect(created.body.presbyterRank).toBe(2);

    const detail = await request(app).get('/v1/members/RANK-1').set(readHeaders).expect(200);
    expect(detail.body.presbyterRank).toBe(2);

    const list = await request(app).get('/v1/members').set(readHeaders).expect(200);
    const summary = list.body.items.find(
      (item: { memberNo: string }) => item.memberNo === 'RANK-1',
    );
    expect(summary).not.toHaveProperty('presbyterRank');
  });

  it('rejects a rank without the presbyter flag and non-positive ranks', async () => {
    const withoutFlag = await request(app).post('/v1/members').set(writeHeaders).send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo: 'RANK-BAD-1',
      firstName: 'A',
      lastName: 'B',
      presbyterRank: 3,
    });
    expect(withoutFlag.status).toBe(422);

    const zero = await request(app).post('/v1/members').set(writeHeaders).send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo: 'RANK-BAD-2',
      firstName: 'A',
      lastName: 'B',
      isPresbyter: true,
      presbyterRank: 0,
    });
    expect(zero.status).toBe(422);

    const negative = await request(app)
      .put('/v1/members/RANK-1')
      .set(writeHeaders)
      .send({ presbyterRank: -1 });
    expect(negative.status).toBe(422);

    const noFlagUpdate = await request(app)
      .put('/v1/members/RANK-1')
      .set(writeHeaders)
      .send({ isPresbyter: false, presbyterRank: 4 });
    expect(noFlagUpdate.status).toBe(422);
  });

  it('guards rank changes by version and clears the rank with the flag', async () => {
    const detail = await request(app).get('/v1/members/RANK-1').set(readHeaders).expect(200);
    const version = detail.body.version as number;

    const updated = await request(app)
      .put('/v1/members/RANK-1')
      .set({ ...writeHeaders, 'If-Match': `"v${version}"` })
      .send({ presbyterRank: 1 })
      .expect(200);
    expect(updated.body.presbyterRank).toBe(1);

    const stale = await request(app)
      .put('/v1/members/RANK-1')
      .set({ ...writeHeaders, 'If-Match': `"v${version}"` })
      .send({ presbyterRank: 2 });
    expect(stale.status).toBe(409);

    const cleared = await request(app)
      .put('/v1/members/RANK-1')
      .set(writeHeaders)
      .send({ isPresbyter: false })
      .expect(200);
    expect(cleared.body.isPresbyter).toBe(false);
    expect(cleared.body.presbyterRank).toBeNull();

    // The database enforces the same invariant as the repository.
    await expect(
      harness.db.query(`update members set presbyter_rank = 2 where member_no = 'RANK-1'`),
    ).rejects.toMatchObject({ code: '23514' });
  });
});
