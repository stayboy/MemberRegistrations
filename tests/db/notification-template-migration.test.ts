import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';
import { migrate } from '../../src/db/migrate.js';
import {
  eventFliers,
  notificationTemplateRevisions,
  notificationTemplates,
} from '../../src/db/schema.js';
import type { Db } from '../../src/db/sql.js';

/**
 * `0040_notification_templates_first` renames the landed plan-scoped
 * `notification_templates` aside with its constraints and indexes, creates the
 * library record and revision tables, and widens `event_fliers` to the template
 * revision shape without swapping the plan one. The same checks run on both
 * drivers (AGENTS §12): the PGlite block always, the `pg` block when
 * `TEST_DATABASE_URL` names a scratch server.
 */

async function tableNames(db: Db): Promise<string[]> {
  const rows = await db.query<{ table_name: string }>(
    "select table_name from information_schema.tables where table_schema = 'public'",
  );
  return rows.map((row) => row.table_name);
}

async function columns(db: Db, table: string): Promise<Array<{ name: string; nullable: boolean }>> {
  const rows = await db.query<{ column_name: string; is_nullable: string }>(
    `select column_name, is_nullable from information_schema.columns
      where table_schema = 'public' and table_name = $1 order by ordinal_position`,
    [table],
  );
  return rows.map((row) => ({ name: row.column_name, nullable: row.is_nullable === 'YES' }));
}

async function checkNames(db: Db, table: string): Promise<string[]> {
  const rows = await db.query<{ conname: string }>(
    `select c.conname from pg_constraint c
       join pg_class t on t.oid = c.conrelid
      where c.contype = 'c' and t.relname = $1 order by c.conname`,
    [table],
  );
  return rows.map((row) => row.conname);
}

async function indexNames(db: Db, table: string): Promise<string[]> {
  const rows = await db.query<{ name: string }>(
    `select i.relname as name from pg_index ix
       join pg_class i on i.oid = ix.indexrelid
       join pg_class t on t.oid = ix.indrelid
      where t.relname = $1 and not ix.indisprimary order by i.relname`,
    [table],
  );
  return rows.map((row) => row.name);
}

async function foreignKeyColumns(db: Db, table: string): Promise<string[]> {
  const rows = await db.query<{ column_name: string }>(
    `select kcu.column_name from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
      where tc.constraint_type = 'FOREIGN KEY' and tc.table_schema = 'public'
        and tc.table_name = $1 order by kcu.column_name`,
    [table],
  );
  return rows.map((row) => row.column_name);
}

function schemaColumns(table: PgTable): Array<{ name: string; nullable: boolean }> {
  return getTableConfig(table).columns.map((column) => ({
    name: column.name,
    nullable: !column.notNull,
  }));
}

function schemaChecks(table: PgTable): string[] {
  return getTableConfig(table)
    .checks.map((check) => check.name)
    .sort();
}

function schemaIndexNames(table: PgTable): string[] {
  const config = getTableConfig(table);
  return [
    ...config.indexes.map((index) => index.config.name ?? ''),
    ...config.uniqueConstraints.map((constraint) => constraint.name ?? ''),
  ].sort();
}

