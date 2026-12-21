import request from 'supertest';
import pino from 'pino';
import type { Express } from 'express';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../src/create-app.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';
import { NullMailer } from '../../src/authn/mailer.js';
import { createTestApp, readHeaders, writeHeaders, TOKEN, type TestApp } from '../helpers/app.js';
import { createScratchPgDb } from '../helpers/scratch-db.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import {
  DEFAULT_CONTENT,
  DEFAULT_SCHEDULE,
  revise,
  seedTemplate,
  withSlotIds,
} from '../helpers/notification-fixtures.js';

/**
 * The plan contract leg (round `notifications-plans`, Leg 1).
 *
 * Three named wire gates, all server side:
 *
 * 1. **FR-18 cancel conformance.** The cancel carries a required reason, the
 *    reason lands on the revision's cancel stamp and reads back in History, and
 *    a queued change notice - a future instance of the plan - is cancelled and
 *    **named** in the response.
 * 2. **FR-78's preview `revision`.** The preview selects the template revision
 *    it renders; it defaults to the head one and refuses a revision the
 *    template does not have.
 * 3. **FR-46's acknowledgement.** A `starts` slot the send policy would defer
 *    cannot be frozen silently: the revision is refused
 *    `422 acknowledgement_required` without a typed acknowledgement, and the
 *    stored one reads back on the plan read.
 *
 * Each contract is written once and run on both drivers: the PGlite app below
 * and the pooled `pg` lane at the end of the file.
 */

const DAY_MS = 24 * 60 * 60 * 1000;

function calendarDate(anchor: string, offsetDays: number): string {
  return new Date(Date.parse(`${anchor}T00:00:00.000Z`) + offsetDays * DAY_MS)
    .toISOString()
    .slice(0, 10);
}

/** The date every fixture event holds: far enough ahead that no slot is past. */
const anchorDate = calendarDate(new Date().toISOString().slice(0, 10), 14);

interface Contract {
  app: Express;
  db: Db;
}

/** The slice of the OpenAPI document the contract assertions read. */
interface OpenApiDocument {
  paths: Record<
    string,
    {
      post?: {
        requestBody?: {
          required?: boolean;
          content?: Record<string, { schema?: { required?: string[] } }>;
        };
        responses?: Record<string, unknown>;
      };
      get?: { parameters?: Array<{ name: string }> };
    }
  >;
  components: { schemas: Record<string, { properties?: Record<string, unknown> }> };
}

async function seedPlanEvent(db: Db, name: string): Promise<string> {
  const seeded = await seedEvent(db, {
    name,
    startDate: anchorDate,
    endDate: anchorDate,
    startTime: '09:00',
    endTime: '12:00',
    venueName: 'The Auditorium',
    sessions: [{ date: anchorDate }],
  });
  return seeded.eventId;
}

// -- gate 1: the cancel (FR-18) ----------------------------------------------

