import type { Db } from '../db/sql.js';
import type { Queue } from './port.js';
import type { NotificationSenders } from '../messaging/notification-sender.js';
import type { EventRepository } from '../repos/events.js';
import { NotificationInstanceRepository } from '../repos/notification-instances.js';
import {
  deliverNotification,
  fanOutInstance,
  pendingDeliveries,
} from '../repos/notification-deliveries.js';
import {
  NOTIFICATION_REMINDER_KIND,
  deliverPledgeReminder,
  dispatchDueReminders,
} from '../repos/reminders.js';
import {
  deliverMemberEventReminder,
  dispatchDueMemberEventReminders,
} from '../repos/member-reminders.js';
import { generateMemberDateOccurrences } from '../repos/member-date-occurrences.js';
import { sweepOccurrenceTriggers } from '../repos/occurrence-triggers.js';

export { NOTIFICATION_REMINDER_KIND };

/**
 * The notification queue (N-2, N-8; FR-20, FR-42).
 *
 * Two handlers and one daily maintenance run. The tick is the crash repair:
 * publish enqueues, but a job that was lost between the materialisation and
 * the enqueue is swept here. `send_at <= now` is the due test, and the job's
 * `startAfter` is the resolved `delivery_at`, which only the policy wrote.
 */

export const NOTIFICATION_FANOUT_KIND = 'notification.fanout';
export const NOTIFICATION_SEND_KIND = 'notification.send';
export const NOTIFICATION_MAINTENANCE_KIND = 'notification.maintenance';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface NotificationHandlers {
  db: Db;
  queue: Queue;
  senders: NotificationSenders;
  events: EventRepository;
  /** The public origin absolute poster links are minted from (N-9). */
  publicBaseUrl?: string;
  /** The shortened first-party media-link origin (Q17/Q20); defaults to publicBaseUrl. */
  mediaShortBaseUrl?: string;
  /** Injectable clock for deterministic dispatch tests; defaults to the wall clock. */
  now?: () => Date;
}

export function registerNotificationHandlers(
  queue: Queue,
  dependencies: NotificationHandlers,
): void {
  const clock = (): Date => dependencies.now?.() ?? new Date();

  queue.work<{ instanceId: string }>(NOTIFICATION_FANOUT_KIND, async (job) => {
    await fanOutInstance(
      dependencies.db,
      job.payload.instanceId,
      {
        queue,
        ...(dependencies.publicBaseUrl ? { publicBaseUrl: dependencies.publicBaseUrl } : {}),
        ...(dependencies.mediaShortBaseUrl
          ? { mediaShortBaseUrl: dependencies.mediaShortBaseUrl }
          : {}),
      },
      clock(),
    );
  });

  queue.work<{ deliveryId: string }>(NOTIFICATION_SEND_KIND, async (job) => {
    await deliverNotification(
      dependencies.db,
      dependencies.senders,
      job.payload.deliveryId,
      clock(),
      dependencies.publicBaseUrl,
      dependencies.mediaShortBaseUrl ?? dependencies.publicBaseUrl,
    );
  });

  queue.work<{ reminderId: string; reminderKind?: 'pledge' | 'member' }>(
    NOTIFICATION_REMINDER_KIND,
    async (job) => {
      if (job.payload.reminderKind === 'member') {
        await deliverMemberEventReminder(
          dependencies.db,
          dependencies.senders,
          job.payload.reminderId,
          clock(),
        );
        return;
      }
      await deliverPledgeReminder(
        dependencies.db,
        dependencies.senders,
        job.payload.reminderId,
        clock(),
      );
    },
  );

  queue.work(NOTIFICATION_MAINTENANCE_KIND, async () => {
    await runMaintenance(dependencies, new Date());
  });
}

/**
 * The sweep: a scheduled instance whose resolved instant has passed, and a
 * pending delivery whose instance has fanned out, are enqueued with their
 * recorded `delivery_at` (never recomputed here).
 */
export async function runNotificationTick(
  db: Db,
  queue: Queue,
  now: Date = new Date(),
): Promise<number> {
  // The occurrence trigger sweep first: due scheduled opens and activity starts
  // create their slot-less instances, which the due sweep below enqueues in the
  // same tick. Each source records once, so a repeated tick is a no-op.
  await sweepOccurrenceTriggers({ db, queue }, now);
  const instances = new NotificationInstanceRepository(db);
  let enqueued = 0;

  for (const instance of await instances.dueInstances(now)) {
    const id = await queue.enqueue(
      NOTIFICATION_FANOUT_KIND,
      { instanceId: instance.id },
      {
        singletonKey: `instance:${instance.id}`,
        startAfter: instance.deliveryAt ? new Date(instance.deliveryAt) : new Date(instance.sendAt),
      },
    );
    if (id) enqueued += 1;
  }

  for (const deliveryId of await pendingDeliveries(db, now)) {
    const id = await queue.enqueue(
      NOTIFICATION_SEND_KIND,
      { deliveryId },
      { singletonKey: `delivery:${deliveryId}` },
    );
    if (id) enqueued += 1;
  }

  // Due pledge reminders (member-notifications round 1) and member-added event
  // reminders (round 2) ride the same tick; quiet hours hold both.
  enqueued += await dispatchDueReminders(db, queue, now);
  enqueued += await dispatchDueMemberEventReminders(db, queue, now);

  return enqueued;
}

/**
 * The daily run (N-2, N-5, EC-2): one global occurrence generation, then
 * materialisation per published plan, then the expiry sweep and the
 * cancelled-occurrence reconciliation.
 */
export async function runMaintenance(
  dependencies: Pick<NotificationHandlers, 'db' | 'queue' | 'events'>,
  now: Date = new Date(),
): Promise<void> {
  const { db, events } = dependencies;
  const from = now.toISOString().slice(0, 10);
  const to = new Date(now.getTime() + 90 * DAY_MS).toISOString().slice(0, 10);

  const repository = new NotificationInstanceRepository(db, { queue: dependencies.queue });

  // `generate` takes no event id: one call expands every active recurring
  // event, which is why the maintenance job calls it once before materialising.
  await events.generate(from, to, 'system');
  // Member-date occurrences generate over the same 90-day horizon, idempotently,
  // with audience rollover (`audience_left`) before plans materialise.
  await generateMemberDateOccurrences(db, now, 'system');
  await repository.materialisePublished(now);

  await db.query(
    `update member_channel_blocks
        set revoked_at = $1, revoked_by = 'system'
      where revoked_at is null and expires_at <= $1`,
    [now],
  );
  await db.query(
    `update notification_mutes
        set revoked_at = $1, revoked_by = 'system'
      where revoked_at is null and expires_at <= $1`,
    [now],
  );
  await db.query(
    `update notification_slot_instances i
        set status = 'cancelled', finished_at = $1
       from event_occurrences o
      where i.occurrence_id = o.id
        and o.status = 'cancelled'
        and i.status = 'scheduled'`,
    [now],
  );
}
