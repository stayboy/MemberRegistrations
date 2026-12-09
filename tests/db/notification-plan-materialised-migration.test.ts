import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';
import { MIGRATIONS } from '../../src/db/migrations.js';
import type { Db } from '../../src/db/sql.js';

/**
 * `0041_notification_plan_materialised` is the destructive drop the round is
 * gated on (AGENTS §5 exception): every local plan row goes, the plan-scoped
 * template table dies, and the survivors - the template library, a template
 * flier, defaults, change reasons, member preferences, send suppressions and
 * system inbox messages - stay.
 *
 * The migration is applied through `0040`, the old rows are written, then
 * `0041` runs, so the test proves both sides of the ledger on a copy.
 */
const VERSION = '0041_notification_plan_materialised';

async function applyThrough(db: Db, version: string): Promise<void> {
  for (const migration of MIGRATIONS) {
    if (migration.version >= version) break;
    await db.exec(migration.sql);
  }
}

function migrationSql(version: string): string {
  const migration = MIGRATIONS.find((entry) => entry.version === version);
  if (!migration) throw new Error(`No migration ${version}`);
  return migration.sql;
}

async function count(db: Db, table: string): Promise<number> {
  const [row] = await db.query<{ count: number }>(`select count(*)::int as count from ${table}`);
  return Number(row!.count);
}

interface Seeded {
  eventId: string;
  planId: string;
  templateId: string;
}

/** The pre-0041 shape: published revision, plan-scoped template, plan flier. */
async function seedLegacy(db: Db): Promise<Seeded> {
  const [audience] = await db.query<{ id: string }>(
    "select id from audiences where system_key = 'everyone'",
  );
  const [event] = await db.query<{ id: string }>(
    `insert into events (event_no, name, status, audience_id)
     values ('EVT-0041-1','Materialised probe','active',$1) returning id`,
    [audience!.id],
  );
  const [template] = await db.query<{ id: string }>(
    `insert into notification_templates (name, description, created_by, updated_by)
     values ('Survivor template','Survives the drop','seed','seed') returning id`,
  );
  await db.query(
    `insert into notification_template_revisions
       (template_id, revision, state, created_by, updated_by, published_by, published_at)
     values ($1, 1, 'ready', 'seed', 'seed', 'seed', now())`,
    [template!.id],
  );
  // A template-only flier survives; only the plan-shaped row is deleted.
  await db.query(
    `insert into event_fliers
       (template_id, template_revision, token, storage, storage_key, bytes,
        content_type, byte_size, sha256, uploaded_by)
     values ($1, 1, $2, 'db', null, decode('01','hex'), 'image/png', 1, 'template-hash', 'seed')`,
    [template!.id, 'b'.repeat(64)],
  );
  // A change reason and a send suppression also survive the drop.
  await db.query(
    `insert into notification_change_reasons (label, content, created_by, updated_by)
     values ('Weather', '{}'::jsonb, 'seed', 'seed')`,
  );
  await db.query(
    `insert into event_notification_suppressions (event_id, axis, channel, note, created_by)
     values ($1, 'channel', 'sms', 'Probe', 'seed')`,
    [event!.id],
  );
  const [plan] = await db.query<{ id: string }>(
    `insert into notification_plans (event_id, created_by, updated_by)
     values ($1,'seed','seed') returning id`,
    [event!.id],
  );
  await db.query(
    `insert into notification_plan_revisions
       (plan_id, revision, status, published_by, published_at, created_by, updated_by)
     values ($1, 1, 'published', 'seed', now(), 'seed', 'seed')`,
    [plan!.id],
  );
  await db.query(
    `insert into notification_plan_slots
       (plan_id, revision, kind, anchor, offset_minutes, sort_order)
     values ($1, 1, 'announce', 'publish', 0, 0)`,
    [plan!.id],
  );
  await db.query(
    `insert into notification_templates_plan_scoped
       (plan_id, revision, channel, body_text, created_by)
     values ($1, 1, 'sms', 'A retired body', 'seed')`,
    [plan!.id],
  );
  await db.query(
    `insert into event_fliers
       (plan_id, revision, token, storage, storage_key, content_type, byte_size, sha256, uploaded_by)
     values ($1, 1, $2, 's3', 'fliers/legacy', 'image/png', 1, 'hash', 'seed')`,
    [plan!.id, 'a'.repeat(64)],
  );

  // A system message survives; an event message (instance-linked) does not.
  const [member] = await db.query<{ id: string }>(
    `insert into members (member_no, created_by, updated_by)
     values ('M-0041-1','seed','seed') returning id`,
  );
  // A member's cadence preference survives too.
  await db.query(
    `insert into member_notification_settings (member_id, cadence, updated_by, updated_source)
     values ($1, 'essential', 'seed', 'admin')`,
    [member!.id],
  );
  await db.query(
    `insert into notification_messages (kind, member_id, title, body_text)
     values ('system', $1, 'A system notice', 'Survives')`,
    [member!.id],
  );
  const [revision] = await db.query<{ revision: number }>(
    `select revision from notification_plan_revisions where plan_id = $1`,
    [plan!.id],
  );
  const [slot] = await db.query<{ id: string }>(
    `select id from notification_plan_slots where plan_id = $1 and revision = $2`,
    [plan!.id, revision!.revision],
  );
  const [instance] = await db.query<{ id: string }>(
    `insert into notification_slot_instances
       (plan_id, slot_id, kind, revision, send_at)
     values ($1,$2,'announce',$3, now()) returning id`,
    [plan!.id, slot!.id, revision!.revision],
  );
  await db.query(
    `insert into notification_messages (kind, instance_id, event_id, member_id, title, body_text)
     values ('event', $1, $2, $3, 'An event notice', 'Goes')`,
    [instance!.id, event!.id, member!.id],
  );
  await db.query(
    `insert into notification_change_notices (plan_id, title, body_text, published_by)
     values ($1, 'Change', 'Goes', 'seed')`,
    [plan!.id],
  );
  await db.query(
    `insert into notification_deliveries
       (instance_id, member_id, message_id, channel, status, sent_at)
     select $1, $2, m.id, 'sms', 'sent', now()
       from notification_messages m where m.instance_id = $1 limit 1`,
    [instance!.id, member!.id],
  );

  // The stored preset still carries the retired publish anchor.
  await db.query(
    `insert into notification_defaults (id, slots, church_name, updated_by)
     values ('church', '[{"kind":"announce","anchor":"publish","offsetMinutes":0}]'::jsonb,
             'The Church', 'seed')`,
  );

  return { eventId: event!.id, planId: plan!.id, templateId: template!.id };
}

