import { Router } from 'express';
import { z } from 'zod';
import {
  NOTIFICATION_DELIVERY_STATUS_FILTERS,
  type NotificationDeliveryStatusFilter,
} from '../schemas/notifications.js';
import type { SkipKind } from '../domain/notifications/skip.js';
import type { NotificationChangeRepository } from '../repos/notification-change-notices.js';
import type { NotificationDeliveryRepository } from '../repos/notification-deliveries.js';

const eventIdSchema = z.string().uuid();
const kindSchema = z.enum([
  'announce',
  'reminder',
  'starts',
  'last',
  'change',
  'occurrence_opened',
  'activity_start',
  'media_posted',
]);
const statusSchema = z.enum(NOTIFICATION_DELIVERY_STATUS_FILTERS);

/** A query value the client may send as absent or empty as well as present. */
function optional(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * The plan page's two read-only tabs - its delivery log and its change-notice
 * history (AC-92; FR-19, FR-49).
 *
 * Both are plan-scoped and mounted under `/events` **before** the events router,
 * so `/events/{eventId}/notification-plan/...` never reaches that router's
 * `/:id` neighbours. An unknown event is the 404 (`Event {eventId} was not
 * found`); an event with no plan row reads an empty page, not a 404, because the
 * plan page itself loads `not_revised`. Both are personal-data reads: `no-store`.
 */
export function notificationPlanReadsRouter(
  deliveries: NotificationDeliveryRepository,
  change: NotificationChangeRepository,
): Router {
  const router = Router();

  // The Deliveries tab (AC-92): that plan's delivery log, `?kind&status&q&cursor`.
  // `status=retryable` is the derived option the grid already maps; the rows
  // carry `instanceId`, so one instance's failed rows assemble client-side.
  router.get('/:eventId/notification-plan/deliveries', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const kindRaw = optional(req.query.kind);
    const statusRaw = optional(req.query.status);
    const kind: SkipKind | undefined =
      kindRaw === undefined ? undefined : kindSchema.parse(kindRaw);
    const status: NotificationDeliveryStatusFilter | undefined =
      statusRaw === undefined ? undefined : statusSchema.parse(statusRaw);
    const page = await deliveries.pageForEvent(eventId, {
      kind,
      status,
      q: optional(req.query.q),
      cursor: optional(req.query.cursor),
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json(page);
  });

  // The Change notices tab (AC-92): newest first, the newest 50, no pager this
  // round. Timing and the per-channel counts are derived at read.
  router.get('/:eventId/notification-plan/change-notices', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const notices = await change.listNotices(eventId);
    res.setHeader('Cache-Control', 'no-store');
    res.json(notices);
  });

  return router;
}
