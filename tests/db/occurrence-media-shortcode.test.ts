import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createPgliteDb } from '../../src/db/pglite.js';
import { createPgDb } from '../../src/db/pg.js';
import { migrate } from '../../src/db/migrate.js';
import type { Db } from '../../src/db/sql.js';
import { createDbAssetStore } from '../../src/storage/db.js';
import { OccurrenceMediaRepository } from '../../src/repos/occurrence-media.js';
import { mediaShortCode, mediaTokenPrefix } from '../../src/domain/occurrence-media.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { createScratchDatabase } from '../helpers/scratch-db.js';

/**
 * The shortened first-party link repository contract on both drivers:
 * mint-time 12-hex prefix uniqueness regenerates the token on create and
 * copy-to-future, short codes resolve through the prefix lookup and full-code
 * verification, and a duplicate prefix answers not-found.
 */

const DAY_MS = 24 * 60 * 60 * 1000;
const today = new Date().toISOString().slice(0, 10);
const future = new Date(Date.parse(`${today}T00:00:00.000Z`) + 7 * DAY_MS)
  .toISOString()
  .slice(0, 10);

async function runSuite(
  label: string,
  setup: () => Promise<{ db: Db; close: () => Promise<void> }>,
): Promise<void> {
  describe(`occurrence-media short code repository on ${label}`, () => {
    let db: Db;
    let closeHandle: () => Promise<void>;
    let eventId: string;
    let occurrenceId: string;
    let futureOccurrenceId: string;

    beforeAll(async () => {
      const handle = await setup();
      db = handle.db;
      closeHandle = handle.close;
      await migrate(db);
      const seeded = await seedEvent(db, {
        name: 'Short code repository probe',
        timezone: 'UTC',
        startDate: today,
        endDate: future,
        startTime: '09:00',
        endTime: '12:00',
        sessions: [{ date: today }, { date: future }],
      });
      eventId = seeded.eventId;
      occurrenceId = seeded.occurrenceIds[today]!;
      futureOccurrenceId = seeded.occurrenceIds[future]!;
    });

    afterAll(async () => {
      await db?.close();
      await closeHandle?.();
    });

    it('regenerates a token on create when its 12-hex prefix is already taken', async () => {
      const taken = 'a'.repeat(64);
      const colliding = `${'a'.repeat(12)}${'b'.repeat(52)}`;
      const fresh = 'c'.repeat(64);
      const first = new OccurrenceMediaRepository(db, createDbAssetStore(), undefined, {
        mediaShortBaseUrl: 'https://bit.ly',
        tokenFactory: () => taken,
      });
      const createdFirst = await first.create(
        eventId,
        occurrenceId,
        { kind: 'link', title: 'Taken prefix', linkUrl: 'https://example.org/one' },
        'seed',
      );
      expect(createdFirst.item.token).toBe(taken);

      let call = 0;
      const second = new OccurrenceMediaRepository(db, createDbAssetStore(), undefined, {
        mediaShortBaseUrl: 'https://bit.ly',
        tokenFactory: () => {
          call += 1;
          return call === 1 ? colliding : fresh;
        },
      });
      const createdSecond = await second.create(
        eventId,
        occurrenceId,
        { kind: 'link', title: 'Regenerated prefix', linkUrl: 'https://example.org/two' },
        'seed',
      );
      expect(call).toBe(2);
      expect(createdSecond.item.token).toBe(fresh);
      expect(createdSecond.item.shortToken).toBe(mediaShortCode(fresh));
      expect(createdSecond.item.shortToken).toMatch(/^[0-9a-hj-km-np-tv-z]{10}$/);
      expect(createdSecond.item.shortUrl).toBe(`https://bit.ly/${mediaShortCode(fresh)}`);
      const rows = await db.query<{ token: string }>(
        `select token from occurrence_media_items where occurrence_id = $1 order by created_at, id`,
        [occurrenceId],
      );
      const prefixes = rows.map((row) => mediaTokenPrefix(row.token));
      expect(new Set(prefixes).size).toBe(prefixes.length);
    });

    it('regenerates a token for a copy-to-future occurrence on prefix collision', async () => {
      const sourceToken = 'd'.repeat(64);
      const collidingCopy = `${'d'.repeat(12)}${'e'.repeat(52)}`;
      const freshCopy = 'f'.repeat(64);
      let call = 0;
      const repo = new OccurrenceMediaRepository(db, createDbAssetStore(), undefined, {
        mediaShortBaseUrl: 'https://bit.ly',
        tokenFactory: () => {
          call += 1;
          if (call === 1) return sourceToken;
          if (call === 2) return collidingCopy;
          return freshCopy;
        },
      });
      const created = await repo.create(
        eventId,
        occurrenceId,
        {
          kind: 'link',
          title: 'Copied source',
          linkUrl: 'https://example.org/copied',
          copyToFutureOccurrences: true,
        },
        'seed',
      );
      expect(created.item.token).toBe(sourceToken);
      expect(created.copiedToOccurrenceIds).toEqual([futureOccurrenceId]);
      const [copied] = await db.query<{ token: string; occurrence_id: string }>(
        `select token, occurrence_id from occurrence_media_items where copied_from_item_id = $1`,
        [created.item.id],
      );
      expect(copied?.occurrence_id).toBe(futureOccurrenceId);
      expect(copied?.token).toBe(freshCopy);
      expect(mediaTokenPrefix(copied!.token)).not.toBe(mediaTokenPrefix(sourceToken));
    });

    it('resolves the short code and legacy /m prefix through the live resolver, and refuses a duplicate prefix', async () => {
      const token = '1'.repeat(64);
      const repo = new OccurrenceMediaRepository(db, createDbAssetStore(), undefined, {
        mediaShortBaseUrl: 'https://bit.ly',
        tokenFactory: () => token,
      });
      const created = await repo.create(
        eventId,
        occurrenceId,
        { kind: 'link', title: 'Live link', linkUrl: 'https://example.org/live' },
        'seed',
      );
      await db.query(
        `update occurrence_media_items
            set status = 'published', posted_at = now(), posted_by = 'seed'
          where id = $1`,
        [created.item.id],
      );
      const code = mediaShortCode(token);
      expect(await repo.resolvePublicByCode(code)).toEqual({
        status: 'redirect',
        target: 'https://example.org/live',
      });
      // Input normalisation: uppercase and hyphens resolve the same item.
      expect(
        await repo.resolvePublicByCode(`${code.toUpperCase().slice(0, 5)}-${code.slice(5)}`),
      ).toEqual({ status: 'redirect', target: 'https://example.org/live' });
      expect(await repo.resolvePublic(token.slice(0, 16))).toEqual({
        status: 'redirect',
        target: 'https://example.org/live',
      });
      expect(await repo.resolvePublicByCode('0000000000')).toEqual({ status: 'not_found' });
      expect(await repo.resolvePublicByCode('uuuuuuuuuu')).toEqual({ status: 'not_found' });

      // A second row sharing the 12-hex prefix defeats the lookup's single-row guard.
      const duplicateToken = `${'1'.repeat(12)}${'2'.repeat(52)}`;
      const [duplicate] = await db.query<{ id: string }>(
        `insert into occurrence_media_items
           (occurrence_id, kind, title, status, token, posted_at, posted_by,
            created_by, created_at, updated_by, updated_at)
         values ($1, 'link', 'Duplicate prefix', 'published', $2, now(), 'seed',
                 'seed', now(), 'seed', now())
         returning id`,
        [occurrenceId, duplicateToken],
      );
      await db.query(
        `insert into occurrence_media_revisions
           (item_id, revision, kind, title, link_url, created_by, created_at)
         values ($1, 1, 'link', 'Duplicate prefix', 'https://example.org/dup', 'seed', now())`,
        [duplicate!.id],
      );
      expect(await repo.resolvePublicByCode(code)).toEqual({ status: 'not_found' });
    });

    it('records the public limiter window under m:<ip> and isolates per IP', async () => {
      const ip = '198.51.100.7';
      const repo = new OccurrenceMediaRepository(db, createDbAssetStore());
      for (let index = 0; index < 60; index += 1) {
        expect(await repo.consumePublicRateLimit(ip)).toBe(true);
      }
      expect(await repo.consumePublicRateLimit(ip)).toBe(false);
      expect(await repo.consumePublicRateLimit('198.51.100.8')).toBe(true);
      const [row] = await db.query<{ key: string; count: number }>(
        `select key, count from auth_rate_limits where key = $1`,
        [`m:${ip}`],
      );
      expect(row?.key).toBe(`m:${ip}`);
      expect(Number(row?.count)).toBe(61);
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

describe('consumePublicRateLimit fail-closed guard', () => {
  it('refuses when the fixed-window upsert returns no row', async () => {
    const db = {
      query: async () => [],
      exec: async () => {},
      transaction: async () => {
        throw new Error('not used');
      },
      close: async () => {},
    } as unknown as Db;
    const repo = new OccurrenceMediaRepository(db, createDbAssetStore());
    expect(await repo.consumePublicRateLimit('198.51.100.9')).toBe(false);
  });
});
