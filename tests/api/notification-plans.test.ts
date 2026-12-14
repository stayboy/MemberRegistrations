import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { revise, seedTemplate } from '../helpers/notification-fixtures.js';

/**
 * The plan read and the retired authoring surface (N-15; FR-12, FR-17, FR-63).
 *
 * The event plan is a status surface now: authoring lives on the template, and
 * the old `PUT`, its preview and the event-scoped flier verbs are not
 * registered at all.
 */
let harness: TestApp;
let app: TestApp['app'];
let eventId: string;

const DAY_MS = 24 * 60 * 60 * 1000;
const anchorDate = new Date(Date.now() + 14 * DAY_MS).toISOString().slice(0, 10);

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;
  const seeded = await seedEvent(harness.db, {
    name: 'The Convention',
    startDate: anchorDate,
    endDate: anchorDate,
    startTime: '09:00',
    endTime: '12:00',
    venueName: 'The Auditorium',
    sessions: [{ date: anchorDate }],
  });
  eventId = seeded.eventId;
});

afterAll(async () => {
  await harness.close();
});

describe('GET /v1/events/{eventId}/notification-plan', () => {
  it('reads an event with no revision as not_revised', async () => {
    const response = await request(app)
      .get(`/v1/events/${eventId}/notification-plan`)
      .set(readHeaders);

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toMatchObject({
      planId: null,
      eventId,
      revision: 1,
      status: 'not_revised',
      template: null,
      newerReadyRevision: null,
      slots: [],
      instances: [],
      designSets: [],
      revisions: [],
    });
  });

  it('reads the in-force revision with its frozen pair, slots and instances', async () => {
    const template = await seedTemplate(harness.db);
    const made = await revise(app, eventId, template.templateId);
    expect(made.status).toBe(201);

    const response = await request(app)
      .get(`/v1/events/${eventId}/notification-plan`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('in_force');
    expect(response.body.template).toMatchObject({
      id: template.templateId,
      revision: 1,
      name: expect.any(String),
    });
    expect(response.body.slots[0]).toMatchObject({
      slotId: 'slot_announce',
      kind: 'announce',
      anchor: 'revision',
      positionInKind: 1,
      kindCount: 1,
    });
    expect(response.body.instances[0]).toHaveProperty('inboxSkipped', false);
  });

  it('answers 404 for an event that does not exist', async () => {
    const response = await request(app)
      .get('/v1/events/00000000-0000-4000-8000-000000000000/notification-plan')
      .set(readHeaders);
    expect(response.status).toBe(404);
  });
});

describe('the retired authoring surface', () => {
  it('does not register PUT, the preview or the event-scoped flier verbs', async () => {
    for (const [method, path] of [
      ['put', `/v1/events/${eventId}/notification-plan`],
      ['post', `/v1/events/${eventId}/notification-plan/preview`],
      ['put', `/v1/events/${eventId}/flier`],
      ['get', `/v1/events/${eventId}/flier`],
      ['delete', `/v1/events/${eventId}/flier`],
    ] as const) {
      const response = await request(app)[method](path).set(writeHeaders).send({});
      expect(response.body.code).toBe('route_not_found');
    }
  });
});

describe('the contract', () => {
  it('serves the regenerated openapi.json with the new plan paths', async () => {
    const response = await request(app).get('/openapi.json');
    expect(response.status).toBe(200);
    const paths = response.body.paths as Record<string, unknown>;
    for (const path of [
      '/v1/events/{eventId}/notification-plan',
      '/v1/events/{eventId}/notification-plan/revisions',
      '/v1/events/{eventId}/notification-plan/re-freeze',
      '/v1/notification-plans',
      '/v1/notification-templates/{id}/in-force',
      '/v1/notification-defaults',
      '/fliers/{token}',
    ]) {
      expect(paths[path]).toBeDefined();
    }
    expect(paths['/v1/events/{eventId}/notification-plan/preview']).toBeDefined();
    expect(paths['/v1/events/{eventId}/notification-plan/designs/{key}']).toBeDefined();
    expect(paths['/v1/events/{eventId}/notification-plan/designs/{key}/reach']).toBeDefined();
    expect(paths['/v1/notification-templates/{id}/flier']).toBeUndefined();
    expect(paths['/v1/events/{eventId}/notification-plan/publish']).toBeUndefined();
    expect(paths['/v1/events/{eventId}/flier']).toBeUndefined();
  });
});
