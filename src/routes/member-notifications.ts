import { Router } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { ValidationError } from '../errors/domain-errors.js';
import { memberNoParamSchema } from '../schemas/common.js';
import {
  NOTIFICATION_DELIVERY_STATUS_FILTERS,
  notificationCadenceWriteSchema,
  notificationChannelBlockCreateSchema,
  notificationMuteCreateSchema,
  notificationPreferenceRevokeInputSchema,
} from '../schemas/notifications.js';
import type { NotificationDeliveryRepository } from '../repos/notification-deliveries.js';
import type { NotificationPreferenceRepository } from '../repos/notification-preferences.js';

const preferenceIdSchema = z.string().uuid();

/** The member history's status filter: the grid's five stored plus two derived. */
const deliveryStatusSchema = z.enum(NOTIFICATION_DELIVERY_STATUS_FILTERS);

/** The inbox read's `?limit=`: the contract's 1-100 window, 50 when absent. */
const inboxLimitSchema = z.coerce.number().int().min(1).max(100).optional();

/** A query value the client may send as absent or empty as well as present. */
function optional(value: unknown): string | undefined {
  return typeof value === 'string' && value.length > 0 ? value : undefined;
}

/**
 * A strict body whose closed sets carry their own refusal codes (N-10, Q2).
 * A **sole** issue on a named field maps to the code in `codes`, unless the
 * submitted value is the wrong type: `reason: null` or `cadence: 123` stays
 * the generic `422 validation_error`, because a wrong type is not a bad value
 * in a closed set. Zod 4 reports an enum failure as `invalid_value` whether
 * the value is out of set or the wrong type, so the field's expected primitive
 * comes from the map rather than the issue's code alone. Any other failure -
 * no issues, more than one, or an unmapped path - rethrows the `ZodError`. The
 * repository keeps its own guards for the in-process USSD call.
 */
function parseWithCodes<T extends z.ZodType>(
  schema: T,
  body: unknown,
  codes: Record<string, { code: string; type: 'string' | 'number' }>,
): z.infer<T> {
  const parsed = schema.safeParse(body);
  if (parsed.success) return parsed.data;
  const [issue] = parsed.error.issues;
  const field = issue?.path[0];
  const named = typeof field === 'string' ? codes[field] : undefined;
  const submitted =
    typeof field === 'string' && body !== null && typeof body === 'object'
      ? (body as Record<string, unknown>)[field]
      : undefined;
  if (
    parsed.error.issues.length === 1 &&
    typeof field === 'string' &&
    named &&
    issue.code !== 'invalid_type' &&
    typeof submitted === named.type
  ) {
    throw new ValidationError(`${field}: ${issue.message}`, named.code);
  }
  throw parsed.error;
}

const CADENCE_CODES = { cadence: { code: 'invalid_cadence', type: 'string' } } as const;
const MUTE_CODES = {
  scopeType: { code: 'invalid_scope_type', type: 'string' },
  durationDays: { code: 'invalid_duration', type: 'number' },
} as const;
const BLOCK_CODES = {
  channel: { code: 'invalid_channel', type: 'string' },
  durationDays: { code: 'invalid_duration', type: 'number' },
  reason: { code: 'reason_too_long', type: 'string' },
} as const;

/**
 * One member's notification record, opened from the Deliveries sub-page
 * (N-12; FR-50, FR-51; AC-54, AC-55). Reads never write: only the member's own
 * read marks a message read. The five writes pass `'admin'` and the actor from
 * `X-Actor-Id` - never a client-supplied value - and the three preference
 * writes land in `notification_preference_events`; the two read marks write no
 * audit row, so `read_at` is their only record (N-10; Q5). The lifts require
 * the member's authorisation pair and revoke the row rather than delete it.
 * Every read and write here is personal data and answers
 * `Cache-Control: no-store`.
 */
export function memberNotificationsRouter(dependencies: {
  deliveries: NotificationDeliveryRepository;
  preferences: NotificationPreferenceRepository;
}): Router {
  const router = Router();

  // The member inbox (FR-51, AC-48): pending first, then read, rendered bodies.
  router.get('/:memberNo/notifications', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const limit = inboxLimitSchema.parse(req.query.limit);
    const page = await dependencies.preferences.inboxFor(
      memberNo,
      optional(req.query.cursor),
      limit,
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json(page);
  });

  // Mark every pending message read; the response is the number marked (N-10).
  // Registered before the `:id` read so the literal segment is unshadowed.
  router.post('/:memberNo/notifications/read-all', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const result = await dependencies.preferences.readAll(memberNo);
    res.setHeader('Cache-Control', 'no-store');
    res.json(result);
  });

  // Mark one message read (N-10): idempotent, so a repeat keeps the first
  // `read_at` and answers the same message, and no audit row is written.
  router.post('/:memberNo/notifications/:id/read', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const id = preferenceIdSchema.parse(req.params.id);
    const message = await dependencies.preferences.markRead(memberNo, id);
    res.setHeader('Cache-Control', 'no-store');
    res.json(message);
  });

  // The drawer's Deliveries tab (FR-51), grouped by event through eventId.
  // `status` accepts the same five stored statuses and the two derived
  // `queued`/`retryable` options as the grid, scoped to this member; without it
  // the tab keeps the member's full history.
  router.get('/:memberNo/notification-deliveries', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const statusRaw = optional(req.query.status);
    const status = statusRaw === undefined ? undefined : deliveryStatusSchema.parse(statusRaw);
    const page = await dependencies.deliveries.pageForMember(
      memberNo,
      optional(req.query.cursor),
      status,
    );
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

  // Set the cadence (N-10, FR-26); audited. An out-of-set value is a 422
  // invalid_cadence, not the generic validation_error.
  router.put('/:memberNo/notification-settings', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const input = parseWithCodes(notificationCadenceWriteSchema, req.body, CADENCE_CODES);
    const settings = await dependencies.preferences.updateSettings(
      memberNo,
      input,
      'admin',
      actorOf(req),
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json(settings);
  });

  // Mute an event or a period (N-10, FR-27); audited. The scope's own name and
  // its existence are the repository's, so an unknown scope is event_not_found
  // or period_not_found, and the narrowing's own refusals are the repository's
  // too: kinds without an event scope are `422 invalid_mute_narrowing` and an
  // empty list is `422 invalid_kinds` (the scope is what decides them).
  // The authorisation pair travels together - one without the other is the
  // generic `422 validation_error`, never a named refusal.
  router.post('/:memberNo/notification-mutes', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const input = parseWithCodes(notificationMuteCreateSchema, req.body, MUTE_CODES);
    const row = await dependencies.preferences.createMute(memberNo, input, 'admin', actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(row);
  });

  // Block a channel (N-10, FR-28): the repository writes the system notice and
  // sends it once after the commit; audited, with the same authorisation pair
  // an officer's mute carries.
  router.post('/:memberNo/channel-blocks', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const input = parseWithCodes(notificationChannelBlockCreateSchema, req.body, BLOCK_CODES);
    const row = await dependencies.preferences.createBlock(memberNo, input, 'admin', actorOf(req));
    res.setHeader('Cache-Control', 'no-store');
    res.status(201).json(row);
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
