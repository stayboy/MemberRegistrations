import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce, seedTemplate } from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';

/**
 * The Plans landing (FR-49, FR-97; AC-106): one row per active event, left
 * joined to its plan, so a never-revised event still reads Not revised. A
 * plan whose event is archived leaves the list; its history stays on the event.
 */
let harness: TestApp;
let app: TestApp['app'];
let inForceEventId: string;
let notRevisedEventId: string;
let archivedEventId: string;

const DAY_MS = 24 * 60 * 60 * 1000;
const anchorDate = new Date(Date.now() + 14 * DAY_MS).toISOString().slice(0, 10);

async function event(name: string, status: 'active' | 'archived' = 'active') {
  return (
    await seedEvent(harness.db, {
      name,
      startDate: anchorDate,
      endDate: anchorDate,
      startTime: '09:00',
      sessions: [{ date: anchorDate }],
      status: status === 'archived' ? 'archived' : undefined,
    })
  ).eventId;
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;

  const member = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo: 'M-PLANS-1',
      firstName: 'Ada',
      lastName: 'Plans',
      joinedOn: '2020-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(member.status).toBe(201);

  inForceEventId = await event('The Convention');
  notRevisedEventId = await event('Carols by Candlelight');
  archivedEventId = await event('An archived event');

  await seedPlanInForce(harness.db, app, inForceEventId, {
    name: 'Convention 2026',
    description: 'The annual convention',
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
  });
  // The archived event has a plan too; it must still leave the landing.
  await seedPlanInForce(harness.db, app, archivedEventId, {
    name: 'Archived template',
  });
  await harness.db.query(
    "update events set status = 'archived', archived_at = now() where id = $1",
    [archivedEventId],
  );
});

afterAll(async () => {
  await harness.close();
});

describe('GET /v1/notification-plans', () => {
  it('lists one row per active event, left-joined to its plan', async () => {
    const response = await request(app).get('/v1/notification-plans').set(readHeaders);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.total).toBe(2);
    expect(response.body.items.map((row: { eventId: string }) => row.eventId)).not.toContain(
      archivedEventId,
    );

    const inForce = response.body.items.find(
      (row: { eventId: string }) => row.eventId === inForceEventId,
    );
    expect(inForce).toMatchObject({
      eventName: 'The Convention',
      state: 'in_force',
      templateName: 'Convention 2026',
      templateDescription: 'The annual convention',
      templateRevision: 1,
      audienceCount: 1,
      nextSendKind: 'announce',
    });
    expect(inForce.statusAt).not.toBeNull();
    expect(inForce.nextSendAt).not.toBeNull();

    const notRevised = response.body.items.find(
      (row: { eventId: string }) => row.eventId === notRevisedEventId,
    );
    expect(notRevised).toMatchObject({
      state: 'not_revised',
      templateName: null,
      templateRevision: null,
      statusAt: null,
      nextSendAt: null,
      audienceCount: 1,
    });
  });

  it('resolves state and q server-side', async () => {
    const notRevised = await request(app)
      .get('/v1/notification-plans?state=not_revised')
      .set(readHeaders);
    expect(notRevised.body.items.map((row: { eventId: string }) => row.eventId)).toEqual([
      notRevisedEventId,
    ]);

    const search = await request(app).get('/v1/notification-plans?q=candle').set(readHeaders);
    expect(search.body.items.map((row: { eventId: string }) => row.eventId)).toEqual([
      notRevisedEventId,
    ]);
    expect(search.body.total).toBe(1);
  });

  it('is not a template matching read: the row carries the frozen revision only', async () => {
    // A second template matching the event must not add a per-event query or a
    // second row: the Template cell is the plan's frozen pair.
    await seedTemplate(harness.db, { name: 'Another matching template' });
    const response = await request(app)
      .get('/v1/notification-plans?state=in_force')
      .set(readHeaders);
    expect(response.body.items).toHaveLength(1);
    expect(response.body.items[0]).toMatchObject({
      eventId: inForceEventId,
      templateRevision: 1,
    });
  });
});