async function cancelContract({ app, db }: Contract): Promise<void> {
  const eventId = await seedPlanEvent(db, 'The Cancel Convention');
  const template = await seedTemplate(db);
  const made = await revise(app, eventId, template.templateId);
  expect(made.status).toBe(201);

  // A missing reason and a blank one are both `reason_required`, and neither
  // writes anything.
  const missing = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/cancel`)
    .set(writeHeaders)
    .send({});
  expect(missing.status).toBe(422);
  expect(missing.body.code).toBe('reason_required');

  const blank = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/cancel`)
    .set(writeHeaders)
    .send({ reason: '   ' });
  expect(blank.status).toBe(422);
  expect(blank.body.code).toBe('reason_required');

  const untouched = await request(app)
    .get(`/v1/events/${eventId}/notification-plan`)
    .set(readHeaders);
  expect(untouched.body.status).toBe('in_force');
  expect(untouched.body.revisions[0].cancelReason).toBeNull();

  // A queued change notice is a future instance of the plan (FR-19), so the
  // cancel stops it and names it.
  const composed = await request(app)
    .put(`/v1/events/${eventId}/notification-plan/change-notice-draft`)
    .set(writeHeaders)
    .send({
      occurrenceDate: anchorDate,
      title: 'The Cancel Convention is cancelled',
      content: { body: 'The Convention on {{eventDate}} is cancelled.' },
    });
  expect(composed.status).toBe(200);

  const sent = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/change`)
    .set(writeHeaders)
    .send({
      draftId: composed.body.draftId,
      composeEtag: composed.body.composeEtag,
      occurrenceDate: anchorDate,
      title: composed.body.title,
      document: composed.body.document,
      timing: 'with_plan',
    });
  expect(sent.status).toBe(201);
  const noticeId = sent.body.noticeId as string;
  const noticeInstanceId = sent.body.instance.id as string;

  // The instance that already sent is history: the cancel must leave it alone.
  const [sentRow] = await db.query<{ id: string }>(
    `select id from notification_slot_instances
      where plan_id = (select id from notification_plans where event_id = $1)
        and kind = 'announce'
      limit 1`,
    [eventId],
  );
  expect(sentRow).toBeDefined();
  await db.query(
    `update notification_slot_instances set status = 'sent', finished_at = now() where id = $1`,
    [sentRow!.id],
  );

  const cancelled = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/cancel`)
    .set(writeHeaders)
    .send({ reason: 'The service is off this week.' });
  expect(cancelled.status).toBe(200);
  expect(cancelled.body).toMatchObject({
    status: 'cancelled',
    cancelReason: 'The service is off this week.',
  });
  expect(cancelled.body.cancelledInstances).toBeGreaterThan(0);
  expect(cancelled.body.cancelledNotices).toHaveLength(1);
  expect(cancelled.body.cancelledNotices[0]).toMatchObject({
    id: noticeId,
    date: anchorDate,
    title: 'The Cancel Convention is cancelled',
  });
  expect(cancelled.body.cancelledNotices[0].instant).toEqual(expect.any(String));

  // The reason is stored on the cancel stamp and reads back in History.
  const read = await request(app).get(`/v1/events/${eventId}/notification-plan`).set(readHeaders);
  expect(read.status).toBe(200);
  expect(read.body.status).toBe('cancelled');
  expect(read.body.revisions[0]).toMatchObject({
    status: 'cancelled',
    cancelReason: 'The service is off this week.',
  });

  // The queued notice stopped, with the reason on the row.
  const [noticeRow] = await db.query<{
    status: string;
    cancellation_code: string | null;
    cancellation_reason: string | null;
  }>(
    'select status, cancellation_code, cancellation_reason from notification_slot_instances where id = $1',
    [noticeInstanceId],
  );
  expect(noticeRow).toMatchObject({
    status: 'cancelled',
    cancellation_code: 'plan_cancelled',
    cancellation_reason: 'The service is off this week.',
  });

  // The sent instance is untouched: no cancellation, no code, no reason.
  const [historyRow] = await db.query<{
    status: string;
    cancellation_code: string | null;
    cancellation_reason: string | null;
  }>(
    'select status, cancellation_code, cancellation_reason from notification_slot_instances where id = $1',
    [sentRow!.id],
  );
  expect(historyRow).toMatchObject({
    status: 'sent',
    cancellation_code: null,
    cancellation_reason: null,
  });
}

// -- gate 2: the preview's revision (FR-78) ----------------------------------

