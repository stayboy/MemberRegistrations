import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { getTableConfig, type PgTable } from 'drizzle-orm/pg-core';
import { createPgliteDb } from '../../src/db/pglite.js';
import { migrate } from '../../src/db/migrate.js';
import { MIGRATIONS } from '../../src/db/migrations.js';
import {
  audiences,
  eventAudiences,
  eventOccurrences,
  eventOfferings,
  eventRecurrenceExceptions,
  eventRecurrenceVersions,
  events,
  eventSessionHeadcounts,
  eventSessionOfferingCountLines,
  eventSessionOfferingCounts,
  firstTimeVisitorIdentities,
  headcountBuckets,
  headcountLines,
  headcountModes,
  memberStatusEvents,
  memberVerificationCodes,
  memberConfirmations,
  memberContacts,
  members,
  ministries,
  ministryPositions,
  occurrenceAccessCodes,
  occurrenceAccessEvents,
  occurrenceMediaItems,
  occurrenceMediaRevisions,
  occurrenceOpenFacts,
  occurrenceSubActivities,
  occurrenceTriggerSources,
  presbyterTitles,
  registrationRequests,
  subscriptionClaims,
  subscriptionCoverage,
  subscriptionPayments,
  subscriptionProducts,
  subscriptions,
  ussdFeatureBlockEvents,
  ussdScreenBlocks,
  ussdSessions,
} from '../../src/db/schema.js';
import type { Db } from '../../src/db/sql.js';

interface ColumnShape {
  name: string;
  nullable: boolean;
}

interface IndexShape {
  name: string;
  unique: boolean;
  columns: string[];
}

interface ForeignKeyShape {
  column: string;
  foreignTable: string;
  foreignColumn: string;
}

function schemaColumns(table: PgTable): ColumnShape[] {
  return getTableConfig(table).columns.map((column) => ({
    name: column.name,
    nullable: !column.notNull,
  }));
}

async function dbColumns(db: Db, tableName: string): Promise<ColumnShape[]> {
  const rows = await db.query<{ column_name: string; is_nullable: string }>(
    `select column_name, is_nullable
       from information_schema.columns
      where table_schema = 'public' and table_name = $1
      order by ordinal_position`,
    [tableName],
  );
  return rows.map((row) => ({ name: row.column_name, nullable: row.is_nullable === 'YES' }));
}

function schemaIndexes(table: PgTable): IndexShape[] {
  return getTableConfig(table).indexes.map((index) => ({
    name: index.config.name ?? '',
    unique: index.config.unique,
    columns: index.config.columns.map((column) => (column as { name: string }).name),
  }));
}

async function dbIndexes(db: Db, tableName: string): Promise<IndexShape[]> {
  const rows = await db.query<{ name: string; is_unique: boolean; columns: string[] }>(
    `select i.relname as name, ix.indisunique as is_unique,
            array_agg(a.attname order by k.ord) as columns
       from pg_index ix
       join pg_class i on i.oid = ix.indexrelid
       join pg_class t on t.oid = ix.indrelid
       join pg_namespace n on n.oid = t.relnamespace
       join lateral unnest(ix.indkey) with ordinality as k(attnum, ord) on true
       join pg_attribute a on a.attrelid = t.oid and a.attnum = k.attnum
      where n.nspname = 'public' and t.relname = $1 and not ix.indisprimary
      group by i.relname, ix.indisunique
      order by i.relname`,
    [tableName],
  );
  return rows.map((row) => ({ name: row.name, unique: row.is_unique, columns: row.columns }));
}

function sortByName<T extends { name: string }>(rows: T[]): T[] {
  return [...rows].sort((a, b) => a.name.localeCompare(b.name));
}

function schemaForeignKeys(table: PgTable): ForeignKeyShape[] {
  return getTableConfig(table)
    .foreignKeys.flatMap((foreignKey) => {
      const reference = foreignKey.reference();
      const foreignTable = getTableConfig(reference.foreignTable).name;
      return reference.columns.map((column, index) => ({
        column: column.name,
        foreignTable,
        foreignColumn: reference.foreignColumns[index]!.name,
      }));
    })
    .sort((left, right) => left.column.localeCompare(right.column));
}

