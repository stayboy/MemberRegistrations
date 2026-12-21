import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getTableConfig } from 'drizzle-orm/pg-core';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { migrate } from '../../src/db/migrate.js';
import { notificationMessages } from '../../src/db/schema.js';
import type { Db } from '../../src/db/sql.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * The round-1 dispatch migration (`0047_member_notifications_dispatch`) applies
 * on both drivers: the reminder ledger, the narrowed reminder channel check,
 * the live-row partial unique, the inbox reminder kind + partial unique, and
 * the small service-plan foundation the fifth SP-FR-4 admission point needs.
 */

let db: Db;

beforeAll(async () => {
  db = await createPgliteDb();
  await migrate(db);
});

afterAll(async () => {
  await db?.close();
});

async function tableNames(handle: Db): Promise<string[]> {
  const rows = await handle.query<{ table_name: string }>(
    "select table_name from information_schema.tables where table_schema = 'public'",
  );
  return rows.map((row) => row.table_name);
}

async function columns(
  handle: Db,
  table: string,
): Promise<Array<{ name: string; nullable: boolean }>> {
  const rows = await handle.query<{ column_name: string; is_nullable: string }>(
    `select column_name, is_nullable from information_schema.columns
      where table_schema = 'public' and table_name = $1 order by ordinal_position`,
    [table],
  );
  return rows.map((row) => ({ name: row.column_name, nullable: row.is_nullable === 'YES' }));
}

async function indexDef(handle: Db, name: string): Promise<string | undefined> {
  const [row] = await handle.query<{ indexdef: string }>(
    'select indexdef from pg_indexes where indexname = $1',
    [name],
  );
  return row?.indexdef;
}

async function seedPledge(
  handle: Db,
  suffix: string,
): Promise<{ pledgeId: string; memberId: string; eventId: string }> {
  const [audience] = await handle.query<{ id: string }>(
    "select id from audiences where system_key = 'everyone'",
  );
  const [member] = await handle.query<{ id: string }>(
    `insert into members (member_no, first_name, created_by, updated_by)
     values ($1, 'Ada', 'seed', 'seed') returning id`,
    [`M-0047-${suffix}`],
  );
  const [event] = await handle.query<{ id: string }>(
    `insert into events (event_no, name, status, audience_id)
     values ($1, 'Dispatch probe', 'active', $2) returning id`,
    [`EVT-0047-${suffix}`, audience!.id],
  );
  const [offering] = await handle.query<{ id: string }>(
    `insert into offerings (updated_by) values ('seed') returning id`,
  );
  await handle.query(
    `insert into offering_terms (offering_id, version, name, purpose, kind, currency, created_by)
     values ($1, 1, 'Building Fund', 'Building', 'building', 'GHS', 'seed')`,
    [offering!.id],
  );
  const [pledge] = await handle.query<{ id: string }>(
    `insert into pledges (
       member_id, offering_id, event_id, amount_minor, currency, expected_on,
       officer_member_id, status, terms_version, idempotency_key, created_by
     ) values ($1,$2,$3,5000,'GHS','2027-01-10',$1,'pending',1,$4,'seed')
     returning id`,
    [member!.id, offering!.id, event!.id, `probe-${suffix}`],
  );
  return { pledgeId: pledge!.id, memberId: member!.id, eventId: event!.id };
}

