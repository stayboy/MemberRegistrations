import { z } from 'zod';

/** The admin USSD menu landing: derived domain/screen state and the audit trail. */
export const ussdMenuScreenSchema = z.object({
  key: z.string(),
  label: z.string(),
  blocked: z.boolean(),
});

export const ussdMenuDomainSchema = z.object({
  key: z.string(),
  label: z.string(),
  state: z.enum(['open', 'partial', 'blocked']),
  childCount: z.number().int().nonnegative(),
  blockedCount: z.number().int().nonnegative(),
  screens: z.array(ussdMenuScreenSchema),
});

export const ussdMenuAuditEntrySchema = z.object({
  id: z.string().uuid(),
  batchId: z.string().uuid(),
  domain: z.string(),
  domainLabel: z.string(),
  screenKey: z.string(),
  screenLabel: z.string(),
  blocked: z.boolean(),
  actor: z.string(),
  reason: z.string().nullable(),
  at: z.string(),
});

export const ussdMenuLandingSchema = z.object({
  domains: z.array(ussdMenuDomainSchema),
  audit: z.array(ussdMenuAuditEntrySchema),
  auditTotal: z.number().int().nonnegative(),
});

export const ussdMenuBlockInputSchema = z.object({
  screenKeys: z.array(z.string()),
  reason: z.string().nullable().optional(),
});

export const ussdMenuBlockResultSchema = z.object({
  blocked: z.array(z.string()),
  batchId: z.string().uuid(),
});

export const ussdMenuUnblockInputSchema = z.object({
  screenKey: z.string(),
});

export const ussdMenuUnblockResultSchema = z.object({
  unblocked: z.array(z.string()),
  batchId: z.string().uuid(),
});

export type UssdMenuLanding = z.infer<typeof ussdMenuLandingSchema>;
export type UssdMenuDomain = z.infer<typeof ussdMenuDomainSchema>;
export type UssdMenuAuditEntry = z.infer<typeof ussdMenuAuditEntrySchema>;
export type UssdMenuBlockInput = z.infer<typeof ussdMenuBlockInputSchema>;
export type UssdMenuBlockResult = z.infer<typeof ussdMenuBlockResultSchema>;
export type UssdMenuUnblockInput = z.infer<typeof ussdMenuUnblockInputSchema>;
export type UssdMenuUnblockResult = z.infer<typeof ussdMenuUnblockResultSchema>;
