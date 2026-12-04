import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import {
  notificationChangeDraftInputSchema,
  notificationChangeSendInputSchema,
} from '../schemas/notifications.js';
import type { NotificationChangeRepository } from '../repos/notification-change-notices.js';

const eventIdSchema = z.string().uuid();

/**
 * The change notice's composer (FR-19, FR-83).
 *
 * The draft write validates and renders but stores nothing: the draft lives
 * client-side under its id, and the send carries the document back with the
 * `composeEtag` it was approved against. A fact that moved answers
 * `409 compose_stale`; a repeat draft id returns the notice the first send made.
 */
export function notificationChangeRouter(repo: NotificationChangeRepository): Router {
  const router = Router();

  router.put('/:eventId/notification-plan/change-notice-draft', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const input = notificationChangeDraftInputSchema.parse(req.body);
    const draft = await repo.compose(eventId, input);
    res.setHeader('Cache-Control', 'no-store');
    res.json(draft);
  });

  router.post('/:eventId/notification-plan/change', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const input = notificationChangeSendInputSchema.parse(req.body);
    const result = await repo.send(eventId, input, actorOf(req), new Date());
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.created ? 201 : 200).json(result);
  });

  return router;
}
