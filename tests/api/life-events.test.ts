import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  createTestApp,
  MemoryQueue,
  readHeaders,
  writeHeaders,
  type TestApp,
} from '../helpers/app.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { registerNotificationHandlers } from '../../src/queue/handlers.js';
import { EventRepository } from '../../src/repos/events.js';
import { generateMemberDateOccurrences } from '../../src/repos/member-date-occurrences.js';

let harness: TestApp;
let app: TestApp['app'];
let queue: MemoryQueue;
let seq = 0;

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

function shiftDate(date: string, days: number): string {
  const shifted = new Date(`${date}T00:00:00Z`);
  shifted.setUTCDate(shifted.getUTCDate() + days);
  return shifted.toISOString().slice(0, 10);
}

function nextNo(prefix = 'LE'): string {
  seq += 1;
  return `${prefix}-${seq}`;
}

async function createMember(memberNo: string, extra: Record<string, unknown> = {}) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo,
      firstName: memberNo,
      lastName: 'Life',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
      ...extra,
    });
  expect(response.status).toBe(201);
  return response.body as { id: string; memberNo: string };
}

beforeAll(async () => {
  queue = new MemoryQueue();
  harness = await createTestApp({ notificationQueue: queue });
  app = harness.app;
  registerNotificationHandlers(queue, {
    db: harness.db,
    queue,
    senders: { sms: null, email: null, whatsapp: null },
    events: new EventRepository(harness.db),
    now: () => new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
  });
});

afterAll(async () => {
  await harness.close();
});

describe('wedding_on member date', () => {
  it('round-trips weddingOn on create, update and detail and generates a wedding-anniversary occurrence', async () => {
    const memberNo = nextNo('WED');
    const target = shiftDate(todayUtc(), 9);
    const member = await createMember(memberNo, { weddingOn: `2018-${target.slice(5)}` });
    const detail = await request(app).get(`/v1/members/${memberNo}`).set(readHeaders);
    expect(detail.status).toBe(200);
    expect(detail.body.weddingOn).toBe(`2018-${target.slice(5)}`);
    const moved = shiftDate(todayUtc(), 11);
    const update = await request(app)
      .put(`/v1/members/${memberNo}`)
      .set(writeHeaders)
      .send({ weddingOn: `2018-${moved.slice(5)}` });
    expect(update.status).toBe(200);
    expect(update.body.weddingOn).toBe(`2018-${moved.slice(5)}`);

    const event = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Wedding Anniversaries',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'wedding_on',
      startDate: todayUtc(),
    });
    expect(event.status).toBe(201);
    const second = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Another wedding stream',
      eventType: 'non_attended',
      occurrenceSource: 'member_date',
      memberDateField: 'wedding_on',
      startDate: todayUtc(),
    });
    expect(second.status).toBe(409);
    expect(second.body.detail).toMatch(/wedding anniversary event already exists/i);
    await harness.db.query(`update events set status = 'active' where id = $1`, [event.body.id]);
    await generateMemberDateOccurrences(harness.db, new Date());
    const rows = await harness.db.query<{ date: string }>(
      `select date::text as date from event_occurrences
        where event_id = $1 and member_id = $2 and status = 'scheduled'`,
      [event.body.id, member.id],
    );
    expect(rows.map((row) => row.date)).toContain(moved);
  });
});

