import { Router, type Request, type Response } from 'express';
import { z } from 'zod';
import { mediaShortHostname } from '../domain/occurrence-media.js';
import { sendProblem } from '../errors/problem.js';
import type { OccurrenceMediaRepository } from '../repos/occurrence-media.js';

/** Legacy `/m/<16-hex>` or full `/m/<64-hex>`; anything else is a 404. */
const tokenSchema = z.string().regex(/^[a-f0-9]{16,64}$/);

type ResolvedMedia = Awaited<ReturnType<OccurrenceMediaRepository['resolvePublic']>>;

/** One response for every public media route: same statuses, headers and bytes. */
export function sendResolvedMedia(res: Response, resolved: ResolvedMedia): void {
  if (resolved.status === 'not_found') {
    res.setHeader('Cache-Control', 'no-store');
    sendProblem(res, 404, 'Not Found', 'No media has that token', 'media_not_found');
    return;
  }
  if (resolved.status === 'gone') {
    res.setHeader('Cache-Control', 'no-store');
    sendProblem(res, 410, 'Gone', 'That media is no longer available', 'media_gone');
    return;
  }
  if (resolved.status === 'redirect') {
    res.setHeader('Cache-Control', 'no-store');
    res.redirect(302, resolved.target);
    return;
  }
  res.setHeader('Content-Type', 'application/pdf');
  res.setHeader('Content-Disposition', 'attachment');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Cache-Control', 'private, no-store');
  res.status(200).end(Buffer.from(resolved.bytes));
}

/**
 * One per-client-IP fixed-window limiter shared by both public media surfaces
 * (60/min/IP, Postgres-backed, key `m:<ip>`). Every outcome counts, including
 * 404 and 410; over the limit answers 429 `rate_limited` with `no-store` and
 * never echoes the token.
 */
function rateLimitMiddleware(media: OccurrenceMediaRepository) {
  return async (req: Request, res: Response, next: () => void): Promise<void> => {
    const ip = req.ip ?? 'unknown';
    if (!(await media.consumePublicRateLimit(ip))) {
      res.setHeader('Cache-Control', 'no-store');
      sendProblem(
        res,
        429,
        'Too Many Requests',
        'Too many media requests from this address. Try again shortly.',
        'rate_limited',
      );
      return;
    }
    next();
  };
}

/**
 * The public capability route `/m/{token}` (Q17): outside `/v1` exactly like
 * `/fliers/*`, the unguessable token is the only credential and no member data
 * is ever returned. Legacy 16-hex prefixes and full 64-hex tokens stay live
 * permanently through the same resolver and rate limiter.
 */
export function publicMediaRouter(media: OccurrenceMediaRepository): Router {
  const router = Router();
  router.use(rateLimitMiddleware(media));

  router.get('/:token', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const parsed = tokenSchema.safeParse(req.params.token);
    if (!parsed.success) {
      sendResolvedMedia(res, { status: 'not_found' });
      return;
    }
    sendResolvedMedia(res, await media.resolvePublic(parsed.data));
  });

  return router;
}

/** First path segments owned by other routes or the SPA, never a short code. */
const RESERVED_SHORT_SEGMENTS = new Set([
  'v1',
  'm',
  'auth',
  'gateway',
  'ussd',
  'dev',
  'health',
  'openapi.json',
  'fliers',
  'f',
  'portal',
  'assets',
  'favicon.ico',
  'robots.txt',
]);

/**
 * The shortened first-party route on the configured short host root
 * (`/:code`, never under `/m`). A request is handled only when its hostname is
 * the configured short host and its path is one single segment that is not a
 * reserved route or a static/SPA path, so `/v1`, `/m`, `/auth`, `/gateway` and
 * assets are never swallowed. Any candidate that decodes to an invalid code
 * answers the same `404 media_not_found`, and a valid code resolves through
 * the same live resolver and limiter as `/m/{token}`.
 */
export function publicShortMediaRouter(
  media: OccurrenceMediaRepository,
  mediaShortBaseUrl: string,
): Router {
  const router = Router();
  const shortHostname = mediaShortHostname(mediaShortBaseUrl);

  router.use((req, _res, next) => {
    // `next('router')` leaves the short-host router entirely, so the limiter
    // below never runs for another host, a reserved path or an asset/SPA path.
    if ((req.hostname ?? '').toLowerCase() !== shortHostname) {
      next('router');
      return;
    }
    const path = req.path;
    if (path === '/' || path.endsWith('/')) {
      next('router');
      return;
    }
    const segment = path.slice(1);
    if (segment.length === 0 || segment.includes('/') || segment.includes('.')) {
      next('router');
      return;
    }
    if (RESERVED_SHORT_SEGMENTS.has(segment.toLowerCase())) {
      next('router');
      return;
    }
    next();
  });
  router.use(rateLimitMiddleware(media));

  router.get('/:code', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const code = req.params.code ?? '';
    sendResolvedMedia(res, await media.resolvePublicByCode(code));
  });

  return router;
}
