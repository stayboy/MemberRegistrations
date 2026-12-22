import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * 0048_member_calendar applies on both drivers: non-attended event fields,
 * member-scoped occurrences, member_event_reminders, bounded quiet hours and the
 * life-event opt-out, and the ledger extensions.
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

let db: Db;

beforeAll(async () => {
  db = await createPgliteDb();
  await migrate(db);
});

afterAll(async () => {
  await db?.close();
});

describe('0048_member_calendar on PGlite', () => {
  it('adds event type, occurrence source and stored dates', async () => {
    const cols = await columnNames(db, 'events');
    for (const col of [
      'event_type',
      'occurrence_source',
      'member_date_field',
      'start_date',
      'end_date',
    ]) {
      expect(cols).toContain(col);
    }
    expect(await indexDef(db, 'events_live_member_date_field')).toContain('UNIQUE INDEX');
  });

  it('replaces the shared occurrence unique with two partial uniques, venue and member_id', async () => {
    const cols = await columnNames(db, 'event_occurrences');
    expect(cols).toContain('member_id');
    expect(cols).toContain('venue');
    expect(cols).toContain('subject');
    expect(await indexDef(db, 'event_occurrences_event_date')).toBeUndefined();
    expect(await indexDef(db, 'event_occurrences_event_date_venue_shared')).toContain(
      '(event_id, date, venue) WHERE (member_id IS NULL)',
    );
    expect(await indexDef(db, 'event_occurrences_event_date_member')).toContain(
      'WHERE (member_id IS NOT NULL)',
    );
    expect(await columnNames(db, 'members')).toContain('wedding_on');
    expect(await columnNames(db, 'occurrence_subjects')).toEqual(
      expect.arrayContaining(['occurrence_id', 'member_id', 'life_event_date']),
    );
    expect(await columnNames(db, 'member_profile_history')).toEqual(
      expect.arrayContaining(['member_id', 'kind', 'life_event_date', 'ceremony_date', 'venue']),
    );
  });

  it('creates member_event_reminders with a live-row partial unique', async () => {
    expect(await columnNames(db, 'member_event_reminders')).toEqual(
      expect.arrayContaining([
        'member_id',
        'event_id',
        'scheduled_for',
        'channel',
        'template_id',
        'status',
        'sent_at',
      ]),
    );
    expect(await indexDef(db, 'member_event_reminders_live_key')).toContain(
      "status = ANY (ARRAY['pending'::text, 'failed'::text])",
    );
  });

  it('adds bounded quiet hours and life_event_opt_out with checks', async () => {
    const cols = await columnNames(db, 'member_notification_settings');
    for (const col of ['quiet_from', 'quiet_hours', 'life_event_opt_out']) {
      expect(cols).toContain(col);
    }
    const [audience] = await db.query<{ id: string }>(
      "select id from audiences where system_key = 'everyone'",
    );
    const [member] = await db.query<{ id: string }>(
      `insert into members (member_no, first_name, created_by, updated_by)
       values ('M-0048-Q', 'Ada', 'seed', 'seed') returning id`,
    );
    await expect(
      db.query(
        `insert into member_notification_settings
           (member_id, quiet_from, quiet_hours, updated_by, updated_source)
         values ($1, '22:00', 5, 'seed', 'admin')`,
        [member!.id],
      ),
    ).rejects.toThrow(/member_notification_settings_quiet_hours_check/);
    await expect(
      db.query(
        `insert into member_notification_settings
           (member_id, quiet_from, quiet_hours, updated_by, updated_source)
         values ($1, null, 2, 'seed', 'admin')`,
        [member!.id],
      ),
    ).rejects.toThrow(/member_notification_settings_quiet_pair_check/);
    await db.query(
      `insert into member_notification_settings
         (member_id, quiet_from, quiet_hours, updated_by, updated_source)
       values ($1, '22:00', 4, 'seed', 'admin')`,
      [member!.id],
    );
    void audience;
  });

  it('extends the reminder ledger with the authorisation pair columns', async () => {
    const cols = await columnNames(db, 'reminder_events');
    expect(cols).toEqual(expect.arrayContaining(['authorised_via', 'reference']));
  });

  it('allows two member-date occurrences on one date and keeps shared dates unique', async () => {
    const [audience] = await db.query<{ id: string }>(
      "select id from audiences where system_key = 'everyone'",
    );
    const [event] = await db.query<{ id: string }>(
      `insert into events
         (event_no, name, status, audience_id, event_type, occurrence_source,
          member_date_field, start_date)
       values ('EVT-0048-1', 'Birthdays', 'active', $1, 'non_attended', 'member_date',
               'dob', '2027-01-01')
       returning id`,
      [audience!.id],
    );
    const [m1] = await db.query<{ id: string }>(
      `insert into members (member_no, first_name, created_by, updated_by)
       values ('M-0048-A', 'A', 'seed', 'seed') returning id`,
    );
    const [m2] = await db.query<{ id: string }>(
      `insert into members (member_no, first_name, created_by, updated_by)
       values ('M-0048-B', 'B', 'seed', 'seed') returning id`,
    );
    await db.query(
      `insert into event_occurrences (event_id, date, status, member_id)
       values ($1, '2027-02-28', 'scheduled', $2), ($1, '2027-02-28', 'scheduled', $3)`,
      [event!.id, m1!.id, m2!.id],
    );
    await expect(
      db.query(
        `insert into event_occurrences (event_id, date, status, member_id)
         values ($1, '2027-02-28', 'scheduled', $2)`,
        [event!.id, m1!.id],
      ),
    ).rejects.toThrow(/event_occurrences_event_date_member/);
  });
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)('0048_member_calendar on the pooled pg driver', () => {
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

  it('applies the same columns and partial uniques', async () => {
    expect(await columnNames(pool, 'member_event_reminders')).toContain('template_id');
    expect(await indexDef(pool, 'event_occurrences_event_date_venue_shared')).toContain(
      'WHERE (member_id IS NULL)',
    );
    expect(await indexDef(pool, 'events_live_member_date_field')).toContain('UNIQUE INDEX');
  });
});
