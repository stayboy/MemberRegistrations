import express, { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import {
  FlierTooLargeError,
  UnsupportedFlierError,
  ValidationError,
} from '../errors/domain-errors.js';
import { PHOTO_CONTENT_TYPES, PHOTO_MAX_BYTES, mediaTypeOf } from '../domain/photos.js';
import { parseDesignKey } from '../domain/notifications/designs.js';
import {
  notificationPlanRevisionInputSchema,
  notificationPlansQuerySchema,
} from '../schemas/notifications.js';
import type {
  NotificationDesignWrite,
  NotificationPlanRepository,
} from '../repos/notification-plans.js';

const eventIdSchema = z.string().uuid();

const designKeySchema = z
  .string()
  .refine((key) => parseDesignKey(key) !== null, 'invalid design key');

/**
 * Design uploads are raw image bodies, capped at 2 MiB like the template flier
 * was; the marker is the same verb naming none, sent as JSON `{"none": true}`
 * (the build round's wire literal, FR-22).
 */
const designParser = express.raw({
  type: [...PHOTO_CONTENT_TYPES, 'application/json'],
  limit: PHOTO_MAX_BYTES,
});

function parseDesignBody(req: Request, res: Response, next: NextFunction): void {
  designParser(req, res, (error?: unknown) => {
    if ((error as { type?: string } | undefined)?.type === 'entity.too.large') {
      next(new FlierTooLargeError());
      return;
    }
    next(error);
  });
}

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

  router.put('/:eventId/notification-plan/designs/:key', parseDesignBody, async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const key = designKeySchema.parse(req.params.key);
    let input: NotificationDesignWrite;
    if (mediaTypeOf(req.header('content-type')) === 'application/json') {
      // The app's JSON parser may already have parsed this body; accept both.
      let parsed: unknown = req.body;
      if (Buffer.isBuffer(req.body)) {
        try {
          parsed = JSON.parse(req.body.toString('utf8'));
        } catch {
          throw new ValidationError(
            'designs: the marker body must be {"none": true}',
            'validation_error',
          );
        }
      }
      const marker = z
        .object({ none: z.literal(true) })
        .strict()
        .safeParse(parsed);
      if (!marker.success) {
        throw new ValidationError(
          'designs: the marker body must be {"none": true}',
          'validation_error',
        );
      }
      input = { kind: 'none' };
    } else {
      // A Content-Type outside the parsed image types leaves no body at all:
      // that is an unsupported flier (400), never a crash (AC-18, N-9).
      if (!Buffer.isBuffer(req.body)) throw new UnsupportedFlierError();
      input = {
        kind: 'upload',
        bytes: new Uint8Array(req.body),
        contentType: req.header('content-type') ?? '',
      };
    }
    const plan = await repo.putDesign(eventId, key, input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(plan);
  });

  router.delete('/:eventId/notification-plan/designs/:key', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const key = designKeySchema.parse(req.params.key);
    const plan = await repo.deleteDesign(eventId, key, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(plan);
  });

  router.get('/:eventId/notification-plan/designs/:key/reach', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const key = designKeySchema.parse(req.params.key);
    const reach = await repo.reach(eventId, key);
    res.setHeader('Cache-Control', 'no-store');
    res.json(reach);
  });

  router.get('/:eventId/notification-plan/preview', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const preview = await repo.preview(eventId);
    res.setHeader('Cache-Control', 'no-store');
    res.json(preview);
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
