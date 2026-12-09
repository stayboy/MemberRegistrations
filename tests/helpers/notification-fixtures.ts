import request from 'supertest';
import type { Express } from 'express';
import type { Db } from '../../src/db/sql.js';
import { writeHeaders } from './app.js';

/**
 * The shared plan fixture (round `notifications-plan-materialised`).
 *
 * A plan is materialised from the template library now, so a suite seeds one
 * template record with a ready revision, then makes the event's revision in
 * force through the route under test. Nothing here authors a plan body: the
 * template owns the words (N-15).
 */

export type FixtureSchedule = Array<{
  kind: 'announce' | 'reminder' | 'starts' | 'last';
  anchor: 'revision' | 'event_start' | 'event_end' | 'occurrence_start' | 'occurrence_end';
  offsetMinutes: number;
}>;

export type FixturePayload = {
  email?: { subject: string; body: unknown; bodyText: string };
  whatsapp?: { templateName: string; parameterMap: Record<string, number> };
  sms?: { bodyText: string };
  ussd?: { bodyText: string };
};

export interface TemplateSeed {
  name?: string;
  description?: string;
  scope?: { include: Array<{ type: string; id: string }>; exclude: unknown[] };
  schedule?: FixtureSchedule;
  content?: {
    kinds: Partial<Record<'announce' | 'reminder' | 'starts' | 'last', FixturePayload>>;
    slotOverrides?: Record<string, FixturePayload>;
  };
  archived?: boolean;
  state?: 'draft' | 'ready' | 'superseded';
}

let sequence = 0;

export const DEFAULT_SCHEDULE: FixtureSchedule = [
  { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
  { kind: 'last', anchor: 'occurrence_end', offsetMinutes: -1440 },
];

export const DEFAULT_CONTENT: NonNullable<TemplateSeed['content']> = {
  kinds: {
    announce: {
      email: {
        subject: '{{eventName}}',
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{firstName}}' }] }],
        },
        bodyText: '{{firstName}}, see you.',
      },
      whatsapp: { templateName: 'event_announce', parameterMap: { firstName: 1 } },
      sms: { bodyText: '{{eventName}} on {{eventDate}}' },
      ussd: { bodyText: '{{eventName}} is on {{eventDate}} at {{startTime}}.' },
    },
    starts: {
      email: {
        subject: '{{eventName}}',
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{firstName}}' }] }],
        },
        bodyText: '{{firstName}}, starts soon.',
      },
      whatsapp: { templateName: 'event_starts', parameterMap: { firstName: 1 } },
      sms: { bodyText: '{{eventName}} starts {{startTime}}' },
      ussd: { bodyText: '{{eventName}} starts {{startTime}}' },
    },
    last: {
      email: {
        subject: '{{eventName}}',
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{firstName}}' }] }],
        },
        bodyText: '{{firstName}}, ends soon.',
      },
      whatsapp: { templateName: 'event_last', parameterMap: { firstName: 1 } },
      sms: { bodyText: '{{eventName}} ends {{endTime}}' },
      ussd: { bodyText: '{{eventName}} ends {{endTime}}' },
    },
    reminder: {
      email: {
        subject: '{{eventName}}',
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{firstName}}' }] }],
        },
        bodyText: '{{firstName}}, {{daysToGo}} days to go.',
      },
      whatsapp: { templateName: 'event_reminder', parameterMap: { firstName: 1 } },
      sms: { bodyText: '{{eventName}} in {{daysToGo}} days' },
      ussd: { bodyText: '{{eventName}} in {{daysToGo}} days' },
    },
  },
};

/** The template's schedule with server-assigned slot ids, as the schema stores it. */
export function withSlotIds(schedule: FixtureSchedule): Array<
  FixtureSchedule[number] & {
    slotId: string;
  }
> {
  const totals = new Map<string, number>();
  for (const slot of schedule) totals.set(slot.kind, (totals.get(slot.kind) ?? 0) + 1);
  const positions = new Map<string, number>();
  return schedule.map((slot) => {
    const position = (positions.get(slot.kind) ?? 0) + 1;
    positions.set(slot.kind, position);
    const suffix = (totals.get(slot.kind) ?? 1) > 1 ? `_${position}` : '';
    return { ...slot, slotId: `slot_${slot.kind}${suffix}` };
  });
}

/**
 * Seed one template record and revision 1. `ready` is the default because the
 * materialisation path freezes the newest ready revision.
 */
export async function seedTemplate(
  db: Db,
  options: TemplateSeed = {},
): Promise<{ templateId: string; revision: number }> {
  sequence += 1;
  const state = options.state ?? 'ready';
  const [record] = await db.query<{ id: string }>(
    `insert into notification_templates
       (name, description, archived_at, archived_by, created_by, updated_by)
     values ($1, $2, $3, $4, 'seed', 'seed')
     returning id`,
    [
      options.name ?? `Seeded template ${sequence}`,
      options.description ?? 'A seeded template',
      options.archived ? new Date().toISOString() : null,
      options.archived ? 'seed' : null,
    ],
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, scope, schedule, content,
        created_by, updated_by, published_by, published_at)
     values ($1, 1, $2, $3::jsonb, $4::jsonb, $5::jsonb, 'seed', 'seed', $6, $7)`,
    [
      record!.id,
      state,
      JSON.stringify(options.scope ?? { include: [], exclude: [] }),
      JSON.stringify(withSlotIds(options.schedule ?? DEFAULT_SCHEDULE)),
      JSON.stringify(options.content ?? DEFAULT_CONTENT),
      state === 'draft' ? null : 'seed',
      state === 'draft' ? null : new Date().toISOString(),
    ],
  );
  return { templateId: record!.id, revision: 1 };
}

/** Make the event's revision in force through the route under test. */
export function revise(
  app: Express,
  eventId: string,
  templateId?: string,
  body: Record<string, unknown> = {},
) {
  return request(app)
    .post(`/v1/events/${eventId}/notification-plan/revisions`)
    .set(writeHeaders)
    .send({ ...(templateId ? { templateId } : {}), ...body });
}

/** Seed a ready template and make the event's plan revision in force. */
export async function seedPlanInForce(
  db: Db,
  app: Express,
  eventId: string,
  options: TemplateSeed = {},
): Promise<{
  templateId: string;
  revision: number;
  instances: Array<{ id: string; kind: string }>;
}> {
  const template = await seedTemplate(db, options);
  const response = await revise(app, eventId, template.templateId);
  if (response.status !== 201) {
    throw new Error(`revise failed: ${response.status} ${JSON.stringify(response.body)}`);
  }
  return {
    ...template,
    instances: response.body.instances as Array<{ id: string; kind: string }>,
  };
}
