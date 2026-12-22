import { z } from 'zod';
import { CONTACT_KINDS } from '../domain/contacts.js';
import {
  GENDERS,
  LIST_INCLUDES,
  RELATIONSHIP_TYPES,
  SUBSCRIPTION_KINDS,
  type Gender,
  type ListInclude,
} from '../repos/members.js';
import { dateStringSchema, memberNoParamSchema } from './common.js';

export const contactInputSchema = z.object({
  kind: z.enum(CONTACT_KINDS),
  value: z.string().min(1).max(256),
  displayOrder: z.number().int().min(1).max(999).optional(),
});

/** The person kind on reads; `archived` is derived from `archivedAt` (MR-34). */
export const MEMBERSHIP_STATUSES = ['visitor', 'active', 'archived'] as const;
/** `archived` is not a create or update value; the archive action owns it. */
export const MEMBERSHIP_WRITE_STATUSES = ['visitor', 'active'] as const;

export const membershipStatusSchema = z.enum(MEMBERSHIP_STATUSES);
export const membershipStatusInputSchema = z.enum(MEMBERSHIP_WRITE_STATUSES);

function isRealCalendarDate(value: string): boolean {
  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/**
 * `POST /v1/members` requires a real calendar date of birth, not in the future
 * (API AC-41; decision 27, 2026-12-19). Storage stays nullable for legacy rows,
 * the member import, `POST /v1/visitors` and USSD approval.
 */
export const createDobSchema = dateStringSchema
  .refine(isRealCalendarDate, 'must be a real calendar date')
  .refine((value) => value <= todayUtc(), 'must not be in the future');

/**
 * The create contract's three required personal fields (2026-12-19). The update
 * contract stays partial, while the owning add/edit form requires them on save.
 */
export const createMemberSchema = z.object({
  memberNo: memberNoParamSchema,
  firstName: z.string().min(1).max(100),
  lastName: z.string().min(1).max(100),
  otherNames: z.string().max(200).nullable().optional(),
  maidenName: z.string().max(100).nullable().optional(),
  alias: z.string().max(100).nullable().optional(),
  dob: createDobSchema,
  gender: z.enum(GENDERS),
  membershipStatus: membershipStatusInputSchema.default('active'),
  placeOfResidence: z.string().trim().min(1).max(200),
  addressLine: z.string().max(300).nullable().optional(),
  joinedOn: dateStringSchema.nullable().optional(),
  weddingOn: dateStringSchema.nullable().optional(),
  assemblyJoinedOn: dateStringSchema.nullable().optional(),
  cameFrom: z.string().max(200).nullable().optional(),
  movedOutOn: dateStringSchema.nullable().optional(),
  movedToAssembly: z.string().max(200).nullable().optional(),
  isPresbyter: z.boolean().optional(),
  presbyterRank: z.number().int().min(1).nullable().optional(),
  membershipCardNo: z.string().trim().max(32).nullable().optional(),
  /** The presbyter title, with the same rules the update contract already applies (MR-11). */
  titleCode: z.string().min(2).max(32).nullable().optional(),
  titledOn: dateStringSchema.nullable().optional(),
  contacts: z.array(contactInputSchema).max(20).optional(),
  ministries: z.array(z.string().min(2).max(16)).max(20).optional(),
  /**
   * Create only: the guardian of a member who records no own contact. Linked in
   * the same transaction as the member and its contacts (MR-38).
   */
  guardianMemberNo: memberNoParamSchema.nullable().optional(),
});

export const updateMemberSchema = z.object({
  firstName: z.string().min(1).max(100).optional(),
  lastName: z.string().min(1).max(100).optional(),
  otherNames: z.string().max(200).nullable().optional(),
  maidenName: z.string().max(100).nullable().optional(),
  alias: z.string().max(100).nullable().optional(),
  dob: dateStringSchema.nullable().optional(),
  gender: z.enum(GENDERS).optional(),
  membershipStatus: membershipStatusInputSchema.optional(),
  placeOfResidence: z.string().max(200).nullable().optional(),
  addressLine: z.string().max(300).nullable().optional(),
  joinedOn: dateStringSchema.nullable().optional(),
  weddingOn: dateStringSchema.nullable().optional(),
  assemblyJoinedOn: dateStringSchema.nullable().optional(),
  cameFrom: z.string().max(200).nullable().optional(),
  movedOutOn: dateStringSchema.nullable().optional(),
  movedToAssembly: z.string().max(200).nullable().optional(),
  isPresbyter: z.boolean().optional(),
  presbyterRank: z.number().int().min(1).nullable().optional(),
  titleCode: z.string().min(2).max(32).nullable().optional(),
  titledOn: dateStringSchema.nullable().optional(),
  membershipCardNo: z.string().trim().max(32).nullable().optional(),
});

/** Sets, replaces or clears the duty a member carries in one ministry. */
export const ministryPositionInputSchema = z.object({
  positionCode: z.string().min(2).max(32).nullable(),
});

export const relationshipInputSchema = z.object({
  relatedMemberNo: memberNoParamSchema,
  type: z.enum(RELATIONSHIP_TYPES),
  isDependent: z.boolean().optional(),
});

export const subscriptionInputSchema = z.object({
  kind: z.enum(SUBSCRIPTION_KINDS),
  scope: z.enum(['individual', 'household']),
  reference: z.string().max(100).nullable().optional(),
  startedOn: dateStringSchema.optional(),
  coveredMemberNos: z.array(memberNoParamSchema).max(50).optional(),
});

export const attendanceInputSchema = z.object({
  seriesId: z.string().uuid(),
  date: dateStringSchema,
});

export const listQuerySchema = z
  .object({
    q: z.string().min(1).max(100).optional(),
    contact: z.string().min(3).max(256).optional(),
    status: z.enum(['active', 'archived']).optional(),
    includeArchived: z
      .enum(['true', 'false'])
      .optional()
      .transform((value) => value === 'true'),
    unassigned: z
      .enum(['true'])
      .optional()
      .transform((value) => value === 'true'),
    /** Phase 1 (MR-40): list the adults who may become `forMemberNo`'s guardian. */
    guardianEligible: z
      .enum(['true'])
      .optional()
      .transform((value) => value === 'true'),
    forMemberNo: memberNoParamSchema.optional(),
    include: z
      .string()
      .optional()
      .transform((value) => {
        if (!value) return undefined;
        const parts = value
          .split(',')
          .map((part) => part.trim())
          .filter(Boolean);
        return [...new Set(parts)] as ListInclude[];
      }),
    seriesId: z.string().uuid().optional(),
    /** The parent id under its current name; `seriesId` is the transition alias. */
    eventId: z.string().uuid().optional(),
    limit: z.coerce.number().int().min(1).max(100).optional(),
    cursor: z.string().min(1).max(64).optional(),
  })
  .superRefine((query, ctx) => {
    for (const item of query.include ?? []) {
      if (!(LIST_INCLUDES as readonly string[]).includes(item)) {
        ctx.addIssue({
          code: 'custom',
          path: ['include'],
          message: `include must be one of: ${LIST_INCLUDES.join(', ')}`,
        });
      }
    }
    if (query.eventId && query.seriesId && query.eventId !== query.seriesId) {
      ctx.addIssue({
        code: 'custom',
        path: ['eventId'],
        message: 'eventId and seriesId must name the same parent when both are supplied',
      });
    }
    if (query.include?.includes('attendance') && !query.seriesId && !query.eventId) {
      ctx.addIssue({
        code: 'custom',
        path: ['seriesId'],
        message: 'seriesId is required when include=attendance',
      });
    }
    if (query.unassigned && query.status === 'archived') {
      ctx.addIssue({
        code: 'custom',
        path: ['unassigned'],
        message:
          'unassigned=true already implies active; it cannot be combined with status=archived',
      });
    }
  });

export const purgeSchema = z.object({
  confirm: z.string().min(1),
});

const contactSchema = z.object({
  id: z.string(),
  kind: z.enum(CONTACT_KINDS),
  value: z.string(),
  displayOrder: z.number().int(),
  ownerMemberNo: z.string(),
  linked: z.boolean(),
});

const ministryPositionSchema = z.object({
  code: z.string(),
  label: z.string(),
});

export const memberMinistrySchema = z.object({
  code: z.string(),
  name: z.string(),
  position: ministryPositionSchema.nullable(),
});

const presbyterTitleSchema = z.object({
  code: z.string(),
  label: z.string(),
  titledOn: z.string().nullable(),
});

const subscriptionSchema = z.object({
  id: z.string(),
  kind: z.enum(SUBSCRIPTION_KINDS).nullable(),
  scope: z.enum(['individual', 'household']),
  status: z.enum(['active', 'ended']),
  reference: z.string().nullable(),
  startedOn: z.string(),
  endedOn: z.string().nullable(),
  role: z.enum(['policyholder', 'covered']),
  policyholderMemberNo: z.string(),
  coveredMemberNos: z.array(z.string()),
});

const relationshipSchema = z.object({
  id: z.string(),
  type: z.enum(RELATIONSHIP_TYPES),
  isDependent: z.boolean(),
  memberNo: z.string(),
  name: z.string(),
  gender: z.enum(GENDERS),
  age: z.number().int().nullable(),
  archived: z.boolean(),
});

/** The member's current shepherd, from the same projection `/shepherding` uses. */
const detailShepherdSchema = z.object({
  memberNo: z.string(),
  name: z.string(),
  gender: z.enum(GENDERS),
  age: z.number().int().nullable(),
  assignedOn: z.string(),
});

/** All-time call counts for the member's shepherding history; null dates mean no such call. */
const detailCallsSchema = z.object({
  attempts: z.number().int(),
  conversations: z.number().int(),
  lastCalledOn: z.string().nullable(),
  lastReachedOn: z.string().nullable(),
});

const attendanceEntrySchema = z.object({
  id: z.string(),
  date: z.string(),
  source: z.enum(['import', 'manual']),
  /** The event instance the row belongs to, whichever series it came from. */
  eventId: z.string(),
  eventName: z.string(),
});

const attendanceSeriesSchema = z.object({
  /** Null for a standalone event row: no series, grouped by `eventId` instead. */
  seriesId: z.string().nullable(),
  seriesName: z.string().nullable(),
  ministry: z.string().nullable(),
  attended: z.number().int(),
  expected: z.number().int(),
  remaining: z.number().int(),
  status: z.enum(['ongoing', 'completed', 'in_progress']),
  entries: z.array(attendanceEntrySchema),
});

const memberAttendanceSummarySchema = z.object({
  seriesId: z.string(),
  seriesName: z.string(),
  attended: z.number().int(),
  expected: z.number().int(),
  remaining: z.number().int(),
  status: z.enum(['ongoing', 'completed', 'in_progress']),
  lastAttendedOn: z.string().nullable(),
});

const memberSubscriptionSummarySchema = z.object({
  id: z.string(),
  kind: z.enum(SUBSCRIPTION_KINDS).nullable(),
  scope: z.enum(['individual', 'household']),
  status: z.enum(['active', 'ended']),
  role: z.enum(['policyholder', 'covered']),
  policyholderMemberNo: z.string(),
  coveredCount: z.number().int(),
});

export const memberSummarySchema = z.object({
  memberNo: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  otherNames: z.string().nullable(),
  gender: z.enum(GENDERS),
  age: z.number().int().nullable(),
  ageMonths: z.number().int().nullable(),
  placeOfResidence: z.string().nullable(),
  joinedOn: z.string().nullable(),
  weddingOn: z.string().nullable().optional(),
  isPresbyter: z.boolean(),
  title: presbyterTitleSchema.nullable(),
  /** The instant the profile photo was stored, or null when there is none (MR-18). */
  photoUpdatedAt: z.string().nullable(),
  archivedAt: z.string().nullable(),
  contactCount: z.number().int(),
  ministries: z.array(memberMinistrySchema),
  attendance: memberAttendanceSummarySchema.nullable().optional(),
  subscriptions: z.array(memberSubscriptionSummarySchema).optional(),
});

/** The immediate guardian a member's chain starts at, with the contact it resolves to (MR-41). */
export const guardianSchema = z.object({
  memberNo: z.string(),
  name: z.string(),
  /** Masked: an email keeps its first letter and domain, a number its last two digits. */
  contactMasked: z.string(),
  /** The members the chain passes after the guardian, ending at the contact holder. */
  via: z.array(z.string()),
});

export const guardianCandidateListSchema = z.object({
  items: z.array(guardianSchema),
});

/** `GET /v1/presbyter-titles`: the reference rows a title picker offers (MR-12). */
export const presbyterTitleOptionSchema = z.object({
  code: z.string(),
  label: z.string(),
  genderRestriction: z.enum(['male', 'female']).nullable(),
  active: z.boolean(),
});

export const presbyterTitleListSchema = z.object({
  items: z.array(presbyterTitleOptionSchema),
});

export const memberDetailSchema = memberSummarySchema.extend({
  id: z.string(),
  presbyterRank: z.number().int().nullable(),
  membershipCardNo: z.string().nullable(),
  /** The proven own contacts, each with its masked value and proof instant (MR-34). */
  verifiedContacts: z.array(
    z.object({
      id: z.string(),
      channel: z.enum(['phone', 'whatsapp', 'email']),
      masked: z.string(),
      verifiedAt: z.string(),
    }),
  ),
  /** The latest non-withdrawn officer confirmation; null when none (MR-52). */
  confirmedAt: z.string().nullable(),
  maidenName: z.string().nullable(),
  alias: z.string().nullable(),
  dob: z.string().nullable(),
  weddingOn: z.string().nullable(),
  addressLine: z.string().nullable(),
  assemblyJoinedOn: z.string().nullable(),
  cameFrom: z.string().nullable(),
  movedOutOn: z.string().nullable(),
  movedToAssembly: z.string().nullable(),
  shepherd: detailShepherdSchema.nullable(),
  /** The immediate guardian and the contact the chain resolves to (MR-41). */
  guardian: guardianSchema.nullable(),
  calls: detailCallsSchema,
  purgedAt: z.string().nullable(),
  version: z.number().int(),
  createdAt: z.string(),
  updatedAt: z.string(),
  contacts: z.array(contactSchema),
  subscriptions: z.array(subscriptionSchema),
  relationships: z.array(relationshipSchema),
  attendance: z.array(attendanceSeriesSchema),
  /** Life-event entries written from ceremonies (birth/death/wedding). */
  profileHistory: z
    .array(
      z.object({
        id: z.string(),
        kind: z.enum(['birth', 'death', 'wedding']),
        subject: z.string().nullable(),
        lifeEventDate: z.string(),
        ceremonyDate: z.string(),
        venue: z.string(),
        eventId: z.string().nullable(),
        occurrenceId: z.string().nullable(),
        eventName: z.string(),
      }),
    )
    .optional(),
});

export const memberListSchema = z.object({
  items: z.array(memberSummarySchema),
  nextCursor: z.string().optional(),
});

/** `PUT /v1/members/:memberNo/photo` (MR-16). */
export const photoUploadSchema = z.object({
  photoUpdatedAt: z.string(),
});

/** `POST /v1/members/:memberNo/verification/otp`: masked destination, never a code (MR-29). */
export const verificationIssueSchema = z.object({
  destination: z.object({
    channel: z.enum(['email', 'whatsapp', 'phone']),
    masked: z.string(),
  }),
  expiresAt: z.string(),
});

/** `POST /v1/members/:memberNo/confirmation`: the officer's audited reason (MR-52). */
export const confirmationInputSchema = z.object({
  reason: z.string().trim().min(1).max(500),
});

export const confirmationResultSchema = z.object({
  confirmedAt: z.string(),
});

/** The public acceptance answer: the masked destination and nothing else (MR-51). */
export const acceptanceResultSchema = z.object({
  channel: z.enum(['email', 'whatsapp', 'phone']),
  masked: z.string(),
});

export const memberContributionWindowSchema = z.object({
  from: z.string(),
  to: z.string(),
  paidMinor: z.number().int(),
});

export const memberContributionsSummarySchema = z.object({
  currency: z.string(),
  week: memberContributionWindowSchema,
  quarter: memberContributionWindowSchema,
  year: memberContributionWindowSchema,
  topEvents: z.array(
    z.object({
      eventId: z.string(),
      name: z.string(),
      paidMinor: z.number().int(),
    }),
  ),
});

export const attendanceListSchema = z.object({
  memberNo: z.string(),
  series: z.array(attendanceSeriesSchema),
});

export const memberAttendanceWindowQuerySchema = z.object({
  from: dateStringSchema,
  to: dateStringSchema,
});

export const memberAttendanceWindowSchema = z.object({
  from: z.string(),
  to: z.string(),
  attended: z.number().int(),
  expected: z.number().int(),
  events: z.array(
    z.object({
      eventId: z.string(),
      name: z.string(),
      sessionDate: z.string(),
    }),
  ),
});

const profileShepherdSchema = z.object({
  memberNo: z.string(),
  name: z.string(),
  gender: z.enum(GENDERS),
  age: z.number().int().nullable(),
});

export const memberProfileSchema = z.object({
  memberNo: z.string(),
  name: z.string(),
  gender: z.enum(GENDERS),
  age: z.number().int().nullable(),
  ministries: z.array(z.string()),
  shepherd: profileShepherdSchema.nullable(),
  attendance: z.object({
    status: z.enum(['regular', 'non_regular', 'not_enough_data']),
    attended: z.number().int(),
    expected: z.number().int(),
    window: z.literal(5),
    lastAttendedOn: z.string().nullable(),
  }),
});

export type MemberAttendanceWindowQuery = z.infer<typeof memberAttendanceWindowQuerySchema>;

export const contactResponseSchema = contactSchema;
export const subscriptionResponseSchema = subscriptionSchema;
export const relationshipResponseSchema = relationshipSchema;
export const attendanceEntryResponseSchema = attendanceEntrySchema;

export type GenderInput = Gender;
