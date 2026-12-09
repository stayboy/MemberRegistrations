import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  capturingSenders,
  createTestApp,
  readHeaders,
  writeHeaders,
  type TestApp,
} from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';

/**
 * The template library's API (member-registrations-event-notifications.md N-15,
 * FR-64-FR-89, AC-93-AC-95): the list with its three counts, the detail with
 * revisions, create, the canonical `If-Match` save, publish, archive, the events
 * and in-force reads, the preview and the flier verbs.
 */
let harness: TestApp;
let app: TestApp['app'];
let sundayEventId: string;
let virtualEventId: string;
let otherEventId: string;

const ANN = {
  sms: { bodyText: '{{firstName}}, {{eventName}} is on {{eventDate}} at {{startTime}}.' },
  ussd: { bodyText: '{{firstName}}, {{eventName}} is on {{eventDate}}.' },
};
const REMINDER = {
  sms: { bodyText: '{{firstName}}, a reminder: {{eventName}} starts {{eventDate}}.' },
  ussd: { bodyText: '{{firstName}}, a reminder: {{eventName}} starts {{eventDate}}.' },
};

function scope(include: unknown[] = [], exclude: unknown[] = []) {
  return { include, exclude };
}

function templateBody(overrides: Record<string, unknown> = {}) {
  return {
    name: 'A template',
    description: 'A template description',
    scope: scope(),
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
    content: { kinds: { announce: ANN } },
    ...overrides,
  };
}

function createTemplate(overrides: Record<string, unknown> = {}) {
  return request(app)
    .post('/v1/notification-templates')
    .set(writeHeaders)
    .send(templateBody(overrides));
}

function readTemplate(id: string) {
  return request(app).get(`/v1/notification-templates/${id}`).set(readHeaders);
}

function saveTemplate(id: string, input: unknown, ifMatch?: string) {
  const call = request(app).put(`/v1/notification-templates/${id}`).set(writeHeaders);
  if (ifMatch) call.set('If-Match', ifMatch);
  return call.send(input as object);
}

function tinyPng(): Buffer {
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    Buffer.alloc(64, 1),
  ]);
}

async function createMember(
  memberNo: string,
  firstName: string,
  contacts: Array<{ kind: 'phone' | 'email' | 'whatsapp'; value: string }>,
) {
  const response = await request(app).post('/v1/members').set(writeHeaders).send({
    memberNo,
    firstName,
    lastName: 'Template',
    joinedOn: '2020-01-01',
    contacts,
  });
  expect(response.status).toBe(201);
}

beforeAll(async () => {
  harness = await createTestApp({ senders: capturingSenders().senders });
  app = harness.app;

  sundayEventId = (
    await seedEvent(harness.db, {
      name: 'Sunday Service',
      startDate: '2026-12-13',
      endDate: '2026-12-13',
      startTime: '09:00',
      endTime: '11:00',
      venueType: 'auditorium',
      venueName: 'The Auditorium',
      sessions: [{ date: '2026-12-13' }],
    })
  ).eventId;
  virtualEventId = (
    await seedEvent(harness.db, {
      name: 'Virtual Prayer',
      startDate: '2026-12-14',
      endDate: '2026-12-14',
      startTime: '19:00',
      venueType: 'virtual',
      sessions: [{ date: '2026-12-14' }],
    })
  ).eventId;
  otherEventId = (
    await seedEvent(harness.db, {
      name: 'Tuesday Study',
      startDate: '2026-12-15',
      endDate: '2026-12-15',
      startTime: '18:00',
      venueType: 'auditorium',
      sessions: [{ date: '2026-12-15' }],
    })
  ).eventId;

  await createMember('M-TPL-1', 'Ada', [
    { kind: 'phone', value: testPhone() },
    { kind: 'email', value: 'ada.template@example.org' },
  ]);
  await createMember('M-TPL-2', 'Boateng', [
    { kind: 'phone', value: testPhone() },
    { kind: 'whatsapp', value: testPhone() },
  ]);
  await createMember('M-TPL-3', 'Chidi', [{ kind: 'phone', value: testPhone() }]);
});