describe('venue-keyed occurrences and profile history', () => {
  it('lets two same-day different-venue occurrences coexist and cancels one by id', async () => {
    const event = await request(app)
      .post('/v1/events')
      .set(writeHeaders)
      .send({
        name: 'Funeral',
        eventType: 'non_attended',
        occurrenceSource: 'manual',
        startDate: todayUtc(),
        startTime: '09:00',
        occurrences: [
          { date: shiftDate(todayUtc(), 1), venue: 'Ridge Chapel' },
          { date: shiftDate(todayUtc(), 1), venue: 'Main Auditorium' },
        ],
      });
    expect(event.status).toBe(201);
    expect(event.body.occurrences).toHaveLength(2);
    expect(event.body.occurrences.map((o: { venue: string }) => o.venue).sort()).toEqual([
      'Main Auditorium',
      'Ridge Chapel',
    ]);
    // Two occurrences at different venues on one day coexist; a duplicate key is refused.
    const duplicate = await request(app)
      .post(`/v1/events/${event.body.id}/occurrences`)
      .set(writeHeaders)
      .send({ date: shiftDate(todayUtc(), 1), venue: 'Ridge Chapel' });
    expect(duplicate.status).toBe(409);

    await harness.db.query(`update events set status = 'active' where id = $1`, [event.body.id]);
    const third = await request(app)
      .post(`/v1/events/${event.body.id}/occurrences`)
      .set(writeHeaders)
      .send({ date: shiftDate(todayUtc(), 1), venue: 'Church Hall' });
    expect(third.status).toBe(201);
    expect(third.body).toMatchObject({ venue: 'Church Hall' });

    // Cancel by occurrence id leaves the other same-day occurrences.
    const target = event.body.occurrences.find(
      (o: { venue: string }) => o.venue === 'Ridge Chapel',
    ) as { id: string };
    const cancelled = await request(app)
      .post(`/v1/events/${event.body.id}/occurrences/${target.id}/cancel`)
      .set(writeHeaders)
      .send({ note: 'Venue unavailable' });
    expect(cancelled.status).toBe(200);
    expect(cancelled.body.id).toBe(target.id);
    expect(cancelled.body.status).toBe('cancelled');
    const remaining = await harness.db.query<{ count: number }>(
      `select count(*)::int as count from event_occurrences
        where event_id = $1 and status = 'scheduled'`,
      [event.body.id],
    );
    expect(remaining[0]!.count).toBe(2);
  });

  it('writes birth/death/wedding profile history with distinct life-event dates and erases on purge', async () => {
    const motherNo = nextNo('MOM');
    const deceasedNo = nextNo('DEC');
    const spouseANo = nextNo('SPA');
    const spouseBNo = nextNo('SPB');
    const mother = await createMember(motherNo);
    const deceased = await createMember(deceasedNo);
    const spouseA = await createMember(spouseANo);
    const spouseB = await createMember(spouseBNo);

    const funeral = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Funeral',
      eventType: 'non_attended',
      occurrenceSource: 'manual',
      startDate: todayUtc(),
    });
    expect(funeral.status).toBe(201);
    const funeralOcc = await request(app)
      .post(`/v1/events/${funeral.body.id}/occurrences`)
      .set(writeHeaders)
      .send({
        date: shiftDate(todayUtc(), 1),
        venue: 'Ridge Chapel',
        subject: 'Funeral for Akosua Boakye',
        subjectMemberNos: [deceasedNo],
        lifeEventDate: shiftDate(todayUtc(), -2),
      });
    expect(funeralOcc.status).toBe(201);
    expect(funeralOcc.body.subjects[0]).toMatchObject({
      memberNo: deceasedNo,
      lifeEventDate: shiftDate(todayUtc(), -2),
    });
    const funeralHistory = await harness.db.query<{
      kind: string;
      life_event_date: string;
      ceremony_date: string;
      venue: string;
    }>(
      `select kind, life_event_date::text as life_event_date,
              ceremony_date::text as ceremony_date, venue
         from member_profile_history where member_id = $1`,
      [deceased.id],
    );
    expect(funeralHistory[0]).toMatchObject({
      kind: 'death',
      life_event_date: shiftDate(todayUtc(), -2),
      ceremony_date: shiftDate(todayUtc(), 1),
      venue: 'Ridge Chapel',
    });

    const naming = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Births and naming ceremonies',
      eventType: 'non_attended',
      occurrenceSource: 'manual',
      startDate: todayUtc(),
    });
    expect(naming.status).toBe(201);
    const namingOcc = await request(app)
      .post(`/v1/events/${naming.body.id}/occurrences`)
      .set(writeHeaders)
      .send({
        date: shiftDate(todayUtc(), 2),
        venue: 'Main Auditorium',
        subject: 'Naming of Baby Mensah',
        subjectMemberNos: [motherNo],
        lifeEventDate: shiftDate(todayUtc(), 1),
      });
    expect(namingOcc.status).toBe(201);
    const motherDetail = await request(app).get(`/v1/members/${motherNo}`).set(readHeaders);
    expect(motherDetail.body.profileHistory).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ kind: 'birth', lifeEventDate: shiftDate(todayUtc(), 1) }),
      ]),
    );

    const wedding = await request(app).post('/v1/events').set(writeHeaders).send({
      name: 'Wedding ceremonies',
      eventType: 'non_attended',
      occurrenceSource: 'manual',
      startDate: todayUtc(),
    });
    expect(wedding.status).toBe(201);
    const weddingOcc = await request(app)
      .post(`/v1/events/${wedding.body.id}/occurrences`)
      .set(writeHeaders)
      .send({
        date: shiftDate(todayUtc(), 3),
        venue: 'Main Auditorium',
        subject: 'Wedding of A and B',
        subjectMemberNos: [spouseANo, spouseBNo],
        lifeEventDate: shiftDate(todayUtc(), 3),
      });
    expect(weddingOcc.status).toBe(201);
    const both = await harness.db.query<{ member_id: string; kind: string }>(
      `select member_id, kind from member_profile_history
        where member_id = any($1::uuid[]) and kind = 'wedding'`,
      [[spouseA.id, spouseB.id]],
    );
    expect(both).toHaveLength(2);

    // Purge erases the purged member's mapped history and subject links, never the ceremony.
    await request(app).delete(`/v1/members/${deceasedNo}`).set(writeHeaders);
    const purge = await request(app)
      .post(`/v1/members/${deceasedNo}/purge`)
      .set(writeHeaders)
      .send({ confirm: deceasedNo });
    expect(purge.status).toBe(204);
    const history = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from member_profile_history where member_id = $1',
      [deceased.id],
    );
    expect(history[0]!.count).toBe(0);
    const links = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from occurrence_subjects where member_id = $1',
      [deceased.id],
    );
    expect(links[0]!.count).toBe(0);
    const ceremony = await harness.db.query('select 1 from event_occurrences where id = $1', [
      funeralOcc.body.id,
    ]);
    expect(ceremony).toHaveLength(1);
    void mother;
  });
});
