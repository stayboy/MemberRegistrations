import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import {
  notificationPlanRevisionInputSchema,
  notificationPlansQuerySchema,
} from '../schemas/notifications.js';
import type { NotificationPlanRepository } from '../repos/notification-plans.js';

const eventIdSchema = z.string().uuid();

/**
 * The plan's status surface and the plans landing
 * (member-registrations-event-notifications.md N-15; FR-17, FR-63, FR-82, FR-97).
 *
 * The plan read, the revision in force, the re-freeze and the landing live here.
 * The retired authoring `PUT`, its preview and the event-scoped flier verbs are
 * not registered at all: authoring lives on the template.
 */
export function notificationPlansRouter(repo: NotificationPlanRepository): Router {
  const router = Router();

  router.get('/:eventId/notification-plan', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const plan = await repo.read(eventId);
    res.setHeader('Cache-Control', 'no-store');
    res.json(plan);
  });

  router.post('/:eventId/notification-plan/revisions', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const input = notificationPlanRevisionInputSchema.parse(req.body ?? {});
    const plan = await repo.revise(eventId, input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(plan);
  });

  router.post('/:eventId/notification-plan/re-freeze', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const plan = await repo.reFreeze(eventId, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(plan);
  });

  return router;
}

/** The Notifications section's Plans landing (FR-97, AC-106). */
export function notificationPlansLandingRouter(repo: NotificationPlanRepository): Router {
  const router = Router();

  router.get('/', async (req, res) => {
    const query = notificationPlansQuerySchema.parse(req.query);
    const list = await repo.landing(query);
    res.setHeader('Cache-Control', 'no-store');
    res.json(list);
  });

  return router;
}
