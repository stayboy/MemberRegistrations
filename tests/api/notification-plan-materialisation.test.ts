import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createTestApp, readHeaders, writeHeaders, type TestApp } from '../helpers/app.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import {
  DEFAULT_CONTENT,
  DEFAULT_SCHEDULE,
  revise,
  seedTemplate,
  withSlotIds,
} from '../helpers/notification-fixtures.js';
import { testPhone } from '../helpers/member-fixtures.js';
import { fanOutInstance } from '../../src/repos/notification-deliveries.js';

/**
 * The materialised plan (N-15; FR-2, FR-3, FR-12, FR-17, FR-63, FR-79..FR-84).
 *
 * A revision freezes the newest ready template revision, copies its schedule
 * slots with the template `slotId` verbatim, and materialises the event's own
 * audience. Re-freeze adopts a content-only newer ready revision; a changed
 * schedule is refused.
 */
let harness: TestApp;
let app: TestApp['app'];

const DAY_MS = 24 * 60 * 60 * 1000;
function calendarDate(anchor: string, offsetDays: number): string {
  return new Date(Date.parse(`${anchor}T00:00:00.000Z`) + offsetDays * DAY_MS)
    .toISOString()
    .slice(0, 10);
}
const today = new Date().toISOString().slice(0, 10);
const anchorDate = calendarDate(today, 14);

async function event(name: string, startDate = anchorDate, endDate = startDate) {
  return (
    await seedEvent(harness.db, {
      name,
      startDate,
      endDate,
      startTime: '09:00',
      endTime: '12:00',
      venueName: 'The Auditorium',
      sessions: [{ date: startDate }, ...(endDate !== startDate ? [{ date: endDate }] : [])],
    })
  ).eventId;
}

async function createMember(memberNo: string, firstName: string) {
  const response = await request(app)
    .post('/v1/members')
    .set(writeHeaders)
    .send({
      gender: 'female',
      placeOfResidence: 'Accra',
      memberNo,
      firstName,
      lastName: 'Materialised',
      joinedOn: '2020-01-01',
      dob: '1985-01-01',
      contacts: [{ kind: 'phone', value: testPhone() }],
    });
  expect(response.status).toBe(201);
}

beforeAll(async () => {
  harness = await createTestApp();
  app = harness.app;
});

afterAll(async () => {
  await harness.close();
});

describe('POST /v1/events/{eventId}/notification-plan/revisions', () => {
  it('freezes the newest ready revision, its snapshot and its slot ids', async () => {
    const eventId = await event('The Convention');
    const template = await seedTemplate(harness.db);
    // A newer ready revision is the one that must be frozen; publishing it
    // supersedes the first.
    await harness.db.query(
      `update notification_template_revisions set state = 'superseded'
        where template_id = $1 and revision = 1`,
      [template.templateId],
    );
    await harness.db.query(
      `insert into notification_template_revisions
         (template_id, revision, state, scope, schedule, content,
          created_by, updated_by, published_by, published_at)
       values ($1, 2, 'ready', '{"include":[],"exclude":[]}'::jsonb, $2::jsonb, $3::jsonb,
               'seed', 'seed', 'seed', now())`,
      [
        template.templateId,
        JSON.stringify(withSlotIds(DEFAULT_SCHEDULE)),
        JSON.stringify(DEFAULT_CONTENT),
      ],
    );

    const response = await revise(app, eventId, template.templateId);
    expect(response.status).toBe(201);
    expect(response.body.status).toBe('in_force');
    expect(response.body.revision).toBe(1);
    expect(response.body.template).toMatchObject({
      id: template.templateId,
      revision: 2,
    });
    expect(response.body.slots.map((slot: { slotId: string }) => slot.slotId)).toEqual([
      'slot_announce',
      'slot_starts',
      'slot_last',
    ]);
    expect(
      response.body.slots.map((slot: { positionInKind: number }) => slot.positionInKind),
    ).toEqual([1, 1, 1]);
    expect(response.body.instances.length).toBeGreaterThan(0);

    const [revision] = await harness.db.query<{ template_revision: number; snapshot: unknown }>(
      `select template_revision, default_snapshot as snapshot
         from notification_plan_revisions
        where plan_id = $1 and revision = 1`,
      [response.body.planId],
    );
    expect(revision!.template_revision).toBe(2);
    expect(revision!.snapshot).toMatchObject({ churchName: 'The Church', sendMode: 'window' });
  });

  it('is idempotent per pair and refuses a differing templateId with 409 plan_in_force', async () => {
    const eventId = await event('Duplicate revise');
    const first = await seedTemplate(harness.db, { name: 'First template' });
    const second = await seedTemplate(harness.db, { name: 'Second template' });

    const made = await revise(app, eventId, first.templateId);
    expect(made.status).toBe(201);
    const repeat = await revise(app, eventId, first.templateId);
    expect(repeat.status).toBe(201);
    expect(repeat.body.revision).toBe(1);
    expect(repeat.body.revisions).toHaveLength(1);

    const conflict = await revise(app, eventId, second.templateId);
    expect(conflict.status).toBe(409);
    expect(conflict.body.code).toBe('plan_in_force');
  });

  it('answers 422 no_matching_template, template_ambiguous, template_not_ready and template_archived', async () => {
    // A fresh database isolates the pick: a template with an empty scope is
    // global, so templates seeded by earlier cases would select every event.
    const fresh = await createTestApp();
    try {
      const freshEvent = async (name: string) =>
        (
          await seedEvent(fresh.db, {
            name,
            startDate: anchorDate,
            endDate: anchorDate,
            startTime: '09:00',
            endTime: '12:00',
            sessions: [{ date: anchorDate }],
          })
        ).eventId;

      const noMatch = await freshEvent('No template matches');
      const none = await revise(fresh.app, noMatch);
      expect(none.status).toBe(422);
      expect(none.body.code).toBe('no_matching_template');

      const ambiguous = await freshEvent('Two templates match');
      await seedTemplate(fresh.db, { name: 'Ambiguous A' });
      await seedTemplate(fresh.db, { name: 'Ambiguous B' });
      const two = await revise(fresh.app, ambiguous);
      expect(two.status).toBe(422);
      expect(two.body.code).toBe('template_ambiguous');

      const notReady = await freshEvent('Template not ready');
      const draft = await seedTemplate(fresh.db, { name: 'Only a draft', state: 'draft' });
      const unready = await revise(fresh.app, notReady, draft.templateId);
      expect(unready.status).toBe(422);
      expect(unready.body.code).toBe('template_not_ready');

      const archivedEvent = await freshEvent('Template archived');
      const archived = await seedTemplate(fresh.db, {
        name: 'Archived template',
        archived: true,
      });
      const refused = await revise(fresh.app, archivedEvent, archived.templateId);
      expect(refused.status).toBe(422);
      expect(refused.body.code).toBe('template_archived');
    } finally {
      await fresh.close();
    }
  });
});