afterAll(async () => {
  await harness.close();
});

describe('GET /v1/notification-templates', () => {
  let sundayTemplateId: string;
  let virtualTemplateId: string;

  beforeAll(async () => {
    const sunday = await createTemplate({
      name: 'Sunday reminder',
      description: 'The Sunday run-up',
      scope: scope([{ type: 'weekday', id: 'SUN' }]),
    });
    expect(sunday.status).toBe(201);
    sundayTemplateId = sunday.body.id;

    const virtual = await createTemplate({
      name: 'Virtual notice',
      description: 'The online congregation',
      scope: scope([{ type: 'venueType', id: 'virtual' }]),
    });
    expect(virtual.status).toBe(201);
    virtualTemplateId = virtual.body.id;

    const global = await createTemplate({
      name: 'Global notice',
      description: 'Every event',
    });
    expect(global.status).toBe(201);
  });

  it('lists one row per template with the derived state, kinds, channels and counts', async () => {
    const response = await request(app).get('/v1/notification-templates').set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.total).toBe(3);

    const sunday = response.body.items.find((row: { id: string }) => row.id === sundayTemplateId);
    expect(sunday).toMatchObject({
      name: 'Sunday reminder',
      description: 'The Sunday run-up',
      state: 'draft',
      headRevision: 1,
      kinds: ['announce'],
      channels: ['sms', 'ussd'],
      matchingEventCount: 1,
      inForceCount: 0,
      inForceOlderRevisionCount: 0,
      archivedAt: null,
    });
    expect(sunday.scope).toEqual({
      include: [{ type: 'weekday', id: 'SUN', label: 'Sunday' }],
      exclude: [],
    });

    const virtual = response.body.items.find((row: { id: string }) => row.id === virtualTemplateId);
    expect(virtual.scope.include).toEqual([{ type: 'venueType', id: 'virtual', label: 'Virtual' }]);
    expect(virtual.matchingEventCount).toBe(1);
  });

  it('filters by state and matches the name or description server-side', async () => {
    const byQuery = await request(app).get('/v1/notification-templates?q=online').set(readHeaders);
    expect(byQuery.body.total).toBe(1);
    expect(byQuery.body.items[0].name).toBe('Virtual notice');

    const draft = await request(app).get('/v1/notification-templates?state=draft').set(readHeaders);
    expect(draft.body.total).toBe(3);

    const published = await request(app)
      .post(`/v1/notification-templates/${virtualTemplateId}/publish`)
      .set(writeHeaders);
    expect(published.status).toBe(200);

    const ready = await request(app).get('/v1/notification-templates?state=ready').set(readHeaders);
    expect(ready.body.total).toBe(1);
    expect(ready.body.items[0].id).toBe(virtualTemplateId);
    expect(ready.body.items[0].state).toBe('ready');

    const archived = await request(app)
      .post(`/v1/notification-templates/${virtualTemplateId}/archive`)
      .set(writeHeaders);
    expect(archived.status).toBe(200);

    const archivedRows = await request(app)
      .get('/v1/notification-templates?state=archived')
      .set(readHeaders);
    expect(archivedRows.body.total).toBe(1);
    expect(archivedRows.body.items[0].state).toBe('archived');
  });
});

describe('GET /v1/notification-templates/{id}', () => {
  let templateId: string;

  beforeAll(async () => {
    const created = await createTemplate({
      name: 'Detail probe',
      description: 'The detail read',
    });
    templateId = created.body.id;
  });

  it('reads the record, its head and every revision newest first', async () => {
    const response = await readTemplate(templateId);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers.etag).toMatch(/^r1\.[0-9a-f]{64}$/);
    expect(response.body).toMatchObject({
      id: templateId,
      name: 'Detail probe',
      description: 'The detail read',
      revisionCount: 1,
      readyRevision: null,
      archivedAt: null,
    });
    expect(response.body.headRevision).toMatchObject({ revision: 1, state: 'draft' });
    expect(response.body.revisions).toHaveLength(1);
  });

  it('answers 404 for a template that does not exist', async () => {
    const response = await readTemplate('00000000-0000-4000-8000-000000000000');
    expect(response.status).toBe(404);
  });
});

