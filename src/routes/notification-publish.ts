import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import type { NotificationInstanceRepository } from '../repos/notification-instances.js';

const eventIdSchema = z.string().uuid();

/**
 * Cancel and the instance read (N-1, N-3, FR-18).
 *
 * Making a revision in force and the re-freeze live on the plan route; this
 * router keeps the plan's stop verb and the instances the plan page lists. The
 * change notice's composer has its own router: it is a per-date authoring act,
 * not a plan write (FR-19, FR-83).
 */
export function notificationPublishRouter(repo: NotificationInstanceRepository): Router {
  const router = Router();

  router.post('/:eventId/notification-plan/cancel', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const now = new Date();
    const result = await repo.cancel(eventId, actorOf(req), now);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  router.get('/:eventId/notification-plan/instances', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const instances = await repo.listInstances(eventId);
    res.setHeader('Cache-Control', 'no-store');
    res.json({ instances });
  });

  return router;
}
