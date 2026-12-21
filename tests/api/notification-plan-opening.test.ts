import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import {
  DEFAULT_CONTENT,
  DEFAULT_SCHEDULE,
  FixtureSchedule,
  revise,
  seedTemplate,
  type TemplateSeed,
} from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { NotificationInstanceRepository } from '../../src/repos/notification-instances.js';

/**
 * Publishing opens the plan (FR-98, AC-108) and coverage is derived at read
 * (FR-99, AC-109), plus the announce-at-revision's once-only rule (FR-70) and
 * the unified acknowledgement (N-3, FR-46).
 *
 * Assert external behaviour: the activation's response and refusal codes, the
 * rows it wrote, and the plan read's derived state. One database serves the file,
 * and every template a test seeds is **scoped to that test's event**, so the
 * matching universe stays per-test without booting an app per case (a fresh
 * PGlite app per test starved the 15s budget under the suite's parallel load).
 */

const DAY_MS = 24 * 60 * 60 * 1000;
function calendarDate(anchor: string, offsetDays: number): string {
  return new Date(Date.parse(`${anchor}T00:00:00.000Z`) + offsetDays * DAY_MS)
    .toISOString()
    .slice(0, 10);
}
const today = new Date().toISOString().slice(0, 10);
const futureDate = calendarDate(today, 14);
const pastDate = calendarDate(today, -7);

let harness: TestApp;

beforeAll(async () => {
  harness = await createTestApp();
});

afterAll(async () => {
  await harness.close();
});

/** A draft event with one occurrence on `date`, its times and venue filled. */
async function draftEvent(name: string, date = futureDate): Promise<string> {
  return (
    await seedEvent(harness.db, {
      name,
      status: 'draft',
      startDate: date,
      endDate: date,
      startTime: '09:00',
      endTime: '12:00',
      venueName: 'The Auditorium',
      sessions: [{ date }],
    })
  ).eventId;
}

/** An active event: the Revise path's own precondition. */
async function activeEvent(name: string, date = futureDate): Promise<string> {
  return (
    await seedEvent(harness.db, {
      name,
      startDate: date,
      endDate: date,
      startTime: '09:00',
      endTime: '12:00',
      sessions: [{ date }],
    })
  ).eventId;
}

/** A template only this event's scope selects, so the file's cases stay apart. */
function scopedTo(eventId: string, options: TemplateSeed = {}): TemplateSeed {
  return { ...options, scope: { include: [{ type: 'event', id: eventId }], exclude: [] } };
}

function activate(eventId: string, body: Record<string, unknown> = {}): request.Test {
  return request(harness.app)
    .patch(`/v1/events/${eventId}`)
    .set(writeHeaders)
    .send({ status: 'active', ...body });
}

async function planRead(eventId: string) {
  const response = await request(harness.app)
    .get(`/v1/events/${eventId}/notification-plan`)
    .set(readHeaders);
  expect(response.status).toBe(200);
  return response.body;
}

async function planRows(eventId: string) {
  const [row] = await harness.db.query<{ plans: number; revisions: number; instances: number }>(
    `select
       (select count(*)::int from notification_plans where event_id = $1) as plans,
       (select count(*)::int from notification_plan_revisions r
          join notification_plans p on p.id = r.plan_id
         where p.event_id = $1) as revisions,
       (select count(*)::int from notification_slot_instances i
          join notification_plans p on p.id = i.plan_id
         where p.event_id = $1) as instances`,
    [eventId],
  );
  return {
    plans: Number(row!.plans),
    revisions: Number(row!.revisions),
    instances: Number(row!.instances),
  };
}

