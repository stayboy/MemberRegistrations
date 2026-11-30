import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { migrate } from '../../src/db/migrate.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import type { Db } from '../../src/db/sql.js';
import { todayIn } from '../../src/domain/series.js';
import { ValidationError } from '../../src/errors/domain-errors.js';
import { EventRepository } from '../../src/repos/events.js';
import { createScratchPgDb } from '../helpers/scratch-db.js';

/**
 * The repair refuses a cycle month that resolves to no dates, the same refusal the
 * create already makes (member-registrations-event-periods.md, "A one-cycle period
 * event's dates are repaired on the event, and only that way"). A quarterly rule
 * resolves only in the quarter month it names (`src/domain/periods.ts`,
 * `resolveRule`, proved in `tests/domain/periods.test.ts`), and every other cycle
 * month resolves to nothing; without this refusal the write would delete the
 * event's future rows and store a cycle that resolves nothing.
 *
 * The seeded catalogue is monthly, so no reachable period resolves empty. This
 * file stubs the resolver's documented "no dates" answer for one calendar month
 * and keeps the real resolver for every other value, so the repository arm is
 * exercised end to end.
 */
const { emptyCycle } = vi.hoisted(() => ({ emptyCycle: '2031-05' }));

vi.mock('../../src/domain/periods.js', async (importOriginal) => {
  const actual = await importOriginal<typeof import('../../src/domain/periods.js')>();
  return {
    ...actual,
    resolve: (id: Parameters<typeof actual.resolve>[0], cycle: string) =>
      cycle === emptyCycle ? [] : actual.resolve(id, cycle),
  };
});

const testDatabaseUrl = process.env.TEST_DATABASE_URL;

function registerEmptyResolutionSuite(
  label: string,
  connect: () => Promise<Db>,
  skip = false,
): void {
  describe.skipIf(skip)(`one-cycle period empty resolution on ${label}`, () => {
    let db: Db;

    beforeAll(async () => {
      db = await connect();
      await migrate(db);
    });

    afterAll(async () => {
      await db.close();
    });

    /** A `YYYY-MM` this many calendar months from the event's UTC today. */
    function monthOffset(months: number): string {
      const [year, month] = todayIn('UTC').split('-').map(Number) as [number, number];
      const index = year * 12 + (month - 1) + months;
      return `${String(Math.floor(index / 12)).padStart(4, '0')}-${String((index % 12) + 1).padStart(2, '0')}`;
    }

    async function storedDates(eventId: string): Promise<string[]> {
      const rows = await db.query<{ date: unknown }>(
        'select date from event_occurrences where event_id = $1 order by date',
        [eventId],
      );
      return rows.map((row) =>
        row.date instanceof Date ? row.date.toISOString().slice(0, 10) : String(row.date),
      );
    }

    it('refuses a month that resolves to no dates and changes nothing', async () => {
      const events = new EventRepository(db);
      const cycle = monthOffset(2);
      const created = await events.createParent(
        {
          name: 'Empty Resolution Repair',
          timezone: 'UTC',
          venueType: 'auditorium',
          startTime: '09:00',
          tracksMembers: true,
          period: { id: 'communion-week', cycleMonth: cycle },
        },
        'seed',
      );
      const before = await storedDates(created.id);

      const error = await events
        .writeSchedule(created.id, { period: { cycleMonth: emptyCycle } }, 'seed')
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(ValidationError);
      expect((error as Error).message).toContain('period.cycleMonth');
      expect((error as Error).message).toContain(emptyCycle);

      const [row] = await db.query<{ period_cycle: string }>(
        'select period_cycle from events where id = $1',
        [created.id],
      );
      expect(row!.period_cycle).toBe(cycle);
      expect(await storedDates(created.id)).toEqual(before);
    });
  });
}

registerEmptyResolutionSuite('PGlite', () => createPgliteDb());
registerEmptyResolutionSuite(
  'pooled pg',
  () => createScratchPgDb(testDatabaseUrl!),
  !testDatabaseUrl,
);