describe('POST /v1/events/{eventId}/notification-plan/re-freeze', () => {
  it('adopts a content-only newer ready revision and names it on the read', async () => {
    const eventId = await event('Re-freeze event');
    const template = await seedTemplate(harness.db, { name: 'Re-freeze template' });
    const made = await revise(app, eventId, template.templateId);
    expect(made.status).toBe(201);

    const content = structuredClone(DEFAULT_CONTENT);
    content.kinds.announce!.sms = { bodyText: 'A revised announcement' };
    await harness.db.query(
      `update notification_template_revisions set state = 'superseded'
        where template_id = $1 and revision = 1`,
      [template.templateId],
    );
    await harness.db.query(
      `insert into notification_template_revisions
         (template_id, revision, state, scope, schedule, content,
          created_by, updated_by, published_by, published_at)
       values ($1, 2, 'ready', '{"include":[],"exclude":[]}'::jsonb, $2::jsonb, $3::jsonb,
               'seed', 'seed', 'seed', now())`,
      [template.templateId, JSON.stringify(withSlotIds(DEFAULT_SCHEDULE)), JSON.stringify(content)],
    );

    const read = await request(app).get(`/v1/events/${eventId}/notification-plan`).set(readHeaders);
    expect(read.body.newerReadyRevision).toBe(2);

    const first = await request(app)
      .post(`/v1/events/${eventId}/notification-plan/re-freeze`)
      .set(writeHeaders)
      .send({});
    expect(first.status).toBe(201);
    expect(first.body.revision).toBe(2);
    expect(first.body.template.revision).toBe(2);
    expect(first.body.newerReadyRevision).toBeNull();
    // No instance moved.
    expect(first.body.instances).toHaveLength(made.body.instances.length);

    const again = await request(app)
      .post(`/v1/events/${eventId}/notification-plan/re-freeze`)
      .set(writeHeaders)
      .send({});
    expect(again.status).toBe(409);
    expect(again.body.code).toBe('no_newer_revision');
  });

  it('refuses a changed schedule with 409 template_schedule_changed', async () => {
    const eventId = await event('Changed schedule');
    const template = await seedTemplate(harness.db, { name: 'Changed schedule template' });
    await revise(app, eventId, template.templateId);

    const schedule = [
      ...withSlotIds(DEFAULT_SCHEDULE),
      {
        kind: 'reminder' as const,
        anchor: 'event_start' as const,
        offsetMinutes: -60,
        slotId: 'slot_reminder',
      },
    ];
    await harness.db.query(
      `update notification_template_revisions set state = 'superseded'
        where template_id = $1 and revision = 1`,
      [template.templateId],
    );
    await harness.db.query(
      `insert into notification_template_revisions
         (template_id, revision, state, scope, schedule, content,
          created_by, updated_by, published_by, published_at)
       values ($1, 2, 'ready', '{"include":[],"exclude":[]}'::jsonb, $2::jsonb, $3::jsonb,
               'seed', 'seed', 'seed', now())`,
      [template.templateId, JSON.stringify(schedule), JSON.stringify(DEFAULT_CONTENT)],
    );

    const response = await request(app)
      .post(`/v1/events/${eventId}/notification-plan/re-freeze`)
      .set(writeHeaders)
      .send({});
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('template_schedule_changed');

    const noPlan = await event('No plan to re-freeze');
    const missing = await request(app)
      .post(`/v1/events/${noPlan}/notification-plan/re-freeze`)
      .set(writeHeaders)
      .send({});
    expect(missing.status).toBe(409);
    expect(missing.body.code).toBe('plan_not_in_force');
  });
});