async function createMember(memberNo: string, firstName: string): Promise<void> {
  const response = await request(harness.app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Opened',
      joinedOn: '2020-01-01',
      dob: '1985-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(response.status).toBe(201);
}

/** The SMS spend guard's threshold lives on the church's defaults row (N-3). */
async function setSmsThreshold(value: number): Promise<void> {
  await harness.db.query(
    `insert into notification_defaults (id, slots, church_name, sms_confirm_threshold, updated_by)
     values ('church', '[]'::jsonb, 'The Church', $1, 'seed')
     on conflict (id) do update set sms_confirm_threshold = $1`,
    [value],
  );
}

describe('PATCH /v1/events/{eventId} publishes and opens the plan (FR-98, AC-108)', () => {
  it('refuses with 422 no_matching_template and leaves the event draft', async () => {
    const eventId = await draftEvent('No template');

    const response = await activate(eventId);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('no_matching_template');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
    const [row] = await harness.db.query<{ status: string }>(
      'select status from events where id = $1',
      [eventId],
    );
    expect(row!.status).toBe('draft');
  });

  it('opens plan revision 1 in force, materialises it and carries the summary', async () => {
    await createMember('M-OPEN-1', 'Ada');
    const eventId = await draftEvent('Opened Convention');
    const template = await seedTemplate(
      harness.db,
      scopedTo(eventId, { name: 'Convention template' }),
    );

    const response = await activate(eventId);
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('active');
    expect(response.body.openedPlan).toMatchObject({
      templateId: template.templateId,
      templateRevision: 1,
      revision: 1,
    });
    expect(response.body.openedPlan.instanceCount).toBeGreaterThan(0);
    expect(typeof response.body.openedPlan.smsReach).toBe('number');

    // The same rows a Revise writes: one plan, one revision in force, slots
    // and instances from the frozen template revision.
    const rows = await planRows(eventId);
    expect(rows).toMatchObject({ plans: 1, revisions: 1 });
    expect(rows.instances).toBe(response.body.openedPlan.instanceCount);

    const plan = await planRead(eventId);
    expect(plan).toMatchObject({ status: 'in_force', revision: 1, coverage: 'covered' });
    expect(plan.template).toMatchObject({ id: template.templateId, revision: 1 });
    expect(plan.slots.map((slot: { kind: string }) => slot.kind)).toEqual(
      DEFAULT_SCHEDULE.map((slot) => slot.kind),
    );

    // The `revision`-anchored announce resolves at the opening instant and is
    // scheduled with no occurrence date, so the next tick sends it.
    const announce = plan.instances.find(
      (instance: { kind: string }) => instance.kind === 'announce',
    );
    expect(announce.occurrenceDate).toBeNull();
    expect(Date.parse(announce.sendAt)).toBeLessThanOrEqual(Date.now() + 60_000);
  });

  it('takes the templateId pick when several templates are offerable', async () => {
    const eventId = await draftEvent('Picked event');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'First match' }));
    const second = await seedTemplate(harness.db, scopedTo(eventId, { name: 'Second match' }));

    const response = await activate(eventId, { templateId: second.templateId });
    expect(response.status).toBe(200);
    expect(response.body.openedPlan.templateId).toBe(second.templateId);
    expect((await planRead(eventId)).template.id).toBe(second.templateId);
  });

  it('answers 422 template_ambiguous when several are offerable and no pick is carried', async () => {
    const eventId = await draftEvent('Ambiguous event');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Ambiguous A' }));
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Ambiguous B' }));

    const response = await activate(eventId);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_ambiguous');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('answers 422 template_not_ready when the pick names a template with only a draft head', async () => {
    const eventId = await draftEvent('Unready event');
    const draft = await seedTemplate(
      harness.db,
      scopedTo(eventId, { name: 'Draft only', state: 'draft' }),
    );

    const response = await activate(eventId, { templateId: draft.templateId });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_not_ready');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('answers 422 template_archived when the pick names a retired template', async () => {
    const eventId = await draftEvent('Archived pick event');
    const archived = await seedTemplate(
      harness.db,
      scopedTo(eventId, { name: 'Retired template', archived: true }),
    );

    const response = await activate(eventId, { templateId: archived.templateId });
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('template_archived');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('refuses 422 event_has_no_future_occurrence when the event has no future occurrence', async () => {
    const eventId = await draftEvent('Past event', pastDate);
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Past event template' }));

    const response = await activate(eventId);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('event_has_no_future_occurrence');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('opens on the instants that remain when a slot resolves into the past', async () => {
    const eventId = await draftEvent('Partly past slots', calendarDate(today, 2));
    // A reminder five days before a session two days away is already past; the
    // announce at the revision instant is "now" by construction.
    const schedule: FixtureSchedule = [
      { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
      { kind: 'reminder', anchor: 'event_start', offsetMinutes: -5 * 1440 },
    ];
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Partly past template', schedule }));

    const response = await activate(eventId);
    expect(response.status).toBe(200);
    const plan = await planRead(eventId);
    expect(plan.instances.map((instance: { kind: string }) => instance.kind)).toEqual(['announce']);
  });

  it('needs the typed acknowledgement at the opening when the SMS reach is above the threshold', async () => {
    // The threshold is the church's own guard, so the test moves it below the
    // two-member reach rather than creating 251 members.
    await setSmsThreshold(1);
    try {
      await createMember('M-ACK-1', 'Ada');
      await createMember('M-ACK-2', 'Boateng');
      const eventId = await draftEvent('Large blast');
      await seedTemplate(harness.db, scopedTo(eventId, { name: 'Blast template' }));

      const refused = await activate(eventId);
      expect(refused.status).toBe(422);
      expect(refused.body.code).toBe('acknowledgement_required');
      expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
      const [row] = await harness.db.query<{ status: string }>(
        'select status from events where id = $1',
        [eventId],
      );
      expect(row!.status).toBe('draft');

      const opened = await activate(eventId, {
        acknowledgement: { note: 'Yes, text all of them' },
      });
      expect(opened.status).toBe(200);
      expect(opened.body.openedPlan.smsReach).toBeGreaterThan(1);
      expect((await planRead(eventId)).acknowledgement).toEqual({
        note: 'Yes, text all of them',
      });
    } finally {
      await setSmsThreshold(250);
    }
  });

  it('answers 422 event_has_no_future_occurrence at a late Revise for the same fact', async () => {
    // An `announce` at the revision instant is never past, so the only refusal
    // that can answer is the event-level one.
    const eventId = await activeEvent('Late revise', pastDate);
    const template = await seedTemplate(
      harness.db,
      scopedTo(eventId, {
        name: 'Late revise template',
        schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      }),
    );

    const response = await revise(harness.app, eventId, template.templateId);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('event_has_no_future_occurrence');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('requires the same acknowledgement field at a Revise', async () => {
    await setSmsThreshold(1);
    try {
      await createMember('M-ACK-3', 'Chidi');
      const eventId = await activeEvent('Revise blast');
      const template = await seedTemplate(
        harness.db,
        scopedTo(eventId, { name: 'Revise blast template' }),
      );

      const refused = await revise(harness.app, eventId, template.templateId);
      expect(refused.status).toBe(422);
      expect(refused.body.code).toBe('acknowledgement_required');
      expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });

      const made = await revise(harness.app, eventId, template.templateId, {
        acknowledgement: { note: 'Send them' },
      });
      expect(made.status).toBe(201);
      expect(made.body.status).toBe('in_force');
      expect(made.body.acknowledgement).toEqual({ note: 'Send them' });
    } finally {
      await setSmsThreshold(250);
    }
  });

  it('does not re-open a plan that already holds a revision in force', async () => {
    const eventId = await draftEvent('Already open');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Already open template' }));

    const first = await activate(eventId);
    expect(first.status).toBe(200);
    const before = await planRows(eventId);

    // A second activation of an active event is not a publish and opens nothing.
    const again = await activate(eventId);
    expect(again.status).toBe(200);
    expect(again.body.openedPlan).toBeNull();
    expect(await planRows(eventId)).toEqual(before);
  });

  it('never re-opens a cancelled plan', async () => {
    const eventId = await draftEvent('Cancelled plan');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Cancelled plan template' }));
    expect((await activate(eventId)).status).toBe(200);

    const cancelled = await request(harness.app)
      .post(`/v1/events/${eventId}/notification-plan/cancel`)
      .set(writeHeaders)
      .send({ reason: 'Stop this one' });
    expect(cancelled.status).toBe(200);
    const before = await planRows(eventId);

    const again = await activate(eventId);
    expect(again.status).toBe(200);
    expect(again.body.openedPlan).toBeNull();
    expect(await planRows(eventId)).toEqual(before);
    const plan = await planRead(eventId);
    expect(plan.status).toBe('cancelled');
    expect(plan.coverage).toBeNull();
  });

  it('publishes held on a duplicate slot instant: active, no plan row, coverage held', async () => {
    const eventId = await draftEvent('Held collision');
    await seedTemplate(
      harness.db,
      scopedTo(eventId, {
        name: 'Colliding template',
        schedule: [
          { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
          { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
        ],
        content: { kinds: { reminder: { sms: { bodyText: 'Reminder' } } } },
      }),
    );

    const response = await activate(eventId);
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('active');
    expect(response.body.openedPlan).toBeNull();
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });

    const plan = await planRead(eventId);
    expect(plan).toMatchObject({
      status: 'not_revised',
      coverage: 'held',
      coverageReason: 'duplicate_slot_time',
    });
  });

  it('publishes held when a starts slot cannot be honoured by the deployed cadence', async () => {
    // The deployed cadence is app-wide, so this case needs its own app.
    const coarse = await createTestApp({ notificationTriggerMinutes: 30 });
    try {
      const eventId = (
        await seedEvent(coarse.db, {
          name: 'Held cadence',
          status: 'draft',
          startDate: futureDate,
          endDate: futureDate,
          startTime: '09:00',
          endTime: '12:00',
          sessions: [{ date: futureDate }],
        })
      ).eventId;
      await seedTemplate(
        coarse.db,
        scopedTo(eventId, {
          name: 'Starts template',
          schedule: [
            { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
            { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
          ],
          content: {
            kinds: {
              announce: { sms: { bodyText: 'Announce' } },
              starts: { sms: { bodyText: 'Starts' } },
            },
          },
        }),
      );

      const response = await request(coarse.app)
        .patch(`/v1/events/${eventId}`)
        .set(writeHeaders)
        .send({ status: 'active' });
      expect(response.status).toBe(200);
      expect(response.body.openedPlan).toBeNull();

      const plan = await request(coarse.app)
        .get(`/v1/events/${eventId}/notification-plan`)
        .set(readHeaders);
      expect(plan.body).toMatchObject({
        coverage: 'held',
        coverageReason: 'cadence_too_coarse',
      });
      const [row] = await coarse.db.query<{ plans: number }>(
        'select count(*)::int as plans from notification_plans where event_id = $1',
        [eventId],
      );
      expect(Number(row!.plans)).toBe(0);
    } finally {
      await coarse.close();
    }
  });
});

describe('GET /v1/events/{eventId}/notification-plan derives coverage (FR-99, AC-109)', () => {
  it('reads uncovered when no head scope selects the event', async () => {
    const eventId = await activeEvent('Uncovered event');
    const plan = await planRead(eventId);
    expect(plan).toMatchObject({ coverage: 'uncovered', coverageReason: null });
  });

  it('reads waiting - not ready yet - when a match has no ready head', async () => {
    const eventId = await activeEvent('Not ready event');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Still a draft', state: 'draft' }));
    const plan = await planRead(eventId);
    expect(plan).toMatchObject({
      coverage: 'waiting',
      coverageReason: 'template_not_ready',
    });
  });

  it('reads waiting - ready to open - when an offerable head exists and no plan row is open', async () => {
    const eventId = await activeEvent('Ready but unopened');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Ready to open' }));
    const plan = await planRead(eventId);
    expect(plan).toMatchObject({
      planId: null,
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
    });
  });

  it('keeps uncovered and waiting ahead of the event-level held reason (the zero-head boundary)', async () => {
    // FR-99 lifts the event-level reason out of the **single-head** gate only: with
    // no offerable head no opening could have held, so the zero-head states keep
    // their meaning on an event that has no future occurrence at all.
    const noMatch = await activeEvent('Boundary no match', pastDate);
    expect(await planRead(noMatch)).toMatchObject({
      coverage: 'uncovered',
      coverageReason: null,
    });

    const notReady = await activeEvent('Boundary not ready', pastDate);
    await seedTemplate(harness.db, scopedTo(notReady, { name: 'Boundary draft', state: 'draft' }));
    expect(await planRead(notReady)).toMatchObject({
      coverage: 'waiting',
      coverageReason: 'template_not_ready',
    });
  });

  it('keeps reading waiting after a held fault is corrected, and never opens on that change', async () => {
    const eventId = await draftEvent('Corrected fault');
    const template = await seedTemplate(
      harness.db,
      scopedTo(eventId, {
        name: 'Faulted template',
        schedule: [
          { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
          { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
        ],
        content: { kinds: { reminder: { sms: { bodyText: 'Reminder' } } } },
      }),
    );
    expect((await activate(eventId)).status).toBe(200);
    expect((await planRead(eventId)).coverage).toBe('held');

    // Publish a corrected ready revision of the same template.
    await harness.db.query(
      `update notification_template_revisions set state = 'superseded'
        where template_id = $1 and revision = 1`,
      [template.templateId],
    );
    await harness.db.query(
      `insert into notification_template_revisions
         (template_id, revision, state, scope, schedule, content,
          created_by, updated_by, published_by, published_at)
       values ($1, 2, 'ready', $2::jsonb, $3::jsonb, $4::jsonb,
               'seed', 'seed', 'seed', now())`,
      [
        template.templateId,
        JSON.stringify({ include: [{ type: 'event', id: eventId }], exclude: [] }),
        JSON.stringify([{ ...DEFAULT_SCHEDULE[0], slotId: 'slot_announce' }]),
        JSON.stringify(DEFAULT_CONTENT),
      ],
    );

    const plan = await planRead(eventId);
    expect(plan).toMatchObject({
      planId: null,
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
    });
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });
});

describe('the series unarchive door (FR-98, FR-99, AC-110)', () => {
  /**
   * A series whose generated occurrences lie in the future, archived and ready
   * for the unarchive under test.
   */
  async function archivedSeries(name: string): Promise<string> {
    const from = calendarDate(today, 20);
    const created = await request(harness.app)
      .post('/v1/series')
      .set(writeHeaders)
      .send({
        name,
        schedule: {
          effectiveFrom: from,
          rrule: 'FREQ=WEEKLY;BYDAY=SU',
          endsOn: calendarDate(today, 48),
        },
      });
    expect(created.status).toBe(201);
    // The series starts active with no occurrences; generating them is what the
    // daily job does, and the opening needs a future occurrence to exist.
    const generated = await request(harness.app)
      .post('/v1/events/generate')
      .query({ from, to: calendarDate(today, 48) })
      .set(writeHeaders);
    expect(generated.status).toBe(200);
    const archived = await request(harness.app)
      .put(`/v1/series/${created.body.id}`)
      .set(writeHeaders)
      .send({ archived: true });
    expect(archived.status).toBe(200);
    return created.body.id as string;
  }

  function unarchive(eventId: string, body: Record<string, unknown> = {}): request.Test {
    return request(harness.app)
      .put(`/v1/series/${eventId}`)
      .set(writeHeaders)
      .send({ archived: false, ...body });
  }

  /**
   * A series whose weekly rule reaches into the future but whose occurrences
   * were generated only over a past window, archived: every occurrence is past
   * when the unarchive under test runs.
   */
  async function pastOnlySeries(name: string): Promise<string> {
    const created = await request(harness.app)
      .post('/v1/series')
      .set(writeHeaders)
      .send({
        name,
        schedule: {
          effectiveFrom: calendarDate(today, -28),
          rrule: 'FREQ=WEEKLY;BYDAY=SU',
          endsOn: calendarDate(today, 40),
        },
      });
    expect(created.status).toBe(201);
    const eventId = created.body.id as string;
    const generated = await request(harness.app)
      .post('/v1/events/generate')
      .query({ from: calendarDate(today, -28), to: calendarDate(today, -1) })
      .set(writeHeaders);
    expect(generated.status).toBe(200);
    const archived = await request(harness.app)
      .put(`/v1/series/${eventId}`)
      .set(writeHeaders)
      .send({ archived: true });
    expect(archived.status).toBe(200);
    return eventId;
  }

  it('opens revision 1 in force and answers the openedPlan summary', async () => {
    const eventId = await archivedSeries('Unarchived Service');
    const template = await seedTemplate(
      harness.db,
      scopedTo(eventId, { name: 'Unarchive template' }),
    );

    const response = await unarchive(eventId);
    expect(response.status).toBe(200);
    expect(response.body.archivedAt).toBeNull();
    expect(response.body.openedPlan).toMatchObject({
      templateId: template.templateId,
      templateRevision: 1,
      revision: 1,
    });
    expect(response.body.openedPlan.instanceCount).toBeGreaterThan(0);
    expect(typeof response.body.openedPlan.smsReach).toBe('number');

    const plan = await planRead(eventId);
    expect(plan).toMatchObject({ status: 'in_force', revision: 1, coverage: 'covered' });
    expect(plan.template.id).toBe(template.templateId);
    expect((await planRows(eventId)).plans).toBe(1);
  });

  it('takes the templateId pick when several templates are offerable', async () => {
    const eventId = await archivedSeries('Picked series');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'First series match' }));
    const second = await seedTemplate(
      harness.db,
      scopedTo(eventId, { name: 'Second series match' }),
    );

    const response = await unarchive(eventId, { templateId: second.templateId });
    expect(response.status).toBe(200);
    expect(response.body.openedPlan.templateId).toBe(second.templateId);
  });

  it('answers 422 template_ambiguous when several are offerable and no pick is carried', async () => {
    const eventId = await archivedSeries('Ambiguous series');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Ambiguous series A' }));
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Ambiguous series B' }));

    const refused = await unarchive(eventId);
    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('template_ambiguous');
    const [row] = await harness.db.query<{ status: string }>(
      'select status from events where id = $1',
      [eventId],
    );
    expect(row!.status).toBe('archived');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('refuses the unarchive when no template matches, and leaves the series archived', async () => {
    const eventId = await archivedSeries('Unmatched Service');

    const refused = await unarchive(eventId);
    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('no_matching_template');

    const [row] = await harness.db.query<{ status: string }>(
      'select status from events where id = $1',
      [eventId],
    );
    expect(row!.status).toBe('archived');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('requires the typed acknowledgement above the SMS threshold', async () => {
    await setSmsThreshold(1);
    try {
      await createMember('M-ACK-SERIES', 'Ama');
      const eventId = await archivedSeries('Large series blast');
      await seedTemplate(harness.db, scopedTo(eventId, { name: 'Series blast template' }));

      const refused = await unarchive(eventId);
      expect(refused.status).toBe(422);
      expect(refused.body.code).toBe('acknowledgement_required');
      const [row] = await harness.db.query<{ status: string }>(
        'select status from events where id = $1',
        [eventId],
      );
      expect(row!.status).toBe('archived');
      expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });

      const opened = await unarchive(eventId, { acknowledgement: { note: 'Send them all' } });
      expect(opened.status).toBe(200);
      expect(opened.body.openedPlan.smsReach).toBeGreaterThan(1);
      expect((await planRead(eventId)).acknowledgement).toEqual({ note: 'Send them all' });
    } finally {
      await setSmsThreshold(250);
    }
  });

  it('holds when the series has no future occurrence, then generate and Revise recover', async () => {
    // A weekly rule that reaches into the future, generated only over a past
    // window: every occurrence is past when the unarchive runs.
    const eventId = await pastOnlySeries('Past-only Service');
    const template = await seedTemplate(
      harness.db,
      scopedTo(eventId, { name: 'Past-only template' }),
    );

    const held = await unarchive(eventId);
    expect(held.status).toBe(200);
    expect(held.body.archivedAt).toBeNull();
    expect(held.body.openedPlan).toBeNull();
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
    expect(await planRead(eventId)).toMatchObject({
      planId: null,
      coverage: 'held',
      coverageReason: 'event_has_no_future_occurrence',
    });

    // The daily generate expands only active events, so the hold is repairable.
    const filled = await request(harness.app)
      .post('/v1/events/generate')
      .query({ from: today, to: calendarDate(today, 40) })
      .set(writeHeaders);
    expect(filled.status).toBe(200);
    expect(await planRead(eventId)).toMatchObject({
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
    });

    const revised = await revise(harness.app, eventId, template.templateId);
    expect(revised.status).toBe(201);
    expect(revised.body.status).toBe('in_force');
    expect((await planRead(eventId)).coverage).toBe('covered');
  });

  it('holds with no future occurrence even when several heads are offerable (FR-99)', async () => {
    // The event-level reason is head-independent: a series that held with several
    // heads offered and a pick carried still reads `held`, never `waiting`.
    const eventId = await pastOnlySeries('Past-only Picked Service');
    const first = await seedTemplate(harness.db, scopedTo(eventId, { name: 'Past head one' }));
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Past head two' }));

    const held = await unarchive(eventId, { templateId: first.templateId });
    expect(held.status).toBe(200);
    expect(held.body.archivedAt).toBeNull();
    expect(held.body.openedPlan).toBeNull();
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
    expect(await planRead(eventId)).toMatchObject({
      planId: null,
      coverage: 'held',
      coverageReason: 'event_has_no_future_occurrence',
    });

    const filled = await request(harness.app)
      .post('/v1/events/generate')
      .query({ from: today, to: calendarDate(today, 40) })
      .set(writeHeaders);
    expect(filled.status).toBe(200);
    expect(await planRead(eventId)).toMatchObject({
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
    });
  });

  it('names a structural hold at the write-time pick only, never at read (the FR-99 limit)', async () => {
    // FR-99's derivable limit, not a defect: the structural reasons are named for
    // the head an officer's `templateId` names, and the read cannot see a pick. So
    // the unarchive holds (active, no plan row) while the read says `waiting`, and
    // the plan page's own opening attempt is what answers `422 duplicate_slot_time`.
    const eventId = await archivedSeries('Structures At Only');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Clean head' }));
    const colliding = await seedTemplate(
      harness.db,
      scopedTo(eventId, {
        name: 'Colliding head',
        schedule: [
          { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
          { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
        ],
        content: { kinds: { reminder: { sms: { bodyText: 'Reminder' } } } },
      }),
    );

    const held = await unarchive(eventId, { templateId: colliding.templateId });
    expect(held.status).toBe(200);
    expect(held.body.archivedAt).toBeNull();
    expect(held.body.openedPlan).toBeNull();
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });

    // Two offerable heads: the read cannot name the carried pick's fault.
    expect(await planRead(eventId)).toMatchObject({
      planId: null,
      coverage: 'waiting',
      coverageReason: 'template_ready_to_open',
    });

    const refused = await revise(harness.app, eventId, colliding.templateId);
    expect(refused.status).toBe(422);
    expect(refused.body.code).toBe('duplicate_slot_time');
    expect(await planRows(eventId)).toEqual({ plans: 0, revisions: 0, instances: 0 });
  });

  it('ignores templateId and acknowledgement on a non-unarchive save', async () => {
    const eventId = await archivedSeries('Renamed Service');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Rename template' }));

    const unarchived = await unarchive(eventId);
    expect(unarchived.status).toBe(200);
    const before = await planRows(eventId);

    // A rename that carries the opening's fields must not open, re-open or even
    // validate them: the pick names a template that does not exist.
    const renamed = await request(harness.app)
      .put(`/v1/series/${eventId}`)
      .set(writeHeaders)
      .send({
        name: 'Renamed Service Two',
        templateId: '00000000-0000-4000-8000-000000000000',
        acknowledgement: { note: 'Ignored' },
      });
    expect(renamed.status).toBe(200);
    expect(renamed.body.name).toBe('Renamed Service Two');
    expect(renamed.body.openedPlan).toBeNull();
    expect(await planRows(eventId)).toEqual(before);
  });
});

describe('the revision-anchored announce materialises once per revision (FR-70, N-2)', () => {
  it('keeps one announce row when the daily horizon job runs twice', async () => {
    const eventId = await draftEvent('Announce once');
    await seedTemplate(harness.db, scopedTo(eventId, { name: 'Announce once template' }));
    expect((await activate(eventId)).status).toBe(200);

    const instances = new NotificationInstanceRepository(harness.db, {});
    const later = new Date(Date.now() + 5 * 60_000);
    await instances.materialisePublished(later);
    await instances.materialisePublished(new Date(later.getTime() + 5 * 60_000));

    const [row] = await harness.db.query<{ announces: number }>(
      `select count(*)::int as announces
         from notification_slot_instances i
         join notification_plans p on p.id = i.plan_id
        where p.event_id = $1 and i.kind = 'announce' and i.occurrence_date is null`,
      [eventId],
    );
    expect(Number(row!.announces)).toBe(1);
  });
});
