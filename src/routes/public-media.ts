import { Router } from 'express';
import { z } from 'zod';
import { sendProblem } from '../errors/problem.js';
import type { OccurrenceMediaRepository } from '../repos/occurrence-media.js';

/** Short `/m/<16-hex>` or full `/m/<64-hex>`; anything else is a 404. */
const tokenSchema = z.string().regex(/^[a-f0-9]{16,64}$/);

/**
 * The public capability route `/m/{token}` (Q17): outside `/v1` exactly like
 * `/fliers/*`, the unguessable token is the only credential and no member data
 * is ever returned. A PDF streams as an attachment with `nosniff` and
 * `private, no-store`; a link answers a 302 to the stored HTTPS target after
 * the live token check. Withdrawn/expired answer 410; unknown, draft,
 * cancelled-occurrence or archived-event tokens answer 404.
 */
export function publicMediaRouter(media: OccurrenceMediaRepository): Router {
  const router = Router();

  router.get('/:token', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    const parsed = tokenSchema.safeParse(req.params.token);
    if (!parsed.success) {
      sendProblem(res, 404, 'Not Found', 'No media has that token', 'media_not_found');
      return;
    }
    const resolved = await media.resolvePublic(parsed.data);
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
  });

  return router;
}
