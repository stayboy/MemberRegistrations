import express, { Router, type NextFunction, type Request, type Response } from 'express';
import { z } from 'zod';
import { actorOf } from '../actor.js';
import { PdfTooLargeError, UnsupportedPdfError, ValidationError } from '../errors/domain-errors.js';
import { MEDIA_PDF_MAX_BYTES } from '../domain/occurrence-media.js';
import { mediaTypeOf } from '../domain/photos.js';
import {
  markOccurrenceOpenInputSchema,
  occurrenceMediaCreateSchema,
  occurrenceMediaPatchSchema,
  occurrenceMediaPdfQuerySchema,
  occurrenceMediaPdfReplaceQuerySchema,
  occurrenceMediaPostInputSchema,
  occurrenceMediaReplaceSchema,
  occurrenceMediaWithdrawInputSchema,
  setScheduledOpenInputSchema,
  subActivityCancelInputSchema,
  subActivityCreateInputSchema,
  subActivityUpdateInputSchema,
  triggerPreviewQuerySchema,
  voidOccurrenceOpenInputSchema,
} from '../schemas/occurrence-media.js';
import {
  accessCodeIssueInputSchema,
  accessCodeVoidInputSchema,
} from '../schemas/occurrence-access.js';
import type { OccurrenceOpenRepository } from '../repos/occurrence-openings.js';
import type { OccurrenceSubActivityRepository } from '../repos/occurrence-sub-activities.js';
import type { OccurrenceMediaRepository } from '../repos/occurrence-media.js';
import type { OccurrenceAccessCodeRepository } from '../repos/occurrence-access-codes.js';
import { previewTrigger } from '../repos/occurrence-triggers.js';

const eventIdSchema = z.string().uuid();
const occurrenceIdSchema = z.string().uuid();
const subActivityIdSchema = z.string().uuid();
const mediaIdSchema = z.string().uuid();
const codeIdSchema = z.string().uuid();

const pdfParser = express.raw({ type: 'application/pdf', limit: MEDIA_PDF_MAX_BYTES });

function assertMediaContentType(req: Request): void {
  const type = mediaTypeOf(req.header('content-type'));
  if (type !== '' && type !== 'application/json' && type !== 'application/pdf') {
    throw new UnsupportedPdfError(
      'Occurrence media accepts an HTTPS link (application/json) or an application/pdf upload',
    );
  }
}

function parsePdfBody(req: Request, res: Response, next: NextFunction): void {
  pdfParser(req, res, (error?: unknown) => {
    if ((error as { type?: string } | undefined)?.type === 'entity.too.large') {
      next(new PdfTooLargeError());
      return;
    }
    next(error);
  });
}

function isPdfRequest(req: Request): boolean {
  return mediaTypeOf(req.header('content-type')) === 'application/pdf';
}

function pdfBytes(req: Request): Uint8Array {
  const body: unknown = req.body;
  if (!Buffer.isBuffer(body)) {
    throw new UnsupportedPdfError('The PDF body was not received as a raw application/pdf payload');
  }
  return new Uint8Array(body);
}

/**
 * Officer occurrence commands (member-registrations-event-occurrence-media.md
 * Q4–Q8, Q15–Q18, Q21–Q22): Mark opened, scheduled open, void, sub-activities,
 * media draft/edit/replace/Post/withdraw and Copy to future occurrences,
 * trigger preview and the acknowledgement-bearing commits. Every write names
 * its actor through X-Actor-Id; every response is no-store.
 */
