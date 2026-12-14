import { z } from 'zod';
import { dateStringSchema } from './common.js';
import {
  notificationAcknowledgementInputSchema,
  notificationOpenedPlanSchema,
} from './notifications.js';

export const ministryInputSchema = z.object({
  code: z.string().min(2).max(16),
  name: z.string().min(1).max(100),
  description: z.string().max(500).nullable().optional(),
});

export const ministryUpdateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  description: z.string().max(500).nullable().optional(),
  active: z.boolean().optional(),
});

export const ministrySchema = z.object({
  code: z.string(),
  name: z.string(),
  description: z.string().nullable(),
  active: z.boolean(),
});

export const scheduleInputSchema = z.object({
  effectiveFrom: dateStringSchema,
  rrule: z.string().min(6).max(200),
  endsOn: dateStringSchema.nullable().optional(),
});

export const createSeriesSchema = z.object({
  name: z.string().min(1).max(120),
  ministryCode: z.string().min(2).max(16).nullable().optional(),
  presbyterOnly: z.boolean().default(false),
  timezone: z.string().min(1).max(64).optional(),
  description: z.string().max(500).nullable().optional(),
  schedule: scheduleInputSchema,
});

export const updateSeriesSchema = z.object({
  name: z.string().min(1).max(120).optional(),
  ministryCode: z.string().min(2).max(16).nullable().optional(),
  presbyterOnly: z.boolean().optional(),
  timezone: z.string().min(1).max(64).optional(),
  description: z.string().max(500).nullable().optional(),
  archived: z.boolean().optional(),
  /**
   * FR-98's series door: `archived: false` activates the series' event and runs
   * the plan opening, so the save carries the same pick and typed
   * acknowledgement the event's activation does. Both are read **only** on the
   * `archived -> active` save and ignored on any other update.
   */
  templateId: z.string().uuid().optional(),
  acknowledgement: notificationAcknowledgementInputSchema.optional(),
});

export const scheduleSchema = z.object({
  effectiveFrom: z.string(),
  rrule: z.string(),
  endsOn: z.string().nullable(),
});

export const seriesExceptionInputSchema = z.object({
  date: dateStringSchema,
  kind: z.enum(['cancelled', 'extra']),
  note: z.string().max(200).nullable().optional(),
});

export const seriesSchema = z.object({
  id: z.string(),
  name: z.string(),
  ministry: z.object({ code: z.string(), name: z.string() }).nullable(),
  presbyterOnly: z.boolean(),
  timezone: z.string(),
  description: z.string().nullable(),
  archivedAt: z.string().nullable(),
  schedules: z.array(scheduleSchema),
  exceptions: z.array(
    z.object({
      date: z.string(),
      kind: z.enum(['cancelled', 'extra']),
      note: z.string().nullable(),
    }),
  ),
});

/**
 * The series `PUT` answer: the series, plus the summary of a plan an unarchive
 * opened (FR-98). `openedPlan` is null when the save opened nothing - a
 * non-unarchive edit, an already-active series, or a save that held.
 */
export const seriesWriteSchema = seriesSchema.extend({
  openedPlan: notificationOpenedPlanSchema.nullable(),
});

export const occurrenceListSchema = z.object({
  seriesId: z.string(),
  from: z.string(),
  to: z.string(),
  dates: z.array(z.string()),
});

export const seriesSummaryQuerySchema = z.object({
  from: dateStringSchema,
  to: dateStringSchema,
});

/**
 * The series window summary (FR-6). `rate` is present/expected over held
 * member-tracking sessions, null when expected is 0; headcount-only sessions
 * are a count and never enter the ratio.
 */
export const seriesSummarySchema = z.object({
  from: dateStringSchema,
  to: dateStringSchema,
  nextOccurrence: dateStringSchema.nullable(),
  attendance: z.object({
    memberSessions: z.object({
      held: z.number().int(),
      expected: z.number().int(),
      present: z.number().int(),
      rate: z.number().nullable(),
    }),
    lastHeld: z
      .object({
        date: dateStringSchema,
        expected: z.number().int(),
        present: z.number().int(),
      })
      .nullable(),
    headcountSessions: z.object({ held: z.number().int() }),
    cancelled: z.number().int(),
    upcoming: z.number().int(),
  }),
  offerings: z.object({
    attachedCount: z.number().int(),
    currency: z.string(),
    paidMinor: z.number().int(),
    pledgedMinor: z.number().int(),
    outstandingMinor: z.number().int(),
    countedMinor: z.number().int(),
    visitors: z.object({ count: z.number().int(), paidMinor: z.number().int() }),
  }),
});

export type SeriesSummary = z.infer<typeof seriesSummarySchema>;
export type SeriesSummaryQuery = z.infer<typeof seriesSummaryQuerySchema>;