describe('send-time resolution', () => {
  it('renders a slot override standing alone and skips the inbox when the slot has no SMS body', async () => {
    const eventId = await event('Override event');
    await createMember('M-OVR-1', 'Ada');
    const template = await seedTemplate(harness.db, {
      name: 'Override template',
      schedule: [
        { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: -30 },
      ],
      content: {
        kinds: {
          announce: { sms: { bodyText: 'Announcement: {{eventName}}' } },
          reminder: { sms: { bodyText: 'Reminder: {{eventName}}' } },
        },
        slotOverrides: {
          slot_reminder_2: {
            sms: { bodyText: 'Final reminder {{reminderNumber}}/{{reminderCount}}: {{eventName}}' },
          },
        },
      },
    });
    const made = await revise(app, eventId, template.templateId, {
      templateId: template.templateId,
    });
    expect(made.status).toBe(201);

    const reminder = (made.body.instances as Array<{ id: string; kind: string; sendAt: string }>)
      .filter((instance) => instance.kind === 'reminder')
      .sort((left, right) => left.sendAt.localeCompare(right.sendAt))[1]!;
    await fanOutInstance(
      harness.db,
      reminder.id,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );
    const [message] = await harness.db.query<{ body_text: string }>(
      'select body_text from notification_messages where instance_id = $1',
      [reminder.id],
    );
    expect(message?.body_text).toBe('Final reminder 2/2: Override event');
  });

  it('records inbox_skipped when no slot of an instance carries an SMS body', async () => {
    const eventId = await event('Inbox silent event');
    await createMember('M-SIL-1', 'Boateng');
    const template = await seedTemplate(harness.db, {
      name: 'Inbox-silent template',
      schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
      content: {
        kinds: {
          announce: {
            email: { subject: 'Hi', body: { type: 'doc', content: [] }, bodyText: 'Hi' },
          },
        },
      },
    });
    const made = await revise(app, eventId, template.templateId);
    const instanceId = (made.body.instances as Array<{ id: string }>)[0]!.id;
    await fanOutInstance(
      harness.db,
      instanceId,
      {},
      new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
    );

    const [row] = await harness.db.query<{ inbox_skipped: boolean }>(
      'select inbox_skipped from notification_slot_instances where id = $1',
      [instanceId],
    );
    expect(row!.inbox_skipped).toBe(true);
    const [messages] = await harness.db.query<{ count: number }>(
      'select count(*)::int as count from notification_messages where instance_id = $1',
      [instanceId],
    );
    expect(Number(messages!.count)).toBe(0);
  });

  it('numbers reminders by resolved sendAt, not schedule array order, in preview and send', async () => {
    const eventId = await event('Reminder order event');
    await createMember('M-REM-ORD-1', 'Chidi');
    // Array order is -30 then -60, but the -60 reminder resolves and sends
    // first, so it is number 1. Both the preview and the materialised instance
    // must say so.
    const template = await seedTemplate(harness.db, {
      name: 'Reminder order template',
      schedule: [
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: -30 },
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
      ],
      content: {
        kinds: {
          reminder: { sms: { bodyText: 'Reminder {{reminderNumber}}/{{reminderCount}}' } },
        },
      },
    });

    const preview = await request(app)
      .get(`/v1/notification-templates/${template.templateId}/preview`)
      .query({ sampleEventId: eventId })
      .set(readHeaders);
    expect(preview.status).toBe(200);
    const previewBodies = new Map<string, string>(
      (preview.body.blocks as Array<{ slotId: string; channel: string; body: string }>)
        .filter((block) => block.channel === 'sms')
        .map((block) => [block.slotId, block.body]),
    );
    expect(previewBodies.get('slot_reminder_1')).toBe('Reminder 2/2');
    expect(previewBodies.get('slot_reminder_2')).toBe('Reminder 1/2');

    const made = await revise(app, eventId, template.templateId);
    expect(made.status).toBe(201);
    const reminders = await harness.db.query<{ id: string; slot_id: string }>(
      `select i.id, s.slot_id
         from notification_slot_instances i
         join notification_plan_slots s on s.id = i.slot_id
        where i.plan_id = $1 and i.kind = 'reminder'
        order by i.send_at, s.sort_order`,
      [made.body.planId],
    );
    expect(reminders.map((row) => row.slot_id)).toEqual(['slot_reminder_2', 'slot_reminder_1']);

    const sentBodies = new Map<string, string>();
    for (const reminder of reminders) {
      await fanOutInstance(
        harness.db,
        reminder.id,
        {},
        new Date(new Date().toISOString().slice(0, 10) + 'T12:00:00Z'),
      );
      const [message] = await harness.db.query<{ body_text: string }>(
        'select body_text from notification_messages where instance_id = $1',
        [reminder.id],
      );
      sentBodies.set(reminder.slot_id, message!.body_text);
    }
    expect(sentBodies.get('slot_reminder_1')).toBe('Reminder 2/2');
    expect(sentBodies.get('slot_reminder_2')).toBe('Reminder 1/2');
  });
});