async function dbForeignKeys(db: Db, tableName: string): Promise<ForeignKeyShape[]> {
  const rows = await db.query<{
    column_name: string;
    foreign_table: string;
    foreign_column: string;
  }>(
    `select kcu.column_name, ccu.table_name as foreign_table, ccu.column_name as foreign_column
       from information_schema.table_constraints tc
       join information_schema.key_column_usage kcu
         on kcu.constraint_name = tc.constraint_name and kcu.table_schema = tc.table_schema
       join information_schema.constraint_column_usage ccu
         on ccu.constraint_name = tc.constraint_name and ccu.table_schema = tc.table_schema
      where tc.constraint_type = 'FOREIGN KEY'
        and tc.table_schema = 'public'
        and tc.table_name = $1
      order by kcu.column_name`,
    [tableName],
  );
  return rows.map((row) => ({
    column: row.column_name,
    foreignTable: row.foreign_table,
    foreignColumn: row.foreign_column,
  }));
}

function schemaCheckNames(table: PgTable): string[] {
  return getTableConfig(table)
    .checks.map((constraint) => constraint.name)
    .sort();
}

async function dbCheckNames(db: Db, tableName: string): Promise<string[]> {
  const rows = await db.query<{ conname: string }>(
    `select c.conname
       from pg_constraint c
       join pg_class t on t.oid = c.conrelid
       join pg_namespace n on n.oid = t.relnamespace
      where c.contype = 'c' and n.nspname = 'public' and t.relname = $1
      order by c.conname`,
    [tableName],
  );
  return rows.map((row) => row.conname);
}

function assertMatches(actual: ColumnShape[], expected: ColumnShape[], tableName: string): void {
  if (JSON.stringify(sortByName(actual)) !== JSON.stringify(sortByName(expected))) {
    throw new Error(
      `schema drift on ${tableName}: db=${JSON.stringify(sortByName(actual))} schema=${JSON.stringify(sortByName(expected))}`,
    );
  }
}

