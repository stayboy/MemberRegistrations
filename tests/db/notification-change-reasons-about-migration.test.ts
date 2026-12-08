import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { MIGRATIONS } from '../../src/db/migrations.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import { NOTIFICATION_CHANGE_REASON_ABOUTS } from '../../src/schemas/notifications.js';
import type { Db } from '../../src/db/sql.js';

/**
 * `0039_notification_change_reasons_about` (FR-83, N-14): what a reason's
 * sentence is about, a not-null column defaulting to `date`, and a named check
 * over the six officer-asserted subjects. Every reason written since `0035`
 * reads `date` through the default, so there is no data pass. The check's value
 * set and the derived Zod set must agree; care is not the control.
 */
const VERSION = '0039_notification_change_reasons_about';

function migrationSql(version: string): string {
  const migration = MIGRATIONS.find((entry) => entry.version === version);
  if (!migration) throw new Error(`No migration ${version}`);
  return migration.sql;
}

let db: Db;
let preColumnReasonId: string;

beforeAll(async () => {
  db = await createPgliteDb();
  for (const migration of MIGRATIONS) {
    if (migration.version === VERSION) break;
    await db.exec(migration.sql);
  }

  // A reason written by a deployed environment before this column existed.
  const [row] = await db.query<{ id: string }>(
    `insert into notification_change_reasons (label, content, created_by, updated_by)
     values ($1, $2::jsonb, 'seed', 'seed')
     returning id`,
    ['A reason from before the column', JSON.stringify({ body: '{{reason}}' })],
  );
  preColumnReasonId = row!.id;

  await db.exec(migrationSql(VERSION));
});

afterAll(async () => {
  await db?.close();
});

describe('0039_notification_change_reasons_about on PGlite', () => {
  it('adds a not-null about column defaulting to date', async () => {
    const [column] = await db.query<{ is_nullable: string; column_default: string | null }>(
      `select is_nullable, column_default from information_schema.columns
        where table_schema = 'public' and table_name = 'notification_change_reasons'
          and column_name = 'about'`,
    );
    expect(column?.is_nullable).toBe('NO');
    expect(column?.column_default).toContain("'date'");
  });

  it('reads date on a row written before the column', async () => {
    const [row] = await db.query<{ about: string }>(
      'select about from notification_change_reasons where id = $1',
      [preColumnReasonId],
    );
    expect(row?.about).toBe('date');
  });

  it('refuses an out-of-set about', async () => {
    await expect(
      db.query(
        `insert into notification_change_reasons (label, content, about, created_by, updated_by)
         values ($1, $2::jsonb, $3, 'seed', 'seed')`,
        ['A moved subject', JSON.stringify({ body: '{{reason}}' }), 'moved'],
      ),
    ).rejects.toThrow(/notification_change_reasons_about_check/);
  });

  it('declares the named check over the six subjects', async () => {
    const [constraint] = await db.query<{ definition: string }>(
      `select pg_get_constraintdef(c.oid) as definition
         from pg_constraint c
         join pg_class t on t.oid = c.conrelid
        where c.contype = 'c' and t.relname = 'notification_change_reasons'
          and c.conname = 'notification_change_reasons_about_check'`,
    );
    expect(constraint).toBeDefined();
    const values = [...constraint!.definition.matchAll(/'([^']+)'/g)].map((match) => match[1]!);
    expect(values.sort()).toEqual([...NOTIFICATION_CHANGE_REASON_ABOUTS].sort());
  });
});

describe('the about check and the derived set', () => {
  it('agree on the six values, order-independently', () => {
    const sql = migrationSql(VERSION);
    const match = /check \(about in \(([^)]+)\)\)/i.exec(sql);
    expect(match).not.toBeNull();
    const values = [...match![1]!.matchAll(/'([^']+)'/g)].map((entry) => entry[1]!);
    expect(values.sort()).toEqual([...NOTIFICATION_CHANGE_REASON_ABOUTS].sort());
  });
});
