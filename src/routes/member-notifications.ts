import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { memberNoParamSchema } from '../schemas/common.js';
import { notificationPreferenceRevokeInputSchema } from '../schemas/notifications.js';
import type { NotificationDeliveryRepository } from '../repos/notification-deliveries.js';
import type { NotificationPreferenceRepository } from '../repos/notification-preferences.js';

const preferenceIdSchema = z.string().uuid();

/** A query value the client may send as absent or empty as well as present. */
function optional(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * One member's notification record, opened from the Deliveries sub-page
 * (N-12; FR-50, FR-51; AC-54, AC-55). Reads never write: only the member's own
 * read marks a message read. The lifts require the member's authorisation pair
 * and revoke the row rather than delete it; every read here is personal data
 * and answers `Cache-Control: no-store`.
 */
export function memberNotificationsRouter(dependencies: {
  deliveries: NotificationDeliveryRepository;
  preferences: NotificationPreferenceRepository;
}): Router {
  const router = Router();

  // The member inbox (FR-51, AC-48): pending first, then read, rendered bodies.
  router.get('/:memberNo/notifications', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const page = await dependencies.preferences.inboxFor(memberNo, optional(req.query.cursor));
    res.setHeader('Cache-Control', 'no-store');
    res.json(page);
  });

  // The drawer's Deliveries tab (FR-51), grouped by event through eventId.
  router.get('/:memberNo/notification-deliveries', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const page = await dependencies.deliveries.pageForMember(memberNo, optional(req.query.cursor));
    res.setHeader('Cache-Control', 'no-store');
    res.json(page);
  });

  // The cadence line and the live mutes and blocks (FR-51, AC-54).
  router.get('/:memberNo/notification-settings', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const settings = await dependencies.preferences.settingsFor(memberNo);
    res.setHeader('Cache-Control', 'no-store');
    res.json(settings);
  });

  // Lift a live mute (FR-50, AC-54): the authorisation pair required.
  router.post('/:memberNo/notification-mutes/:id/revoke', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const id = preferenceIdSchema.parse(req.params.id);
    const input = notificationPreferenceRevokeInputSchema.parse(req.body);
    const result = await dependencies.preferences.liftMute(
      memberNo,
      id,
      'admin',
      actorOf(req),
      input,
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  // Lift a live channel block (FR-50, AC-54); the unconfigured channel is unaffected.
  router.post('/:memberNo/channel-blocks/:id/revoke', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const id = preferenceIdSchema.parse(req.params.id);
    const input = notificationPreferenceRevokeInputSchema.parse(req.body);
    const result = await dependencies.preferences.liftBlock(
      memberNo,
      id,
      'admin',
      actorOf(req),
      input,
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  return router;
}
