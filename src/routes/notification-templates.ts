import express, { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { FlierTooLargeError } from '../errors/domain-errors.js';
import { sendProblem } from '../errors/problem.js';
import { PHOTO_CONTENT_TYPES, PHOTO_MAX_BYTES } from '../domain/photos.js';
import {
  notificationTemplateCreateSchema,
  notificationTemplateListQuerySchema,
  notificationTemplateUpdateSchema,
} from '../schemas/notifications.js';
import type { NotificationTemplateRepository } from '../repos/notification-templates.js';

const idSchema = z.string().uuid();

/**
 * Raw image bodies, capped at 2 MiB (N-9, FR-22). `express.raw` raises
 * `entity.too.large`; the wrapper turns it into the flier contract's 413 code.
 */
const flierParser = express.raw({ type: [...PHOTO_CONTENT_TYPES], limit: PHOTO_MAX_BYTES });

function parseFlierBody(req: Request, res: Response, next: NextFunction): void {
  flierParser(req, res, (error?: unknown) => {
    if ((error as { type?: string } | undefined)?.type === 'entity.too.large') {
      next(new FlierTooLargeError());
      return;
    }
    next(error);
  });
}

/**
 * The template library's twelve handlers
 * (member-registrations-event-notifications.md N-15, FR-64-FR-89).
 *
 * The contract is PR1's schemas; this file owns only the wiring, the actor, the
 * `If-Match` header and `Cache-Control: no-store` on every read. The route
 * descriptions in `src/openapi.ts` carry the codes each verb answers.
 */
export function notificationTemplatesRouter(repo: NotificationTemplateRepository): Router {
  const router = Router();

  const noStore = (res: Response): void => {
    res.setHeader('Cache-Control', 'no-store');
  };

  const sendDetail = (
    res: Response,
    detail: Parameters<NotificationTemplateRepository['etag']>[0],
  ): void => {
    res.setHeader('ETag', repo.etag(detail));
    noStore(res);
    res.json(detail);
  };

  router.get('/', async (req, res) => {
    const query = notificationTemplateListQuerySchema.parse(req.query);
    const list = await repo.list(query);
    noStore(res);
    res.json(list);
  });

  router.post('/', async (req, res) => {
    const input = notificationTemplateCreateSchema.parse(req.body);
    const detail = await repo.create(input, actorOf(req));
    noStore(res);
    res.setHeader('ETag', repo.etag(detail));
    res.status(201).json(detail);
  });

  router.post('/:id/publish', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    sendDetail(res, await repo.publish(id, actorOf(req)));
  });

  router.post('/:id/archive', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    sendDetail(res, await repo.archive(id, actorOf(req)));
  });

  router.get('/:id/events', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const events = await repo.events(id);
    noStore(res);
    res.json(events);
  });

  router.get('/:id/in-force', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const cursor = z.string().optional().parse(req.query.cursor);
    const rows = await repo.inForce(id, cursor);
    noStore(res);
    res.json(rows);
  });

  router.get('/:id/preview', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const sampleEventId = z.string().min(1).optional().parse(req.query.sampleEventId);
    const preview = await repo.preview(id, sampleEventId);
    noStore(res);
    res.json(preview);
  });

  router.put('/:id/flier', parseFlierBody, async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const bytes = Buffer.isBuffer(req.body) ? new Uint8Array(req.body) : new Uint8Array();
    const flier = await repo.writeFlier(id, bytes, req.header('content-type') ?? '', actorOf(req));
    noStore(res);
    res.status(200).json(flier);
  });

  router.get('/:id/flier', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const flier = await repo.readFlier(id);
    if (!flier) {
      sendProblem(res, 404, 'Not Found', `Template ${id} has no flier`, 'flier_not_found');
      return;
    }
    noStore(res);
    res.json(flier);
  });

  router.delete('/:id/flier', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    await repo.deleteFlier(id, actorOf(req));
    res.status(204).end();
  });

  router.get('/:id', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    sendDetail(res, await repo.read(id));
  });

  router.put('/:id', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const input = notificationTemplateUpdateSchema.parse(req.body);
    const detail = await repo.save(id, input, actorOf(req), req.header('if-match'));
    sendDetail(res, detail);
  });

  return router;
}
