import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { notificationChangeReasonInputSchema } from '../schemas/notifications.js';
import type { NotificationChangeRepository } from '../repos/notification-change-notices.js';

const reasonIdSchema = z.string().uuid();

/**
 * The reason catalogue (FR-83, AC-105).
 *
 * Reasons are officer-defined, church-wide and retired rather than deleted: a
 * sent notice keeps the document it sent, so its reason's text may go on
 * changing without rewriting history. A body, or its email subject, without
 * `{{reason}}` is refused `422 reason_placeholder_required`.
 */
export function notificationChangeReasonsRouter(repo: NotificationChangeRepository): Router {
  const router = Router();

  router.get('/', async (_req, res) => {
    const reasons = await repo.listReasons();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ reasons });
  });

  router.post('/', async (req, res) => {
    const input = notificationChangeReasonInputSchema.parse(req.body);
    const reason = await repo.createReason(input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(reason);
  });

  router.put('/:id', async (req, res) => {
    const id = reasonIdSchema.parse(req.params.id);
    const input = notificationChangeReasonInputSchema.parse(req.body);
    const reason = await repo.updateReason(id, input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.json(reason);
  });

  router.post('/:id/retire', async (req, res) => {
    const id = reasonIdSchema.parse(req.params.id);
    const reason = await repo.retireReason(id, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.json(reason);
  });

  return router;
}
