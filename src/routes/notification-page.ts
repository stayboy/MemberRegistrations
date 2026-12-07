import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { dateStringSchema } from '../schemas/common.js';
import type { NotificationDeliveryRepository } from '../repos/notification-deliveries.js';
import type { NotificationPreferenceRepository } from '../repos/notification-preferences.js';
import type { NotificationDigestRepository } from '../repos/notification-digest.js';

/** A query value the client may send as absent or empty as well as present. */
function optional(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/** A UTC calendar date six days before `to`, the default range's first day. */
function sixDaysBefore(to: string): string {
  const base = Date.parse(`${to}T00:00:00.000Z`);
  return new Date(base - 6 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

/**
 * The Notifications page's own reads (N-12; FR-49, FR-44, FR-33, FR-35). The
 * summary is computed live over a UTC date range; the preferences list is
 * FR-44's one named exception and always names who declined; the digest send is
 * the same composition the daily job uses, audited with the actor. Every
 * personal-data read carries `Cache-Control: no-store`.
 */
export function notificationPageRouter(dependencies: {
  deliveries: NotificationDeliveryRepository;
  preferences: NotificationPreferenceRepository;
  digest: NotificationDigestRepository;
}): Router {
  const router = Router();

  router.get('/notification-summary', async (req, res) => {
    const toRaw = optional(req.query.to);
    const fromRaw = optional(req.query.from);
    const to = toRaw === undefined ? undefined : dateStringSchema.parse(toRaw);
    const from = fromRaw === undefined ? undefined : dateStringSchema.parse(fromRaw);
    // UTC calendar dates, defaulting to the last seven days (AGENTS §4).
    const rangeTo = to ?? new Date().toISOString().slice(0, 10);
    const rangeFrom = from ?? sixDaysBefore(rangeTo);
    const summary = await dependencies.deliveries.summary(rangeFrom, rangeTo);
    res.setHeader('Cache-Control', 'no-store');
    res.json(summary);
  });

  // FR-44's one named exception: `live` is the contracted boolean and `true` is
  // its contracted value; a `false` is a value the schema carries too, and the
  // contract decides what it means. Both spellings pass; the read stays live
  // and personal-data (`no-store`).
  router.get('/notification-preferences', async (req, res) => {
    const live = optional(req.query.live);
    if (live !== undefined) z.enum(['true', 'false']).parse(live);
    const rows = await dependencies.preferences.list();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ items: rows });
  });

  // The on-demand digest (FR-33, AC-51): the same code the daily job calls.
  router.post('/notification-digest', async (req, res) => {
    const result = await dependencies.digest.sendOnDemand(actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  return router;
}
