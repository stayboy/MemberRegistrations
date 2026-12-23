import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * 0049_ussd_feature_blocks applies on both drivers: the current-state table
 * (one row per blocked child screen) and the append-only audit with one row
 * per screen per batch sharing the batch id, actor, reason and timestamp.
 */

async function columnNames(db: Db, table: string): Promise<string[]> {
  const rows = await db.query<{ column_name: string }>(
    `select column_name from information_schema.columns
      where table_schema = 'public' and table_name = $1`,
    [table],
  );
  return rows.map((row) => row.column_name).sort();
}

async function indexDef(db: Db, name: string): Promise<string | undefined> {
  const [row] = await db.query<{ indexdef: string }>(
    'select indexdef from pg_indexes where indexname = $1',
    [name],
  );
  return row?.indexdef;
}

async function assertMigrationShape(db: Db): Promise<void> {
  expect(await columnNames(db, 'ussd_screen_blocks')).toEqual([
    'blocked',
    'domain',
    'screen_key',
    'updated_at',
    'updated_by',
  ]);
  expect(await columnNames(db, 'ussd_feature_block_events')).toEqual([
    'actor',
    'at',
    'batch_id',
    'blocked',
    'domain',
    'id',
    'reason',
    'screen_key',
  ]);
  expect(await indexDef(db, 'ussd_screen_blocks_domain')).toContain('(domain)');
  expect(await indexDef(db, 'ussd_feature_block_events_newest')).toContain('(at DESC, id DESC)');
}

let db: Db;

beforeAll(async () => {
  db = await createPgliteDb();
  await migrate(db);
});

afterAll(async () => {
  await db?.close();
});

describe('0049_ussd_feature_blocks on PGlite', () => {
  it('creates the current-state table, the audit and both indexes', async () => {
    await assertMigrationShape(db);
  });

  it('refuses a second current-state row for the same screen', async () => {
    await db.query(
      `insert into ussd_screen_blocks (screen_key, domain, blocked, updated_by, updated_at)
       values ('offerings.give', 'offerings', true, 'officer-1', '2026-12-22T09:00:00Z')`,
    );
    await expect(
      db.query(
        `insert into ussd_screen_blocks (screen_key, domain, blocked, updated_by, updated_at)
         values ('offerings.give', 'offerings', true, 'officer-1', '2026-12-22T09:01:00Z')`,
      ),
    ).rejects.toThrow(/ussd_screen_blocks_pkey/);
  });

  it('stores nullable unblock reasons and one audit row per screen in a batch', async () => {
    const batchId = '11111111-1111-4111-8111-111111111111';
    await db.query(
      `insert into ussd_feature_block_events
         (screen_key, domain, blocked, actor, reason, batch_id, at)
       values ('offerings.give', 'offerings', true, 'officer-1', 'Budget', $1, $2),
              ('activities.today', 'activities', true, 'officer-1', 'Budget', $1, $2)`,
      [batchId, '2026-12-22T09:00:00Z'],
    );
    await db.query(
      `insert into ussd_feature_block_events
         (screen_key, domain, blocked, actor, reason, batch_id, at)
       values ('offerings.give', 'offerings', false, 'officer-1', null, $1, $2)`,
      [batchId, '2026-12-22T09:05:00Z'],
    );
    const rows = await db.query<{
      screen_key: string;
      blocked: boolean;
      reason: string | null;
      batch_id: string;
    }>(
      `select screen_key, blocked, reason, batch_id
         from ussd_feature_block_events
        where batch_id = $1
        order by at`,
      [batchId],
    );
    expect(rows).toHaveLength(3);
    expect(rows[0]).toMatchObject({ blocked: true, reason: 'Budget' });
    expect(rows[2]).toMatchObject({ blocked: false, reason: null });
  });
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)('0049_ussd_feature_blocks on the pooled pg driver', () => {
  let pool: Db;
  let drop: () => Promise<void>;

  beforeAll(async () => {
    const scratch = await createScratchDatabase(testDatabaseUrl!);
    drop = scratch.drop;
    pool = createPgDb(scratch.connectionString);
    await migrate(pool);
  });

  afterAll(async () => {
    await pool?.close();
    await drop?.();
  });

  it('creates the same tables, indexes and rows', async () => {
    await assertMigrationShape(pool);
    await pool.query(
      `insert into ussd_screen_blocks (screen_key, domain, blocked, updated_by)
       values ('welfare.list', 'welfare', true, 'officer-2')`,
    );
    const rows = await pool.query<{ screen_key: string }>(
      'select screen_key from ussd_screen_blocks',
    );
    expect(rows.map((row) => row.screen_key)).toEqual(['welfare.list']);
  });
});
