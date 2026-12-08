import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { ValidationError } from '../errors/domain-errors.js';
import {
  NOTIFICATION_CHANGE_REASON_ABOUTS,
  notificationChangeReasonInputSchema,
  type NotificationChangeReasonInput,
} from '../schemas/notifications.js';
import type { NotificationChangeRepository } from '../repos/notification-change-notices.js';

const reasonIdSchema = z.string().uuid();

/**
 * `about` is a closed set, so an out-of-set value gets its own code (FR-83).
 * Only a sole issue at `about` whose submitted value is a string outside the
 * set is remapped; a missing or wrong-typed value stays a plain
 * `validation_error` naming the field. Zod 4 reports every enum failure as
 * `invalid_value` (Zod 3 distinguished `invalid_type` from `invalid_enum_value`),
 * so the submitted value, not the code alone, carries the distinction.
 */
function parseReasonInput(body: unknown): NotificationChangeReasonInput {
  const parsed = notificationChangeReasonInputSchema.safeParse(body);
  if (parsed.success) return parsed.data;
  const [issue] = parsed.error.issues;
  const submitted =
    body !== null && typeof body === 'object' ? (body as Record<string, unknown>).about : undefined;
  if (
    parsed.error.issues.length === 1 &&
    issue?.path[0] === 'about' &&
    issue.code === 'invalid_value' &&
    typeof submitted === 'string' &&
    !(NOTIFICATION_CHANGE_REASON_ABOUTS as readonly string[]).includes(submitted)
  ) {
    throw new ValidationError(
      'about: must be one of date, announce, reminder, starts, last, plan',
      'about_invalid',
    );
  }
  throw parsed.error;
}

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
    const input = parseReasonInput(req.body);
    const reason = await repo.createReason(input, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(reason);
  });

  router.put('/:id', async (req, res) => {
    const id = reasonIdSchema.parse(req.params.id);
    const input = parseReasonInput(req.body);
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