export function occurrenceMediaRouter(dependencies: {
  openings: OccurrenceOpenRepository;
  subActivities: OccurrenceSubActivityRepository;
  media: OccurrenceMediaRepository;
  accessCodes: OccurrenceAccessCodeRepository;
  /** Preview reads the same database; the openings/media repos share it. */
  preview: (
    eventId: string,
    occurrenceId: string,
    kind: Parameters<typeof previewTrigger>[2],
  ) => Promise<unknown>;
}): Router {
  const router = Router();
  router.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  // -- trigger preview -------------------------------------------------------
  router.get('/:eventId/occurrences/:occurrenceId/trigger-preview', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const query = triggerPreviewQuerySchema.parse(req.query);
    res.json(await dependencies.preview(eventId, occurrenceId, query.kind));
  });

  // -- opened facts ----------------------------------------------------------
  router.get('/:eventId/occurrences/:occurrenceId/open', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    res.json(await dependencies.openings.read(eventId, occurrenceId));
  });

  router.post('/:eventId/occurrences/:occurrenceId/open', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const input = markOccurrenceOpenInputSchema.parse(req.body ?? {});
    res
      .status(201)
      .json(await dependencies.openings.markOpened(eventId, occurrenceId, input, actorOf(req)));
  });

  router.put('/:eventId/occurrences/:occurrenceId/open-schedule', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const input = setScheduledOpenInputSchema.parse(req.body ?? {});
    res.json(
      await dependencies.openings.setScheduledOpen(
        eventId,
        occurrenceId,
        input.scheduledFor,
        actorOf(req),
      ),
    );
  });

  router.delete('/:eventId/occurrences/:occurrenceId/open-schedule', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    res.json(await dependencies.openings.clearScheduledOpen(eventId, occurrenceId, actorOf(req)));
  });

  router.post('/:eventId/occurrences/:occurrenceId/open/void', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const input = voidOccurrenceOpenInputSchema.parse(req.body ?? {});
    res.json(await dependencies.openings.voidOpen(eventId, occurrenceId, input, actorOf(req)));
  });

  // -- sub-activities --------------------------------------------------------
  router.get('/:eventId/occurrences/:occurrenceId/sub-activities', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    res.json({ items: await dependencies.subActivities.list(eventId, occurrenceId) });
  });

  router.post('/:eventId/occurrences/:occurrenceId/sub-activities', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const input = subActivityCreateInputSchema.parse(req.body ?? {});
    const created = await dependencies.subActivities.create(
      eventId,
      occurrenceId,
      input,
      actorOf(req),
    );
    res
      .setHeader(
        'Location',
        `/v1/events/${encodeURIComponent(eventId)}/occurrences/${encodeURIComponent(occurrenceId)}/sub-activities/${encodeURIComponent(created.id)}`,
      )
      .status(201)
      .json(created);
  });

  router.patch(
    '/:eventId/occurrences/:occurrenceId/sub-activities/:subActivityId',
    async (req, res) => {
      const eventId = eventIdSchema.parse(req.params.eventId);
      const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
      const subActivityId = subActivityIdSchema.parse(req.params.subActivityId);
      const input = subActivityUpdateInputSchema.parse(req.body ?? {});
      res.json(
        await dependencies.subActivities.update(
          eventId,
          occurrenceId,
          subActivityId,
          input,
          actorOf(req),
        ),
      );
    },
  );

  router.post(
    '/:eventId/occurrences/:occurrenceId/sub-activities/:subActivityId/cancel',
    async (req, res) => {
      const eventId = eventIdSchema.parse(req.params.eventId);
      const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
      const subActivityId = subActivityIdSchema.parse(req.params.subActivityId);
      const input = subActivityCancelInputSchema.parse(req.body ?? {});
      res.json(
        await dependencies.subActivities.cancel(
          eventId,
          occurrenceId,
          subActivityId,
          input,
          actorOf(req),
        ),
      );
    },
  );

  // -- occurrence media ------------------------------------------------------
  router.get('/:eventId/occurrences/:occurrenceId/media', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    res.json({ items: await dependencies.media.list(eventId, occurrenceId) });
  });

  router.post('/:eventId/occurrences/:occurrenceId/media', parsePdfBody, async (req, res) => {
    assertMediaContentType(req);
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const actor = actorOf(req);
    let result;
    if (isPdfRequest(req)) {
      const query = occurrenceMediaPdfQuerySchema.parse(req.query);
      result = await dependencies.media.create(
        eventId,
        occurrenceId,
        {
          kind: 'pdf',
          title: query.title,
          description: query.description ?? undefined,
          subActivityId: query.subActivityId ?? null,
          visibleUntil: query.visibleUntil ?? null,
          copyToFutureOccurrences:
            query.copyToFutureOccurrences === 'true' || query.copyToFutureOccurrences === true,
          bytes: pdfBytes(req),
          contentType: req.header('content-type'),
        },
        actor,
      );
    } else {
      const parsed = occurrenceMediaCreateSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        const kindIssue = parsed.error.issues.find((issue) => issue.path[0] === 'kind');
        if (kindIssue) {
          throw new ValidationError(
            'kind: send application/json for a link or application/pdf for a PDF upload',
            'validation_error',
          );
        }
        throw parsed.error;
      }
      result = await dependencies.media.create(
        eventId,
        occurrenceId,
        { ...parsed.data, kind: 'link' },
        actor,
      );
    }
    res
      .setHeader(
        'Location',
        `/v1/events/${encodeURIComponent(eventId)}/occurrences/${encodeURIComponent(occurrenceId)}/media/${encodeURIComponent(result.item.id)}`,
      )
      .status(201)
      .json(result);
  });

  router.patch('/:eventId/occurrences/:occurrenceId/media/:mediaId', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const mediaId = mediaIdSchema.parse(req.params.mediaId);
    const input = occurrenceMediaPatchSchema.parse(req.body ?? {});
    res.json(await dependencies.media.patch(eventId, occurrenceId, mediaId, input, actorOf(req)));
  });

  router.post(
    '/:eventId/occurrences/:occurrenceId/media/:mediaId/replace',
    parsePdfBody,
    async (req, res) => {
      assertMediaContentType(req);
      const eventId = eventIdSchema.parse(req.params.eventId);
      const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
      const mediaId = mediaIdSchema.parse(req.params.mediaId);
      const actor = actorOf(req);
      let result;
      if (isPdfRequest(req)) {
        const query = occurrenceMediaPdfReplaceQuerySchema.parse(req.query);
        result = await dependencies.media.replace(
          eventId,
          occurrenceId,
          mediaId,
          {
            kind: 'pdf',
            bytes: pdfBytes(req),
            contentType: req.header('content-type'),
            ...(query.title !== undefined ? { title: query.title } : {}),
            ...(query.description !== undefined ? { description: query.description } : {}),
          },
          actor,
        );
      } else {
        const parsed = occurrenceMediaReplaceSchema.parse(req.body ?? {});
        result = await dependencies.media.replace(
          eventId,
          occurrenceId,
          mediaId,
          { ...parsed, kind: 'link' },
          actor,
        );
      }
      res.json(result);
    },
  );

  router.post('/:eventId/occurrences/:occurrenceId/media/:mediaId/post', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const mediaId = mediaIdSchema.parse(req.params.mediaId);
    const input = occurrenceMediaPostInputSchema.parse(req.body ?? {});
    res.json(await dependencies.media.post(eventId, occurrenceId, mediaId, input, actorOf(req)));
  });

  router.post('/:eventId/occurrences/:occurrenceId/media/:mediaId/withdraw', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const mediaId = mediaIdSchema.parse(req.params.mediaId);
    const input = occurrenceMediaWithdrawInputSchema.parse(req.body ?? {});
    res.json(
      await dependencies.media.withdraw(eventId, occurrenceId, mediaId, input, actorOf(req)),
    );
  });

  // -- occurrence access codes ----------------------------------------------
  router.get('/:eventId/occurrences/:occurrenceId/access-codes', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    res.json({ items: await dependencies.accessCodes.list(eventId, occurrenceId) });
  });

  router.post('/:eventId/occurrences/:occurrenceId/access-codes', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const input = accessCodeIssueInputSchema.parse(req.body ?? {});
    const actor = actorOf(req);
    const result = await dependencies.accessCodes.issue(eventId, occurrenceId, input, actor);
    res.status(201).json(result);
  });

  router.post('/:eventId/occurrences/:occurrenceId/access-codes/:codeId/void', async (req, res) => {
    const eventId = eventIdSchema.parse(req.params.eventId);
    const occurrenceId = occurrenceIdSchema.parse(req.params.occurrenceId);
    const codeId = codeIdSchema.parse(req.params.codeId);
    const input = accessCodeVoidInputSchema.parse(req.body ?? {});
    const actor = actorOf(req);
    res.json(await dependencies.accessCodes.void(eventId, occurrenceId, codeId, input, actor));
  });

  return router;
}