async function seedTemplate(db: Db): Promise<string> {
  const [row] = await db.query<{ id: string }>(
    `insert into notification_templates (name, description, created_by, updated_by)
     values ('Library probe', 'The 0040 probe', 'seed', 'seed') returning id`,
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, created_by, updated_by, published_by, published_at)
     values ($1, 1, 'ready', 'seed', 'seed', 'seed', now())`,
    [row!.id],
  );
  return row!.id;
}

/** Runs the same final-state (through 0043) assertions against either driver. */
async function runMigrationChecks(db: Db): Promise<void> {
  const present = await tableNames(db);
  expect(present).not.toContain('notification_templates_plan_scoped');
  expect(present).toContain('notification_templates');
  expect(present).toContain('notification_template_revisions');

  // The plan rows are dropped; the library tables land with name uniqueness and
  // the state checks.
  const templateId = await seedTemplate(db);
  await expect(
    db.query(
      `insert into notification_templates (name, description, created_by, updated_by)
       values ('Library probe', 'Another', 'seed', 'seed')`,
    ),
  ).rejects.toThrow(/notification_templates_name_key/);
  await expect(
    db.query(
      `insert into notification_template_revisions
         (template_id, revision, state, created_by, updated_by, published_by, published_at)
       values ($1, 2, 'published', 'seed', 'seed', 'seed', now())`,
      [templateId],
    ),
  ).rejects.toThrow(/notification_template_revisions_state_check/);
  // At most one draft per template.
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, created_by, updated_by) values ($1, 2, 'draft', 'seed', 'seed')`,
    [templateId],
  );
  await expect(
    db.query(
      `insert into notification_template_revisions
         (template_id, revision, state, created_by, updated_by) values ($1, 3, 'draft', 'seed', 'seed')`,
      [templateId],
    ),
  ).rejects.toThrow(/notification_template_revisions_one_draft/);

  // 0045: the publish summary and reason, and the two checks that keep them a
  // publish stamp: a blank reason is refused, and a value without `published_at`
  // is refused (a legacy published row with neither is legal).
  const revisionColumns = (await columns(db, 'notification_template_revisions')).map(
    (column) => column.name,
  );
  expect(revisionColumns).toContain('publish_summary');
  expect(revisionColumns).toContain('publish_reason');
  await expect(
    db.query(
      `update notification_template_revisions set publish_reason = '   '
        where template_id = $1 and revision = 1`,
      [templateId],
    ),
  ).rejects.toThrow(/notification_template_revisions_publish_reason_check/);
  await expect(
    db.query(
      `update notification_template_revisions
          set publish_reason = 'Why this revision', publish_summary = 'What changed'
        where template_id = $1 and revision = 2`,
      [templateId],
    ),
  ).rejects.toThrow(/notification_template_revisions_publish_stamp_check/);

  // 0043: the flier is plan-owned again (third shape). A legacy template row
  // holds its token with all plan keys NULL; the old template uniqueness is gone.
  const flierColumns = (await columns(db, 'event_fliers')).map((column) => column.name);
  expect(flierColumns).toContain('plan_id');
  expect(flierColumns).toContain('revision');
  expect(flierColumns).toContain('design_key');
  const insertFlier = (templateRevision: number | null) =>
    db.query(
      `insert into event_fliers
         (template_id, template_revision, token, storage, storage_key,
          content_type, byte_size, sha256, uploaded_by)
       values ($1, $2, $3, 's3', 'fliers/probe', 'image/png', 1, 'hash', 'seed')`,
      [
        templateId,
        templateRevision,
        `${Math.random().toString(16).slice(2)}${'0'.repeat(64)}`.slice(0, 64),
      ],
    );

  await expect(insertFlier(null)).rejects.toThrow(/event_fliers_design_shape_check/);
  await insertFlier(1);
  const [flier] = await db.query<{ template_id: string }>(
    'select template_id from event_fliers where template_revision = 1',
  );
  expect(flier?.template_id).toBe(templateId);
  // 0043 drops the template-pair uniqueness: a second legacy row stands.
  await insertFlier(1);
  const [legacyCount] = await db.query<{ n: number }>(
    'select count(*)::int as n from event_fliers where template_id = $1 and template_revision = 1 and plan_id is null',
    [templateId],
  );
  expect(Number(legacyCount!.n)).toBe(2);
}

describe('0040_notification_templates_first on PGlite', () => {
  let db: Db;

  beforeAll(async () => {
    db = await createPgliteDb();
    await migrate(db);
  });

  afterAll(async () => {
    await db?.close();
  });

  it('renames the plan table, lands the library and widens the flier', async () => {
    await runMigrationChecks(db);
  });

  it('matches the Drizzle mirror on every column, check, index and foreign key', async () => {
    const mirror: Array<[string, PgTable]> = [
      ['notification_templates', notificationTemplates],
      ['notification_template_revisions', notificationTemplateRevisions],
      ['event_fliers', eventFliers],
    ];
    for (const [table, drizzle] of mirror) {
      expect(await columns(db, table)).toEqual(schemaColumns(drizzle));
      expect(await checkNames(db, table)).toEqual(schemaChecks(drizzle));
      expect(await indexNames(db, table)).toEqual(schemaIndexNames(drizzle));
    }
    expect(await foreignKeyColumns(db, 'event_fliers')).toEqual(
      getTableConfig(eventFliers)
        .foreignKeys.flatMap((foreignKey) =>
          foreignKey.reference().columns.map((column) => column.name),
        )
        .sort(),
    );
  });
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)(
  '0040_notification_templates_first on the pooled pg driver',
  () => {
    let db: Db;
    let drop: () => Promise<void>;

    beforeAll(async () => {
      const scratch = await createScratchDatabase(testDatabaseUrl!);
      drop = scratch.drop;
      db = createPgDb(scratch.connectionString);
      await migrate(db);
    });

    afterAll(async () => {
      await db?.close();
      await drop?.();
    });

    it('applies the same rename, library and flier shape', async () => {
      await runMigrationChecks(db);
    });
  },
);
