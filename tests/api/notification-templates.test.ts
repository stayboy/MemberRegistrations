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

const DAY_MS = 24 * 60 * 60 * 1000;

/** A calendar date `offsetDays` after `anchor`, both in UTC. */
function calendarDate(anchor: string, offsetDays: number): string {
  return new Date(Date.parse(`${anchor}T00:00:00.000Z`) + offsetDays * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/**
 * The next Sunday from `anchor` - today when today is a Sunday.
 *
 * The fixture's dates are derived rather than written down, because the reads
 * report the **next** occurrence: a hardcoded date rots into the past and the
 * read then answers `null`. The Sunday Service is the next Sunday, and the two
 * events that must not match the Sunday scope follow it.
 */
function nextSunday(anchor: string): string {
  const weekday = new Date(`${anchor}T00:00:00.000Z`).getUTCDay();
  return calendarDate(anchor, (7 - weekday) % 7);
}

const today = new Date().toISOString().slice(0, 10);
const sundayDate = nextSunday(today);
const virtualDate = calendarDate(sundayDate, 1);
const studyDate = calendarDate(sundayDate, 2);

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

/** The head revision's `If-Match` token, as the detail read advertises it. */
async function headEtag(id: string): Promise<string> {
  const read = await readTemplate(id);
  return String(read.headers.etag);
}

/**
 * Publish with the wire's required reason and `If-Match` (FR-87). The helpers
 * default the token to the current head, so a test that is not about the token
 * reads its subject.
 */
async function publishTemplate(
  id: string,
  options: { reason?: string; ifMatch?: string | null; body?: unknown } = {},
) {
  const call = request(app).post(`/v1/notification-templates/${id}/publish`).set(writeHeaders);
  const ifMatch = options.ifMatch === undefined ? await headEtag(id) : options.ifMatch;
  if (ifMatch !== null) call.set('If-Match', ifMatch);
  const body = options.body ?? { publishReason: options.reason ?? 'The officer’s reason' };
  return call.send(body as object);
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
    gender: 'female',
    dob: '1990-01-01',
    placeOfResidence: 'Accra',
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
      startDate: sundayDate,
      endDate: sundayDate,
      startTime: '09:00',
      endTime: '11:00',
      venueType: 'auditorium',
      venueName: 'The Auditorium',
      sessions: [{ date: sundayDate }],
    })
  ).eventId;
  virtualEventId = (
    await seedEvent(harness.db, {
      name: 'Virtual Prayer',
      startDate: virtualDate,
      endDate: virtualDate,
      startTime: '19:00',
      venueType: 'virtual',
      sessions: [{ date: virtualDate }],
    })
  ).eventId;
  otherEventId = (
    await seedEvent(harness.db, {
      name: 'Tuesday Study',
      startDate: studyDate,
      endDate: studyDate,
      startTime: '18:00',
      venueType: 'auditorium',
      sessions: [{ date: studyDate }],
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

    const published = await publishTemplate(virtualTemplateId);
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
    const published = await publishTemplate(templateId);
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
  it('flips the draft to ready with a frozen summary and reason, and repeats idempotently', async () => {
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

    const first = await publishTemplate(id, { reason: 'The first publish' });
    expect(first.status).toBe(200);
    expect(first.body.headRevision.state).toBe('ready');
    expect(first.body.headRevision.publishedAt).not.toBeNull();
    expect(first.body.headRevision.publishReason).toBe('The first publish');
    expect(first.body.headRevision.publishSummary).toContain('Applies to');
    expect(first.body.readyRevision.revision).toBe(1);

    // A repeat publish ignores both the carried reason and the token: no body,
    // no If-Match, and the stored values stay the first writer's.
    const storedSummary = first.body.headRevision.publishSummary;
    const storedAt = first.body.headRevision.publishedAt;
    const again = await publishTemplate(id, {
      reason: 'A different reason that must not be stored',
      ifMatch: null,
    });
    expect(again.status).toBe(200);
    expect(again.body.headRevision.publishedAt).toBe(storedAt);
    expect(again.body.headRevision.publishSummary).toBe(storedSummary);
    expect(again.body.headRevision.publishReason).toBe('The first publish');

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

    const secondPublish = await publishTemplate(id, {
      reason: 'The announcement now says tomorrow',
    });
    expect(secondPublish.status).toBe(200);
    expect(secondPublish.body.readyRevision.revision).toBe(2);
    expect(secondPublish.body.headRevision.publishReason).toBe(
      'The announcement now says tomorrow',
    );
    expect(secondPublish.body.headRevision.publishSummary).toContain(
      'SMS message and inbox message changed',
    );
    // The superseded revision keeps its own frozen summary and reason.
    const previous = secondPublish.body.revisions.find(
      (row: { revision: number }) => row.revision === 1,
    );
    expect(previous.state).toBe('superseded');
    expect(previous.publishSummary).toBe(storedSummary);
    expect(previous.publishReason).toBe('The first publish');
  });

  it('refuses a missing or blank publish reason and writes nothing', async () => {
    const created = await createTemplate({
      name: 'Blank reason probe',
      description: 'A publish without its why',
    });
    const id = created.body.id;

    const missing = await publishTemplate(id, { ifMatch: undefined, body: {} });
    expect(missing.status).toBe(422);
    expect(missing.body.code).toBe('reason_required');

    const blank = await publishTemplate(id, { body: { publishReason: '   ' } });
    expect(blank.status).toBe(422);
    expect(blank.body.code).toBe('reason_required');

    const before = await readTemplate(id);
    expect(before.body.headRevision.state).toBe('draft');
    expect(before.body.headRevision.publishedAt).toBeNull();
    expect(before.body.headRevision.publishSummary).toBeNull();
    expect(before.body.headRevision.publishReason).toBeNull();
  });

  it('stores the publish reason trimmed', async () => {
    const created = await createTemplate({
      name: 'Trimmed reason probe',
      description: 'Whitespace around the why',
    });
    const response = await publishTemplate(created.body.id, {
      body: { publishReason: '  Why r1 is ready now  ' },
    });
    expect(response.status).toBe(200);
    expect(response.body.headRevision.publishReason).toBe('Why r1 is ready now');
  });

  it('refuses an overlong publish reason and writes nothing', async () => {
    const created = await createTemplate({
      name: 'Long reason probe',
      description: 'A publish reason over the cap',
    });
    const response = await publishTemplate(created.body.id, {
      body: { publishReason: 'a'.repeat(501) },
    });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('reason_too_long');
    const before = await readTemplate(created.body.id);
    expect(before.body.headRevision.state).toBe('draft');
  });

  it('refuses an absent or stale If-Match on publish and writes nothing', async () => {
    const created = await createTemplate({
      name: 'Publish token probe',
      description: 'The publish token check',
    });
    const id = created.body.id;

    const absent = await publishTemplate(id, { ifMatch: null });
    expect(absent.status).toBe(422);
    expect(absent.body.code).toBe('if_match_required');

    const stale = await publishTemplate(id, {
      ifMatch: 'r1.0000000000000000000000000000000000000000000000000000000000000000',
    });
    expect(stale.status).toBe(409);
    expect(stale.body.code).toBe('template_revision_stale');

    const before = await readTemplate(id);
    expect(before.body.headRevision.state).toBe('draft');
    expect(before.body.headRevision.publishedAt).toBeNull();
    expect(before.body.headRevision.publishSummary).toBeNull();
    expect(before.body.headRevision.publishReason).toBeNull();
  });

  it('refuses a publish with no slots (template_schedule_empty)', async () => {
    const created = await createTemplate({
      name: 'Empty schedule probe',
      description: 'No slots yet',
      schedule: [],
      content: { kinds: {} },
    });
    const response = await publishTemplate(created.body.id);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_schedule_empty');
  });

  it('refuses a scheduled kind with no body (no_content)', async () => {
    const created = await createTemplate({
      name: 'No content probe',
      description: 'No body',
      content: { kinds: {} },
    });
    const response = await publishTemplate(created.body.id);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('no_content');
  });

  it('refuses an empty body at publish (template_empty) and persists nothing', async () => {
    const created = await createTemplate({
      name: 'Empty body probe',
      description: 'Whitespace body',
      content: { kinds: { announce: { sms: { bodyText: '   ' } } } },
    });
    const id = created.body.id;
    const response = await publishTemplate(id);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_empty');

    const before = await readTemplate(id);
    expect(before.body.headRevision.state).toBe('draft');
    expect(before.body.headRevision.publishedAt).toBeNull();
    expect(before.body.headRevision.publishSummary).toBeNull();
    expect(before.body.headRevision.publishReason).toBeNull();
  });

  it('refuses a target whose entity does not exist at publish (unknown_target)', async () => {
    const created = await createTemplate({
      name: 'Unknown target probe',
      description: 'A missing event',
      scope: scope([{ type: 'event', id: '00000000-0000-4000-8000-000000000000' }]),
    });
    const response = await publishTemplate(created.body.id);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('unknown_target');
  });

  it('reads the compiled summary and the in-force counts before publishing', async () => {
    const created = await createTemplate({
      name: 'Publish preview probe',
      description: 'The publish preview',
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content: { kinds: { announce: ANN } },
    });
    const id = created.body.id;
    const first = await publishTemplate(id, { reason: 'The first publish' });
    expect(first.status).toBe(200);

    const saved = await saveTemplate(
      id,
      {
        scope: scope([{ type: 'weekday', id: 'SUN', label: 'Sunday' }]),
        schedule: [
          { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
        ],
        content: {
          kinds: {
            announce: {
              sms: { bodyText: '{{firstName}}, {{eventName}} is on {{eventDate}}.' },
              ussd: { bodyText: '{{firstName}}, {{eventName}} is on {{eventDate}}.' },
            },
            reminder: REMINDER,
          },
        },
      },
      first.headers.etag,
    );
    expect(saved.status).toBe(200);

    const preview = await request(app)
      .get(`/v1/notification-templates/${id}/publish-preview`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    expect(preview.headers['cache-control']).toBe('no-store');
    expect(preview.body).toMatchObject({
      templateId: id,
      draftRevision: 2,
      baselineRevision: 1,
      unchanged: false,
      inForce: { total: 0, byRevision: [] },
    });
    expect(preview.body.sections.map((section: { id: string }) => section.id)).toEqual([
      'applies-to',
      'schedule',
      'messages',
    ]);
    expect(preview.body.sections).toContainEqual({
      id: 'applies-to',
      title: 'Applies to',
      lines: ['Weekday Sunday — added'],
    });
    expect(preview.body.summary).toContain('Reminder, 1 day before each occurrence — added');

    const unauthorized = await request(app).get(`/v1/notification-templates/${id}/publish-preview`);
    expect(unauthorized.status).toBe(401);

    const missing = await request(app)
      .get('/v1/notification-templates/00000000-0000-4000-8000-000000000000/publish-preview')
      .set(readHeaders);
    expect(missing.status).toBe(404);

    // With the head already ready there is nothing to publish.
    const published = await publishTemplate(id, { reason: 'Publish it' });
    expect(published.status).toBe(200);
    const after = await request(app)
      .get(`/v1/notification-templates/${id}/publish-preview`)
      .set(readHeaders);
    expect(after.status).toBe(409);
    expect(after.body.code).toBe('template_not_draft');
  });

  it('reads an unchanged summary on a first publish preview', async () => {
    const created = await createTemplate({
      name: 'First preview probe',
      description: 'A template never published',
    });
    const id = created.body.id;
    const preview = await request(app)
      .get(`/v1/notification-templates/${id}/publish-preview`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    expect(preview.body.baselineRevision).toBeNull();
    expect(preview.body.draftRevision).toBe(1);
    expect(preview.body.summary).toContain('Every event — included');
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
      nextOccurrence: sundayDate,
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
    expect(sms.body).toContain(sundayDate);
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

/**
 * FR-78's wire additions and FR-61's read flag: the sample event's timezone, the
 * per-slot resolutions in schedule order, the derived inbox block, the three
 * preview branches, and a legacy email payload reading `bodyTextGenerated: false`.
 */
describe('the preview read’s wire additions (FR-78, FR-61)', () => {
  const MISSING_EVENT_ID = '00000000-0000-4000-8000-000000000000';
  let lagosEventId: string;
  let noOccurrenceEventId: string;
  let resolvedTemplateId: string;
  let noOccurrenceTemplateId: string;
  let emptyScopeTemplateId: string;
  let legacyEmailTemplateId: string;
  let flaggedEmailTemplateId: string;

  const SMS_ONLY = { bodyText: '{{firstName}}, a notice: {{eventName}} on {{eventDate}}.' };
  const STORED_INBOX = { bodyText: '{{firstName}}, the stored inbox copy for {{eventName}}.' };

  async function previewOf(id: string, sampleEventId?: string) {
    const path = sampleEventId
      ? `/v1/notification-templates/${id}/preview?sampleEventId=${sampleEventId}`
      : `/v1/notification-templates/${id}/preview`;
    return request(app).get(path).set(readHeaders);
  }

  beforeAll(async () => {
    lagosEventId = (
      await seedEvent(harness.db, {
        name: 'Lagos Vigil',
        timezone: 'Africa/Lagos',
        startDate: '2027-01-05',
        endDate: '2027-01-05',
        startTime: '10:00',
        endTime: '12:00',
        sessions: [{ date: '2027-01-05' }],
      })
    ).eventId;
    noOccurrenceEventId = (
      await seedEvent(harness.db, {
        name: 'No Occurrence Yet',
        timezone: 'Africa/Lagos',
        startDate: '2027-01-06',
        endDate: '2027-01-06',
        startTime: '10:00',
        sessions: [],
      })
    ).eventId;

    // A slot with SMS and no stored `ussd` gains a derived inbox block; a slot
    // with a stored `ussd` keeps exactly that one.
    const createdResolved = await createTemplate({
      name: 'Resolved slots probe',
      description: 'The per-slot resolutions',
      scope: scope([{ type: 'event', id: lagosEventId }]),
      schedule: [
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -60 },
      ],
      content: {
        kinds: { announce: { sms: SMS_ONLY }, reminder: { sms: SMS_ONLY, ussd: STORED_INBOX } },
      },
    });
    resolvedTemplateId = createdResolved.body.id;

    // Branch (iii): an event-anchored slot still resolves and counts 1 while the
    // occurrence-anchored slot has no live occurrence.
    noOccurrenceTemplateId = (
      await createTemplate({
        name: 'No occurrence probe',
        description: 'The empty occurrence branch',
        scope: scope([{ type: 'event', id: noOccurrenceEventId }]),
        schedule: [
          { kind: 'announce', anchor: 'event_start', offsetMinutes: 0 },
          { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
        ],
        content: {
          kinds: { announce: { sms: SMS_ONLY }, starts: { sms: SMS_ONLY, ussd: STORED_INBOX } },
        },
      })
    ).body.id;

    // Branch (i): the scope selects no event at all.
    emptyScopeTemplateId = (
      await createTemplate({
        name: 'Empty scope probe',
        description: 'The no-sample branch',
        scope: scope([{ type: 'event', id: MISSING_EVENT_ID }]),
      })
    ).body.id;

    const emailPayload = {
      subject: '{{eventName}}',
      body: { type: 'doc', content: [] },
      bodyText: '{{firstName}}, see you at {{eventName}}.',
    };
    legacyEmailTemplateId = (
      await createTemplate({
        name: 'Legacy email probe',
        description: 'A row stored without the flag',
        scope: scope([{ type: 'event', id: lagosEventId }]),
        content: { kinds: { announce: { email: emailPayload } } },
      })
    ).body.id;
    flaggedEmailTemplateId = (
      await createTemplate({
        name: 'Generated email probe',
        description: 'A row stored with the flag',
        scope: scope([{ type: 'event', id: lagosEventId }]),
        content: { kinds: { announce: { email: emailPayload } } },
      })
    ).body.id;

    // An explicit alternative is stored without the derived flag (the read
    // normalises it to `false`), so `true` is written here directly: a stored
    // row that carries it must read it back.
    const [row] = await harness.db.query<{ content: unknown }>(
      `select content from notification_template_revisions
        where template_id = $1 and revision = 1`,
      [flaggedEmailTemplateId],
    );
    const content = row!.content as {
      kinds: { announce: { email: Record<string, unknown> } };
    };
    await harness.db.query(
      `update notification_template_revisions
          set content = $1::jsonb
        where template_id = $2 and revision = 1`,
      [
        JSON.stringify({
          ...content,
          kinds: {
            ...content.kinds,
            announce: {
              ...content.kinds.announce,
              email: { ...content.kinds.announce.email, bodyTextGenerated: true },
            },
          },
        }),
        flaggedEmailTemplateId,
      ],
    );
  });

  it('carries the sample event’s timezone', async () => {
    const response = await previewOf(resolvedTemplateId);
    expect(response.status).toBe(200);
    expect(response.body.sampleEventTimezone).toBe('Africa/Lagos');
  });

  it('resolves one slot entry per schedule slot, in schedule order', async () => {
    const response = await previewOf(resolvedTemplateId);
    expect(response.body.slots).toEqual([
      // `revision` resolves at the act of revising, so the pair is null together.
      { slotId: 'slot_announce', resolvedAt: null, occurrenceCount: null },
      // 10:00 in Lagos is 09:00Z; the slot's -60 minutes lands one hour earlier.
      {
        slotId: 'slot_reminder',
        resolvedAt: '2027-01-05T08:00:00.000Z',
        occurrenceCount: 1,
      },
    ]);
  });

  it('derives the inbox block from SMS when the slot stores no ussd', async () => {
    const response = await previewOf(resolvedTemplateId);
    const announce = response.body.blocks.filter(
      (block: { kind: string }) => block.kind === 'announce',
    );
    expect(announce.map((block: { channel: string }) => block.channel)).toEqual(['sms', 'ussd']);

    // The fan-out writes the inbox row from the slot's SMS body through
    // `renderUssd` (`renderBody` in notification-deliveries), so the derived
    // block's body is the body the member receives.
    const smsBody = announce[0].body;
    expect(smsBody).toContain('Sample recipient, a notice: Lagos Vigil on 2027-01-05.');
    expect(announce[1].body).toBe(smsBody);
    expect(announce[1].screens).toEqual([smsBody]);
  });

  it('keeps one inbox block when the slot stores a ussd body', async () => {
    const response = await previewOf(resolvedTemplateId);
    const inbox = response.body.blocks.filter(
      (block: { kind: string; channel: string }) =>
        block.kind === 'reminder' && block.channel === 'ussd',
    );
    expect(inbox).toHaveLength(1);
    // The stored copy wins; the SMS body is not previewed as a second inbox block.
    expect(inbox[0].body).toContain('the stored inbox copy for Lagos Vigil');
  });

  it('answers 200 with nothing to show when the request names no sample and none matches', async () => {
    const response = await previewOf(emptyScopeTemplateId);
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      revision: 1,
      sampleEventId: null,
      sampleEventTimezone: null,
      slots: [],
      blocks: [],
      counts: { audience: 0, email: 0, whatsapp: 0, sms: 0, ussd: 0 },
      smsSegmentRange: { min: 0, max: 0 },
      projectedMemberDateSends: 0,
      memberDateSendWarning: false,
      memberDateSendWarningThreshold: 300,
    });
  });

  it('still answers 422 naming a sample event the scope does not select', async () => {
    const response = await previewOf(emptyScopeTemplateId, lagosEventId);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('validation_error');
  });

  it('answers 200 when a named event’s occurrence-anchored slots have no live occurrence', async () => {
    const response = await previewOf(noOccurrenceTemplateId, noOccurrenceEventId);
    expect(response.status).toBe(200);
    expect(response.body.sampleEventId).toBe(noOccurrenceEventId);
    const bySlot = new Map(
      response.body.slots.map((slot: { slotId: string }) => [slot.slotId, slot]),
    );
    // An event-anchored slot needs no occurrence to exist: it resolves and counts 1.
    const eventAnchored = bySlot.get('slot_announce') as {
      resolvedAt: string | null;
      occurrenceCount: number | null;
    };
    expect(eventAnchored.resolvedAt).toMatch(/^\d{4}-\d{2}-\d{2}T09:00:00\.000Z$/);
    expect(eventAnchored.occurrenceCount).toBe(1);
    expect(bySlot.get('slot_starts')).toEqual({
      slotId: 'slot_starts',
      resolvedAt: null,
      occurrenceCount: 0,
    });
  });

  it('falls back to live defaults only when the sample event has no revision in force', async () => {
    const configured = await request(app)
      .put('/v1/notification-defaults')
      .set(writeHeaders)
      .send({ churchName: 'Live Assembly', emailReplyTo: 'live@example.org' });
    expect(configured.status).toBe(200);

    // `lagosEventId` carries no plan, so there is nothing frozen to contradict;
    // the read may use the live row (FR-78's one exception).
    const response = await previewOf(legacyEmailTemplateId, lagosEventId);
    expect(response.status).toBe(200);
    const email = response.body.blocks.find(
      (block: { channel: string }) => block.channel === 'email',
    );
    expect(String(email.html)).toContain('Live Assembly<br>Manage alerts in USSD');
    expect(String(email.html)).toContain('mailto:live@example.org');
  });

  it('normalises a stored row without bodyTextGenerated to false and keeps a stored true', async () => {
    const legacy = await readTemplate(legacyEmailTemplateId);
    expect(legacy.body.headRevision.content.kinds.announce.email.bodyTextGenerated).toBe(false);

    const flagged = await readTemplate(flaggedEmailTemplateId);
    expect(flagged.body.headRevision.content.kinds.announce.email.bodyTextGenerated).toBe(true);
  });

  it('keeps the If-Match token when only the derived read flag moves', async () => {
    const before = await readTemplate(legacyEmailTemplateId);
    expect(before.body.headRevision.content.kinds.announce.email.bodyTextGenerated).toBe(false);

    const [row] = await harness.db.query<{
      content: { kinds: { announce: { email: Record<string, unknown> } } };
    }>(
      `select content from notification_template_revisions
        where template_id = $1 and revision = 1`,
      [legacyEmailTemplateId],
    );
    await harness.db.query(
      `update notification_template_revisions
          set content = $1::jsonb
        where template_id = $2 and revision = 1`,
      [
        JSON.stringify({
          ...row!.content,
          kinds: {
            ...row!.content.kinds,
            announce: {
              ...row!.content.kinds.announce,
              email: { ...row!.content.kinds.announce.email, bodyTextGenerated: true },
            },
          },
        }),
        legacyEmailTemplateId,
      ],
    );

    const after = await readTemplate(legacyEmailTemplateId);
    expect(after.body.headRevision.content.kinds.announce.email.bodyTextGenerated).toBe(true);
    // The token names the stored content, so the derived read flag must not move it.
    expect(after.headers.etag).toBe(before.headers.etag);
  });

  it('accepts an echoed bodyTextGenerated on a save and stores it nowhere', async () => {
    const before = await readTemplate(legacyEmailTemplateId);
    const head = before.body.headRevision;
    // Exactly what a client does: the content it just read, echoed back.
    const echoed = {
      ...head.content,
      kinds: {
        ...head.content.kinds,
        announce: {
          ...head.content.kinds.announce,
          email: { ...head.content.kinds.announce.email, bodyTextGenerated: true },
        },
      },
    };

    const saved = await saveTemplate(
      legacyEmailTemplateId,
      {
        scope: head.scope,
        // The write schedule is the stored one without its server-assigned id.
        schedule: head.schedule.map(
          (slot: { kind: string; anchor: string; offsetMinutes: number }) => ({
            kind: slot.kind,
            anchor: slot.anchor,
            offsetMinutes: slot.offsetMinutes,
          }),
        ),
        content: echoed,
      },
      before.headers.etag,
    );
    expect(saved.status).toBe(200);
    expect(saved.body.headRevision.revision).toBe(head.revision);
    // The echo is dropped at the store, so the JSONB carries no such key...
    const [stored] = await harness.db.query<{ echoed: boolean }>(
      `select jsonb_exists(content->'kinds'->'announce'->'email', 'bodyTextGenerated') as echoed
         from notification_template_revisions
        where template_id = $1 and revision = $2`,
      [legacyEmailTemplateId, head.revision],
    );
    expect(stored!.echoed).toBe(false);
    // ... and the read derives `false`, not the `true` the client asserted.
    expect(saved.body.headRevision.content.kinds.announce.email.bodyTextGenerated).toBe(false);
    // Nothing but the echo moved, so the token is the same.
    expect(saved.headers.etag).toBe(before.headers.etag);
  });
});

/**
 * FR-61's write side: the plain-text alternative is optional on the write and
 * generated from the body when omitted, recorded as `bodyTextGenerated: true`;
 * an explicit alternative is stored verbatim and reads `false`. Generation runs
 * before the non-empty-body check, so an untouched empty body is
 * `422 template_empty`, not `validation_error`.
 */
describe('FR-61 body-text generation', () => {
  const EMAIL_DOCUMENT = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hello {{firstName}}' }] }],
  };
  const EMPTY_DOCUMENT = {
    type: 'doc',
    content: [{ type: 'paragraph', content: [] }],
  };

  function emailTemplate(name: string, email: Record<string, unknown>) {
    return {
      name,
      description: 'The body-text generation',
      scope: scope(),
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content: { kinds: { announce: { email } } },
    };
  }

  it('generates the alternative on save when the write omits it', async () => {
    const created = await createTemplate(
      emailTemplate('Generated save probe', {
        subject: 'Hello {{firstName}}',
        body: EMAIL_DOCUMENT,
        bodyText: 'Seed alternative',
      }),
    );
    expect(created.status).toBe(201);

    const saved = await saveTemplate(
      created.body.id,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: {
            announce: {
              email: { subject: 'Hello {{firstName}}', body: EMAIL_DOCUMENT },
            },
          },
        },
      },
      created.headers.etag,
    );
    expect(saved.status).toBe(200);

    const email = saved.body.headRevision.content.kinds.announce.email;
    expect(email.bodyText).toBe('Hello {{firstName}}');
    expect(email.bodyTextGenerated).toBe(true);

    const read = await readTemplate(created.body.id);
    const readEmail = read.body.headRevision.content.kinds.announce.email;
    expect(readEmail.bodyText).toBe('Hello {{firstName}}');
    expect(readEmail.bodyTextGenerated).toBe(true);

    // The flag is stored, not merely derived on the response.
    const [row] = await harness.db.query<{ generated: boolean | null }>(
      `select (content->'kinds'->'announce'->'email'->>'bodyTextGenerated')::boolean as generated
         from notification_template_revisions
        where template_id = $1 and revision = 1`,
      [created.body.id],
    );
    expect(row!.generated).toBe(true);
  });

  it('stores an explicit alternative verbatim and reads it as edited', async () => {
    const created = await createTemplate(
      emailTemplate('Explicit alternative probe', {
        subject: 'Hello {{firstName}}',
        body: EMAIL_DOCUMENT,
        bodyText: 'Seed alternative',
      }),
    );
    expect(created.status).toBe(201);

    const saved = await saveTemplate(
      created.body.id,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: {
            announce: {
              email: {
                subject: 'Hello {{firstName}}',
                body: EMAIL_DOCUMENT,
                bodyText: 'Typed by the officer',
              },
            },
          },
        },
      },
      created.headers.etag,
    );
    expect(saved.status).toBe(200);
    const email = saved.body.headRevision.content.kinds.announce.email;
    expect(email.bodyText).toBe('Typed by the officer');
    expect(email.bodyTextGenerated).toBe(false);
  });

  it('runs generation before the non-empty check and writes no row when refused', async () => {
    const created = await createTemplate(
      emailTemplate('Empty generated probe', {
        subject: 'Hello {{firstName}}',
        body: EMAIL_DOCUMENT,
        bodyText: 'Seed alternative',
      }),
    );
    expect(created.status).toBe(201);
    const before = await readTemplate(created.body.id);

    const generated = await saveTemplate(
      created.body.id,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: {
            announce: { email: { subject: 'Hello {{firstName}}', body: EMPTY_DOCUMENT } },
          },
        },
      },
      before.headers.etag,
    );
    expect(generated.status).toBe(422);
    expect(generated.body.code).toBe('template_empty');

    // An explicit empty alternative reaches the same rule instead of failing as
    // `validation_error`, which proves the write shape carries no `min(1)`.
    const explicit = await saveTemplate(
      created.body.id,
      {
        scope: scope(),
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
        content: {
          kinds: {
            announce: {
              email: { subject: 'Hello {{firstName}}', body: EMAIL_DOCUMENT, bodyText: '' },
            },
          },
        },
      },
      before.headers.etag,
    );
    expect(explicit.status).toBe(422);
    expect(explicit.body.code).toBe('template_empty');

    const after = await readTemplate(created.body.id);
    expect(after.body.revisionCount).toBe(before.body.revisionCount);
    expect(after.body.headRevision.content.kinds.announce.email.bodyText).toBe('Seed alternative');
  });

  it('generates on create and writes revision 1 with the flag', async () => {
    const created = await createTemplate(
      emailTemplate('Generated create probe', {
        subject: 'Hello {{firstName}}',
        body: EMAIL_DOCUMENT,
      }),
    );
    expect(created.status).toBe(201);
    expect(created.body.headRevision).toMatchObject({ revision: 1, state: 'draft' });

    const email = created.body.headRevision.content.kinds.announce.email;
    expect(email.bodyText).toBe('Hello {{firstName}}');
    expect(email.bodyTextGenerated).toBe(true);

    const read = await readTemplate(created.body.id);
    const readEmail = read.body.headRevision.content.kinds.announce.email;
    expect(readEmail.bodyText).toBe('Hello {{firstName}}');
    expect(readEmail.bodyTextGenerated).toBe(true);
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

  it('answers route_not_found on PUT, GET and DELETE', async () => {
    for (const method of ['put', 'get', 'delete'] as const) {
      const response = await request(app)
        [method](`/v1/notification-templates/${templateId}/flier`)
        .set(writeHeaders)
        .set('Content-Type', 'image/png')
        .send(tinyPng());
      expect(response.status).toBe(404);
      expect(response.body.code).toBe('route_not_found');
    }
  });

  it('still publishes a ready revision and carries no flier anywhere', async () => {
    const published = await publishTemplate(templateId);
    expect(published.status).toBe(200);
    expect(published.body.readyRevision.revision).toBe(1);
    expect(published.body.headRevision).toMatchObject({ revision: 1, state: 'ready' });
  });

  it('does not bump the revision when a ready head has no flier', async () => {
    const created = await createTemplate({
      name: 'No flier probe',
      description: 'A ready head with no flier',
    });
    const id = created.body.id;
    const published = await publishTemplate(id);
    expect(published.status).toBe(200);
    const before = await readTemplate(id);
    expect(before.body.revisionCount).toBe(1);

    const removed = await request(app)
      .delete(`/v1/notification-templates/${id}/flier`)
      .set(writeHeaders);
    expect(removed.status).toBe(404);
    expect(removed.body.code).toBe('route_not_found');

    const after = await readTemplate(id);
    expect(after.body.revisionCount).toBe(1);
    expect(after.body.headRevision).toMatchObject({ revision: 1, state: 'ready' });
  });
});

/**
 * The 2026-12-12 preview-correction amendment's flier variables (FR-14): both
 * names sit outside the sixteen, `flierImage` is email-body-only and alone in
 * its paragraph, `flierUrl` is email/SMS only, and the generated alternative
 * maps a `flierImage` paragraph to the `flierUrl` value.
 */
describe('the flier variables (FR-14, 2026-12-12 amendment)', () => {
  const alone = (name: string) => ({
    type: 'doc',
    content: [{ type: 'paragraph', content: [{ type: 'text', text: `{{${name}}}` }] }],
  });

  it('refuses {{flierImage}} beside other text with 422 flier_variable_not_alone', async () => {
    const response = await createTemplate({
      name: 'Not alone',
      description: 'A poster beside text',
      content: {
        kinds: {
          announce: {
            email: {
              subject: '{{eventName}}',
              body: {
                type: 'doc',
                content: [
                  {
                    type: 'paragraph',
                    content: [
                      { type: 'text', text: 'See the poster ' },
                      { type: 'text', text: '{{flierImage}}' },
                    ],
                  },
                ],
              },
            },
          },
        },
      },
    });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('flier_variable_not_alone');
  });

  it('accepts an inline poster and saves it, generating the flierUrl alternative', async () => {
    const response = await createTemplate({
      name: 'Poster inline',
      description: 'An inline poster',
      content: {
        kinds: {
          announce: {
            email: {
              subject: '{{eventName}}',
              body: alone('flierImage'),
            },
            sms: { bodyText: 'Poster: {{flierUrl}}' },
          },
        },
      },
    });
    expect(response.status).toBe(201);
    const email = response.body.headRevision.content.kinds.announce.email;
    expect(email.bodyTextGenerated).toBe(true);
    expect(email.bodyText).toContain('{{flierUrl}}');
    expect(email.bodyText).not.toContain('{{flierImage}}');
  });

  it('refuses either flier name in an authored USSD body and in WhatsApp parameters', async () => {
    for (const name of ['flierUrl', 'flierImage']) {
      const ussd = await createTemplate({
        name: `USSD ${name}`,
        description: `An authored inbox body naming ${name}`,
        content: {
          kinds: {
            announce: {
              sms: { bodyText: '{{eventName}} today' },
              ussd: { bodyText: `See {{${name}}}` },
            },
          },
        },
      });
      expect(ussd.status).toBe(422);
      expect(ussd.body.code).toBe('unknown_variable');

      const whatsapp = await createTemplate({
        name: `WhatsApp ${name}`,
        description: `A parameter naming ${name}`,
        content: {
          kinds: {
            announce: { whatsapp: { templateName: 'event_announce', parameterMap: { [name]: 1 } } },
          },
        },
      });
      expect(whatsapp.status).toBe(422);
      expect(whatsapp.body.code).toBe('unknown_variable');
    }
  });

  it('carries the approved template name on a preview WhatsApp block and null elsewhere', async () => {
    const created = await createTemplate({
      name: 'Preview WhatsApp name',
      description: 'The approved template the block names',
      scope: scope([{ type: 'event', id: sundayEventId }]),
      content: {
        kinds: {
          announce: {
            sms: { bodyText: '{{eventName}} today' },
            whatsapp: {
              templateName: 'service_announce_v1',
              parameterMap: { eventName: 1, eventDate: 2 },
            },
          },
        },
      },
    });
    expect(created.status).toBe(201);
    const preview = await request(app)
      .get(`/v1/notification-templates/${created.body.id}/preview`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    const whatsapp = preview.body.blocks.find(
      (block: { channel: string }) => block.channel === 'whatsapp',
    );
    expect(whatsapp.templateName).toBe('service_announce_v1');
    // The name is the WhatsApp channel's alone: every other block reads null.
    for (const block of preview.body.blocks.filter(
      (block: { channel: string }) => block.channel !== 'whatsapp',
    )) {
      expect(block.templateName).toBeNull();
    }
  });

  it('carries html on a preview email block and null on the other channels', async () => {
    const created = await createTemplate({
      name: 'Preview html',
      description: 'The html block',
      scope: scope([{ type: 'event', id: sundayEventId }]),
      content: {
        kinds: {
          announce: {
            email: {
              subject: '{{eventName}}',
              body: alone('flierImage'),
              bodyText: 'See the poster: {{flierUrl}}',
            },
            sms: { bodyText: '{{eventName}} today' },
          },
        },
      },
    });
    expect(created.status).toBe(201);
    const preview = await request(app)
      .get(`/v1/notification-templates/${created.body.id}/preview`)
      .set(readHeaders);
    expect(preview.status).toBe(200);
    const email = preview.body.blocks.find(
      (block: { channel: string }) => block.channel === 'email',
    );
    expect(typeof email.html).toBe('string');
    expect(email.html).toContain('Manage alerts in USSD');
    expect(email.html).not.toContain('{{flierImage}}');
    for (const block of preview.body.blocks.filter(
      (block: { channel: string }) => block.channel !== 'email',
    )) {
      expect(block.html).toBeNull();
    }
  });
});