describe('ORM schema drift', () => {
  let db: Db;

  beforeAll(async () => {
    db = await createPgliteDb();
    await migrate(db);
  });

  afterAll(async () => {
    await db.close();
  });

  const tables: Array<[string, PgTable]> = [
    ['ministries', ministries],
    ['members', members],
    ['presbyter_titles', presbyterTitles],
    ['ministry_positions', ministryPositions],
    ['audiences', audiences],
    ['events', events],
    ['event_audiences', eventAudiences],
    ['event_recurrence_versions', eventRecurrenceVersions],
    ['event_recurrence_exceptions', eventRecurrenceExceptions],
    ['event_occurrences', eventOccurrences],
    ['occurrence_open_facts', occurrenceOpenFacts],
    ['occurrence_sub_activities', occurrenceSubActivities],
    ['occurrence_media_items', occurrenceMediaItems],
    ['occurrence_media_revisions', occurrenceMediaRevisions],
    ['occurrence_access_codes', occurrenceAccessCodes],
    ['occurrence_access_events', occurrenceAccessEvents],
    ['occurrence_trigger_sources', occurrenceTriggerSources],
    ['member_status_events', memberStatusEvents],
    ['first_time_visitor_identities', firstTimeVisitorIdentities],
    ['event_offerings', eventOfferings],
    ['subscriptions', subscriptions],
    ['subscription_products', subscriptionProducts],
    ['subscription_payments', subscriptionPayments],
    ['subscription_claims', subscriptionClaims],
    ['subscription_coverage', subscriptionCoverage],
    ['ussd_sessions', ussdSessions],
    ['ussd_screen_blocks', ussdScreenBlocks],
    ['ussd_feature_block_events', ussdFeatureBlockEvents],
    ['headcount_modes', headcountModes],
    ['headcount_buckets', headcountBuckets],
    ['event_session_headcounts', eventSessionHeadcounts],
    ['headcount_lines', headcountLines],
    ['event_session_offering_counts', eventSessionOfferingCounts],
    ['event_session_offering_count_lines', eventSessionOfferingCountLines],
    ['member_verification_codes', memberVerificationCodes],
    ['member_confirmations', memberConfirmations],
    ['member_contacts', memberContacts],
    ['registration_requests', registrationRequests],
  ];

  it('matches the committed SQL migrations', async () => {
    for (const [name, table] of tables) {
      assertMatches(await dbColumns(db, name), schemaColumns(table), name);
    }
  });

  it('matches the subscription_payments index names, uniqueness and columns', async () => {
    const actual = await dbIndexes(db, 'subscription_payments');
    const expected = schemaIndexes(subscriptionPayments);
    expect(sortByName(actual)).toEqual(sortByName(expected));
  });

  it('matches the headcount and provider-correlation indexes', async () => {
    expect(sortByName(await dbIndexes(db, 'event_session_headcounts'))).toEqual(
      sortByName(schemaIndexes(eventSessionHeadcounts)),
    );
    expect(sortByName(await dbIndexes(db, 'ussd_sessions'))).toEqual(
      sortByName(schemaIndexes(ussdSessions)),
    );
  });

  it('matches the event audience set and the required event number', async () => {
    expect(sortByName(await dbIndexes(db, 'events'))).toEqual(sortByName(schemaIndexes(events)));
    expect(await dbForeignKeys(db, 'event_audiences')).toEqual(schemaForeignKeys(eventAudiences));
    // The only index on the set is its composite primary key; the drift helper
    // excludes primary keys, so both sides are empty.
    expect(sortByName(await dbIndexes(db, 'event_audiences'))).toEqual(
      sortByName(schemaIndexes(eventAudiences)),
    );
  });

  it('matches the event offering attachment indexes', async () => {
    expect(sortByName(await dbIndexes(db, 'event_offerings'))).toEqual(
      sortByName(schemaIndexes(eventOfferings)),
    );
    expect(await dbForeignKeys(db, 'event_offerings')).toEqual(schemaForeignKeys(eventOfferings));
  });

  it('matches the offering-count indexes', async () => {
    expect(sortByName(await dbIndexes(db, 'event_session_offering_counts'))).toEqual(
      sortByName(schemaIndexes(eventSessionOfferingCounts)),
    );
    // The line table's only index is its composite primary key; the drift
    // helper excludes primary keys, so both sides are empty.
    expect(sortByName(await dbIndexes(db, 'event_session_offering_count_lines'))).toEqual(
      sortByName(schemaIndexes(eventSessionOfferingCountLines)),
    );
  });

  it('matches the offering-count foreign keys and checks', async () => {
    for (const [name, table] of [
      ['event_session_offering_counts', eventSessionOfferingCounts],
      ['event_session_offering_count_lines', eventSessionOfferingCountLines],
    ] as Array<[string, PgTable]>) {
      expect(await dbForeignKeys(db, name)).toEqual(schemaForeignKeys(table));
      expect(await dbCheckNames(db, name)).toEqual(schemaCheckNames(table));
    }
  });

  it('matches the events check names', async () => {
    // The events table's invariants live in CHECKs (period shape, day set, frequency coupling);
    // the column comparison above cannot see them, so a mirror that drifted here would pass.
    expect(await dbCheckNames(db, 'events')).toEqual(schemaCheckNames(events));
  });

  it('matches the officer-title foreign keys and checks', async () => {
    expect(await dbCheckNames(db, 'presbyter_titles')).toEqual(schemaCheckNames(presbyterTitles));
    expect(await dbForeignKeys(db, 'members')).toEqual(schemaForeignKeys(members));
    expect(await dbForeignKeys(db, 'member_ministries')).toContainEqual({
      column: 'position_code',
      foreignTable: 'ministry_positions',
      foreignColumn: 'code',
    });
  });

  it('matches the headcount lane tables and their constraints', async () => {
    expect(await dbForeignKeys(db, 'event_session_headcounts')).toEqual(
      schemaForeignKeys(eventSessionHeadcounts),
    );
    expect(await dbCheckNames(db, 'event_session_headcounts')).toEqual(
      schemaCheckNames(eventSessionHeadcounts),
    );
    expect(await dbForeignKeys(db, 'headcount_buckets')).toEqual(
      schemaForeignKeys(headcountBuckets),
    );
    expect(await dbCheckNames(db, 'headcount_lines')).toEqual(schemaCheckNames(headcountLines));

    // The line's bucket FK is the (mode_code, code) pair; the shared helper joins
    // by constraint name and would cross the two columns, so read the pairs
    // positionally from pg_constraint instead.
    const pairs = await db.query<{ column: string; foreignTable: string; foreignColumn: string }>(
      `select a.attname as "column", ft.relname as "foreignTable", fa.attname as "foreignColumn"
         from pg_constraint c
         join pg_class t on t.oid = c.conrelid
         join pg_class ft on ft.oid = c.confrelid
         join lateral unnest(c.conkey, c.confkey) with ordinality as k(attnum, fattnum, ord) on true
         join pg_attribute a on a.attrelid = t.oid and a.attnum = k.attnum
         join pg_attribute fa on fa.attrelid = ft.oid and fa.attnum = k.fattnum
        where c.contype = 'f' and t.relname = 'headcount_lines'
        order by k.ord`,
    );
    expect(
      pairs.map((pair) => ({ ...pair })).sort((a, b) => a.column.localeCompare(b.column)),
    ).toEqual([
      { column: 'bucket_code', foreignTable: 'headcount_buckets', foreignColumn: 'code' },
      { column: 'headcount_id', foreignTable: 'event_session_headcounts', foreignColumn: 'id' },
      { column: 'mode_code', foreignTable: 'headcount_buckets', foreignColumn: 'mode_code' },
    ]);
  });

  it('matches the member verification live index and constraints', async () => {
    expect(sortByName(await dbIndexes(db, 'member_verification_codes'))).toEqual(
      sortByName(schemaIndexes(memberVerificationCodes)),
    );
    expect(await dbForeignKeys(db, 'member_verification_codes')).toEqual(
      schemaForeignKeys(memberVerificationCodes),
    );
    expect(await dbCheckNames(db, 'member_verification_codes')).toEqual(
      schemaCheckNames(memberVerificationCodes),
    );
    expect(sortByName(await dbIndexes(db, 'member_confirmations'))).toEqual(
      sortByName(schemaIndexes(memberConfirmations)),
    );
    expect(await dbForeignKeys(db, 'member_confirmations')).toEqual(
      schemaForeignKeys(memberConfirmations),
    );
  });

  /**
   * AC-MR36: the Phase 3 migration is additive and reversible. The runner owns
   * SQL only (there is no down file), so the test applies the reverse DDL,
   * proves the rest of the register still answers, and reapplies the migration.
   */
  it('reverts 0025 additively and reapplies it', async () => {
    const migration = MIGRATIONS.find((entry) => entry.version === '0025_member_verification');
    expect(migration).toBeDefined();

    await db.exec(`
      drop table member_verification_codes;
      drop table member_confirmations;
      alter table member_contacts drop column verified_at;
      alter table registration_requests drop column phone_encrypted;
    `);

    expect(await dbColumns(db, 'member_verification_codes')).toEqual([]);
    expect(await dbColumns(db, 'member_confirmations')).toEqual([]);
    const revertedContacts = (await dbColumns(db, 'member_contacts')).map((column) => column.name);
    expect(revertedContacts).not.toContain('verified_at');
    const revertedRequests = (await dbColumns(db, 'registration_requests')).map(
      (column) => column.name,
    );
    expect(revertedRequests).not.toContain('phone_encrypted');
    // Nothing else was disturbed: existing rows and their history still read.
    const [alive] = await db.query<{ count: number | string }>('select count(*) from members');
    expect(Number(alive?.count ?? -1)).toBeGreaterThanOrEqual(0);
    await db.query('select verified_at from members limit 1');

    await db.exec(migration!.sql);

    expect(await dbColumns(db, 'member_verification_codes')).toEqual(
      schemaColumns(memberVerificationCodes),
    );
    expect(sortByName(await dbIndexes(db, 'member_verification_codes'))).toEqual(
      sortByName(schemaIndexes(memberVerificationCodes)),
    );
    expect(await dbColumns(db, 'member_confirmations')).toEqual(schemaColumns(memberConfirmations));
  });

  it('matches the occurrence-media migration tables and constraints', async () => {
    for (const [name, table] of [
      ['occurrence_open_facts', occurrenceOpenFacts],
      ['occurrence_sub_activities', occurrenceSubActivities],
      ['occurrence_media_items', occurrenceMediaItems],
      ['occurrence_media_revisions', occurrenceMediaRevisions],
      ['occurrence_access_codes', occurrenceAccessCodes],
      ['occurrence_access_events', occurrenceAccessEvents],
      ['occurrence_trigger_sources', occurrenceTriggerSources],
    ] as Array<[string, PgTable]>) {
      expect(await dbForeignKeys(db, name)).toEqual(schemaForeignKeys(table));
      expect(await dbCheckNames(db, name)).toEqual(schemaCheckNames(table));
    }
  });

  it('matches the verified anonymous access indexes', async () => {
    const codeIndexes = await dbIndexes(db, 'occurrence_access_codes');
    expect(codeIndexes).toContainEqual({
      name: 'occurrence_access_codes_code_hash_key',
      unique: true,
      columns: ['code_hash'],
    });
    expect(codeIndexes).toContainEqual({
      name: 'occurrence_access_codes_occurrence',
      unique: false,
      columns: ['occurrence_id', 'issued_at', 'id'],
    });
    expect(await dbIndexes(db, 'occurrence_access_events')).toContainEqual({
      name: 'occurrence_access_events_occurrence',
      unique: false,
      columns: ['occurrence_id', 'at', 'id'],
    });
  });

  it('fails on a deliberate column mismatch', async () => {
    const actual = await dbColumns(db, 'ministries');
    const expected = [...schemaColumns(ministries), { name: 'ghost_column', nullable: true }];
    expect(() => assertMatches(actual, expected, 'ministries')).toThrow(/drift/);
  });
});
