import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from '../../src/db/migrate.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import type { Db } from '../../src/db/sql.js';
import { NotificationChangeRepository } from '../../src/repos/notification-change-notices.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { createScratchPgDb } from '../helpers/scratch-db.js';

/**
 * The reason catalogue's usage counts on both drivers (FR-83, AC-105; round
 * `notifications-reasons-page`, grill Q2): each reason's `usedInCount` and the
 * list's `fromScratchCount`. The grouped left join and the scalar count are
 * SQL, so PGlite and `pg` must agree on the grouping, the `::int` cast and the
 * null-reason bucket - the repository tests a driver difference would otherwise
 * only show in production.
 *
 * It runs on PGlite always, and on the pooled `pg` server only when
 * `TEST_DATABASE_URL` names a scratch server that allows creating databases.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

const EVENT_DATE = '2030-03-03';

function registerReasonCountsSuite(label: string, connect: () => Promise<Db>, skip = false): void {
  describe.skipIf(skip)(`the reason catalogue's usage counts on ${label}`, () => {
    let db: Db;
    let planId: string;
    let unusedId: string;
    let usedId: string;
    let retiredUsedId: string;
    let retiredUnusedId: string;

    beforeAll(async () => {
      db = await connect();
      await migrate(db);

      const seeded = await seedEvent(db, {
        name: 'Reason Counts',
        startDate: EVENT_DATE,
        endDate: EVENT_DATE,
        startTime: '09:00',
        endTime: '12:00',
        sessions: [{ date: EVENT_DATE }],
      });

      const [plan] = await db.query<{ id: string }>(
        `insert into notification_plans (event_id, created_by, updated_by)
         values ($1, 'seed', 'seed') returning id`,
        [seeded.eventId],
      );
      planId = plan!.id;

      const insertReason = async (
        label: string,
        about: string,
        retiredAt: string | null,
      ): Promise<string> => {
        const [row] = await db.query<{ id: string }>(
          `insert into notification_change_reasons
             (label, content, about, retired_at, created_by, updated_by)
           values ($1, '{"body":"{{reason}}"}'::jsonb, $2, $3, 'seed', 'seed')
           returning id`,
          [label, about, retiredAt],
        );
        return row!.id;
      };

      const insertNotice = async (reasonId: string | null): Promise<void> => {
        await db.query(
          `insert into notification_change_notices
             (plan_id, title, body_text, published_by, reason_id)
           values ($1, 'A notice', 'A body', 'seed', $2)`,
          [planId, reasonId],
        );
      };

      // Four reasons: one unused, one used twice, one retired and used once,
      // one retired and never used. The order the read must keep is label-first
      // among live reasons, then the retired rows - so the labels are alphabetical
      // across both groups and only the retirement decides the boundary.
      unusedId = await insertReason('Alpha unused', 'date', null);
      usedId = await insertReason('Beta used twice', 'starts', null);
      retiredUnusedId = await insertReason(
        'Delta retired unused',
        'plan',
        '2026-11-15T10:00:00.000Z',
      );
      retiredUsedId = await insertReason(
        'Gamma retired once',
        'reminder',
        '2026-11-20T10:00:00.000Z',
      );

      await insertNotice(usedId);
      await insertNotice(usedId);
      await insertNotice(retiredUsedId);
      // One notice written from scratch: `reason_id` null, its own bucket (Q2).
      await insertNotice(null);
    });

    afterAll(async () => {
      await db.close();
    });

    it('reads an unused reason’s count as zero', async () => {
      const catalogue = await new NotificationChangeRepository(db).listReasons();
      const unused = catalogue.reasons.find((reason) => reason.id === unusedId);
      expect(unused).toBeDefined();
      expect(unused?.usedInCount).toBe(0);
    });

    it('counts the sent notices that used each reason', async () => {
      const catalogue = await new NotificationChangeRepository(db).listReasons();
      const used = catalogue.reasons.find((reason) => reason.id === usedId);
      expect(used?.usedInCount).toBe(2);
    });

    it('keeps a retired reason’s count', async () => {
      const catalogue = await new NotificationChangeRepository(db).listReasons();
      const retired = catalogue.reasons.find((reason) => reason.id === retiredUsedId);
      expect(retired?.retiredAt).toBe('2026-11-20T10:00:00.000Z');
      expect(retired?.usedInCount).toBe(1);
      expect(catalogue.reasons.find((reason) => reason.id === retiredUnusedId)?.usedInCount).toBe(
        0,
      );
    });

    it('counts the notices written from scratch on the list', async () => {
      const catalogue = await new NotificationChangeRepository(db).listReasons();
      expect(catalogue.fromScratchCount).toBe(1);
    });

    it('keeps the catalogue’s stable order: live first, then label', async () => {
      const catalogue = await new NotificationChangeRepository(db).listReasons();
      expect(catalogue.reasons.map((reason) => reason.label)).toEqual([
        'Alpha unused',
        'Beta used twice',
        'Delta retired unused',
        'Gamma retired once',
      ]);
    });

    it('still names the from-scratch count when no reason is left', async () => {
      // The notice's `reason_id` foreign key is `on delete set null`, so deleting
      // the catalogue (never done in production) moves every notice to the
      // from-scratch bucket: four rows, and no rows to read their counts from.
      await db.query('delete from notification_change_reasons');

      const catalogue = await new NotificationChangeRepository(db).listReasons();
      expect(catalogue.reasons).toEqual([]);
      expect(catalogue.fromScratchCount).toBe(4);
    });
  });
}

registerReasonCountsSuite('pglite', createPgliteDb);
registerReasonCountsSuite('pooled pg', () => createScratchPgDb(testDatabaseUrl!), !testDatabaseUrl);
