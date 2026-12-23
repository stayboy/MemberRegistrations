import { Router } from 'express';
import { z } from 'zod';
import { memberNoParamSchema } from '../schemas/common.js';
import type { OccurrenceMediaRepository } from '../repos/occurrence-media.js';

const occurrenceIdSchema = z.string().uuid();

/**
 * The member-scoped occurrence media read (Q19, Q20): identified member, the
 * occurrence audience at its date, A-4 direct guardian for a minor; hidden or
 * unauthorised occurrences answer the same 404. Anonymous callers have no
 * listing. Every response carries `Cache-Control: no-store`.
 */
export function memberOccurrenceMediaRouter(media: OccurrenceMediaRepository): Router {
  const router = Router();
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  router.get('/:memberNo/occurrences/:occurrenceId/media', async (req, res) => {
    const memberNo = memberNoParamSchema.parse(req.params.memberNo);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    res.json(await media.memberMedia(memberNo, occurrenceId));
  });

  return router;
}
