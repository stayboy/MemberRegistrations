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
  notificationTemplatesPlanScoped,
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

async function seedPlanRevision(db: Db): Promise<void> {
  const [audience] = await db.query<{ id: string }>(
    "select id from audiences where system_key = 'everyone'",
  );
  const [event] = await db.query<{ id: string }>(
    `insert into events (event_no, name, status, audience_id)
     values ('EVT-0040-1', 'Template library probe', 'active', $1) returning id`,
    [audience!.id],
  );
  const [plan] = await db.query<{ id: string }>(
    `insert into notification_plans (event_id, created_by, updated_by)
     values ($1, 'seed', 'seed') returning id`,
    [event!.id],
  );
  await db.query(
    `insert into notification_plan_revisions (plan_id, revision, created_by, updated_by)
     values ($1, 1, 'seed', 'seed')`,
    [plan!.id],
  );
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

/** Runs the same 0040 assertions against either driver. */
async function runMigrationChecks(db: Db): Promise<void> {
  const present = await tableNames(db);
  expect(present).toContain('notification_templates_plan_scoped');
  expect(present).toContain('notification_templates');
  expect(present).toContain('notification_template_revisions');

  // The rename leaves the plan table readable under its new name, with the
  // old columns and the renamed constraints and indexes.
  const planColumns = (await columns(db, 'notification_templates_plan_scoped')).map(
    (column) => column.name,
  );
  expect(planColumns).toEqual(
    expect.arrayContaining(['plan_id', 'revision', 'channel', 'body_text']),
  );
  expect(await checkNames(db, 'notification_templates_plan_scoped')).toEqual(
    expect.arrayContaining([
      'notification_templates_plan_scoped_channel_check',
      'notification_templates_plan_scoped_no_client_html_check',
      'notification_templates_plan_scoped_email_body_check',
      'notification_templates_plan_scoped_whatsapp_text_check',
      'notification_templates_plan_scoped_template_name_check',
    ]),
  );
  expect(await indexNames(db, 'notification_templates_plan_scoped')).toContain(
    'notification_templates_plan_scoped_channel_key',
  );

  await seedPlanRevision(db);
  await db.query(
    `insert into notification_templates_plan_scoped
       (plan_id, revision, channel, body_text, created_by)
     select p.id, 1, 'sms', 'still readable', 'seed'
       from notification_plans p limit 1`,
  );
  const [readable] = await db.query<{ body_text: string }>(
    'select body_text from notification_templates_plan_scoped limit 1',
  );
  expect(readable?.body_text).toBe('still readable');

  // The library tables land with name uniqueness and the state checks.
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

  // A flier is exactly one shape: two shapes and neither are refused, the
  // template shape alone is accepted.
  const [plan] = await db.query<{ id: string }>('select p.id from notification_plans p limit 1');
  const insertFlier = (planRevision: number | null, templateRevision: number | null) =>
    db.query(
      `insert into event_fliers
         (plan_id, revision, template_id, template_revision, token, storage, storage_key,
          content_type, byte_size, sha256, uploaded_by)
       values ($1, $2, $3, $4, $5, 's3', 'fliers/probe', 'image/png', 1, 'hash', 'seed')`,
      [
        planRevision === null ? null : plan!.id,
        planRevision,
        templateRevision === null ? null : templateId,
        templateRevision,
        `${Math.random().toString(16).slice(2)}${'0'.repeat(64)}`.slice(0, 64),
      ],
    );

  await expect(insertFlier(1, 1)).rejects.toThrow(/event_fliers_shape_check/);
  await expect(
    db.query(
      `insert into event_fliers
         (token, storage, storage_key, content_type, byte_size, sha256, uploaded_by)
       values ('neither-shape', 's3', 'fliers/neither', 'image/png', 1, 'hash', 'seed')`,
    ),
  ).rejects.toThrow(/event_fliers_shape_check/);
  await insertFlier(null, 1);
  const [flier] = await db.query<{ template_id: string }>(
    'select template_id from event_fliers where template_revision = 1',
  );
  expect(flier?.template_id).toBe(templateId);
  // One flier per template revision.
  await expect(insertFlier(null, 1)).rejects.toThrow(/event_fliers_template_key/);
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
      ['notification_templates_plan_scoped', notificationTemplatesPlanScoped],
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