async function previewContract({ app, db }: Contract): Promise<void> {
  const eventId = await seedPlanEvent(db, 'The Preview Service');

  await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      dob: '1990-01-01',
      placeOfResidence: 'Accra',
      memberNo: 'M-PREVIEW-1',
      firstName: 'Ada',
      lastName: 'Mensah',
      joinedOn: '2020-01-01',
      contacts: [
        { kind: 'phone', value: testPhone() },
        { kind: 'email', value: 'ada.preview@example.org' },
        { kind: 'whatsapp', value: testPhone() },
      ],
    })
    .expect(201);

  // Two revisions: revision 1 holds an announce alone and has been superseded,
  // revision 2 (the head, ready) holds the whole default schedule.
  const template = await seedTemplate(db, {
    name: 'The preview template',
    schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
  });
  await db.query(
    `update notification_template_revisions set state = 'superseded'
      where template_id = $1 and revision = 1`,
    [template.templateId],
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, scope, schedule, content,
        created_by, updated_by, published_by, published_at)
     values ($1, 2, 'ready', $2::jsonb, $3::jsonb, $4::jsonb,
             'seed', 'seed', 'seed', now())`,
    [
      template.templateId,
      JSON.stringify({ include: [], exclude: [] }),
      JSON.stringify(withSlotIds(DEFAULT_SCHEDULE)),
      JSON.stringify(DEFAULT_CONTENT),
    ],
  );

  // The default is the head revision.
  const head = await request(app)
    .get(`/v1/notification-templates/${template.templateId}/preview?sampleEventId=${eventId}`)
    .set(readHeaders);
  expect(head.status).toBe(200);
  expect(head.body.revision).toBe(2);
  expect(head.body.slots).toHaveLength(3);
  expect(head.body.counts.audience).toBe(1);

  // An explicit older revision selects that revision's blocks and slots.
  const older = await request(app)
    .get(
      `/v1/notification-templates/${template.templateId}/preview?sampleEventId=${eventId}&revision=1`,
    )
    .set(readHeaders);
  expect(older.status).toBe(200);
  expect(older.body.revision).toBe(1);
  expect(older.body.slots).toHaveLength(1);
  expect(older.body.blocks).toHaveLength(4);
  expect(head.body.blocks).toHaveLength(12);
  expect(older.body.counts.audience).toBe(1);

  // A revision the template does not have is refused.
  const unknown = await request(app)
    .get(
      `/v1/notification-templates/${template.templateId}/preview?sampleEventId=${eventId}&revision=99`,
    )
    .set(readHeaders);
  expect(unknown.status).toBe(422);
  expect(unknown.body.code).toBe('template_revision_not_found');
}

// -- gate 3: the acknowledgement (FR-46) -------------------------------------

async function acknowledgementContract({ app, db }: Contract): Promise<void> {
  const eventId = await seedPlanEvent(db, 'The Acknowledged Service');
  const template = await seedTemplate(db);

  // `daily` batches every kind at the church's send hour, so a `starts` alert
  // no longer lands at the session time: the officer has to acknowledge it.
  const defaults = await request(app)
    .put('/v1/notification-defaults')
    .set(writeHeaders)
    .send({ sendMode: 'daily', sendHour: '14:00' });
  expect(defaults.status).toBe(200);

  // Without the acknowledgement the revision is refused...
  const refused = await revise(app, eventId, template.templateId);
  expect(refused.status).toBe(422);
  expect(refused.body.code).toBe('acknowledgement_required');

  // ...and nothing was written.
  const afterRefusal = await request(app)
    .get(`/v1/events/${eventId}/notification-plan`)
    .set(readHeaders);
  expect(afterRefusal.body.status).toBe('not_revised');
  expect(afterRefusal.body.revisions).toHaveLength(0);
  expect(afterRefusal.body.acknowledgement).toBeNull();

  // With it, the revision is in force and the acknowledgement reads back.
  const note = 'The starts alert goes out at the 14:00 send hour, not at the service.';
  const made = await revise(app, eventId, template.templateId, {
    acknowledgement: { note },
  });
  expect(made.status).toBe(201);
  expect(made.body.acknowledgement).toEqual({ note });

  const read = await request(app).get(`/v1/events/${eventId}/notification-plan`).set(readHeaders);
  expect(read.body.acknowledgement).toEqual({ note });
  expect(read.body.revisions[0].acknowledgement).toEqual({ note });

  // A repeat is idempotent: it returns the revision in force and asks for no
  // second acknowledgement (FR-17).
  const repeat = await revise(app, eventId, template.templateId);
  expect(repeat.status).toBe(201);
  expect(repeat.body.revision).toBe(1);
  expect(repeat.body.acknowledgement).toEqual({ note });

  // A re-freeze adopts the newest ready revision and needs no acknowledgement
  // (FR-82), so the frozen revision's own note stays on that revision. The
  // newer revision carries the same schedule, so the re-freeze moves no
  // instance.
  await db.query(
    `update notification_template_revisions set state = 'superseded'
      where template_id = $1 and revision = 1`,
    [template.templateId],
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, scope, schedule, content,
        created_by, updated_by, published_by, published_at)
     values ($1, 2, 'ready', $2::jsonb, $3::jsonb, $4::jsonb,
             'seed', 'seed', 'seed', now())`,
    [
      template.templateId,
      JSON.stringify({ include: [], exclude: [] }),
      JSON.stringify(withSlotIds(DEFAULT_SCHEDULE)),
      JSON.stringify(DEFAULT_CONTENT),
    ],
  );
  const reFrozen = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/re-freeze`)
    .set(writeHeaders)
    .send({});
  expect(reFrozen.status).toBe(201);
  expect(reFrozen.body.acknowledgement).toBeNull();
  expect(reFrozen.body.revisions[0].acknowledgement).toEqual({ note });
}

// -- gate 4: the in-force Revise (FR-17) -------------------------------------

/**
 * A newer ready template revision whose schedule differs: the plan's Revise
 * adopts it, supersedes the revision in force and stops that revision's
 * still-scheduled future instances.
 */
async function inForceReviseContract({ app, db }: Contract): Promise<void> {
  const eventId = await seedPlanEvent(db, 'The Revised Service');
  const template = await seedTemplate(db);

  // The window mode never defers a `starts` slot, so the first revision needs
  // no acknowledgement.
  await request(app)
    .put('/v1/notification-defaults')
    .set(writeHeaders)
    .send({ sendMode: 'window' })
    .expect(200);

  const made = await revise(app, eventId, template.templateId);
  expect(made.status).toBe(201);
  expect(made.body.revision).toBe(1);
  expect(made.body.template).toMatchObject({ id: template.templateId, revision: 1 });

  const oldInstances = made.body.instances as Array<{
    id: string;
    kind: string;
    status: string;
    sendAt: string;
    cancellationCode: string | null;
  }>;
  const oldStarts = oldInstances.find((instance) => instance.kind === 'starts');
  expect(oldStarts).toBeDefined();

  // One instance has already sent: it is history the Revise must not touch.
  const oldAnnounce = oldInstances.find((instance) => instance.kind === 'announce');
  expect(oldAnnounce).toBeDefined();
  await db.query(
    `update notification_slot_instances set status = 'sent', finished_at = now() where id = $1`,
    [oldAnnounce!.id],
  );

  // The template's newer ready revision keeps the `starts` slot (so the new
  // revision claims the same moment) and drops the others.
  await db.query(
    `update notification_template_revisions set state = 'superseded'
      where template_id = $1 and revision = 1`,
    [template.templateId],
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, scope, schedule, content,
        created_by, updated_by, published_by, published_at)
     values ($1, 2, 'ready', $2::jsonb, $3::jsonb, $4::jsonb,
             'seed', 'seed', 'seed', now())`,
    [
      template.templateId,
      JSON.stringify({ include: [], exclude: [] }),
      JSON.stringify(
        withSlotIds([{ kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 }]),
      ),
      JSON.stringify(DEFAULT_CONTENT),
    ],
  );

  const revised = await revise(app, eventId, template.templateId);
  expect(revised.status).toBe(201);
  // A new plan revision is in force, freezing the newer ready revision.
  expect(revised.body.revision).toBe(2);
  expect(revised.body.template).toMatchObject({ id: template.templateId, revision: 2 });
  expect(revised.body.slots).toHaveLength(1);
  expect(revised.body.slots[0]).toMatchObject({ slotId: 'slot_starts', kind: 'starts' });
  expect(revised.body.revisions).toHaveLength(2);
  expect(revised.body.revisions[0]).toMatchObject({ revision: 1, status: 'superseded' });
  expect(revised.body.revisions[1]).toMatchObject({ revision: 2, status: 'in_force' });

  const instances = revised.body.instances as Array<{
    id: string;
    revision: number;
    kind: string;
    status: string;
    sendAt: string;
    cancellationCode: string | null;
  }>;

  // The old revision's scheduled instances stopped; the sent one did not.
  const oldAfter = instances.filter((instance) => instance.revision === 1);
  expect(oldAfter.find((instance) => instance.id === oldAnnounce!.id)).toMatchObject({
    status: 'sent',
    cancellationCode: null,
  });
  for (const instance of oldAfter) {
    if (instance.id === oldAnnounce!.id) continue;
    expect(instance).toMatchObject({ status: 'cancelled', cancellationCode: null });
  }

  // The new revision materialised the new schedule, at the moment the old
  // revision held - the cancelled row freed the instance key.
  const newInstances = instances.filter((instance) => instance.revision === 2);
  expect(newInstances).toHaveLength(1);
  expect(newInstances[0]).toMatchObject({ kind: 'starts', status: 'scheduled' });
  expect(newInstances[0]!.sendAt).toBe(oldStarts!.sendAt);
}