describe('0047_member_notifications_dispatch on PGlite', () => {
  it('creates the reminder ledger, service-plan foundation and seed', async () => {
    const present = await tableNames(db);
    for (const table of [
      'reminder_events',
      'service_plans',
      'service_plan_settings',
      'service_plan_events',
      'service_usage',
    ]) {
      expect(present).toContain(table);
    }
    const plans = await db.query<{ id: string }>('select id from service_plans order by id');
    expect(plans.map((row) => row.id)).toEqual(['free', 'growth', 'standard', 'starter']);
    const [settings] = await db.query<{ plan_id: string }>(
      "select plan_id from service_plan_settings where id = 'church'",
    );
    expect(settings?.plan_id).toBe('standard');
    const [event] = await db.query<{ count: string }>(
      "select count(*)::text as count from service_plan_events where note = 'seed'",
    );
    expect(event?.count).toBe('1');
  });

  it('adds reminders.reason/claimed_at and narrows the channel vocabulary without ussd', async () => {
    const reminderColumns = (await columns(db, 'reminders')).map((column) => column.name);
    expect(reminderColumns).toContain('reason');
    expect(reminderColumns).toContain('claimed_at');
    const def = await indexDef(db, 'reminders_live_key');
    expect(def).toMatch(/unique index/i);
    expect(def).toContain("status = ANY (ARRAY['pending'::text, 'failed'::text])");
  });

  it('allows re-adding a date after cancellation and rejects a live duplicate', async () => {
    const { pledgeId } = await seedPledge(db, 'live');
    await db.query(
      `insert into reminders (pledge_id, scheduled_for, channel, status, reason)
       values ($1, '2027-01-01', 'sms', 'cancelled', 'superseded')`,
      [pledgeId],
    );
    const first = await db.query<{ id: string }>(
      `insert into reminders (pledge_id, scheduled_for, channel, status)
       values ($1, '2027-01-01', 'sms', 'pending') returning id`,
      [pledgeId],
    );
    expect(first).toHaveLength(1);
    await expect(
      db.query(
        `insert into reminders (pledge_id, scheduled_for, channel, status)
         values ($1, '2027-01-01', 'sms', 'failed')`,
        [pledgeId],
      ),
    ).rejects.toThrow(/reminders_live_key/);
    await expect(
      db.query(
        `insert into reminders (pledge_id, scheduled_for, channel, status)
         values ($1, '2027-01-02', 'ussd', 'pending')`,
        [pledgeId],
      ),
    ).rejects.toThrow(/reminders_channel_check/);
  });

  it('gives notification_messages a reminder kind, reminder_id and partial unique', async () => {
    const messageColumns = (await columns(db, 'notification_messages')).map(
      (column) => column.name,
    );
    expect(messageColumns).toContain('reminder_id');
    const def = await indexDef(db, 'notification_messages_reminder_id');
    expect(def).toMatch(/unique index/i);
    expect(def).toContain('WHERE (reminder_id IS NOT NULL)');

    const { memberId, eventId } = await seedPledge(db, 'inbox');
    await db.query(
      `insert into notification_messages (member_id, kind, title, body_text)
       values ($1, 'system', 'One', 'Body')`,
      [memberId],
    );
    await db.query(
      `insert into notification_messages (member_id, kind, title, body_text)
       values ($1, 'system', 'Two', 'Body')`,
      [memberId],
    );
    await db.query(
      `insert into notification_messages (member_id, kind, event_id, title, body_text, reminder_id)
       values ($1, 'reminder', $2, 'Building Fund', 'Body', 'reminder:abc')`,
      [memberId, eventId],
    );
    await expect(
      db.query(
        `insert into notification_messages (member_id, kind, event_id, title, body_text, reminder_id)
         values ($1, 'reminder', $2, 'Building Fund', 'Body', 'reminder:abc')`,
        [memberId, eventId],
      ),
    ).rejects.toThrow(/notification_messages_reminder_id/);
    await expect(
      db.query(
        `insert into notification_messages (member_id, kind, title, body_text, reminder_id)
         values ($1, 'reminder', 'No event', 'Body', 'reminder:def')`,
        [memberId],
      ),
    ).rejects.toThrow(/notification_messages_reminder_shape_check/);
  });

  it('keeps the reminder ledger closed sets', async () => {
    const { pledgeId, memberId } = await seedPledge(db, 'ledger');
    await expect(
      db.query(
        `insert into reminder_events
           (reminder_id, reminder_kind, pledge_id, member_id, kind, scheduled_for, channel, actor, source)
         values ('reminder:x', 'pledge', $1, $2, 'bogus', '2027-01-01', 'sms', 'system', 'system')`,
        [pledgeId, memberId],
      ),
    ).rejects.toThrow(/reminder_events_kind_check/);
    await expect(
      db.query(
        `insert into reminder_events
           (reminder_id, reminder_kind, pledge_id, member_id, kind, scheduled_for, channel, actor, source)
         values ('reminder:x', 'pledge', $1, $2, 'created', '2027-01-01', 'ussd', 'system', 'system')`,
        [pledgeId, memberId],
      ),
    ).resolves.toBeDefined();
    await expect(
      db.query(
        `insert into reminder_events
           (reminder_id, reminder_kind, pledge_id, member_id, kind, scheduled_for, channel, actor, source)
         values ('reminder:x', 'pledge', $1, $2, 'created', '2027-01-01', 'fax', 'system', 'system')`,
        [pledgeId, memberId],
      ),
    ).rejects.toThrow(/reminder_events_channel_check/);
  });

  it('matches the Drizzle mirror for notification_messages', async () => {
    const config = getTableConfig(notificationMessages);
    expect(await columns(db, 'notification_messages')).toEqual(
      config.columns.map((column) => ({ name: column.name, nullable: !column.notNull })),
    );
    const checkNames = await db.query<{ conname: string }>(
      `select c.conname from pg_constraint c
         join pg_class t on t.oid = c.conrelid
        where c.contype = 'c' and t.relname = 'notification_messages' order by c.conname`,
    );
    expect(checkNames.map((row) => row.conname)).toEqual(
      config.checks.map((entry) => entry.name).sort(),
    );
    const indexNames = await db.query<{ name: string }>(
      `select i.relname as name from pg_index ix
         join pg_class i on i.oid = ix.indexrelid
         join pg_class t on t.oid = ix.indrelid
        where t.relname = 'notification_messages' and not ix.indisprimary order by i.relname`,
    );
    expect(indexNames.map((row) => row.name)).toEqual(
      config.indexes.map((entry) => entry.config.name ?? '').sort(),
    );
  });
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

describe.skipIf(!testDatabaseUrl)(
  '0047_member_notifications_dispatch on the pooled pg driver',
  () => {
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

    it('applies the same tables, partial unique indexes and seeds', async () => {
      const present = await tableNames(pool);
      for (const table of ['reminder_events', 'service_plans', 'service_usage']) {
        expect(present).toContain(table);
      }
      expect(await indexDef(pool, 'reminders_live_key')).toContain('pending');
      expect(await indexDef(pool, 'notification_messages_reminder_id')).toContain(
        'WHERE (reminder_id IS NOT NULL)',
      );
      const [settings] = await pool.query<{ plan_id: string }>(
        "select plan_id from service_plan_settings where id = 'church'",
      );
      expect(settings?.plan_id).toBe('standard');
    });
  },
);
