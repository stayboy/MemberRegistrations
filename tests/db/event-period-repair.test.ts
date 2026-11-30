import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from '../../src/db/migrate.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import type { Db } from '../../src/db/sql.js';
import { resolve as resolvePeriod } from '../../src/domain/periods.js';
import { todayIn } from '../../src/domain/series.js';
import { RecurrenceLockedError } from '../../src/errors/domain-errors.js';
import { EventRepository } from '../../src/repos/events.js';
import type { EventPeriodId } from '../../src/schemas/events.js';
import { createScratchPgDb } from '../helpers/scratch-db.js';

/**
 * The one-cycle re-resolve arm (member-registrations-event-periods.md, "A
 * one-cycle period event's dates are repaired on the event, and only that way";
 * owner, 2026-11-29): under the same open guard, the write replaces the event's
 * future `scheduled` occurrences with the dates the period resolves for the
 * chosen month and rewrites `period_cycle`. The identity - `period_id`,
 * `period_name`, `period_definition` - and the event's own fields stay, and past
 * and `cancelled` rows are never touched. `held` is a **derived** read value and
 * never a stored status (`member-registrations-api.md`, "scheduled and cancelled
 * are the storable values"), so the write's scope is those two.
 *
 * It runs on both drivers: PGlite always, the pooled `pg` server only when
 * `TEST_DATABASE_URL` names a scratch server that allows creating databases.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

function registerPeriodRepairSuite(label: string, connect: () => Promise<Db>, skip = false): void {
  describe.skipIf(skip)(`one-cycle period repair on ${label}`, () => {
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

    async function oneCycle(
      cycleMonth: string,
      name: string,
      periodId: EventPeriodId = 'communion-week',
    ) {
      return new EventRepository(db).createParent(
        {
          name,
          timezone: 'UTC',
          venueType: 'auditorium',
          startTime: '09:00',
          tracksMembers: true,
          period: { id: periodId, cycleMonth },
        },
        'seed',
      );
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

    it('replaces the future scheduled rows and rewrites only the cycle', async () => {
      const events = new EventRepository(db);
      const cycleA = monthOffset(2);
      const cycleB = monthOffset(3);
      const created = await oneCycle(cycleA, 'Repair Repo One');

      const [before] = await db.query<{
        period_id: string;
        period_name: string;
        period_definition: string | null;
        period_frequency: string | null;
        period_days: string[] | null;
      }>(
        `select period_id, period_name, period_definition, period_frequency, period_days
           from events where id = $1`,
        [created.id],
      );

      const result = await events.writeSchedule(
        created.id,
        { period: { cycleMonth: cycleB } },
        'seed',
      );

      const expected = resolvePeriod('communion-week', cycleB);
      expect(result.recurrence).toBeNull();
      expect(result.period).toEqual({
        id: 'communion-week',
        name: 'Communion Week',
        cycle: cycleB,
      });
      expect(result.generated).toBe(true);
      expect(result.occurrences.map((row) => row.date)).toEqual(expected);
      expect(await storedDates(created.id)).toEqual(expected);

      const [after] = await db.query<{
        period_id: string;
        period_cycle: string;
        period_name: string;
        period_definition: string | null;
        period_frequency: string | null;
        period_days: string[] | null;
      }>(
        `select period_id, period_cycle, period_name, period_definition,
                period_frequency, period_days
           from events where id = $1`,
        [created.id],
      );
      // The identity did not move: only `period_cycle` did.
      expect(after).toEqual({
        period_id: before!.period_id,
        period_cycle: cycleB,
        period_name: before!.period_name,
        period_definition: before!.period_definition,
        period_frequency: before!.period_frequency,
        period_days: before!.period_days,
      });
    });

    it('deletes only future scheduled rows, and a cancelled row survives', async () => {
      const events = new EventRepository(db);
      const cycleA = monthOffset(2);
      const cycleB = monthOffset(3);
      const created = await oneCycle(cycleA, 'Repair Repo History');
      const [first] = resolvePeriod('communion-week', cycleA);

      // `held` is derived from attendance, never stored (`member-registrations-api.md`,
      // "scheduled and cancelled are the storable values"), so the write's real scope
      // is the two stored statuses: only future `scheduled` rows are deleted, and a
      // `cancelled` row - the officer's decision - outlives the rule that produced it.
      await db.query(
        `update event_occurrences set status = 'cancelled', note = 'The hall is taken'
          where event_id = $1 and date = $2::date`,
        [created.id, first],
      );

      await events.writeSchedule(created.id, { period: { cycleMonth: cycleB } }, 'seed');

      const rows = await db.query<{ date: unknown; status: string; note: string | null }>(
        'select date, status, note from event_occurrences where event_id = $1 order by date',
        [created.id],
      );
      const iso = (value: unknown): string =>
        value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
      expect(rows.find((row) => iso(row.date) === first)).toMatchObject({
        status: 'cancelled',
        note: 'The hall is taken',
      });
      // The new month's rows were written beside it; the old month's scheduled rows
      // are gone, and only the cancelled date remains from that week.
      const expected = resolvePeriod('communion-week', cycleB);
      expect(rows.filter((row) => row.status === 'scheduled').map((row) => iso(row.date))).toEqual(
        expected,
      );
      for (const old of resolvePeriod('communion-week', cycleA)) {
        if (old === first) continue;
        expect(rows.some((row) => iso(row.date) === old)).toBe(false);
      }
    });

    it('reads the range and shape of the cycle it claims, not an orphan cancelled row', async () => {
      const events = new EventRepository(db);
      const cycleA = monthOffset(2);
      const cycleB = monthOffset(3);
      const created = await oneCycle(cycleA, 'Repair Repo Orphan');
      const [orphan] = resolvePeriod('communion-week', cycleA);

      // A `cancelled` row that outlives the cycle it was repaired away from.
      await db.query(
        `update event_occurrences set status = 'cancelled', note = 'The hall is taken'
          where event_id = $1 and date = $2::date`,
        [created.id, orphan],
      );
      await events.writeSchedule(created.id, { period: { cycleMonth: cycleB } }, 'seed');

      const dates = resolvePeriod('communion-week', cycleB);
      const detail = await events.getParentDetail(created.id, dates[0]!, dates[dates.length - 1]!);

      // The range is the cycle it claims, so one row from the old month cannot
      // widen it across two months, and the shape stays the new month's `week`
      // rather than flipping to `date` (owner, 2026-11-30).
      expect(detail!.startDate).toBe(dates[0]);
      expect(detail!.endDate).toBe(dates[dates.length - 1]);
      expect(detail!.period).toMatchObject({ cycle: cycleB, dates: 'week' });
      // The officer's decision is still stored; it just no longer measures the event.
      const [kept] = await db.query<{ count: string }>(
        `select count(*) as count from event_occurrences
          where event_id = $1 and date = $2::date and status = 'cancelled'`,
        [created.id, orphan],
      );
      expect(Number(kept!.count)).toBe(1);
    });

    it('keeps a single-date period reading `date` after a repair', async () => {
      const events = new EventRepository(db);
      const cycleA = monthOffset(2);
      const cycleB = monthOffset(3);
      const created = await oneCycle(cycleA, 'Repair Repo Home Cells', 'home-cells');

      const result = await events.writeSchedule(
        created.id,
        { period: { cycleMonth: cycleB } },
        'seed',
      );

      // Home Cells resolves one date per cycle, so the repaired event holds one
      // row: the detail reads `date` and its second occurrence is null, not the
      // orphaned row of the cycle it moved away from.
      const dates = resolvePeriod('home-cells', cycleB);
      expect(dates).toHaveLength(1);
      expect(result.occurrences.map((row) => row.date)).toEqual(dates);

      const detail = await events.getParentDetail(created.id, dates[0]!, dates[0]!);
      expect(detail!.startDate).toBe(dates[0]);
      expect(detail!.endDate).toBe(dates[0]);
      expect(detail!.period).toMatchObject({ cycle: cycleB, dates: 'date' });
      expect(await storedDates(created.id)).toEqual(dates);
    });

    it('keeps a cancelled date cancelled when the new month resolves it again', async () => {
      const events = new EventRepository(db);
      const cycleA = monthOffset(2);
      const cycleB = monthOffset(3);
      const created = await oneCycle(cycleA, 'Repair Repo Collision');
      const datesA = resolvePeriod('communion-week', cycleA);
      const [collision] = datesA;

      await db.query(
        `update event_occurrences set status = 'cancelled', note = 'The hall is taken'
          where event_id = $1 and date = $2::date`,
        [created.id, collision],
      );
      // Away and back: the second write resolves the cancelled date again, and
      // `on conflict do nothing` keeps the officer's cancellation rather than
      // rescheduling the date.
      await events.writeSchedule(created.id, { period: { cycleMonth: cycleB } }, 'seed');
      await events.writeSchedule(created.id, { period: { cycleMonth: cycleA } }, 'seed');

      const rows = await db.query<{ date: unknown; status: string; note: string | null }>(
        'select date, status, note from event_occurrences where event_id = $1 order by date',
        [created.id],
      );
      const iso = (value: unknown): string =>
        value instanceof Date ? value.toISOString().slice(0, 10) : String(value);
      expect(rows.find((row) => iso(row.date) === collision)).toMatchObject({
        status: 'cancelled',
        note: 'The hall is taken',
      });
      expect(rows.filter((row) => row.status === 'scheduled').map((row) => iso(row.date))).toEqual(
        datesA.filter((date) => date !== collision),
      );
    });

    it('refuses the repair once a date is today or earlier', async () => {
      const events = new EventRepository(db);
      const past = monthOffset(-1);
      const created = await oneCycle(past, 'Repair Repo Past');
      const dates = resolvePeriod('communion-week', past);

      const error = await events
        .writeSchedule(created.id, { period: { cycleMonth: monthOffset(3) } }, 'seed')
        .catch((caught: unknown) => caught);

      expect(error).toBeInstanceOf(RecurrenceLockedError);
      expect(error).toMatchObject({
        reasons: [{ code: 'occurrence_started', date: dates[0] }],
      });

      const [row] = await db.query<{ period_cycle: string }>(
        'select period_cycle from events where id = $1',
        [created.id],
      );
      expect(row!.period_cycle).toBe(past);
      expect(await storedDates(created.id)).toEqual(dates);
    });
  });
}

registerPeriodRepairSuite('PGlite', () => createPgliteDb());
registerPeriodRepairSuite('pooled pg', () => createScratchPgDb(testDatabaseUrl!), !testDatabaseUrl);
