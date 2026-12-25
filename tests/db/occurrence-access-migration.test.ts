import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { randomUUID } from 'node:crypto';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * `0051_verified_anonymous_access` on both drivers: the access-code table
 * (hash only, no PII columns), the per-item allow flag columns and shape check,
 * and the append-only access audit table with its action check.
 */

async function columns(db: Db, table: string): Promise<string[]> {
  const rows = await db.query<{ column_name: string }>(
    `select column_name from information_schema.columns
      where table_schema = 'public' and table_name = $1
      order by ordinal_position`,
    [table],
  );
  return rows.map((row) => row.column_name);
}

async function seedParents(db: Db): Promise<{ eventId: string; occurrenceId: string }> {
  const [audience] = await db.query<{ id: string }>(
    "select id from audiences where system_key = 'everyone'",
  );
  const [event] = await db.query<{ id: string }>(
    `insert into events (event_no, name, status, audience_id)
     values ($2, 'Verified anonymous probe', 'active', $1) returning id`,
    [audience!.id, `EVT-0051-${randomUUID().slice(0, 8)}`],
  );
  const [occurrence] = await db.query<{ id: string }>(
    `insert into event_occurrences (event_id, date, status)
     values ($1, '2027-01-10', 'scheduled') returning id`,
    [event!.id],
  );
  return { eventId: event!.id, occurrenceId: occurrence!.id };
}

async function insertMedia(db: Db, occurrenceId: string, token: string): Promise<{ id: string }> {
  const [item] = await db.query<{ id: string }>(
    `insert into occurrence_media_items
       (occurrence_id, kind, title, token, created_by, updated_by)
     values ($1, 'link', 'Allow flag probe', $2, 'seed', 'seed')
     returning id`,
    [occurrenceId, token],
  );
  return item!;
}

const hashA = 'a'.repeat(64);
const hashB = 'b'.repeat(64);
function freshHash(): string {
  return randomUUID().replaceAll('-', '') + randomUUID().replaceAll('-', '');
}