describe('POST /v1/notification-templates', () => {
  it('creates the record and revision 1 as a draft', async () => {
    const response = await createTemplate({
      name: 'Created probe',
      description: 'Created here',
    });
    expect(response.status).toBe(201);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.headers.etag).toMatch(/^r1\.[0-9a-f]{64}$/);
    expect(response.body).toMatchObject({ revisionCount: 1, readyRevision: null });
    expect(response.body.headRevision).toMatchObject({ revision: 1, state: 'draft' });
    expect(response.body.headRevision.schedule[0].slotId).toBe('slot_announce');
  });

  it('numbers a repeated kind in schedule order and leaves a single-slot kind unsuffixed', async () => {
    const response = await createTemplate({
      name: 'Slot id probe',
      description: 'The slot ids',
      schedule: [
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -2880 },
      ],
      content: { kinds: { announce: ANN, reminder: REMINDER } },
    });
    expect(response.status).toBe(201);
    expect(
      response.body.headRevision.schedule.map((slot: { slotId: string }) => slot.slotId),
    ).toEqual(['slot_announce', 'slot_reminder_1', 'slot_reminder_2']);
  });

  it('refuses a duplicate name with template_name_in_use', async () => {
    const response = await createTemplate({
      name: 'Created probe',
      description: 'Another description',
    });
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('template_name_in_use');
  });

  it('refuses a tag target at save with unknown_target', async () => {
    const response = await createTemplate({
      name: 'Tag probe',
      description: 'A tag target',
      scope: scope([{ type: 'tag', id: 'youth' }]),
    });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('unknown_target');
  });
});

describe('the FR-64 record bounds', () => {
  const longName = 'N'.repeat(121);
  const longDescription = 'D'.repeat(61);

  async function editRecord(id: string, record: Record<string, unknown>) {
    const detail = await readTemplate(id);
    return saveTemplate(
      id,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: { kinds: { announce: ANN } },
        ...record,
      },
      detail.headers.etag,
    );
  }

  it('maps an over-120 name to template_name_too_long on create and edit', async () => {
    const created = await createTemplate({ name: longName, description: 'A long name' });
    expect(created.status).toBe(422);
    expect(created.body.code).toBe('template_name_too_long');

    const seed = await createTemplate({ name: 'Name bound probe', description: 'The name bound' });
    const edited = await editRecord(seed.body.id, { name: longName });
    expect(edited.status).toBe(422);
    expect(edited.body.code).toBe('template_name_too_long');
  });

  it('maps a blank description to template_description_empty on create and edit', async () => {
    const created = await createTemplate({ name: 'Blank description probe', description: '   ' });
    expect(created.status).toBe(422);
    expect(created.body.code).toBe('template_description_empty');

    const seed = await createTemplate({
      name: 'Blank description edit',
      description: 'The description',
    });
    const edited = await editRecord(seed.body.id, { description: '   ' });
    expect(edited.status).toBe(422);
    expect(edited.body.code).toBe('template_description_empty');
  });

  it('maps an over-60 description to template_description_too_long on create and edit', async () => {
    const created = await createTemplate({
      name: 'Long description probe',
      description: longDescription,
    });
    expect(created.status).toBe(422);
    expect(created.body.code).toBe('template_description_too_long');

    const seed = await createTemplate({
      name: 'Long description edit',
      description: 'The description',
    });
    const edited = await editRecord(seed.body.id, { description: longDescription });
    expect(edited.status).toBe(422);
    expect(edited.body.code).toBe('template_description_too_long');
  });
});

