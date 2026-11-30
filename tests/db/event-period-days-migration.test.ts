import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgDb } from '../../src/db/pg.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import { MIGRATIONS } from '../../src/db/migrations.js';
import type { Db } from '../../src/db/sql.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * `0034_event_period_days` (member-registrations-event-periods.md, "A period
 * event's days are a set"; owner, 2026-11-30): `period_day` becomes
 * `period_days text[]`, and the single-value checks are replaced by a
 * per-element check, a cardinality check and the day/frequency coupling. A
 * whole-week event backfills to `NULL`, never to `{NULL}`, which the element
 * check would reject.
 *
 * Both drivers run: the PGlite block always, and the same assertions on a
 * pooled `pg` scratch database when `TEST_DATABASE_URL` names one.
 */
const VERSION = '0034_event_period_days';

function migrationSql(version: string): string {
  const migration = MIGRATIONS.find((entry) => entry.version === version);
  if (!migration) throw new Error(`No migration ${version}`);
  return migration.sql;
}

/** Every migration before this one, in order - the schema a deploy left behind. */
async function applyBefore(db: Db, version: string): Promise<void> {
  for (const migration of MIGRATIONS) {
    if (migration.version === version) break;
    await db.exec(migration.sql);
  }
}

interface Seeded {
  wholeWeek: string;
  singleDay: string;
  oneCycle: string;
}

/** Rows written before the column existed: a null `period_day` is a whole week. */
async function seed(db: Db): Promise<Seeded> {
  const [everyone] = await db.query<{ id: string }>(
    `select id from audiences where system_key = 'everyone'`,
  );
  const audienceId = everyone!.id;

  const [wholeWeek] = await db.query<{ id: string }>(
    `insert into events (event_no, name, audience_id, period_id, period_name,
                         period_frequency, period_day)
     values ('EVT-2034-001','Whole Week',$1,'communion-week','Communion Week','monthly',null)
     returning id`,
    [audienceId],
  );
  const [singleDay] = await db.query<{ id: string }>(
    `insert into events (event_no, name, audience_id, period_id, period_name,
                         period_frequency, period_day)
     values ('EVT-2034-002','Single Day',$1,'communion-week','Communion Week','monthly','SUN')
     returning id`,
    [audienceId],
  );
  const [oneCycle] = await db.query<{ id: string }>(
    `insert into events (event_no, name, audience_id, period_id, period_cycle, period_name)
     values ('EVT-2034-003','One Cycle',$1,'communion-week','2027-01','Communion Week')
     returning id`,
    [audienceId],
  );
  return { wholeWeek: wholeWeek!.id, singleDay: singleDay!.id, oneCycle: oneCycle!.id };
}

async function columnShape(
  db: Db,
  name: string,
): Promise<{ data_type: string; udt_name: string } | undefined> {
  const [column] = await db.query<{ data_type: string; udt_name: string }>(
    `select data_type, udt_name
       from information_schema.columns
      where table_schema = 'public' and table_name = 'events' and column_name = $1`,
    [name],
  );
  return column;
}

async function checkNames(db: Db): Promise<string[]> {
  const rows = await db.query<{ conname: string }>(
    `select c.conname
       from pg_constraint c
       join pg_class t on t.oid = c.conrelid
       join pg_namespace n on n.oid = t.relnamespace
      where c.contype = 'c' and n.nspname = 'public' and t.relname = 'events'
        and c.conname like 'events_period_%'
      order by c.conname`,
  );
  return rows.map((row) => row.conname);
}

