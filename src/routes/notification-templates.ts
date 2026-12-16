import { Router, type Response } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { ValidationError } from '../errors/domain-errors.js';
import {
  notificationTemplateCreateSchema,
  notificationTemplateListQuerySchema,
  notificationTemplatePublishInputSchema,
  notificationTemplateUpdateSchema,
} from '../schemas/notifications.js';
import type { NotificationTemplateRepository } from '../repos/notification-templates.js';

const idSchema = z.string().uuid();

/**
 * FR-64's record bounds carry their own codes, which plain Zod cannot express:
 * an over-120 name, a blank description and an over-60 description are mapped
 * at the route (`POST /` and `PUT /:id`), and anything else stays a generic
 * `validation_error`. Only a sole issue at the field whose submitted value
 * breaks the rule is remapped, the way the reason route maps `about_invalid`.
 */
function parseTemplateRecordInput<T>(schema: z.ZodType<T>, body: unknown): T {
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  const [issue] = parsed.error.issues;
  const record = body !== null && typeof body === 'object' ? (body as Record<string, unknown>) : {};
  if (parsed.error.issues.length === 1 && issue?.path[0] === 'name') {
    if (typeof record.name === 'string' && record.name.trim().length > 120) {
      throw new ValidationError('name: must be 120 characters or fewer', 'template_name_too_long');
    }
  }
  if (parsed.error.issues.length === 1 && issue?.path[0] === 'description') {
    if (typeof record.description === 'string') {
      const description = record.description.trim();
      if (description.length === 0) {
        throw new ValidationError('description: must not be blank', 'template_description_empty');
      }
      if (description.length > 60) {
        throw new ValidationError(
          'description: must be 60 characters or fewer',
          'template_description_too_long',
        );
      }
    }
  }
  throw parsed.error;
}

/**
 * FR-87's publish reason: required, trimmed 1-500, and refused with its own code
 * rather than the generic validation error. A body that is not exactly
 * `{ publishReason }` stays a generic validation error, because the fault is the
 * extra key, not the missing reason.
 */
function parsePublishReason(body: unknown): string {
  const parsed = notificationTemplatePublishInputSchema.safeParse(body);
  if (!parsed.success) {
    const candidate =
      body !== null && typeof body === 'object'
        ? (body as Record<string, unknown>).publishReason
        : undefined;
    if (typeof candidate !== 'string') {
      throw new ValidationError('publishReason is required', 'reason_required');
    }
    throw parsed.error;
  }
  const reason = parsed.data.publishReason.trim();
  if (reason.length === 0) {
    throw new ValidationError('publishReason must not be blank', 'reason_required');
  }
  if (reason.length > 500) {
    throw new ValidationError('publishReason must be 500 characters or fewer', 'reason_too_long');
  }
  return reason;
}

/**
 * The template library's thirteen handlers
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
    const input = parseTemplateRecordInput(notificationTemplateCreateSchema, req.body);
    const detail = await repo.create(input, actorOf(req));
    noStore(res);
    res.setHeader('ETag', repo.etag(detail));
    res.status(201).json(detail);
  });

  router.post('/:id/publish', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    // FR-87's repeat-publish exemption: the head is already ready, so the call
    // answers idempotent 200 and ignores both the reason and the token. The
    // state is read first so an absent body is not a refusal on a repeat.
    const current = await repo.read(id);
    if (current.headRevision.state === 'ready') {
      sendDetail(res, current);
      return;
    }
    const reason = parsePublishReason(req.body);
    sendDetail(res, await repo.publish(id, actorOf(req), reason, req.header('if-match')));
  });

  router.get('/:id/publish-preview', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const preview = await repo.publishPreview(id);
    noStore(res);
    res.json(preview);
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
    // FR-78: the revision previewed is optional and defaults to the head one.
    // The repository answers `422 template_revision_not_found` for a revision
    // the template does not have.
    const revision = z.coerce.number().int().optional().parse(req.query.revision);
    const preview = await repo.preview(id, sampleEventId, revision);
    noStore(res);
    res.json(preview);
  });

  router.get('/:id', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    sendDetail(res, await repo.read(id));
  });

  router.put('/:id', async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const input = parseTemplateRecordInput(notificationTemplateUpdateSchema, req.body);
    const detail = await repo.save(id, input, actorOf(req), req.header('if-match'));
    sendDetail(res, detail);
  });

  return router;
}