describe('PUT /v1/notification-templates/{id}', () => {
  let templateId: string;
  let firstEtag: string;

  beforeAll(async () => {
    const created = await createTemplate({
      name: 'Save probe',
      description: 'The saved template',
    });
    templateId = created.body.id;
    firstEtag = created.headers.etag;
  });

  it('overwrites the one draft in place at the same revision', async () => {
    const response = await saveTemplate(
      templateId,
      {
        description: 'The saved template, edited',
        scope: scope([{ type: 'weekday', id: 'SUN' }]),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: { kinds: { announce: ANN } },
      },
      firstEtag,
    );
    expect(response.status).toBe(200);
    expect(response.body.revisionCount).toBe(1);
    expect(response.body.description).toBe('The saved template, edited');
    expect(response.body.revisions).toHaveLength(1);
    expect(response.headers.etag).not.toBe(firstEtag);
  });

  it('refuses a stale If-Match with template_revision_stale', async () => {
    const response = await saveTemplate(
      templateId,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: { kinds: { announce: ANN } },
      },
      firstEtag,
    );
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('template_revision_stale');
  });

  it('refuses an absent If-Match with if_match_required', async () => {
    const response = await saveTemplate(templateId, {
      scope: scope(),
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content: { kinds: { announce: ANN } },
    });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('if_match_required');
  });

  it('saves the next draft beside the ready revision, then overwrites it in place', async () => {
    const published = await request(app)
      .post(`/v1/notification-templates/${templateId}/publish`)
      .set(writeHeaders);
    expect(published.status).toBe(200);
    expect(published.body.readyRevision.revision).toBe(1);
    const readyEtag = published.headers.etag;

    const saved = await saveTemplate(
      templateId,
      {
        scope: scope([{ type: 'weekday', id: 'SUN' }]),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: {
            announce: {
              sms: { bodyText: '{{firstName}}, {{eventName}} starts {{eventDate}}.' },
              ussd: { bodyText: '{{firstName}}, {{eventName}} starts {{eventDate}}.' },
            },
          },
        },
      },
      readyEtag,
    );
    expect(saved.status).toBe(200);
    expect(saved.body.revisionCount).toBe(2);
    expect(saved.body.headRevision).toMatchObject({ revision: 2, state: 'draft' });
    expect(saved.body.readyRevision).toMatchObject({ revision: 1, state: 'ready' });
    expect(saved.body.revisions.map((row: { revision: number }) => row.revision)).toEqual([2, 1]);

    const second = await saveTemplate(
      templateId,
      {
        scope: scope([{ type: 'weekday', id: 'SUN' }]),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: {
            announce: {
              sms: { bodyText: '{{firstName}}, a second edit: {{eventName}}.' },
              ussd: { bodyText: '{{firstName}}, a second edit: {{eventName}}.' },
            },
          },
        },
      },
      saved.headers.etag,
    );
    expect(second.status).toBe(200);
    expect(second.body.revisionCount).toBe(2);
    expect(second.body.headRevision.content.kinds.announce.sms.bodyText).toContain('second edit');
  });

  it('refuses an override on the first slot of its kind', async () => {
    const detail = await readTemplate(templateId);
    const response = await saveTemplate(
      templateId,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: { announce: ANN },
          slotOverrides: { slot_announce: { sms: { bodyText: 'Not allowed' } } },
        },
      },
      detail.headers.etag,
    );
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('slot_override_invalid');
  });

  it('refuses an inbox body without an SMS body', async () => {
    const detail = await readTemplate(templateId);
    const response = await saveTemplate(
      templateId,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: { kinds: { announce: { ussd: { bodyText: 'Inbox only' } } } },
      },
      detail.headers.etag,
    );
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('inbox_without_sms');
  });

  it('refuses a whitespace-only body at save (template_empty) and stores nothing', async () => {
    const detail = await readTemplate(templateId);
    const beforeText = detail.body.headRevision.content.kinds.announce.sms.bodyText;
    const response = await saveTemplate(
      templateId,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: {
            announce: { sms: { bodyText: '   ' }, ussd: { bodyText: 'Inbox body' } },
          },
        },
      },
      detail.headers.etag,
    );
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_empty');
    expect(response.body.detail).toContain('slot_announce');
    expect(response.body.detail).toContain('sms');

    const after = await readTemplate(templateId);
    expect(after.body.revisionCount).toBe(detail.body.revisionCount);
    expect(after.body.headRevision.content.kinds.announce.sms.bodyText).toBe(beforeText);
  });
});

