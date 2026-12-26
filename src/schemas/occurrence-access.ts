import { z } from 'zod';

/**
 * Verified anonymous access wire contract
 * (member-registrations-verified-anonymous-access.md, Q3–Q6, Q15–Q16).
 *
 * Occurrence-scoped access codes are issued, listed and voided by any
 * authenticated officer. The plaintext six-digit code appears only in the 201
 * issue response; list and void return metadata (including the masked
 * `codeHint`) and never the plaintext or hash.
 */

export const ACCESS_CODE_STATUSES = ['active', 'expired', 'voided'] as const;
export type AccessCodeStatus = (typeof ACCESS_CODE_STATUSES)[number];

export const accessCodeStatusSchema = z.enum(ACCESS_CODE_STATUSES);

const instantSchema = z
  .string()
  .datetime({ offset: true })
  .describe('An ISO-8601 instant with an offset.');

export const accessCodeSchema = z
  .object({
    id: z.string(),
    occurrenceId: z.string(),
    status: accessCodeStatusSchema.describe(
      'Derived status: voided when voided, else expired when expiresAt <= now, else active.',
    ),
    issuedBy: z.string(),
    issuedAt: z.string(),
    expiresAt: z.string(),
    voidedAt: z.string().nullable(),
    voidedBy: z.string().nullable(),
    voidReason: z.string().nullable(),
    redemptionCount: z.number().int().nonnegative(),
    lastRedeemedAt: z.string().nullable(),
    codeHint: z
      .string()
      .nullable()
      .describe(
        'Masked display hint `NN***N` (e.g. `48***1`) derived from the plaintext at issue; `null` for pre-existing legacy rows (clients display `******`). The full plaintext is never listed or recoverable.',
      ),
  })
  .strict();
export type AccessCode = z.infer<typeof accessCodeSchema>;

export const accessCodeListSchema = z.object({ items: z.array(accessCodeSchema) }).strict();
export type AccessCodeList = z.infer<typeof accessCodeListSchema>;

export const accessCodeIssueInputSchema = z
  .object({
    expiresAt: instantSchema.optional(),
  })
  .strict();
export type AccessCodeIssueInput = z.infer<typeof accessCodeIssueInputSchema>;

export const accessCodeIssueResultSchema = z
  .object({
    code: z
      .string()
      .regex(/^[0-9]{6}$/, 'must be six ASCII digits')
      .describe('The six-digit plaintext code; shown once and never stored or listed.'),
    item: accessCodeSchema,
  })
  .strict();
export type AccessCodeIssueResult = z.infer<typeof accessCodeIssueResultSchema>;

export const accessCodeVoidInputSchema = z
  .object({
    reason: z.string().trim().min(1).max(500).optional(),
  })
  .strict();
export type AccessCodeVoidInput = z.infer<typeof accessCodeVoidInputSchema>;
