import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { suppressionCreateInputSchema } from '../schemas/notifications.js';
import type { EventNotificationSuppressionRepository } from '../repos/event-notification-suppressions.js';

const eventIdSchema = z.string().uuid();
const suppressionIdSchema = z.string().uuid();

/**
 * Send suppressions (FR-90..FR-94).
 *
 * A suppression is live: it is read at fan-out and at delivery time, applies to
 * the work already scheduled, and is revoked rather than deleted. The axes and
 * their values are closed sets; the repository answers `422 suppression_invalid`
 * for a shape that is not one of them, `409 event_archived` for a read-only
 * event, and `409 suppression_revoked` for a second revoke.
 */
export function notificationSuppressionsRouter(
  repo: EventNotificationSuppressionRepository,
): Router {
  const router = Router();

  router.get('/:eventId/notification-suppressions', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const suppressions = await repo.list(eventId);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ suppressions });
  });

  router.post('/:eventId/notification-suppressions', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const input = suppressionCreateInputSchema.parse(req.body);
    const suppression = await repo.create(eventId, input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(suppression);
  });

  router.delete('/:eventId/notification-suppressions/:id', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const id = suppressionIdSchema.parse(req.params.id);
    const result = await repo.revoke(eventId, id, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  return router;
}
