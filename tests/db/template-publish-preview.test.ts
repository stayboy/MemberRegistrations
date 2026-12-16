import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from '../../src/db/migrate.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import type { Db } from '../../src/db/sql.js';
import { NotificationTemplateRepository } from '../../src/repos/notification-templates.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { createScratchPgDb } from '../helpers/scratch-db.js';

/**
 * The publish preview on both drivers (FR-87, the template-revision-description
 * amendment): the summary compiled from the head draft against the ready
 * revision it would supersede, and the in-force plan counts by frozen template
 * revision that the confirmation's consequence line states. PGlite always, the
 * pooled `pg` server when `TEST_DATABASE_URL` names a scratch server.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

const DAY_MS = 24 * 60 * 60 * 1000;

function dateOffset(days: number): string {
  const today = new Date().toISOString().slice(0, 10);
  return new Date(Date.parse(`${today}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

function registerSuite(label: string, connect: () => Promise<Db>, skip = false): void {
  describe.skipIf(skip)(`publish preview on ${label}`, () => {
    let db: Db;
    let repo: NotificationTemplateRepository;

    beforeAll(async () => {
      db = await connect();
      await migrate(db);
      repo = new NotificationTemplateRepository(db);
    });

    afterAll(async () => {
      await db.close();
    });

    async function createPublishedTemplate(name: string): Promise<string> {
      const created = await repo.create(
        {
          name,
          description: 'The preview probe',
          scope: { include: [], exclude: [] },
          schedule: [{ kind: 'announce', anchor: 'revision', offsetMinutes: 0 }],
          content: {
            kinds: { announce: { sms: { bodyText: '{{firstName}}, the service is on.' } } },
          },
        },
        'seed',
      );
      const first = await repo.publish(created.id, 'seed', 'The first publish', repo.etag(created));
      return first.id;
    }

    async function seedPlanWithRevision(eventName: string, templateId: string, revision: number) {
      const seeded = await seedEvent(db, {
        name: eventName,
        startDate: dateOffset(10),
        endDate: dateOffset(10),
        sessions: [{ date: dateOffset(10) }],
      });
      const [plan] = await db.query<{ id: string }>(
        `insert into notification_plans (event_id, created_by, updated_by)
         values ($1, 'seed', 'seed') returning id`,
        [seeded.eventId],
      );
      await db.query(
        `insert into notification_plan_revisions
           (plan_id, revision, status, template_id, template_revision,
            made_in_force_at, made_in_force_by, created_by, updated_by)
         values ($1, 1, 'in_force', $2, $3, now(), 'seed', 'seed', 'seed')`,
        [plan!.id, templateId, revision],
      );
    }

    it('compiles the summary and counts the in-force plans by frozen revision', async () => {
      const templateId = await createPublishedTemplate('Preview counts probe');
      const ready = await repo.read(templateId);
      expect(ready.readyRevision?.revision).toBe(1);

      const saved = await repo.save(
        templateId,
        {
          scope: { include: [{ type: 'weekday', id: 'SUN', label: 'Sunday' }], exclude: [] },
          schedule: [
            { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
            { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
          ],
          content: {
            kinds: {
              announce: { sms: { bodyText: '{{firstName}}, the service moved to 15:00.' } },
              reminder: { sms: { bodyText: '{{firstName}}, a reminder.' } },
            },
          },
        },
        'seed',
        repo.etag(ready),
      );
      expect(saved.headRevision.state).toBe('draft');

      await seedPlanWithRevision('In-force one', templateId, 1);
      const second = await repo.publish(templateId, 'seed', 'The second publish', repo.etag(saved));
      await seedPlanWithRevision('In-force two', templateId, 2);
      expect(second.readyRevision?.revision).toBe(2);

      const third = await repo.save(
        templateId,
        {
          scope: { include: [{ type: 'weekday', id: 'SUN', label: 'Sunday' }], exclude: [] },
          schedule: [
            { kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
            { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
          ],
          content: {
            kinds: {
              announce: { sms: { bodyText: '{{firstName}}, the service moved to 15:00.' } },
              reminder: { sms: { bodyText: '{{firstName}}, a reminder, one day out.' } },
            },
          },
        },
        'seed',
        repo.etag(second),
      );
      expect(third.headRevision.revision).toBe(3);

      const preview = await repo.publishPreview(templateId);
      expect(preview.draftRevision).toBe(3);
      expect(preview.baselineRevision).toBe(2);
      expect(preview.unchanged).toBe(false);
      expect(preview.sections.map((section) => section.id)).toEqual(['messages']);
      expect(preview.sections[0]!.lines).toEqual([
        'Reminder, 1 day before each occurrence — SMS message changed',
      ]);
      expect(preview.summary).toContain('Messages');
      expect(preview.inForce).toEqual({
        total: 2,
        byRevision: [
          { revision: 2, count: 1 },
          { revision: 1, count: 1 },
        ],
      });
    });

    it('refuses the preview when the head is not a draft', async () => {
      const templateId = await createPublishedTemplate('Preview ready probe');
      await expect(repo.publishPreview(templateId)).rejects.toMatchObject({
        code: 'template_not_draft',
      });
    });
  });
}

registerSuite('pglite', createPgliteDb);
registerSuite('pooled pg', () => createScratchPgDb(testDatabaseUrl!), !testDatabaseUrl);
