import { Router, type Response } from 'express';
import { z } from 'zod';
import { sendProblem } from '../errors/problem.js';
import type { NotificationPlanRepository } from '../repos/notification-plans.js';

const tokenSchema = z.string().regex(/^[a-f0-9]{64}$/, 'the flier token is not well formed');
/** The short form: any prefix of at least 16 hex characters (N-9). */
const prefixSchema = z
  .string()
  .regex(/^[a-f0-9]{16,64}$/, 'the flier token prefix is not well formed');

interface LoadedFlier {
  bytes: Uint8Array;
  contentType: string;
  byteSize: number;
}

/** The one response both public poster routes share (N-9). */
function sendFlier(res: Response, flier: LoadedFlier | null): void {
  if (!flier) {
    sendProblem(res, 404, 'Not Found', 'No flier has that token', 'flier_not_found');
    return;
  }
  res.setHeader('Content-Type', flier.contentType);
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Content-Disposition', 'inline');
  res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
  // Helmet's default is `same-origin`, which would stop a mail client from
  // rendering the poster it was sent; this asset is public and image-only.
  res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin');
  res.status(200).end(Buffer.from(flier.bytes));
}

/**
 * The public, unauthenticated image (N-9, FR-22): outside `/v1`, as `/ussd/*`
 * is, and immutable because a token names one object for ever. The app streams
 * from the configured store, so no bucket is ever exposed directly.
 *
 * The officer's design verbs live on the plan (`/v1/events/{eventId}/
 * notification-plan/designs/{key}`, 0043); legacy template rows keep serving
 * here as token-only history.
 */
export function publicFliersRouter(repo: NotificationPlanRepository): Router {
  const router = Router();

  router.get('/:token', async (req, res) => {
    const parsed = tokenSchema.safeParse(req.params.token);
    if (!parsed.success) return sendFlier(res, null);
    sendFlier(res, await repo.loadFlier(parsed.data));
  });

  return router;
}

/**
 * The short first-party form SMS and the derived inbox render (N-9): the same
 * poster for any token prefix of at least sixteen hex characters matching
 * exactly one stored flier, `404` otherwise. No bearer, no stored code and no
 * third party, so a preview stays provider-free.
 */
export function publicShortFliersRouter(repo: NotificationPlanRepository): Router {
  const router = Router();

  router.get('/:token', async (req, res) => {
    const parsed = prefixSchema.safeParse(req.params.token);
    if (!parsed.success) return sendFlier(res, null);
    sendFlier(res, await repo.loadFlierByPrefix(parsed.data));
  });

  return router;
}