describe('POST /v1/notification-templates/{id}/publish and /archive', () => {
  it('flips the draft to ready, supersedes the previous ready and is idempotent', async () => {
    const created = await createTemplate({
      name: 'Publish probe',
      description: 'The publish lifecycle',
      schedule: [
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
      ],
      content: { kinds: { announce: ANN, reminder: REMINDER } },
    });
    const id = created.body.id;

    const first = await request(app)
      .post(`/v1/notification-templates/${id}/publish`)
      .set(writeHeaders);
    expect(first.status).toBe(200);
    expect(first.body.headRevision.state).toBe('ready');
    expect(first.body.headRevision.publishedAt).not.toBeNull();
    expect(first.body.readyRevision.revision).toBe(1);

    // A second publish of the same ready head changes nothing.
    const again = await request(app)
      .post(`/v1/notification-templates/${id}/publish`)
      .set(writeHeaders);
    expect(again.status).toBe(200);
    expect(again.body.headRevision.publishedAt).toBe(first.body.headRevision.publishedAt);

    const saved = await saveTemplate(
      id,
      {
        scope: scope(),
        schedule: [
          { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
        ],
        content: {
          kinds: {
            announce: {
              sms: { bodyText: '{{firstName}}, {{eventName}} starts tomorrow.' },
              ussd: { bodyText: '{{firstName}}, {{eventName}} starts tomorrow.' },
            },
            reminder: REMINDER,
          },
        },
      },
      again.headers.etag,
    );
    expect(saved.status).toBe(200);
    expect(saved.body.revisionCount).toBe(2);

    const secondPublish = await request(app)
      .post(`/v1/notification-templates/${id}/publish`)
      .set(writeHeaders);
    expect(secondPublish.status).toBe(200);
    expect(secondPublish.body.readyRevision.revision).toBe(2);
    const previous = secondPublish.body.revisions.find(
      (row: { revision: number }) => row.revision === 1,
    );
    expect(previous.state).toBe('superseded');
  });

  it('refuses a publish with no slots (template_schedule_empty)', async () => {
    const created = await createTemplate({
      name: 'Empty schedule probe',
      description: 'No slots yet',
      schedule: [],
      content: { kinds: {} },
    });
    const response = await request(app)
      .post(`/v1/notification-templates/${created.body.id}/publish`)
      .set(writeHeaders);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_schedule_empty');
  });

  it('refuses a scheduled kind with no body (no_content)', async () => {
    const created = await createTemplate({
      name: 'No content probe',
      description: 'No body',
      content: { kinds: {} },
    });
    const response = await request(app)
      .post(`/v1/notification-templates/${created.body.id}/publish`)
      .set(writeHeaders);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('no_content');
  });

  it('refuses an empty body at publish (template_empty)', async () => {
    const created = await createTemplate({
      name: 'Empty body probe',
      description: 'Whitespace body',
      content: { kinds: { announce: { sms: { bodyText: '   ' } } } },
    });
    const response = await request(app)
      .post(`/v1/notification-templates/${created.body.id}/publish`)
      .set(writeHeaders);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_empty');
  });

  it('refuses a target whose entity does not exist at publish (unknown_target)', async () => {
    const created = await createTemplate({
      name: 'Unknown target probe',
      description: 'A missing event',
      scope: scope([{ type: 'event', id: '00000000-0000-4000-8000-000000000000' }]),
    });
    const response = await request(app)
      .post(`/v1/notification-templates/${created.body.id}/publish`)
      .set(writeHeaders);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('unknown_target');
  });

  it('archives idempotently with no un-archive', async () => {
    const created = await createTemplate({
      name: 'Archive probe',
      description: 'The archived template',
    });
    const id = created.body.id;
    const first = await request(app)
      .post(`/v1/notification-templates/${id}/archive`)
      .set(writeHeaders);
    expect(first.status).toBe(200);
    expect(first.body.archivedBy).toBe('test-admin');
    expect(first.body.archivedAt).not.toBeNull();

    const second = await request(app)
      .post(`/v1/notification-templates/${id}/archive`)
      .set(writeHeaders);
    expect(second.status).toBe(200);
    expect(second.body.archivedAt).toBe(first.body.archivedAt);

    const detail = await readTemplate(id);
    expect(detail.body.archivedAt).toBe(first.body.archivedAt);
  });
});

describe('the events and in-force reads', () => {
  let templateId: string;

  beforeAll(async () => {
    const created = await createTemplate({
      name: 'Events probe',
      description: 'The matching events',
      scope: scope([{ type: 'weekday', id: 'SUN' }]),
    });
    templateId = created.body.id;
  });

  it('lists the events the scope selects, derived at read time', async () => {
    const response = await request(app)
      .get(`/v1/notification-templates/${templateId}/events`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.total).toBe(1);
    expect(response.body.items[0]).toMatchObject({
      id: sundayEventId,
      name: 'Sunday Service',
      status: 'active',
      nextOccurrence: '2026-12-13',
    });
    expect(response.body.items.some((row: { id: string }) => row.id === virtualEventId)).toBe(
      false,
    );
    expect(response.body.items.some((row: { id: string }) => row.id === otherEventId)).toBe(false);
  });

  it('answers the in-force shape with nothing in force before 0041', async () => {
    const response = await request(app)
      .get(`/v1/notification-templates/${templateId}/in-force`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body).toEqual({ items: [], total: 0, olderRevisionCount: 0 });
  });
});

describe('GET /v1/notification-templates/{id}/preview', () => {
  let templateId: string;

  beforeAll(async () => {
    const created = await createTemplate({
      name: 'Preview probe',
      description: 'The preview',
      scope: scope([{ type: 'weekday', id: 'SUN' }]),
      schedule: [
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
      ],
      content: { kinds: { announce: ANN, reminder: REMINDER } },
    });
    templateId = created.body.id;
  });

  it('renders one block per slot per channel with the sample event and its counts', async () => {
    const response = await request(app)
      .get(`/v1/notification-templates/${templateId}/preview`)
      .set(readHeaders);
    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.revision).toBe(1);
    expect(response.body.sampleEventId).toBe(sundayEventId);
    expect(response.body.blocks).toHaveLength(4);
    const sms = response.body.blocks.find(
      (block: { kind: string; channel: string }) =>
        block.kind === 'announce' && block.channel === 'sms',
    );
    expect(sms.body).toContain('Sunday Service');
    expect(sms.body).toContain('2026-12-13');
    expect(sms.body).toContain('Sample recipient');
    expect(response.body.counts).toEqual({ audience: 3, email: 1, whatsapp: 1, sms: 3, ussd: 3 });
    expect(response.body.smsSegmentRange.min).toBeGreaterThanOrEqual(1);
    expect(response.body.smsSegmentRange.max).toBeGreaterThanOrEqual(
      response.body.smsSegmentRange.min,
    );
  });

  it('writes nothing', async () => {
    const [before] = await harness.db.query<{ templates: number; revisions: number }>(
      `select (select count(*)::int from notification_templates) as templates,
              (select count(*)::int from notification_template_revisions) as revisions`,
    );
    await request(app).get(`/v1/notification-templates/${templateId}/preview`).set(readHeaders);
    const [after] = await harness.db.query<{ templates: number; revisions: number }>(
      `select (select count(*)::int from notification_templates) as templates,
              (select count(*)::int from notification_template_revisions) as revisions`,
    );
    expect(after).toEqual(before);
  });

  it('refuses a sample event the scope does not select', async () => {
    const response = await request(app)
      .get(`/v1/notification-templates/${templateId}/preview?sampleEventId=${virtualEventId}`)
      .set(readHeaders);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('validation_error');
  });
});

