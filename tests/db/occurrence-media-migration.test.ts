import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * `0050_occurrence_media_engine` on both drivers: the additive occurrence
 * open/sub-activity/media/revision/trigger-source tables, the slot-less trigger
 * kind on the instance table, and the extended mute/suppression/instance axes.
 */

async function tableNames(db: Db): Promise<string[]> {
  const rows = await db.query<{ table_name: string }>(
    "select table_name from information_schema.tables where table_schema = 'public'",
  );
  return rows.map((row) => row.table_name);
}

async function seedParents(
  db: Db,
): Promise<{ occurrenceId: string; eventId: string; planId: string; templateId: string }> {
  const [audience] = await db.query<{ id: string }>(
    "select id from audiences where system_key = 'everyone'",
  );
  const [event] = await db.query<{ id: string }>(
    `insert into events (event_no, name, status, audience_id)
     values ($2, 'Occurrence media probe', 'active', $1) returning id`,
    [audience!.id, `EVT-0050-${randomUUID().slice(0, 8)}`],
  );
  const [occurrence] = await db.query<{ id: string }>(
    `insert into event_occurrences (event_id, date, status)
     values ($1, '2026-12-23', 'scheduled') returning id`,
    [event!.id],
  );
  const [template] = await db.query<{ id: string }>(
    `insert into notification_templates (name, description, created_by, updated_by)
     values ($1, 'probe', 'seed', 'seed') returning id`,
    [`0050 template ${randomUUID().slice(0, 8)}`],
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, created_by, updated_by, published_by, published_at)
     values ($1, 1, 'ready', 'seed', 'seed', 'seed', now())`,
    [template!.id],
  );
  const [plan] = await db.query<{ id: string }>(
    `insert into notification_plans (event_id, created_by, updated_by)
     values ($1, 'seed', 'seed') returning id`,
    [event!.id],
  );
  await db.query(
    `insert into notification_plan_revisions
       (plan_id, revision, status, template_id, template_revision, created_by, updated_by)
     values ($1, 1, 'in_force', $2, 1, 'seed', 'seed')`,
    [plan!.id, template!.id],
  );
  return {
    occurrenceId: occurrence!.id,
    eventId: event!.id,
    planId: plan!.id,
    templateId: template!.id,
  };
}

async function runSuite(
  label: string,
  setup: () => Promise<{ db: Db; close: () => Promise<void> }>,
): Promise<void> {
  describe(`0050_occurrence_media_engine on ${label}`, () => {
    let db: Db;
    let closeHandle: () => Promise<void>;

    beforeAll(async () => {
      const handle = await setup();
      db = handle.db;
      closeHandle = handle.close;
      await migrate(db);
    });

    afterAll(async () => {
      await db?.close();
      await closeHandle?.();
    });

    it('creates the occurrence-media tables additively', async () => {
      const names = await tableNames(db);
      for (const table of [
        'occurrence_open_facts',
        'occurrence_sub_activities',
        'occurrence_media_items',
        'occurrence_media_revisions',
        'occurrence_trigger_sources',
      ]) {
        expect(names).toContain(table);
      }
    });

    it('accepts slot-less trigger instances and rejects an unknown cancellation code', async () => {
      const { occurrenceId, planId } = await seedParents(db);
      const [source] = await db.query<{ id: string }>(
        `insert into occurrence_trigger_sources
           (occurrence_id, kind, source_id, occurred_at)
         values ($1, 'occurrence_opened', gen_random_uuid(), now())
         returning id`,
        [occurrenceId],
      );
      const [instance] = await db.query<{ id: string }>(
        `insert into notification_slot_instances
           (plan_id, kind, revision, occurrence_id, occurrence_date, send_at, status, trigger_source_id)
         values ($1, 'occurrence_opened', 1, $2, '2026-12-23', now(), 'scheduled', $3)
         returning id`,
        [planId, occurrenceId, source!.id],
      );
      expect(instance!.id).toBeTruthy();

      // One instance per plan, kind and source (idempotency key).
      await expect(
        db.query(
          `insert into notification_slot_instances
             (plan_id, kind, revision, occurrence_id, occurrence_date, send_at, status, trigger_source_id)
           values ($1, 'occurrence_opened', 1, $2, '2026-12-23', now() + interval '1 minute', 'scheduled', $3)`,
          [planId, occurrenceId, source!.id],
        ),
      ).rejects.toThrow();

      await expect(
        db.query(
          `insert into notification_slot_instances
             (plan_id, kind, revision, send_at, status)
           values ($1, 'announce', 1, now(), 'scheduled')`,
          [planId],
        ),
      ).rejects.toThrow();

      await expect(
        db.query(
          `update notification_slot_instances set cancellation_code = 'nope' where id = $1`,
          [instance!.id],
        ),
      ).rejects.toThrow();
    });

    it('accepts trigger kinds on mutes and kind suppressions', async () => {
      const [audience] = await db.query<{ id: string }>(
        "select id from audiences where system_key = 'everyone'",
      );
      const [event] = await db.query<{ id: string }>(
        `insert into events (event_no, name, status, audience_id)
         values ($2, 'Mute probe', 'active', $1) returning id`,
        [audience!.id, `EVT-0050-${randomUUID().slice(0, 8)}`],
      );
      const [member] = await db.query<{ id: string }>(
        `insert into members (member_no, created_by, updated_by)
         values ('M-0050-1', 'seed', 'seed') returning id`,
      );
      await db.query(
        `insert into notification_mutes
           (member_id, scope_type, scope_id, scope_name, duration_days, expires_at,
            created_by, source, kinds)
         values ($1, 'event', $2, 'Mute probe', 30, now() + interval '30 days', 'seed', 'admin',
                 array['occurrence_opened', 'media_posted'])`,
        [member!.id, event!.id],
      );
      await db.query(
        `insert into event_notification_suppressions (event_id, axis, kind, created_by)
         values ($1, 'kind', 'activity_start', 'seed')`,
        [event!.id],
      );
      await expect(
        db.query(
          `insert into event_notification_suppressions (event_id, axis, kind, created_by)
           values ($1, 'kind', 'bogus', 'seed')`,
          [event!.id],
        ),
      ).rejects.toThrow();
    });

    it('stores occurrence media revisions immutably under one stable token', async () => {
      const { occurrenceId } = await seedParents(db);
      const [sub] = await db.query<{ id: string }>(
        `insert into occurrence_sub_activities
           (occurrence_id, name, start_time, end_time, created_by, updated_by)
         values ($1, 'Bible study', '09:00', '10:00', 'seed', 'seed') returning id`,
        [occurrenceId],
      );
      const token = 'a'.repeat(64);
      const [item] = await db.query<{ id: string }>(
        `insert into occurrence_media_items
           (occurrence_id, sub_activity_id, kind, title, description, token, created_by, updated_by)
         values ($1, $2, 'link', 'Stream', 'Watch online', $3, 'seed', 'seed') returning id`,
        [occurrenceId, sub!.id, token],
      );
      await db.query(
        `insert into occurrence_media_revisions
           (item_id, revision, kind, title, link_url, created_by)
         values ($1, 1, 'link', 'Stream', 'https://example.org/live', 'seed')`,
        [item!.id],
      );
      await expect(
        db.query(
          `insert into occurrence_media_revisions
             (item_id, revision, kind, title, link_url, created_by)
           values ($1, 1, 'link', 'Repeat', 'https://example.org/live', 'seed')`,
          [item!.id],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(
          `insert into occurrence_media_revisions
             (item_id, revision, kind, title, link_url, created_by)
           values ($1, 2, 'link', 'Bad scheme', 'http://example.org', 'seed')`,
          [item!.id],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(
          `insert into occurrence_media_revisions
             (item_id, revision, kind, title, bytes, content_type, byte_size, created_by)
           values ($1, 2, 'pdf', 'No storage', $2, 'application/pdf', 5, 'seed')`,
          [item!.id, Buffer.from('%PDF-')],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(
          `insert into occurrence_media_items
             (occurrence_id, kind, title, token, created_by, updated_by)
           values ($1, 'link', 'Duplicate token', $2, 'seed', 'seed')`,
          [occurrenceId, token],
        ),
      ).rejects.toThrow();
    });
  });
}

void runSuite('PGlite', async () => {
  const db = await createPgliteDb();
  return { db, close: async () => {} };
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
  void runSuite('pooled pg', async () => {
    const scratch = await createScratchDatabase(testDatabaseUrl);
    const db = createPgDb(scratch.connectionString);
    return { db, close: scratch.drop };
  });
}
