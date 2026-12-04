import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { notificationPublishInputSchema } from '../schemas/notifications.js';
import type { NotificationInstanceRepository } from '../repos/notification-instances.js';

const eventIdSchema = z.string().uuid();

/**
 * Publish and cancel (N-1, N-3, FR-17, FR-18).
 *
 * Publishing pins the draft's content ETag and materialises instances.
 * Cancelling stops future instances and leaves created messages and sent
 * deliveries. The change notice's composer has its own router: it is a
 * per-date authoring act, not a plan write (FR-19, FR-83).
 */
export function notificationPublishRouter(repo: NotificationInstanceRepository): Router {
  const router = Router();

  router.post('/:eventId/notification-plan/publish', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const body = (req.body ?? {}) as unknown;
    const input =
      body !== null && typeof body === 'object' && Object.keys(body as object).length > 0
        ? notificationPublishInputSchema.parse(body)
        : {};
    void input;
    const now = new Date();
    const result = await repo.publish(eventId, actorOf(req), req.header('if-match'), now);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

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