describe('the flier verbs', () => {
  let templateId: string;

  beforeAll(async () => {
    const created = await createTemplate({
      name: 'Flier probe',
      description: 'The flier template',
    });
    templateId = created.body.id;
  });

  it('uploads, reads and deletes the head revision flier', async () => {
    const uploaded = await request(app)
      .put(`/v1/notification-templates/${templateId}/flier`)
      .set(writeHeaders)
      .set('Content-Type', 'image/png')
      .send(tinyPng());
    expect(uploaded.status).toBe(200);
    expect(uploaded.body.contentType).toBe('image/png');
    expect(uploaded.body.url).toBe(`/fliers/${uploaded.body.token}`);

    const served = await request(app).get(`/fliers/${uploaded.body.token}`);
    expect(served.status).toBe(200);
    expect(served.headers['content-type']).toBe('image/png');

    const read = await request(app)
      .get(`/v1/notification-templates/${templateId}/flier`)
      .set(readHeaders);
    expect(read.status).toBe(200);
    expect(read.body.token).toBe(uploaded.body.token);

    const removed = await request(app)
      .delete(`/v1/notification-templates/${templateId}/flier`)
      .set(writeHeaders);
    expect(removed.status).toBe(204);
    const missing = await request(app)
      .get(`/v1/notification-templates/${templateId}/flier`)
      .set(readHeaders);
    expect(missing.status).toBe(404);
    expect(missing.body.code).toBe('flier_not_found');
  });

  it('writes a new draft with a new token when the ready revision takes a flier', async () => {
    const first = await request(app)
      .put(`/v1/notification-templates/${templateId}/flier`)
      .set(writeHeaders)
      .set('Content-Type', 'image/png')
      .send(tinyPng());
    expect(first.status).toBe(200);

    const published = await request(app)
      .post(`/v1/notification-templates/${templateId}/publish`)
      .set(writeHeaders);
    expect(published.status).toBe(200);
    expect(published.body.readyRevision.revision).toBe(1);

    const second = await request(app)
      .put(`/v1/notification-templates/${templateId}/flier`)
      .set(writeHeaders)
      .set('Content-Type', 'image/png')
      .send(tinyPng());
    expect(second.status).toBe(200);
    expect(second.body.token).not.toBe(first.body.token);

    const detail = await readTemplate(templateId);
    expect(detail.body.headRevision).toMatchObject({ revision: 2, state: 'draft' });
    expect(detail.body.readyRevision.revision).toBe(1);

    // The sent URL keeps resolving to the image it was sent with.
    const old = await request(app).get(`/fliers/${first.body.token}`);
    expect(old.status).toBe(200);

    const head = await request(app)
      .get(`/v1/notification-templates/${templateId}/flier`)
      .set(readHeaders);
    expect(head.body.token).toBe(second.body.token);
  });

  it('does not bump the revision when a ready head has no flier', async () => {
    const created = await createTemplate({
      name: 'No flier probe',
      description: 'A ready head with no flier',
    });
    const id = created.body.id;
    const published = await request(app)
      .post(`/v1/notification-templates/${id}/publish`)
      .set(writeHeaders);
    expect(published.status).toBe(200);
    const before = await readTemplate(id);
    expect(before.body.revisionCount).toBe(1);

    const removed = await request(app)
      .delete(`/v1/notification-templates/${id}/flier`)
      .set(writeHeaders);
    expect(removed.status).toBe(204);

    const after = await readTemplate(id);
    expect(after.body.revisionCount).toBe(1);
    expect(after.body.headRevision).toMatchObject({ revision: 1, state: 'ready' });
  });
});
