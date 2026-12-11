import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { ValidationError } from '../errors/domain-errors.js';
import { dateStringSchema } from '../schemas/common.js';
import {
  NOTIFICATION_DELIVERY_STATUS_FILTERS,
  NOTIFICATION_MAX_BULK_RETRY,
  notificationBulkRetryInputSchema,
  type NotificationDeliveryStatusFilter,
} from '../schemas/notifications.js';
import type { NotificationDeliveryRepository } from '../repos/notification-deliveries.js';

const deliveryIdSchema = z.string().uuid();
const channelSchema = z.enum(['email', 'sms', 'whatsapp']);
const statusSchema = z.enum(NOTIFICATION_DELIVERY_STATUS_FILTERS);

/** A query value the client may send as absent or empty as well as present. */
function optional(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * The deliveries surface (N-8, N-12; FR-45, FR-49, FR-52, FR-53). The single
 * audited retry accepts only a `failed` row whose failure is
 * `transport_unavailable`; replay writes one new row pointing at its original;
 * the bulk retry re-checks every explicit id and refuses the cap
 * `422 batch_too_large` - a policy refusal, not a body validation, so the
 * handler owes that mapping before the Zod schema runs.
 */
export function notificationDeliveriesRouter(repo: NotificationDeliveryRepository): Router {
  const router = Router();

  // The cross-event grid (FR-49, AC-53): masked destinations, the member named,
  // the event+member search joined server-side. The chosen range scopes the
  // list exactly as it scopes the counts, so its meta total is that population.
  // A personal-data read.
  router.get('/', async (req, res) => {
    // The closed sets are validated after the optional extraction, so an absent
    // value is not an invalid one.
    const channelRaw = optional(req.query.channel);
    const statusRaw = optional(req.query.status);
    const fromRaw = optional(req.query.from);
    const toRaw = optional(req.query.to);
    const channel = channelRaw === undefined ? undefined : channelSchema.parse(channelRaw);
    const status: NotificationDeliveryStatusFilter | undefined =
      statusRaw === undefined ? undefined : statusSchema.parse(statusRaw);
    const from = fromRaw === undefined ? undefined : dateStringSchema.parse(fromRaw);
    const to = toRaw === undefined ? undefined : dateStringSchema.parse(toRaw);
    const page = await repo.page({
      channel,
      status,
      q: optional(req.query.q),
      from,
      to,
      cursor: optional(req.query.cursor),
    });
    res.setHeader('Cache-Control', 'no-store');
    res.json(page);
  });

  // The audited single retry (FR-45, AC-47).
  router.post('/:id/retry', async (req, res) => {
    const id = deliveryIdSchema.parse(req.params.id);
    const now = new Date();
    const delivery = await repo.retry(id, actorOf(req), now);
    res.setHeader('Cache-Control', 'no-store');
    res.json(delivery);
  });

  // Bulk retry (FR-53, AC-57): the explicit ids the client received, the cap
  // refused as a policy before the schema gets a chance to genericise it.
  router.post('/retry', async (req, res) => {
    if (Array.isArray(req.body?.ids) && req.body.ids.length > NOTIFICATION_MAX_BULK_RETRY) {
      throw new ValidationError(
        `A bulk retry carries at most ${NOTIFICATION_MAX_BULK_RETRY} ids in one call`,
        'batch_too_large',
      );
    }
    const input = notificationBulkRetryInputSchema.parse(req.body);
    // Each id is a uuid before the repository binds it (FR-53's per-id shape);
    // a malformed id is an invalid body, not a driver error.
    const ids = input.ids.map((id) => deliveryIdSchema.parse(id));
    const result = await repo.retryBulk(ids, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  // Replay (FR-52, AC-56): one delivery at a time, at most once per original.
  router.post('/:id/replay', async (req, res) => {
    const id = deliveryIdSchema.parse(req.params.id);
    const result = await repo.replay(id, actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(result);
  });

  return router;
}
