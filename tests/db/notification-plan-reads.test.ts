import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { migrate } from '../../src/db/migrate.js';
import { createPgliteDb } from '../../src/db/pglite.js';
import type { Db } from '../../src/db/sql.js';
import { NotFoundError } from '../../src/errors/domain-errors.js';
import { NotificationChangeRepository } from '../../src/repos/notification-change-notices.js';
import { NotificationDeliveryRepository } from '../../src/repos/notification-deliveries.js';
import { seedEvent } from '../helpers/event-fixtures.js';
import { createScratchPgDb } from '../helpers/scratch-db.js';

/**
 * The plan page's two reads on both drivers (AC-92): the plan-scoped delivery
 * log and the change-notice history. The notice read's **derived timing** and
 * per-channel counts are SQL, so PGlite and `pg` must agree on the interval
 * arithmetic and the `::int` sub-counts - the repository tests a driver
 * difference would otherwise only show in production.
 *
 * It runs on PGlite always, and on the pooled `pg` server only when
 * `TEST_DATABASE_URL` names a scratch server that allows creating databases.
 */
const testDatabaseUrl = process.env.TEST_DATABASE_URL;

const EVENT_DATE = '2030-01-05';
const PUBLISHED_AT = '2030-01-05T06:00:00.000Z';

function registerPlanReadsSuite(label: string, connect: () => Promise<Db>, skip = false): void {
  describe.skipIf(skip)(`the plan page's reads on ${label}`, () => {
    let db: Db;
    let eventId: string;
    let planId: string;
    let instanceId: string;
    let noticeId: string;

    beforeAll(async () => {
      db = await connect();
      await migrate(db);

      const seeded = await seedEvent(db, {
        name: 'Read Suite',
        startDate: EVENT_DATE,
        endDate: EVENT_DATE,
        startTime: '09:00',
        endTime: '12:00',
        sessions: [{ date: EVENT_DATE }],
      });
      eventId = seeded.eventId;

      const [member] = await db.query<{ id: string }>(
        `insert into members (member_no, created_by, updated_by)
         values ('M-READ-1', 'seed', 'seed') returning id`,
      );
      const [plan] = await db.query<{ id: string }>(
        `insert into notification_plans (event_id, created_by, updated_by)
         values ($1, 'seed', 'seed') returning id`,
        [eventId],
      );
      planId = plan!.id;

      const [notice] = await db.query<{ id: string }>(
        `insert into notification_change_notices
           (plan_id, title, body_text, published_by, published_at, occurrence_date, reason_sent)
         values ($1, 'A notice', 'A body', 'seed', $2, $3, 'Heavy rain overnight.')
         returning id`,
        [planId, PUBLISHED_AT, EVENT_DATE],
      );
      noticeId = notice!.id;

      const [instance] = await db.query<{ id: string }>(
        `insert into notification_slot_instances
           (plan_id, change_notice_id, kind, revision, occurrence_date, send_at, status,
            recipient_count)
         values ($1, $2, 'change', 1, $3, $4, 'sent', 1) returning id`,
        [planId, noticeId, EVENT_DATE, PUBLISHED_AT],
      );
      instanceId = instance!.id;

      // One written inbox row, and three deliveries of which two were sent: the
      // counts read reached rows, so the pending WhatsApp row is not counted.
      const [message] = await db.query<{ id: string }>(
        `insert into notification_messages (kind, instance_id, event_id, member_id, title, body_text)
         values ('event', $1, $2, $3, 'A notice', 'A body') returning id`,
        [instanceId, eventId, member!.id],
      );
      for (const [channel, status] of [
        ['email', 'sent'],
        ['sms', 'sent'],
        ['whatsapp', 'pending'],
      ] as const) {
        await db.query(
          `insert into notification_deliveries
             (instance_id, member_id, message_id, channel, status, destination_masked)
           values ($1, $2, $3, $4, $5, $6)`,
          [instanceId, member!.id, message!.id, channel, status, `masked-${channel}`],
        );
      }
    });

    afterAll(async () => {
      await db.close();
    });

    it('derives `now` when the send instant equals the published instant', async () => {
      const notices = await new NotificationChangeRepository(db).listNotices(eventId);
      expect(notices.notices).toHaveLength(1);
      expect(notices.notices[0]).toMatchObject({
        id: noticeId,
        occurrenceDate: EVENT_DATE,
        title: 'A notice',
        timing: 'now',
        status: 'sent',
        counts: { inbox: 1, email: 1, whatsapp: 0, sms: 1 },
        recipients: 1,
        reason: 'Heavy rain overnight.',
        author: 'seed',
        sentAt: PUBLISHED_AT,
      });
    });

    it('derives `with_plan` when the instance sends past the tolerance', async () => {
      await db.query(`update notification_slot_instances set send_at = $2 where id = $1`, [
        instanceId,
        '2030-01-05T08:00:00.000Z',
      ]);
      const notices = await new NotificationChangeRepository(db).listNotices(eventId);
      expect(notices.notices[0]!.timing).toBe('with_plan');
    });

    it('reads the plan’s deliveries, and refuses an unknown event', async () => {
      const repo = new NotificationDeliveryRepository(db);
      const page = await repo.pageForEvent(eventId, {});
      expect(page.items).toHaveLength(3);
      for (const row of page.items) {
        expect(row.eventId).toBe(eventId);
        expect(row.kind).toBe('change');
        expect(row.instanceId).toBe(instanceId);
      }

      const announce = await repo.pageForEvent(eventId, { kind: 'announce' });
      expect(announce.items).toEqual([]);

      await expect(
        repo.pageForEvent('00000000-0000-4000-8000-000000000000', {}),
      ).rejects.toBeInstanceOf(NotFoundError);
    });

    it('reads an empty page for an event with no plan', async () => {
      const seeded = await seedEvent(db, {
        name: 'No Plan',
        startDate: '2030-02-05',
        endDate: '2030-02-05',
        sessions: [{ date: '2030-02-05' }],
      });
      const page = await new NotificationDeliveryRepository(db).pageForEvent(seeded.eventId, {});
      expect(page).toEqual({ items: [] });
      const notices = await new NotificationChangeRepository(db).listNotices(seeded.eventId);
      expect(notices.notices).toEqual([]);
    });
  });
}

registerPlanReadsSuite('pglite', createPgliteDb);
registerPlanReadsSuite('pooled pg', () => createScratchPgDb(testDatabaseUrl!), !testDatabaseUrl);
