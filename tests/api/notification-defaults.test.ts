import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { seedPlanInForce } from '../helpers/notification-fixtures.js';

/**
 * The church defaults round-trip and the standard slot preset
 * (member-registrations-event-notifications.md N-12, FR-31; AC-40).
 */
let harness: TestApp;
let app: TestApp['app'];

const TEMPLATE = [
  { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { kind: 'last', anchor: 'event_end', offsetMinutes: -2880 },
] as const;

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;
});

afterAll(async () => {
  await harness.close();
});

describe('/v1/notification-defaults', () => {
  it('answers the built-in defaults when no row is stored', async () => {
    const response = await request(app).get('/v1/notification-defaults').set(readHeaders);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      churchName: 'The Church',
      smsConfirmThreshold: 250,
      smsMaxSegments: 3,
      sendMode: 'window',
      churchTimezone: 'Africa/Lagos',
      failureDigestEnabled: true,
      updatedAt: null,
      updatedBy: null,
    });
    expect(response.body.slots).toHaveLength(4);
  });

  it('round-trips a partial write and keeps every omitted field', async () => {
    const written = await request(app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({
        churchName: 'Grace Assembly',
        emailReplyTo: 'events@example.org',
        slots: TEMPLATE,
        whatsappTemplates: { announce: 'event_announce' },
        smsMaxSegments: 5,
      });

    expect(written.status).toBe(200);
    expect(written.body).toMatchObject({
      churchName: 'Grace Assembly',
      emailReplyTo: 'events@example.org',
      slots: TEMPLATE,
      whatsappTemplates: { announce: 'event_announce' },
      smsMaxSegments: 5,
      // Untouched fields keep their values.
      smsConfirmThreshold: 250,
      sendMode: 'window',
      updatedBy: 'test-admin',
    });
    expect(written.body.updatedAt).not.toBeNull();

    const read = await request(app).get('/v1/notification-defaults').set(readHeaders);
    expect(read.body).toEqual(written.body);
  });

  it('refuses a segment cap outside 1-10 and keeps the stored value', async () => {
    const raised = await request(app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ smsMaxSegments: 5 });
    expect(raised.status).toBe(200);

    for (const smsMaxSegments of [0, 11]) {
      const response = await request(app)
        .put('/v1/notification-defaults')
        .set(writeHeaders)
        .send({ smsMaxSegments });
      expect(response.status).toBe(422);
      expect(response.body.code).toBe('validation_error');
    }

    const read = await request(app).get('/v1/notification-defaults').set(readHeaders);
    expect(read.body.smsMaxSegments).toBe(5);
  });

  it('refuses a slot template whose anchor its kind does not allow', async () => {
    const response = await request(app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ slots: [{ kind: 'starts', anchor: 'event_start', offsetMinutes: 0 }] });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('invalid_slot_anchor');
  });

  it('refuses a write with no actor', async () => {
    const response = await request(app)
      .put('/v1/notification-defaults')
      .set({ Authorization: writeHeaders.Authorization })
      .send({ churchName: 'Anonymous' });
    expect(response.status).toBe(422);
  });
});

describe('the standard preset is the shape a template materialises', () => {
  it('copies the preset slots into the plan revision and leaves the defaults row alone', async () => {
    const before = await request(app).get('/v1/notification-defaults').set(readHeaders);

    const seeded = await seedEvent(harness.db, {
      name: 'Defaults Copy',
      startDate: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10),
      startTime: '09:00',
      sessions: [{ date: new Date(Date.now() + 14 * 86_400_000).toISOString().slice(0, 10) }],
    });

    const made = await seedPlanInForce(harness.db, app, seeded.eventId, {
      schedule: [...TEMPLATE],
      content: {
        kinds: {
          announce: { sms: { bodyText: '{{eventName}}' } },
          last: { sms: { bodyText: '{{eventName}}' } },
        },
      },
    });

    const plan = await request(app)
      .get(`/v1/events/${seeded.eventId}/notification-plan`)
      .set(readHeaders);
    expect(made.instances.length).toBeGreaterThan(0);
    expect(
      plan.body.slots.map((slot: { kind: string; anchor: string; offsetMinutes: number }) => ({
        kind: slot.kind,
        anchor: slot.anchor,
        offsetMinutes: slot.offsetMinutes,
      })),
    ).toEqual(TEMPLATE);

    const after = await request(app).get('/v1/notification-defaults').set(readHeaders);
    expect(after.body).toEqual(before.body);
  });
});