/** The assertions both drivers make over the migrated schema. */
async function assertMigrated(db: Db, ids: Seeded): Promise<void> {
  expect(await columnShape(db, 'period_days')).toEqual({
    data_type: 'ARRAY',
    udt_name: '_text',
  });
  expect(await columnShape(db, 'period_day')).toBeUndefined();

  const [wholeWeek] = await db.query<{ period_days: string[] | null }>(
    'select period_days from events where id = $1',
    [ids.wholeWeek],
  );
  // A whole-week event stores no day at all: `{NULL}` would fail the element check.
  expect(wholeWeek!.period_days).toBeNull();

  const [singleDay] = await db.query<{ period_days: string[] | null }>(
    'select period_days from events where id = $1',
    [ids.singleDay],
  );
  expect(singleDay!.period_days).toEqual(['SUN']);

  const [oneCycle] = await db.query<{ period_days: string[] | null }>(
    'select period_days from events where id = $1',
    [ids.oneCycle],
  );
  expect(oneCycle!.period_days).toBeNull();

  expect(await checkNames(db)).toEqual([
    'events_period_days_cardinality_check',
    'events_period_days_check',
    'events_period_days_frequency_check',
    'events_period_frequency_check',
    'events_period_identity_check',
    'events_period_rule_identity_check',
    'events_period_shape_check',
  ]);
}

describe('0034 event period days on PGlite', () => {
  let db: Db;
  const ids = {} as Seeded;

  beforeAll(async () => {
    db = await createPgliteDb();
    await applyBefore(db, VERSION);
    Object.assign(ids, await seed(db));
    await db.transaction(async (tx) => {
      await tx.exec(migrationSql(VERSION));
    });
  });

  afterAll(async () => {
    await db.close();
  });

  it('replaces the column and backfills both shapes', async () => {
    await assertMigrated(db, ids);
  });

  it('refuses a non-weekday element, an eighth day, and days without a frequency', async () => {
    await expect(
      db.query(`update events set period_days = array['MO'] where id = $1`, [ids.singleDay]),
    ).rejects.toThrow(/events_period_days_check/);

    await expect(
      db.query(
        `update events set period_days = array['MON','TUE','WED','THU','FRI','SAT','SUN','MON']
          where id = $1`,
        [ids.singleDay],
      ),
    ).rejects.toThrow(/events_period_days_cardinality_check/);

    // A day without a frequency: clear the frequency on the whole-week row first
    // (its cycle is already null), then try to store a day.
    await db.query('update events set period_frequency = null where id = $1', [ids.wholeWeek]);
    await expect(
      db.query(`update events set period_days = array['MON'] where id = $1`, [ids.wholeWeek]),
    ).rejects.toThrow(/events_period_days_frequency_check/);
  });
});

/** The same migration and checks on the pooled `pg` driver (AGENTS.md §12). */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)('0034 event period days on the pooled pg driver', () => {
  let db: Db;
  let drop: () => Promise<void>;
  const ids = {} as Seeded;

  beforeAll(async () => {
    const scratch = await createScratchDatabase(testDatabaseUrl!);
    drop = scratch.drop;
    db = createPgDb(scratch.connectionString);
    await applyBefore(db, VERSION);
    Object.assign(ids, await seed(db));
    await db.exec(migrationSql(VERSION));
  });

  afterAll(async () => {
    await db?.close();
    await drop?.();
  });

  it('replaces the column and backfills both shapes', async () => {
    await assertMigrated(db, ids);
  });

  it('refuses a non-weekday element, an eighth day, and days without a frequency', async () => {
    await expect(
      db.query(`update events set period_days = array['MO'] where id = $1`, [ids.singleDay]),
    ).rejects.toThrow(/events_period_days_check/);

    await expect(
      db.query(
        `update events set period_days = array['MON','TUE','WED','THU','FRI','SAT','SUN','MON']
          where id = $1`,
        [ids.singleDay],
      ),
    ).rejects.toThrow(/events_period_days_cardinality_check/);

    await db.query('update events set period_frequency = null where id = $1', [ids.wholeWeek]);
    await expect(
      db.query(`update events set period_days = array['MON'] where id = $1`, [ids.wholeWeek]),
    ).rejects.toThrow(/events_period_days_frequency_check/);
  });
});