async function assertMaterialisedState(db: Db, seeded: Seeded): Promise<void> {
  // The destructive set is gone.
  for (const table of [
    'notification_plans',
    'notification_plan_revisions',
    'notification_plan_slots',
    'notification_slot_instances',
    'notification_deliveries',
    'notification_change_notices',
  ]) {
    expect(await count(db, table), table).toBe(0);
  }
  const [planScoped] = await db.query<{ table_name: string }>(
    "select table_name from information_schema.tables where table_name = 'notification_templates_plan_scoped'",
  );
  expect(planScoped).toBeUndefined();

  // The survivors are intact.
  expect(await count(db, 'notification_templates')).toBe(1);
  expect(await count(db, 'notification_template_revisions')).toBe(1);
  expect(await count(db, 'notification_messages')).toBe(1);
  expect(
    (await db.query<{ kind: string }>('select kind from notification_messages'))[0]!.kind,
  ).toBe('system');
  expect(await count(db, 'notification_change_reasons')).toBe(1);
  expect(await count(db, 'member_notification_settings')).toBe(1);
  expect(await count(db, 'event_notification_suppressions')).toBe(1);
  void seeded;

  // The flier is template-only: the plan row went, the template row stayed.
  expect(await count(db, 'event_fliers')).toBe(1);
  const [survivingFlier] = await db.query<{ template_id: string | null }>(
    'select template_id from event_fliers',
  );
  expect(survivingFlier!.template_id).not.toBeNull();
  const flierColumns = await db.query<{ column_name: string }>(
    `select column_name from information_schema.columns where table_name = 'event_fliers'`,
  );
  const names = flierColumns.map((row) => row.column_name);
  expect(names).not.toContain('plan_id');
  expect(names).toContain('template_id');

  // The new columns and checks.
  const instanceColumns = await db.query<{ column_name: string; column_default: string | null }>(
    `select column_name, column_default from information_schema.columns
      where table_name = 'notification_slot_instances' and column_name = 'inbox_skipped'`,
  );
  expect(instanceColumns).toHaveLength(1);
  expect(instanceColumns[0]!.column_default).toContain('false');

  const [skipCheck] = await db.query<{ conname: string; definition: string }>(
    `select conname, pg_get_constraintdef(oid) as definition from pg_constraint
      where conname = 'notification_deliveries_skip_reason_check'`,
  );
  expect(skipCheck!.definition).toContain('no_template');

  const [anchor] = await db.query<{ definition: string }>(
    `select pg_get_constraintdef(oid) as definition from pg_constraint
      where conname = 'notification_plan_slots_anchor_check'`,
  );
  expect(anchor!.definition).toContain('revision');
  expect(anchor!.definition).not.toContain('publish');

  // The stored preset moved with the template anchor.
  const [defaults] = await db.query<{ slots: Array<{ anchor: string }> }>(
    "select slots from notification_defaults where id = 'church'",
  );
  expect(defaults!.slots[0]!.anchor).toBe('revision');
}

describe('0041_notification_plan_materialised on PGlite', () => {
  let db: Db;

  beforeAll(async () => {
    db = await createPgliteDb();
    await applyThrough(db, VERSION);
  });

  afterAll(async () => {
    await db?.close();
  });

  it('drops every local plan row, keeps the survivors and moves the preset', async () => {
    const seeded = await seedLegacy(db);
    const before = {
      plans: await count(db, 'notification_plans'),
      deliveries: await count(db, 'notification_deliveries'),
      messages: await count(db, 'notification_messages'),
    };
    expect(before.plans).toBe(1);
    expect(before.deliveries).toBe(1);
    expect(before.messages).toBe(2);

    await db.exec(migrationSql(VERSION));
    await assertMaterialisedState(db, seeded);
  });
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)('0041 on the pooled pg driver', () => {
  let db: Db;
  let drop: () => Promise<void>;

  beforeAll(async () => {
    const scratch = await createScratchDatabase(testDatabaseUrl!);
    drop = scratch.drop;
    db = createPgDb(scratch.connectionString);
    await applyThrough(db, VERSION);
  });

  afterAll(async () => {
    await db?.close();
    await drop?.();
  });

  it('drops every local plan row, keeps the survivors and moves the preset', async () => {
    const seeded = await seedLegacy(db);
    await db.exec(migrationSql(VERSION));
    await assertMaterialisedState(db, seeded);
  });
});