/**
 * A newer ready revision with an **identical** schedule: the Revise changes
 * nothing (that stays a Re-freeze, which adopts it without moving an
 * instance).
 */
async function identicalScheduleContract({ app, db }: Contract): Promise<void> {
  const eventId = await seedPlanEvent(db, 'The Same Schedule Service');
  const template = await seedTemplate(db);

  await request(app)
    .put('/v1/notification-defaults')
    .set(writeHeaders)
    .send({ sendMode: 'window' })
    .expect(200);

  const made = await revise(app, eventId, template.templateId);
  expect(made.status).toBe(201);
  const instancesBefore = (made.body.instances as unknown[]).length;

  await db.query(
    `update notification_template_revisions set state = 'superseded'
      where template_id = $1 and revision = 1`,
    [template.templateId],
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, scope, schedule, content,
        created_by, updated_by, published_by, published_at)
     values ($1, 2, 'ready', $2::jsonb, $3::jsonb, $4::jsonb,
             'seed', 'seed', 'seed', now())`,
    [
      template.templateId,
      JSON.stringify({ include: [], exclude: [] }),
      JSON.stringify(withSlotIds(DEFAULT_SCHEDULE)),
      JSON.stringify(DEFAULT_CONTENT),
    ],
  );

  const again = await revise(app, eventId, template.templateId);
  expect(again.status).toBe(201);
  expect(again.body.revision).toBe(1);
  expect(again.body.template).toMatchObject({ id: template.templateId, revision: 1 });
  expect(again.body.revisions).toHaveLength(1);
  expect((again.body.instances as unknown[]).length).toBe(instancesBefore);

  // The Re-freeze is the verb that adopts the newer revision.
  const reFrozen = await request(app)
    .post(`/v1/events/${eventId}/notification-plan/re-freeze`)
    .set(writeHeaders)
    .send({});
  expect(reFrozen.status).toBe(201);
  expect(reFrozen.body.revision).toBe(2);
  expect(reFrozen.body.template).toMatchObject({ id: template.templateId, revision: 2 });
}

/**
 * FR-46 on the in-force Revise path: the newer revision's `starts` slot would
 * be deferred, so the Revise is refused and the revision in force stays.
 */
async function inForceReviseAcknowledgementContract({ app, db }: Contract): Promise<void> {
  const eventId = await seedPlanEvent(db, 'The Refused Revise Service');
  const template = await seedTemplate(db);

  await request(app)
    .put('/v1/notification-defaults')
    .set(writeHeaders)
    .send({ sendMode: 'window' })
    .expect(200);

  const made = await revise(app, eventId, template.templateId);
  expect(made.status).toBe(201);
  expect(made.body.revision).toBe(1);

  // The newer ready revision changes the schedule and still carries a
  // `starts` slot; `daily` defers it, so the Revise needs an acknowledgement.
  await db.query(
    `update notification_template_revisions set state = 'superseded'
      where template_id = $1 and revision = 1`,
    [template.templateId],
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, scope, schedule, content,
        created_by, updated_by, published_by, published_at)
     values ($1, 2, 'ready', $2::jsonb, $3::jsonb, $4::jsonb,
             'seed', 'seed', 'seed', now())`,
    [
      template.templateId,
      JSON.stringify({ include: [], exclude: [] }),
      JSON.stringify(
        withSlotIds([
          ...DEFAULT_SCHEDULE,
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
        ]),
      ),
      JSON.stringify(DEFAULT_CONTENT),
    ],
  );
  await request(app)
    .put('/v1/notification-defaults')
    .set(writeHeaders)
    .send({ sendMode: 'daily', sendHour: '14:00' })
    .expect(200);

  const refused = await revise(app, eventId, template.templateId);
  expect(refused.status).toBe(422);
  expect(refused.body.code).toBe('acknowledgement_required');

  // Nothing was written: the revision in force and its instances stand.
  const read = await request(app).get(`/v1/events/${eventId}/notification-plan`).set(readHeaders);
  expect(read.body.status).toBe('in_force');
  expect(read.body.revision).toBe(1);
  expect(read.body.revisions).toHaveLength(1);
  expect(read.body.revisions[0].status).toBe('in_force');
  const instances = read.body.instances as Array<{ revision: number; status: string }>;
  expect(instances.length).toBeGreaterThan(0);
  expect(instances.every((instance) => instance.status === 'scheduled')).toBe(true);
}