async function runSuite(
  label: string,
  setup: () => Promise<{ db: Db; close: () => Promise<void> }>,
): Promise<void> {
  describe(`0051_verified_anonymous_access on ${label}`, () => {
    let db: Db;
    let closeHandle: () => Promise<void>;

    beforeAll(async () => {
      const handle = await setup();
      db = handle.db;
      closeHandle = handle.close;
      await migrate(db);
    });

    afterAll(async () => {
      await db?.close();
      await closeHandle?.();
    });

    it('creates the access tables and flag columns without member or phone PII columns', async () => {
      const codeColumns = await columns(db, 'occurrence_access_codes');
      for (const column of [
        'id',
        'occurrence_id',
        'code_hash',
        'issued_by',
        'issued_at',
        'expires_at',
        'voided_at',
        'voided_by',
        'void_reason',
        'redemption_count',
        'last_redeemed_at',
      ]) {
        expect(codeColumns).toContain(column);
      }
      expect(codeColumns.some((column) => /phone|member|contact/i.test(column))).toBe(false);

      const eventColumns = await columns(db, 'occurrence_access_events');
      for (const column of [
        'id',
        'occurrence_id',
        'media_item_id',
        'access_code_id',
        'action',
        'actor',
        'at',
        'reason',
      ]) {
        expect(eventColumns).toContain(column);
      }
      expect(eventColumns.some((column) => /phone|member|contact/i.test(column))).toBe(false);

      const mediaColumns = await columns(db, 'occurrence_media_items');
      expect(mediaColumns).toContain('allow_verified_anonymous');
      expect(mediaColumns).toContain('allow_verified_anonymous_by');
      expect(mediaColumns).toContain('allow_verified_anonymous_at');
      const revisionColumns = await columns(db, 'occurrence_media_revisions');
      expect(revisionColumns.some((column) => column.startsWith('allow_verified'))).toBe(false);
    });

    it('defaults existing and new media items off with no actor or time', async () => {
      const { occurrenceId } = await seedParents(db);
      const item = await insertMedia(db, occurrenceId, '1'.repeat(64));
      const [row] = await db.query<{
        allow_verified_anonymous: boolean;
        allow_verified_anonymous_by: string | null;
        allow_verified_anonymous_at: string | null;
      }>(
        `select allow_verified_anonymous, allow_verified_anonymous_by, allow_verified_anonymous_at
           from occurrence_media_items where id = $1`,
        [item.id],
      );
      expect(row).toEqual({
        allow_verified_anonymous: false,
        allow_verified_anonymous_by: null,
        allow_verified_anonymous_at: null,
      });

      // A flag change sets actor and time together; a bare flag true is refused.
      await expect(
        db.query(
          `update occurrence_media_items set allow_verified_anonymous = true where id = $1`,
          [item.id],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(
          `update occurrence_media_items
              set allow_verified_anonymous_by = 'officer' where id = $1`,
          [item.id],
        ),
      ).rejects.toThrow();
      await db.query(
        `update occurrence_media_items
            set allow_verified_anonymous = true,
                allow_verified_anonymous_by = 'officer',
                allow_verified_anonymous_at = now()
          where id = $1`,
        [item.id],
      );
      await db.query(
        `update occurrence_media_items
            set allow_verified_anonymous = false,
                allow_verified_anonymous_by = 'officer',
                allow_verified_anonymous_at = now()
          where id = $1`,
        [item.id],
      );
    });

    it('enforces the access-code hash, expiry, redemption and void constraints', async () => {
      const { eventId, occurrenceId } = await seedParents(db);
      const [code] = await db.query<{ id: string }>(
        `insert into occurrence_access_codes
           (occurrence_id, code_hash, issued_by, expires_at)
         values ($1, $2, 'officer', now() + interval '1 hour')
         returning id`,
        [occurrenceId, hashA],
      );
      expect(code!.id).toBeTruthy();

      await expect(
        db.query(
          `insert into occurrence_access_codes
             (occurrence_id, code_hash, issued_by, expires_at)
           values ($1, $2, 'officer', now() + interval '1 hour')`,
          [occurrenceId, hashA],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(
          `insert into occurrence_access_codes
             (occurrence_id, code_hash, issued_by, expires_at)
           values ($1, $2, 'officer', now() + interval '1 hour')`,
          [occurrenceId, 'A'.repeat(64)],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(
          `insert into occurrence_access_codes
             (occurrence_id, code_hash, issued_by, expires_at)
           values ($1, $2, 'officer', now() - interval '1 minute')`,
          [occurrenceId, hashB],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(
          `insert into occurrence_access_codes
             (occurrence_id, code_hash, issued_by, issued_at, expires_at)
           values ($1, $2, 'officer', now(), now())`,
          [occurrenceId, hashB],
        ),
      ).rejects.toThrow();

      await expect(
        db.query(`update occurrence_access_codes set voided_at = now() where id = $1`, [code!.id]),
      ).rejects.toThrow();
      await expect(
        db.query(`update occurrence_access_codes set voided_by = 'officer' where id = $1`, [
          code!.id,
        ]),
      ).rejects.toThrow();
      await expect(
        db.query(`update occurrence_access_codes set void_reason = 'leaked' where id = $1`, [
          code!.id,
        ]),
      ).rejects.toThrow();
      await expect(
        db.query(`update occurrence_access_codes set redemption_count = -1 where id = $1`, [
          code!.id,
        ]),
      ).rejects.toThrow();

      await db.query(
        `update occurrence_access_codes
            set voided_at = now(), voided_by = 'officer', void_reason = 'superseded'
          where id = $1`,
        [code!.id],
      );
      await db.query(
        `update occurrence_access_codes
            set voided_at = null, voided_by = null, void_reason = null
          where id = $1`,
        [code!.id],
      );
      await db.query(
        `update occurrence_access_codes set voided_at = now(), voided_by = 'officer'
          where id = $1`,
        [code!.id],
      );

      // The occurrence FK keeps access-code history: an occurrence with a code
      // cannot be hard-deleted.
      await expect(
        db.query(`delete from event_occurrences where id = $1`, [occurrenceId]),
      ).rejects.toThrow();
      void eventId;
    });

    it('enforces the access-event action vocabulary and append-only foreign keys', async () => {
      const { occurrenceId } = await seedParents(db);
      const item = await insertMedia(db, occurrenceId, '2'.repeat(64));
      const [code] = await db.query<{ id: string }>(
        `insert into occurrence_access_codes
           (occurrence_id, code_hash, issued_by, expires_at)
         values ($1, $2, 'officer', now() + interval '1 hour')
         returning id`,
        [occurrenceId, freshHash()],
      );
      const [event] = await db.query<{ id: string }>(
        `insert into occurrence_access_events
           (occurrence_id, media_item_id, action, actor, reason)
         values ($1, $2, 'media_flag_set', 'officer', null) returning id`,
        [occurrenceId, item.id],
      );
      expect(event!.id).toBeTruthy();
      await db.query(
        `insert into occurrence_access_events
           (occurrence_id, access_code_id, action, actor, reason)
         values ($1, $2, 'code_voided', 'officer', 'leaked')`,
        [occurrenceId, code!.id],
      );
      await expect(
        db.query(
          `insert into occurrence_access_events
             (occurrence_id, action, actor) values ($1, 'bogus', 'officer')`,
          [occurrenceId],
        ),
      ).rejects.toThrow();
      await expect(
        db.query(`delete from occurrence_access_codes where id = $1`, [code!.id]),
      ).rejects.toThrow();
      await expect(
        db.query(`delete from occurrence_media_items where id = $1`, [item.id]),
      ).rejects.toThrow();
    });
  });
}

void runSuite('PGlite', async () => {
  const db = await createPgliteDb();
  return { db, close: async () => {} };
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

if (testDatabaseUrl) {
  void runSuite('pooled pg', async () => {
    const scratch = await createScratchDatabase(testDatabaseUrl);
    const db = createPgDb(scratch.connectionString);
    return { db, close: scratch.drop };
  });
}