describe('POST /v1/events/{eventId}/notification-plan/revisions refusals', () => {
  async function materialised(db: TestApp['db'], eventId: string) {
    const [row] = await db.query<{ plans: number; instances: number }>(
      `select
         (select count(*)::int from notification_plans where event_id = $1) as plans,
         (select count(*)::int from notification_slot_instances i
            join notification_plans p on p.id = i.plan_id
           where p.event_id = $1) as instances`,
      [eventId],
    );
    return { plans: Number(row!.plans), instances: Number(row!.instances) };
  }

  it('refuses a past slot with 422 slot_in_past and materialises nothing', async () => {
    const pastDate = calendarDate(today, -7);
    const eventId = await event('Past reminder event', pastDate, pastDate);
    const template = await seedTemplate(harness.db, {
      name: 'Past reminder template',
      schedule: [{ kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 }],
      content: { kinds: { reminder: { sms: { bodyText: 'Reminder' } } } },
    });

    const response = await revise(app, eventId, template.templateId);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('slot_in_past');
    expect(await materialised(harness.db, eventId)).toEqual({ plans: 0, instances: 0 });
  });

  it('refuses two slots at one instant with 422 duplicate_slot_time and materialises nothing', async () => {
    const eventId = await event('Duplicate reminder event');
    const template = await seedTemplate(harness.db, {
      name: 'Duplicate reminder template',
      schedule: [
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
        { kind: 'reminder', anchor: 'event_start', offsetMinutes: -60 },
      ],
      content: { kinds: { reminder: { sms: { bodyText: 'Reminder' } } } },
    });

    const response = await revise(app, eventId, template.templateId);
    expect(response.status).toBe(422);
    expect(response.body.code).toBe('duplicate_slot_time');
    expect(await materialised(harness.db, eventId)).toEqual({ plans: 0, instances: 0 });
  });

  it('refuses a starts slot on a coarse trigger with 409 cadence_too_coarse and materialises nothing', async () => {
    const coarse = await createTestApp({ notificationTriggerMinutes: 30 });
    try {
      const coarseEvent = await seedEvent(coarse.db, {
        name: 'Coarse trigger event',
        startDate: anchorDate,
        endDate: anchorDate,
        startTime: '09:00',
        endTime: '12:00',
        sessions: [{ date: anchorDate }],
      });
      const template = await seedTemplate(coarse.db, {
        name: 'Coarse trigger template',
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
      });

      const response = await revise(coarse.app, coarseEvent.eventId, template.templateId);
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('cadence_too_coarse');
      expect(await materialised(coarse.db, coarseEvent.eventId)).toEqual({
        plans: 0,
        instances: 0,
      });
    } finally {
      await coarse.close();
    }
  });

  it('refuses a draft event with 409 event_not_active and materialises nothing', async () => {
    const seeded = await seedEvent(harness.db, {
      name: 'Draft plan event',
      startDate: anchorDate,
      endDate: anchorDate,
      status: 'draft',
      sessions: [{ date: anchorDate }],
    });
    const template = await seedTemplate(harness.db, { name: 'Draft event template' });

    const response = await revise(app, seeded.eventId, template.templateId);
    expect(response.status).toBe(409);
    expect(response.body.code).toBe('event_not_active');
    expect(await materialised(harness.db, seeded.eventId)).toEqual({ plans: 0, instances: 0 });
  });
});