// -- the contract snapshot ----------------------------------------------------

describe('the openapi contract', () => {
  let harness: TestApp;
  let app: TestApp['app'];

  beforeAll(async () => {
    harness = await createTestApp();
    app = harness.app;
  });

  afterAll(async () => {
    await harness.close();
  });

  it('names the cancel body, the preview revision and the acknowledgement', async () => {
    const response = await request(app).get('/openapi.json');
    expect(response.status).toBe(200);
    const document = response.body as OpenApiDocument;

    const cancel = document.paths['/v1/events/{eventId}/notification-plan/cancel']!.post!;
    expect(cancel.requestBody?.required).toBe(true);
    expect(cancel.requestBody?.content?.['application/json']?.schema?.required).toEqual(['reason']);
    expect(cancel.responses?.['422']).toBeDefined();

    const preview = document.paths['/v1/notification-templates/{id}/preview']!.get!;
    expect((preview.parameters ?? []).map((parameter) => parameter.name)).toContain('revision');

    const plan = document.components.schemas.NotificationPlan!;
    expect(Object.keys(plan.properties ?? {})).toContain('acknowledgement');
  });
});

// -- the PGlite lane ----------------------------------------------------------

describe('the plan contract on PGlite', () => {
  let harness: TestApp;
  let app: TestApp['app'];
  let db: Db;

  beforeAll(async () => {
    harness = await createTestApp();
    app = harness.app;
    db = harness.db;
  });

  afterAll(async () => {
    await harness.close();
  });

  it('refuses a cancel without a reason, stores it and names the queued notices', async () => {
    await cancelContract({ app, db });
  });

  it('previews the head revision by default and the revision it is told to', async () => {
    await previewContract({ app, db });
  });

  it('refuses a deferred starts slot without an acknowledgement and reads it back', async () => {
    await acknowledgementContract({ app, db });
  });

  it('revises in force onto a newer ready revision whose schedule changed', async () => {
    await inForceReviseContract({ app, db });
  });

  it('changes nothing when the newer ready revision has the same schedule', async () => {
    await identicalScheduleContract({ app, db });
  });

  it('refuses the in-force revise when a starts slot would defer, and writes nothing', async () => {
    await inForceReviseAcknowledgementContract({ app, db });
  });
});

