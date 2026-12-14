import { afterEach, describe, expect, it } from 'vitest';
import { createPgliteDb } from '../../src/db/pglite.js';
import { MIGRATIONS } from '../../src/db/migrations.js';
import type { Db } from '../../src/db/sql.js';

/**
 * `0044_notification_slot_announce_once` makes FR-70/N-2's "a null-date slot
 * materialises exactly once per plan revision" a database guarantee: a partial
 * unique index on `(plan_id, revision, slot_id)` over the rows whose occurrence
 * date is null. The horizon job re-resolves "now" into a different `send_at`, so
 * before the index two rows for one (plan, revision, slot) were both legal - the
 * duplicate the blocking pre-checks could not close against concurrent writers.
 * An occurrence-anchored slot keeps many rows per slot and stays outside the
 * predicate.
 */
const VERSION = '0044_notification_slot_announce_once';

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

let seedSeq = 0;

interface Seeded {
  planId: string;
  revision: number;
  slotRowId: string;
}

/** The minimal chain the instance's foreign keys need: event, plan, revision, slot. */
async function seedChain(db: Db): Promise<Seeded> {
  seedSeq += 1;
  const [audience] = await db.query<{ id: string }>(
    "select id from audiences where system_key = 'everyone'",
  );
  const [event] = await db.query<{ id: string }>(
    `insert into events (event_no, name, audience_id, timezone, start_time, end_time)
     values ($1, $2, $3, 'Africa/Lagos', '09:00', '12:00') returning id`,
    [`EVT-0044-${seedSeq}`, `Announce-once seed ${seedSeq}`, audience!.id],
  );
  const [template] = await db.query<{ id: string }>(
    `insert into notification_templates (name, description, created_by, updated_by)
     values ($1, 'A seeded template', 'seed', 'seed') returning id`,
    [`Announce-once template ${seedSeq}`],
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
  const [slot] = await db.query<{ id: string }>(
    `insert into notification_plan_slots
       (plan_id, revision, slot_id, kind, anchor, offset_minutes, sort_order)
     values ($1, 1, 'slot_announce', 'announce', 'revision', 0, 0) returning id`,
    [plan!.id],
  );
  return { planId: plan!.id, revision: 1, slotRowId: slot!.id };
}

function insertNullDateInstance(db: Db, seeded: Seeded, sendAt: string): Promise<unknown> {
  return db.query(
    `insert into notification_slot_instances
       (plan_id, slot_id, kind, revision, occurrence_date, send_at, delivery_at, status)
     values ($1, $2, 'announce', $3, null, $4, $4, 'scheduled')`,
    [seeded.planId, seeded.slotRowId, seeded.revision, sendAt],
  );
}

describe('0044 notification slot announce-once index (FR-70, N-2)', () => {
  let db: Db | null = null;

  afterEach(async () => {
    await db?.close();
    db = null;
  });

  it('through 0043, lets two null-date instances share (plan, revision, slot)', async () => {
    db = await createPgliteDb();
    await applyThrough(db, VERSION);
    const seeded = await seedChain(db);

    // The horizon job re-resolves "now", so the two rows differ on send_at and
    // the instant key cannot see the repeat. Today both insert.
    await insertNullDateInstance(db, seeded, '2026-12-20T10:00:00Z');
    await insertNullDateInstance(db, seeded, '2026-12-20T10:05:00Z');

    const [row] = await db.query<{ instances: number }>(
      `select count(*)::int as instances from notification_slot_instances
        where plan_id = $1 and revision = $2 and slot_id = $3 and occurrence_date is null`,
      [seeded.planId, seeded.revision, seeded.slotRowId],
    );
    expect(Number(row!.instances)).toBe(2);
  });

  it('after 0044, refuses the second null-date instance on the announce-once index', async () => {
    db = await createPgliteDb();
    await applyThrough(db, VERSION);
    await db.exec(migrationSql(VERSION));
    const seeded = await seedChain(db);

    await insertNullDateInstance(db, seeded, '2026-12-20T10:00:00Z');
    await expect(insertNullDateInstance(db, seeded, '2026-12-20T10:05:00Z')).rejects.toThrow(
      /notification_slot_instances_announce_once/,
    );

    const [row] = await db.query<{ instances: number }>(
      `select count(*)::int as instances from notification_slot_instances
        where plan_id = $1 and revision = $2 and slot_id = $3`,
      [seeded.planId, seeded.revision, seeded.slotRowId],
    );
    expect(Number(row!.instances)).toBe(1);
  });

  it('keeps an occurrence-anchored pair for the same slot legal under 0044', async () => {
    db = await createPgliteDb();
    await applyThrough(db, VERSION);
    await db.exec(migrationSql(VERSION));
    const seeded = await seedChain(db);

    // The predicate excludes a dated row: one instance per occurrence is the
    // rule, and a distinct send_at keeps the pre-existing instant key clear.
    for (const sendAt of ['2026-12-27T10:00:00Z', '2026-12-27T10:05:00Z']) {
      await db.query(
        `insert into notification_slot_instances
           (plan_id, slot_id, kind, revision, occurrence_date, send_at, delivery_at, status)
         values ($1, $2, 'announce', $3, '2026-12-27', $4, $4, 'scheduled')`,
        [seeded.planId, seeded.slotRowId, seeded.revision, sendAt],
      );
    }

    const [row] = await db.query<{ instances: number }>(
      `select count(*)::int as instances from notification_slot_instances
        where plan_id = $1 and revision = $2 and slot_id = $3 and occurrence_date is not null`,
      [seeded.planId, seeded.revision, seeded.slotRowId],
    );
    expect(Number(row!.instances)).toBe(2);
  });

  it('is idempotent: the migration re-applies over itself', async () => {
    db = await createPgliteDb();
    await applyThrough(db, VERSION);
    await db.exec(migrationSql(VERSION));
    await db.exec(migrationSql(VERSION));

    const [index] = await db.query<{ indexdef: string }>(
      `select indexdef from pg_indexes
        where schemaname = 'public' and indexname = 'notification_slot_instances_announce_once'`,
    );
    expect(index!.indexdef).toContain('(plan_id, revision, slot_id)');
    expect(index!.indexdef).toContain(
      'WHERE ((occurrence_date IS NULL) AND (slot_id IS NOT NULL))',
    );
  });
});