/**
 * The same three contracts on the pooled `pg` driver. Set `TEST_DATABASE_URL`
 * to a scratch server (never production) that allows creating databases; the
 * block migrates a database of its own and drops it afterwards. Skipped
 * otherwise.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)('the plan contract on the pooled pg driver', () => {
  let pooled: Db;
  let pgApp: Express;

  beforeAll(async () => {
    pooled = await createScratchPgDb(testDatabaseUrl!);
    await migrate(pooled);
    pgApp = createApp({
      db: pooled,
      bearerToken: TOKEN,
      logger: pino({ level: 'silent' }),
      mailer: new NullMailer(),
      ussd: { enabled: false },
    });
  });

  afterAll(async () => {
    await pooled?.close();
  });

  it('refuses a cancel without a reason, stores it and names the queued notices', async () => {
    await cancelContract({ app: pgApp, db: pooled });
  });

  it('previews the head revision by default and the revision it is told to', async () => {
    await previewContract({ app: pgApp, db: pooled });
  });

  it('refuses a deferred starts slot without an acknowledgement and reads it back', async () => {
    await acknowledgementContract({ app: pgApp, db: pooled });
  });

  it('revises in force onto a newer ready revision whose schedule changed', async () => {
    await inForceReviseContract({ app: pgApp, db: pooled });
  });

  it('changes nothing when the newer ready revision has the same schedule', async () => {
    await identicalScheduleContract({ app: pgApp, db: pooled });
  });

  it('refuses the in-force revise when a starts slot would defer, and writes nothing', async () => {
    await inForceReviseAcknowledgementContract({ app: pgApp, db: pooled });
  });
});
