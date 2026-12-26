import { z } from 'zod';
import { healthResponseSchema, problemSchema } from './schemas/common.js';
import {
  exchangeRequestSchema,
  exchangeResponseSchema,
  magicLinkAcceptedSchema,
  magicLinkRequestSchema,
  meResponseSchema,
  sessionOfficerSchema,
} from './schemas/auth.js';
import {
  attendanceEntryResponseSchema,
  attendanceInputSchema,
  attendanceListSchema,
  contactInputSchema,
  contactResponseSchema,
  createMemberSchema,
  guardianCandidateListSchema,
  guardianSchema,
  memberAttendanceWindowSchema,
  memberContributionsSummarySchema,
  memberDetailSchema,
  memberListSchema,
  memberMinistrySchema,
  memberProfileSchema,
  memberSummarySchema,
  ministryPositionInputSchema,
  photoUploadSchema,
  presbyterTitleListSchema,
  presbyterTitleOptionSchema,
  purgeSchema,
  relationshipInputSchema,
  relationshipResponseSchema,
  subscriptionInputSchema,
  subscriptionResponseSchema,
  updateMemberSchema,
  acceptanceResultSchema,
  confirmationInputSchema,
  confirmationResultSchema,
  verificationIssueSchema,
} from './schemas/members.js';
import {
  createSeriesSchema,
  ministryInputSchema,
  ministrySchema,
  ministryUpdateSchema,
  occurrenceListSchema,
  scheduleInputSchema,
  scheduleSchema,
  seriesExceptionInputSchema,
  seriesSchema,
  seriesSummarySchema,
  seriesWriteSchema,
  updateSeriesSchema,
} from './schemas/reference.js';
import {
  audienceListSchema,
  audienceRuleSchema,
  audienceSchema,
  audienceSummarySchema,
  createAudienceSchema,
  updateAudienceSchema,
} from './schemas/audiences.js';
import {
  attendanceImportSchema,
  importBatchSchema,
  memberImportSchema,
} from './schemas/imports.js';
import {
  cancelOccurrenceSchema,
  codeItemSchema,
  codeListSchema,
  createEventParentSchema,
  delegationInputSchema,
  delegationListSchema,
  delegationSchema,
  eventAttendanceEntrySchema,
  eventAttendanceInputSchema,
  eventAttendanceSchema,
  eventGenerationSchema,
  eventListSchema,
  eventOccurrenceSchema,
  eventParentListSchema,
  eventParentDetailSchema,
  eventParentPatchSchema,
  eventParentSchema,
  eventPeriodListSchema,
  eventPeriodSchema,
  eventPreviewInputSchema,
  eventPreviewSchema,
  eventRecurrenceSchema,
  eventScheduleGuardSchema,
  eventScheduleWriteResultSchema,
  eventScheduleWriteSchema,
  eventSchema,
  eventWindowSummarySchema,
  HEADCOUNT_READ_MODES,
  headcountInputSchema,
  headcountListSchema,
  headcountSchema,
  issueCodeSchema,
  issuedCodeSchema,
  openEndedEventListSchema,
  openEndedEventSchema,
  recurrenceExceptionInputSchema,
  recurrenceScheduleInputSchema,
  updateEventParentSchema,
  updateEventSchema,
  voidCodeSchema,
} from './schemas/events.js';
import { EVENT_PERIODS, periodById } from './domain/periods.js';
import {
  registrationApproveSchema,
  registrationRejectSchema,
  registrationRequestListSchema,
  registrationRequestSchema,
} from './schemas/registration-requests.js';
import {
  attachSchema,
  churchOfferingSummarySchema,
  exceptionInputSchema,
  exceptionListSchema,
  exceptionRowSchema,
  offeringAttachmentListSchema,
  offeringAttachmentSchema,
  offeringListSchema,
  offeringSchema,
  seriesAttachSchema,
  setActiveSchema,
  termsInputSchema,
  termsPublishSchema,
  termsSchema,
} from './schemas/offerings.js';
import {
  contributionListSchema,
  contributionSchema,
  contributionSummarySchema,
  createContributionSchema,
} from './schemas/contributions.js';
import {
  offeringCountInputSchema,
  offeringCountListSchema,
  offeringCountSchema,
} from './schemas/offering-counts.js';
import {
  addMemberEventReminderSchema,
  addReminderSchema,
  cancelMemberEventReminderSchema,
  cancelReminderSchema,
  createPledgeSchema,
  dishonorSchema,
  editMemberEventReminderSchema,
  honorSchema,
  memberEventReminderListSchema,
  memberEventReminderSchema,
  moveReminderSchema,
  pledgeEventSchema,
  pledgeListSchema,
  pledgeSchema,
  reassignSchema,
  reminderListSchema,
  reminderSchema,
  settleSchema,
} from './schemas/pledges.js';
import {
  createPaymentGroupSchema,
  paymentCallbackResultSchema,
  paymentCallbackSchema,
  paymentGroupResultSchema,
  paymentGroupSchema,
  paymentIntentSchema,
} from './schemas/payment-groups.js';
import {
  assignmentInputSchema,
  assignmentSchema,
  callInputSchema,
  callListSchema,
  callSchema,
  memberShepherdingSchema,
  officerListSchema,
  officerSchema,
  reportSchema,
  rosterEntrySchema,
  rosterSchema,
} from './schemas/shepherding.js';
import {
  memberNotificationSettingsSchema,
  notificationBulkRetryInputSchema,
  notificationBulkRetryResultSchema,
  notificationBulkRetryRowSchema,
  notificationCadenceWriteSchema,
  notificationCancelResultSchema,
  notificationChangeDraftInputSchema,
  notificationChangeDraftResultSchema,
  notificationChangeNoticeListSchema,
  notificationChangeReasonInputSchema,
  notificationChangeReasonListSchema,
  notificationChangeReasonSchema,
  notificationChangeResultSchema,
  notificationChangeSendInputSchema,
  notificationChannelBlockCreateSchema,
  notificationChannelCountsSchema,
  notificationCountsSchema,
  notificationDefaultsSchema,
  notificationDefaultsWriteSchema,
  notificationDeliveryListSchema,
  notificationDeliveryRowSchema,
  notificationDeliverySchema,
  notificationDigestResultSchema,
  notificationDesignReachSchema,
  notificationPlanDesignSchema,
  notificationPlanDesignSetSchema,
  notificationInboxListSchema,
  notificationInboxMessageSchema,
  notificationInstanceSchema,
  notificationMuteCreateSchema,
  eventNotificationSuppressionSchema,
  suppressionCreateInputSchema,
  notificationPlanSchema,
  notificationPlanRevisionInputSchema,
  notificationPlanRowSchema,
  notificationPlanListSchema,
  notificationPlansQuerySchema,
  notificationPlanMatchingTemplateSchema,
  notificationPlanPreviewBlockSchema,
  notificationPlanPreviewSchema,
  notificationPlanTemplateSchema,
  notificationRevisionSchema,
  notificationPreferenceListSchema,
  notificationPreferenceRevokeInputSchema,
  notificationPreferenceRevokeResultSchema,
  notificationPreferenceRowSchema,
  notificationReadAllResultSchema,
  notificationReplayResultSchema,
  notificationSlotSchema,
  notificationSummarySchema,
  notificationTriggerSchema,
  notificationTemplateContentSchema,
  notificationTemplateCreateSchema,
  notificationTemplateDetailSchema,
  notificationTemplateEventListSchema,
  notificationTemplateEventSchema,
  notificationTemplateInForceListSchema,
  notificationTemplateInForceRowSchema,
  notificationTemplateKindContentSchema,
  notificationTemplateListRowSchema,
  notificationTemplateListSchema,
  notificationTemplatePreviewBlockSchema,
  notificationTemplatePreviewSchema,
  notificationTemplatePublishInputSchema,
  notificationTemplatePublishPreviewSchema,
  notificationTemplateRecordSchema,
  notificationTemplateRevisionSchema,
  notificationTemplateScheduleSlotInputSchema,
  notificationTemplateScheduleSlotSchema,
  notificationTemplateScopeSchema,
  notificationTemplateScopeTargetSchema,
  notificationTemplateUpdateSchema,
} from './schemas/notifications.js';
import {
  createSubscriptionProductSchema,
  subscriptionProductListSchema,
  subscriptionProductSchema,
  updateSubscriptionProductSchema,
} from './schemas/subscription-products.js';
import {
  decideClaimSchema,
  memberSubscriptionListSchema,
  memberSubscriptionSchema,
  recordClaimSchema,
  recordPaymentSchema,
  renewSubscriptionSchema,
  subscribeProductSchema,
  subscriptionClaimListSchema,
  subscriptionClaimSchema,
  subscriptionPaymentListSchema,
  subscriptionPaymentSchema,
} from './schemas/subscriptions.js';
import {
  ussdMenuAuditEntrySchema,
  ussdMenuBlockInputSchema,
  ussdMenuBlockResultSchema,
  ussdMenuDomainSchema,
  ussdMenuLandingSchema,
  ussdMenuScreenSchema,
  ussdMenuUnblockInputSchema,
  ussdMenuUnblockResultSchema,
} from './schemas/ussd-menu.js';
import {
  markOccurrenceOpenInputSchema,
  markOccurrenceOpenResultSchema,
  memberOccurrenceMediaSchema,
  occurrenceMediaCreateSchema,
  occurrenceMediaItemSchema,
  occurrenceMediaListSchema,
  occurrenceMediaMutationResultSchema,
  occurrenceMediaPatchSchema,
  occurrenceMediaPostInputSchema,
  occurrenceMediaReplaceSchema,
  occurrenceMediaWithdrawInputSchema,
  occurrenceOpenStateSchema,
  setScheduledOpenInputSchema,
  subActivityCancelInputSchema,
  subActivityCreateInputSchema,
  subActivityListSchema,
  subActivitySchema,
  subActivityUpdateInputSchema,
  triggerPreviewSchema,
  voidOccurrenceOpenInputSchema,
  voidOccurrenceOpenResultSchema,
} from './schemas/occurrence-media.js';
import {
  accessCodeIssueInputSchema,
  accessCodeIssueResultSchema,
  accessCodeListSchema,
  accessCodeSchema,
  accessCodeVoidInputSchema,
} from './schemas/occurrence-access.js';

type JsonSchema = Record<string, unknown>;

function toSchema(schema: z.ZodType, io: 'input' | 'output'): JsonSchema {
  const json = z.toJSONSchema(schema, { target: 'draft-2020-12', io }) as JsonSchema;
  delete json.$schema;
  return json;
}

const ref = (name: string): JsonSchema => ({ $ref: `#/components/schemas/${name}` });

const problem = (description: string) => ({
  description,
  content: { 'application/problem+json': { schema: ref('Problem') } },
});

const json = (description: string, name: string) => ({
  description,
  content: { 'application/json': { schema: ref(name) } },
});

const noContent = (description: string) => ({ description });

const unauthorized = problem('Missing or invalid bearer token.');
const badRequest = problem('A valid request whose values cannot be used as asked.');
const validation = problem('Invalid request body or query parameters.');
const notFound = problem('The requested record was not found.');
const conflict = problem('The request conflicts with the current state.');

const memberNoParam = {
  name: 'memberNo',
  in: 'path',
  required: true,
  schema: { type: 'string', pattern: '^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$' },
};

const idParam = (name: string) => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'string' },
});

const dateParam = (name: string) => ({
  name,
  in: 'path',
  required: true,
  schema: { type: 'string', format: 'date', pattern: '^\\d{4}-\\d{2}-\\d{2}$' },
});

const actorHeader = {
  name: 'X-Actor-Id',
  in: 'header',
  required: true,
  schema: { type: 'string' },
};

const ifMatchHeader = {
  name: 'If-Match',
  in: 'header',
  required: false,
  schema: { type: 'string' },
};

const audienceExample = {
  id: '8b2f0f9d-3e7f-4d33-9f9e-2a2f4c6d8e10',
  name: 'Choir',
  system: true,
  systemKey: 'ministry:CHOIR',
  active: true,
  rule: {
    operator: 'allOf',
    clauses: [{ attribute: 'ministry', ministryCode: 'CHOIR' }],
  },
  summary: 'Choir - all of ministry CHOIR',
  memberCount: 42,
  createdAt: '2026-11-22T09:00:00.000Z',
  createdBy: 'migration',
  updatedAt: '2026-11-22T09:00:00.000Z',
  updatedBy: 'migration',
};

const audienceSummaryExample = {
  id: audienceExample.id,
  name: audienceExample.name,
  system: audienceExample.system,
  summary: audienceExample.summary,
};

const parentEventExample = {
  id: '0f7c4f4e-6d7a-4e56-9a7c-5b8d8d2f4a11',
  eventNo: 'EVT-2026-014',
  name: 'Sunday Celebration',
  audienceIds: [audienceExample.id],
  audiences: [audienceSummaryExample],
  audienceId: audienceExample.id,
  audience: audienceSummaryExample,
  ministry: { code: 'CHOIR', name: 'Choir' },
  presbyterOnly: false,
  timezone: 'Africa/Lagos',
  description: 'Sunday service',
  venueType: 'auditorium',
  venueName: 'Main Auditorium',
  startDate: '2026-01-04',
  endDate: null,
  startTime: '09:00',
  endTime: '11:00',
  tracksMembers: true,
  status: 'active',
  schedule: {
    locked: true,
    reasons: [{ code: 'occurrence_started', date: '2026-11-01' }],
  },
  period: null,
  recurrence: {
    schedules: [{ effectiveFrom: '2026-01-04', rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null }],
    exceptions: [{ date: '2026-12-27', kind: 'cancelled', note: 'Christmas break' }],
  },
  occurrences: [
    {
      id: '3c1d2e3f-4a5b-4c6d-8e9f-0a1b2c3d4e5f',
      date: '2026-11-01',
      startTime: '09:00',
      endTime: '11:00',
      status: 'held',
      venueType: 'auditorium',
      capture: { asOf: '2026-11-01T10:42:00.000Z', ended: false },
      note: null,
      present: 120,
      expected: 150,
      importedRows: 100,
      source: 'mixed',
      legacyEventNo: 'EVT-2026-014',
    },
  ],
  offerings: [],
  stats: {
    attachedEvents: 0,
    pledgedMinor: 0,
    paidMinor: 0,
    pendingMinor: 0,
    honorRate: 0,
    contributionCount: 0,
  },
  summary: {
    from: '2026-09-01',
    to: '2026-11-30',
    nextOccurrence: '2026-11-08',
    attendance: {
      memberSessions: { held: 4, expected: 600, present: 480, rate: 0.8 },
      lastHeld: { date: '2026-11-01', expected: 150, present: 120 },
      headcountSessions: { held: 0 },
      cancelled: 1,
      upcoming: 0,
    },
    offerings: {
      attachedCount: 0,
      currency: 'GHS',
      paidMinor: 0,
      pledgedMinor: 0,
      outstandingMinor: 0,
      countedMinor: 0,
      visitors: { count: 0, paidMinor: 0 },
    },
  },
};

const everyoneAudienceExample = {
  id: 'f4f0c2b0-9c1d-4e2f-8a3b-6d5c4b3a2918',
  name: 'Everyone',
  system: true,
  systemKey: 'everyone',
  active: true,
  rule: {
    operator: 'allOf',
    clauses: [{ attribute: 'membershipStatus', value: 'active' }],
  },
  summary: 'Everyone - all of membership status active',
  memberCount: 480,
  createdAt: '2026-11-22T09:00:00.000Z',
  createdBy: 'migration',
  updatedAt: '2026-11-22T09:00:00.000Z',
  updatedBy: 'migration',
};

const everyoneAudienceSummaryExample = {
  id: everyoneAudienceExample.id,
  name: everyoneAudienceExample.name,
  system: everyoneAudienceExample.system,
  summary: everyoneAudienceExample.summary,
};

/** A created standalone event: draft, manual occurrences, no recurrence. */
const createdEventParentExample = {
  id: '6a9d4c1e-2b7f-4c8a-9d0e-1f2a3b4c5d6e',
  eventNo: 'EVT-2026-023',
  name: 'Harvest Thanksgiving',
  audienceIds: [everyoneAudienceExample.id],
  audiences: [everyoneAudienceSummaryExample],
  audienceId: everyoneAudienceExample.id,
  audience: everyoneAudienceSummaryExample,
  ministry: null,
  presbyterOnly: false,
  timezone: 'Africa/Lagos',
  description: 'Three evenings of thanksgiving',
  venueType: 'hybrid',
  venueName: 'Main Auditorium + Zoom',
  startDate: '2026-11-27',
  endDate: '2026-11-29',
  startTime: '17:00',
  endTime: '19:30',
  tracksMembers: true,
  status: 'draft',
  eventType: 'attended',
  occurrenceSource: null,
  memberDateField: null,
  schedule: { locked: false, reasons: [] },
  period: null,
  recurrence: null,
  occurrences: [
    {
      id: 'b1c2d3e4-f5a6-4b7c-8d9e-0f1a2b3c4d5e',
      date: '2026-11-27',
      startTime: '17:00',
      endTime: '19:30',
      status: 'scheduled',
      venueType: 'hybrid',
      capture: null,
      note: null,
      present: 0,
      expected: 120,
      importedRows: 0,
      source: 'none',
      legacyEventNo: null,
    },
    {
      id: 'c2d3e4f5-a6b7-4c8d-9e0f-1a2b3c4d5e6f',
      date: '2026-11-28',
      startTime: '17:00',
      endTime: '19:30',
      status: 'scheduled',
      venueType: 'hybrid',
      capture: null,
      note: null,
      present: 0,
      expected: 120,
      importedRows: 0,
      source: 'none',
      legacyEventNo: null,
    },
    {
      id: 'd3e4f5a6-b7c8-4d9e-8f0a-2b3c4d5e6f70',
      date: '2026-11-29',
      startTime: '17:00',
      endTime: '19:30',
      status: 'scheduled',
      venueType: 'hybrid',
      capture: null,
      note: null,
      present: 0,
      expected: 120,
      importedRows: 0,
      source: 'none',
      legacyEventNo: null,
    },
  ],
  offerings: [],
  stats: {
    attachedEvents: 0,
    pledgedMinor: 0,
    paidMinor: 0,
    pendingMinor: 0,
    honorRate: 0,
    contributionCount: 0,
  },
  summary: {
    from: '2026-11-27',
    to: '2026-11-29',
    nextOccurrence: '2026-11-27',
    attendance: {
      memberSessions: { held: 0, expected: 360, present: 0, rate: null },
      lastHeld: null,
      headcountSessions: { held: 0 },
      cancelled: 0,
      upcoming: 3,
    },
    offerings: {
      attachedCount: 0,
      currency: 'GHS',
      paidMinor: 0,
      pledgedMinor: 0,
      outstandingMinor: 0,
      countedMinor: 0,
      visitors: { count: 0, paidMinor: 0 },
    },
  },
};

/** The same event after "Save and activate". */
const activatedEventParentExample = {
  ...createdEventParentExample,
  status: 'active',
};

/** The archived parent; history stays readable. */
const archivedEventParentExample = {
  ...activatedEventParentExample,
  status: 'archived',
};

/**
 * The **single event read** of a period event, which the list deliberately does not
 * carry (owner, 2026-11-27). `definition` is the snapshot the create wrote - the
 * catalogue prose of the day, which the seeded catalogue still holds - and `dates`
 * is measured from the three stored rows below: 30 Nov and 1 Dec fall inside one
 * week, so the event reads `week`.
 */
const communionWeek = periodById('communion-week');
const periodEventDetailExample = {
  ...createdEventParentExample,
  name: 'Communion December',
  startDate: '2026-11-30',
  endDate: '2026-12-06',
  period: {
    id: communionWeek.id,
    name: communionWeek.name,
    cycle: '2026-12',
    frequency: null,
    days: [],
    dates: communionWeek.rule.kind,
    definition: communionWeek.definition,
  },
  occurrences: [
    { ...createdEventParentExample.occurrences[0], date: '2026-11-30' },
    { ...createdEventParentExample.occurrences[1], date: '2026-12-01' },
    { ...createdEventParentExample.occurrences[2], date: '2026-12-06' },
  ],
  summary: {
    ...createdEventParentExample.summary,
    from: '2026-11-30',
    to: '2026-12-06',
    nextOccurrence: '2026-11-30',
  },
};

/** A period event **in the list**: the provenance only - no `dates`, no `definition`. */
const periodEventListExample = {
  items: [
    {
      ...parentEventExample,
      period: {
        id: communionWeek.id,
        name: communionWeek.name,
        cycle: '2026-12',
        frequency: null,
        days: [],
      },
    },
  ],
};

const cancelledOccurrenceExample = {
  ...createdEventParentExample.occurrences[0],
  status: 'cancelled',
  note: 'Public holiday - moved to 2 December',
  capture: null,
  present: 0,
  importedRows: 0,
  source: 'none',
};

/** A schedule version was appended; the earlier version stays readable. */
const recurrenceVersionsExample = {
  schedules: [
    { effectiveFrom: '2026-01-04', rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null },
    {
      effectiveFrom: '2027-01-03',
      rrule: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU;WKST=SU',
      endsOn: '2027-12-26',
    },
  ],
  exceptions: [{ date: '2026-12-27', kind: 'cancelled', note: 'Christmas break' }],
};

const recurrenceExceptionExample = {
  schedules: recurrenceVersionsExample.schedules,
  exceptions: [
    ...recurrenceVersionsExample.exceptions,
    { date: '2026-11-29', kind: 'extra', note: 'Harvest thanksgiving' },
  ],
};

/** The extra date was removed; the schedules and the other exception are untouched. */
const recurrenceExceptionRemovedExample = {
  schedules: recurrenceExceptionExample.schedules,
  exceptions: recurrenceExceptionExample.exceptions.filter(
    (exception) => exception.date !== '2026-11-29',
  ),
};

const youngAdultsAudienceExample = {
  id: '2e6c8a4b-7d1f-4a3c-8b5e-9f0a1c2d3e4f',
  name: 'Young Adults',
  system: false,
  systemKey: null,
  active: true,
  rule: {
    operator: 'allOf',
    clauses: [{ attribute: 'ageBand', minYears: 18, maxYears: 35 }],
  },
  summary: 'Young Adults - all of age 18-35',
  memberCount: 36,
  createdAt: '2026-11-23T10:15:00.000Z',
  createdBy: 'officer_ada',
  updatedAt: '2026-11-23T10:15:00.000Z',
  updatedBy: 'officer_ada',
};

const editedYoungAdultsAudienceExample = {
  ...youngAdultsAudienceExample,
  name: 'Young Adults 18-40',
  rule: {
    operator: 'allOf',
    clauses: [{ attribute: 'ageBand', minYears: 18, maxYears: 40 }],
  },
  summary: 'Young Adults 18-40 - all of age 18-40',
  updatedAt: '2026-11-23T11:40:00.000Z',
};

/** The served catalogue itself, so the contract example cannot drift from it. */
const eventPeriodListExample = { items: EVENT_PERIODS };

const notificationPlanExample = {
  planId: '6a1d2f5e-0c3b-4a7e-9a4f-2f1f7b8c0d11',
  eventId: '0f7d8a3c-2b5e-4f6a-9c1d-3e5a7b9c1d2e',
  revision: 2,
  status: 'in_force',
  template: {
    id: '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a',
    revision: 3,
    name: 'Convention 2026',
    description: 'The annual convention',
  },
  matchingTemplates: [
    {
      id: '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a',
      name: 'Convention 2026',
      description: 'The annual convention',
      archived: false,
      readyRevision: 4,
    },
  ],
  newerReadyRevision: 4,
  acknowledgement: {
    note: 'The starts alert goes out at the 14:00 send hour, not at the service.',
  },
  slots: [
    {
      slotId: 'slot_announce',
      kind: 'announce',
      anchor: 'revision',
      offsetMinutes: 0,
      sortOrder: 0,
      positionInKind: 1,
      kindCount: 1,
    },
    {
      slotId: 'slot_last',
      kind: 'last',
      anchor: 'occurrence_end',
      offsetMinutes: -1440,
      sortOrder: 1,
      positionInKind: 1,
      kindCount: 1,
    },
  ],
  instances: [
    {
      id: '2b3c4d5e-6f70-4a8b-9c1d-2e3f4a5b6c7d',
      planId: '6a1d2f5e-0c3b-4a7e-9a4f-2f1f7b8c0d11',
      kind: 'announce',
      revision: 2,
      occurrenceDate: '2026-12-06',
      sendAt: '2026-12-06T08:00:00.000Z',
      deliveryAt: '2026-12-06T08:00:00.000Z',
      status: 'scheduled',
      recipientCount: 0,
      sentCount: 0,
      skippedCount: 0,
      failedCount: 0,
      inboxSkipped: false,
      noticeId: null,
      cancellationCode: null,
      cancellationReason: null,
      cancelledAt: null,
      cancelledBy: null,
    },
  ],
  designSets: [],
  revisions: [
    {
      revision: 1,
      status: 'superseded',
      templateId: '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a',
      templateRevision: 2,
      madeInForceAt: '2026-11-20T09:15:00.000Z',
      madeInForceBy: 'officer.one',
      cancelledAt: null,
      cancelledBy: null,
      cancelReason: null,
      acknowledgement: null,
    },
    {
      revision: 2,
      status: 'in_force',
      templateId: '9f8e7d6c-5b4a-4392-8170-6f5e4d3c2b1a',
      templateRevision: 3,
      madeInForceAt: '2026-11-25T09:15:00.000Z',
      madeInForceBy: 'officer.one',
      cancelledAt: null,
      cancelledBy: null,
      cancelReason: null,
      acknowledgement: {
        note: 'The starts alert goes out at the 14:00 send hour, not at the service.',
      },
    },
  ],
};

const notificationInstanceExample = {
  id: '2b3c4d5e-6f70-4a8b-9c1d-2e3f4a5b6c7d',
  planId: '6a1d2f5e-0c3b-4a7e-9a4f-2f1f7b8c0d11',
  kind: 'announce',
  revision: 2,
  occurrenceDate: '2026-12-06',
  sendAt: '2026-12-06T08:00:00.000Z',
  deliveryAt: '2026-12-06T08:00:00.000Z',
  status: 'scheduled',
  recipientCount: 0,
  sentCount: 0,
  skippedCount: 0,
  failedCount: 0,
  inboxSkipped: false,
  noticeId: null,
  cancellationCode: null,
  cancellationReason: null,
  cancelledAt: null,
  cancelledBy: null,
};

const notificationCancelExample = {
  planId: notificationInstanceExample.planId,
  revision: 2,
  status: 'cancelled',
  cancelledAt: '2026-12-06T07:00:00.000Z',
  cancelledInstances: 2,
  cancelReason: 'The service is off this week.',
  cancelledNotices: [
    {
      id: '7c8d9e0f-1a2b-4c3d-8e4f-5a6b7c8d9e0f',
      date: '2026-12-06',
      title: 'The Convention on 2026-12-06 is cancelled',
      instant: '2026-12-06T09:00:00.000Z',
    },
  ],
};

const notificationDeliveryExample = {
  id: '3c4d5e6f-7081-4b9c-8d2e-3f4a5b6c7d8e',
  instanceId: notificationInstanceExample.id,
  memberId: '4d5e6f70-8192-4c0d-9e3f-4a5b6c7d8e9f',
  memberNo: 'M-1042',
  channel: 'sms',
  routedVia: 'own',
  contactId: '5e6f7081-92a3-4d1e-8f4a-5b6c7d8e9f01',
  destinationMasked: '***1042',
  status: 'failed',
  skipReason: null,
  attempts: 1,
  lastErrorCode: 'transport_unavailable',
  sentAt: null,
  createdAt: '2026-12-06T08:00:00.000Z',
};

const notificationDefaultsExample = {
  slots: [
    { kind: 'announce', anchor: 'publish', offsetMinutes: 0 },
    { kind: 'reminder', anchor: 'event_start', offsetMinutes: -1440 },
    { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
    { kind: 'last', anchor: 'occurrence_end', offsetMinutes: -1440 },
  ],
  churchName: 'Grace Assembly',
  emailSignature: 'Grace Assembly · Events Desk',
  emailReplyTo: 'events@example.org',
  smsConfirmThreshold: 250,
  smsMaxSegments: 3,
  whatsappTemplates: { announce: 'event_announce', last: 'event_last_call' },
  sendMode: 'window',
  sendFrom: '08:00',
  sendTo: '20:00',
  sendHour: '14:00',
  churchTimezone: 'Africa/Lagos',
  digestHour: '09:00',
  failureDigestTo: 'office@example.org',
  failureDigestEnabled: true,
  trigger: { kind: 'continuous' },
  updatedAt: '2026-11-24T10:00:00.000Z',
  updatedBy: 'test-admin',
};

/** The four counts partition the range: 412 + 18 + 6 + 4 = 440, and so do the channels. `retryableFailed` is a sub-count of `failed`, not a fifth. */
const notificationSummaryExample = {
  from: '2026-11-21',
  to: '2026-11-27',
  overall: { sent: 412, skipped: 18, failed: 6, queued: 4 },
  retryableFailed: 4,
  channels: [
    { channel: 'email', sent: 208, skipped: 9, failed: 2, queued: 1 },
    { channel: 'whatsapp', sent: 143, skipped: 6, failed: 1, queued: 2 },
    { channel: 'sms', sent: 61, skipped: 3, failed: 3, queued: 1 },
  ],
};

const notificationDeliveryRowExample = {
  ...notificationDeliveryExample,
  displayName: 'Ada Mensah',
  eventName: 'The Convention',
  eventId: notificationPlanExample.eventId,
  // The instance's kind, beside AC-53's facts, and the member's read mark on
  // the message a sent row recorded (null until they read it).
  kind: 'announce',
  readAt: null,
};

const notificationDeliveryListExample = {
  items: [notificationDeliveryRowExample],
  nextCursor: 'M-1042:2026-12-06T08:00:00.000Z:3c4d5e6f-7081-4b9c-8d2e-3f4a5b6c7d8e',
};

const notificationPreferenceListExample = {
  items: [
    {
      id: '8b9194a5-c6d7-4e4b-9c7d-8e9f01122334',
      kind: 'event_mute',
      memberNo: 'M-1042',
      displayName: 'Ada Mensah',
      gender: 'female',
      age: 34,
      scopeId: notificationPlanExample.eventId,
      scope: 'The Convention',
      channel: null,
      kinds: ['reminder'],
      expiresAt: '2026-12-20T09:00:00.000Z',
      source: 'ussd',
      authorisedVia: null,
    },
    {
      id: '9ca295b6-d7e8-4f5c-8d8e-9f0112233445',
      kind: 'channel_block',
      memberNo: 'M-2001',
      displayName: 'Kofi Boateng',
      gender: 'male',
      age: 41,
      scopeId: null,
      scope: null,
      channel: 'sms',
      kinds: null,
      expiresAt: '2027-02-24T13:00:00.000Z',
      source: 'admin',
      authorisedVia: 'in_person',
    },
  ],
};

/**
 * The drawer's inbox: one pending message with its rendered body, then one the
 * member has read. Opening the drawer writes nothing, so the second keeps its
 * own `readAt`.
 */
const notificationInboxMessageExample = {
  id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  kind: 'event',
  title: 'Carols by Candlelight · Reminder',
  bodyText:
    'Join us for Carols by Candlelight on Sunday 21 December at 6:00 pm in the Main Hall. A flier is in your email.',
  eventId: notificationPlanExample.eventId,
  eventName: 'Carols by Candlelight',
  instanceId: notificationInstanceExample.id,
  slotKind: 'reminder',
  sentAt: '2026-11-25T14:00:00.000Z',
  createdAt: '2026-11-25T14:00:00.000Z',
  readAt: null,
};

const notificationInboxListExample = {
  items: [
    notificationInboxMessageExample,
    {
      id: '2b3c4d5e-6f70-4a8b-9c1d-2e3f4a5b6c7e',
      kind: 'event',
      title: 'Sunday Service · Reminder',
      bodyText: 'This Sunday we meet at 09:00 in the Main Hall. Doors open at 08:30.',
      eventId: '1b2c3d4e-5f60-4a7b-8c9d-0e1f2a3b4c6d',
      eventName: 'Sunday Service',
      instanceId: '3c4d5e6f-7081-4b9c-8d2e-3f4a5b6c7d8f',
      slotKind: 'reminder',
      sentAt: '2026-11-23T08:00:00.000Z',
      createdAt: '2026-11-23T08:00:00.000Z',
      readAt: '2026-11-23T18:42:00.000Z',
    },
    {
      // The system branch: no event, no instance, no slot kind and no due instant,
      // which the schema allows and the drawer renders without an event line.
      id: '4d5e6f70-8192-4b0c-9d3e-5f6a7b8c9d0e',
      kind: 'system',
      title: 'Verification code sent',
      bodyText: 'A code was sent to your WhatsApp. Open the link we sent.',
      eventId: null,
      eventName: null,
      instanceId: null,
      slotKind: null,
      sentAt: null,
      createdAt: '2026-11-25T09:12:00.000Z',
      readAt: null,
    },
  ],
  nextCursor: 'M-1042:2026-11-23T08:00:00.000Z:2b3c4d5e-6f70-4a8b-9c1d-2e3f4a5b6c7e',
  // The whole inbox's pending total: the first item and the system notice.
  pendingCount: 2,
};

const memberNotificationSettingsExample = {
  memberNo: 'M-1042',
  displayName: 'Ada Mensah',
  cadence: 'essential',
  updatedAt: '2026-11-19T07:30:00.000Z',
  quietFrom: '22:00',
  quietHours: 3,
  lifeEventOptOut: false,
  mutes: [notificationPreferenceListExample.items[0]],
  blocks: [],
};

const notificationPreferenceRevokeExample = {
  authorisedVia: 'in_person',
  reference: 'Asked after the 26 Nov service',
};

const notificationPreferenceRevokeResultExample = {
  ...notificationPreferenceListExample.items[0],
  revokedAt: '2026-11-27T10:20:00.000Z',
  revokedBy: 'test-admin',
};

/** `POST .../notifications/{id}/read`: the same message, now carrying its read instant. */
const notificationInboxReadMessageExample = {
  ...notificationInboxMessageExample,
  readAt: '2026-11-26T08:05:00.000Z',
};

const notificationReadAllResultExample = { marked: 3 };

const notificationCadenceWriteExample = { cadence: 'essential' };

const notificationMuteCreateExample = {
  scopeType: 'event',
  scopeId: notificationPlanExample.eventId,
  durationDays: 90,
  authorisedVia: 'in_person',
  reference: 'Asked at the desk after the service',
};

const notificationChannelBlockCreateExample = {
  channel: 'sms',
  durationDays: 30,
  reason: 'Asked by phone',
  authorisedVia: 'phone',
  reference: 'Called the member on 12 Dec',
};

/** The row a mute create returns; the scope name is the snapshot the repository took. */
const notificationMuteRowExample = {
  id: 'b7d3c4e5-f6a7-4b8c-9d0e-1f2a3b4c5d6e',
  kind: 'event_mute',
  memberNo: 'M-1042',
  displayName: 'Ada Mensah',
  gender: 'female',
  age: 34,
  scopeId: notificationPlanExample.eventId,
  scope: 'Carols by Candlelight',
  channel: null,
  kinds: null,
  expiresAt: '2027-03-10T09:00:00.000Z',
  source: 'admin',
  authorisedVia: 'in_person',
};

/** The row a block create returns, beside the system notice its send recorded. */
const notificationBlockRowExample = {
  id: 'c8e4d5f6-a7b8-4c9d-8e0f-2a3b4c5d6e7f',
  kind: 'channel_block',
  memberNo: 'M-1042',
  displayName: 'Ada Mensah',
  gender: 'female',
  age: 34,
  scopeId: null,
  scope: null,
  channel: 'sms',
  kinds: null,
  expiresAt: '2027-01-09T09:00:00.000Z',
  source: 'admin',
  authorisedVia: 'phone',
};

const notificationDigestResultExample = {
  recipient: 'o***@example.org',
  failureCount: 6,
  sentAt: '2026-11-27T09:00:00.000Z',
};

/** A replay's row: a fresh delivery pointing at the original it repeated. */
const notificationReplayExample = {
  id: '6f708192-a3b4-4e2f-9a5b-6c7d8e9f0112',
  instanceId: notificationInstanceExample.id,
  memberId: '4d5e6f70-8192-4c0d-9e3f-4a5b6c7d8e9f',
  memberNo: 'M-1042',
  channel: 'sms',
  routedVia: 'own',
  contactId: '5e6f7081-92a3-4d1e-8f4a-5b6c7d8e9f01',
  destinationMasked: '***1042',
  status: 'pending',
  skipReason: null,
  attempts: 0,
  lastErrorCode: null,
  sentAt: null,
  createdAt: '2026-11-27T10:12:00.000Z',
  replayOf: notificationDeliveryExample.id,
};

/** One retried, one terminal: the response names both counts and every id. */
const notificationBulkRetryExample = {
  retried: 1,
  refused: 1,
  results: [
    { id: notificationDeliveryExample.id, outcome: 'retried', reason: null },
    {
      id: '7a8193a4-b5c6-4f3a-8b6c-7d8e9f011223',
      outcome: 'refused',
      reason: 'delivery_not_retryable',
    },
  ],
};

// -- the template library's examples (N-15, FR-64..FR-89) --------------------

/** Applies-to: an audience and a weekday included, one event excepted. */
const notificationTemplateScopeExample = {
  include: [
    { type: 'audience', id: everyoneAudienceExample.id, label: everyoneAudienceExample.name },
    { type: 'weekday', id: 'SUN', label: 'Sunday' },
  ],
  exclude: [
    { type: 'event', id: createdEventParentExample.id, label: createdEventParentExample.name },
  ],
};

const notificationTemplateAnnounceSms =
  '{{firstName}}, {{eventName}} is on {{eventDate}} at {{startTime}}.';

/** Two kinds carry content; the later reminder carries its own copy of the text. */
const notificationTemplateContentExample = {
  kinds: {
    announce: {
      email: {
        subject: '{{eventName}} - {{eventDate}}',
        body: { type: 'doc', content: [] },
        bodyText: '{{firstName}}, {{eventName}} is on {{eventDate}} at {{startTime}}.',
        /** Read-only: the server derived the alternative and recorded how (FR-61). */
        bodyTextGenerated: true,
      },
      sms: { bodyText: notificationTemplateAnnounceSms },
      ussd: { bodyText: notificationTemplateAnnounceSms },
    },
    reminder: {
      sms: { bodyText: '{{firstName}}, a reminder: {{eventName}} starts {{eventDate}}.' },
      ussd: { bodyText: '{{firstName}}, a reminder: {{eventName}} starts {{eventDate}}.' },
    },
  },
  slotOverrides: {
    slot_reminder_2: {
      sms: { bodyText: '{{firstName}}, last call: {{eventName}} starts tomorrow.' },
      ussd: { bodyText: '{{firstName}}, last call: {{eventName}} starts tomorrow.' },
    },
  },
};

/** The preset's five rows: announce, two reminders, starts and last. */
const notificationTemplateScheduleExample = [
  { slotId: 'slot_announce', kind: 'announce', anchor: 'revision', offsetMinutes: 0 },
  { slotId: 'slot_reminder_1', kind: 'reminder', anchor: 'event_start', offsetMinutes: -1440 },
  { slotId: 'slot_starts', kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 },
  { slotId: 'slot_last', kind: 'last', anchor: 'occurrence_end', offsetMinutes: -1440 },
  { slotId: 'slot_reminder_2', kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -2160 },
];

const notificationTemplateRevisionExample = {
  revision: 3,
  state: 'ready',
  scope: notificationTemplateScopeExample,
  schedule: notificationTemplateScheduleExample,
  content: notificationTemplateContentExample,
  createdBy: 'officer_ada',
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedBy: 'officer_ada',
  updatedAt: '2026-12-05T10:20:00.000Z',
  publishedBy: 'officer_ada',
  publishedAt: '2026-12-05T10:20:00.000Z',
  publishSummary:
    'Applies to\n- Weekday Sunday - added\n\nSchedule\n- Reminder, 2 days before each occurrence - added',
  publishReason: 'Adds the weekly reminder run-up so the invite lands a day early.',
  frozenAt: null,
};

const notificationTemplateDetailExample = {
  id: '5f0e7c1a-9b2d-4a63-8c71-0d2e4f6a8b10',
  name: 'Sunday reminder',
  description: 'Sunday service run-up',
  archivedAt: null,
  archivedBy: null,
  createdBy: 'officer_ada',
  createdAt: '2026-12-01T09:00:00.000Z',
  updatedBy: 'officer_ada',
  updatedAt: '2026-12-05T10:20:00.000Z',
  revisionCount: 3,
  headRevision: notificationTemplateRevisionExample,
  readyRevision: notificationTemplateRevisionExample,
  revisions: [
    notificationTemplateRevisionExample,
    {
      ...notificationTemplateRevisionExample,
      revision: 2,
      state: 'superseded',
      publishedAt: '2026-12-03T09:30:00.000Z',
      publishSummary: null,
      publishReason: null,
      frozenAt: '2026-12-04T08:00:00.000Z',
    },
    {
      ...notificationTemplateRevisionExample,
      revision: 1,
      state: 'superseded',
      publishedAt: '2026-12-01T10:00:00.000Z',
      publishSummary: null,
      publishReason: null,
    },
  ],
};

const notificationTemplateListExample = {
  items: [
    {
      id: notificationTemplateDetailExample.id,
      name: notificationTemplateDetailExample.name,
      description: notificationTemplateDetailExample.description,
      state: 'ready',
      headRevision: 3,
      kinds: ['announce', 'reminder', 'starts', 'last'],
      channels: ['email', 'sms', 'ussd'],
      scope: notificationTemplateScopeExample,
      matchingEventCount: 4,
      inForceCount: 2,
      inForceOlderRevisionCount: 1,
      lastEditedAt: notificationTemplateDetailExample.updatedAt,
      archivedAt: null,
    },
  ],
  total: 1,
};

const notificationTemplateEventListExample = {
  items: [
    {
      id: createdEventParentExample.id,
      eventNo: createdEventParentExample.eventNo,
      name: createdEventParentExample.name,
      status: 'draft',
      nextOccurrence: '2026-11-27',
    },
  ],
  total: 1,
};

const notificationTemplateInForceListExample = {
  items: [
    {
      eventId: parentEventExample.id,
      eventName: parentEventExample.name,
      eventStatus: 'active',
      revision: 3,
      inForceSince: '2026-12-04T08:00:00.000Z',
    },
  ],
  total: 1,
  olderRevisionCount: 0,
};

const notificationTemplatePreviewExample = {
  revision: 3,
  sampleEventId: createdEventParentExample.id,
  sampleEventTimezone: 'Africa/Lagos',
  slots: [
    {
      slotId: 'slot_announce',
      /** The `revision` anchor resolves at the act of revising: the pair is null (FR-78). */
      resolvedAt: null,
      occurrenceCount: null,
    },
  ],
  blocks: [
    {
      slotId: 'slot_announce',
      kind: 'announce',
      anchor: 'revision',
      offsetMinutes: 0,
      channel: 'sms',
      subject: null,
      body: 'Sample recipient, Harvest Thanksgiving is on 2026-11-27 at 17:00.',
      screens: [],
      headerMediaUrl: null,
      html: null,
      templateName: null,
    },
    {
      slotId: 'slot_announce',
      kind: 'announce',
      anchor: 'revision',
      offsetMinutes: 0,
      channel: 'ussd',
      subject: null,
      body: 'Sample recipient, Harvest Thanksgiving is on 2026-11-27 at 17:00.',
      screens: ['Sample recipient, Harvest Thanksgiving is on 2026-11-27 at 17:00.'],
      headerMediaUrl: null,
      html: null,
      templateName: null,
    },
    {
      slotId: 'slot_announce',
      kind: 'announce',
      anchor: 'revision',
      offsetMinutes: 0,
      channel: 'whatsapp',
      subject: null,
      body: 'Harvest Thanksgiving · 27 Nov 2026 · Auditorium',
      screens: [],
      headerMediaUrl: null,
      html: null,
      /** The approved template the send uses; null on the other channels (FR-78). */
      templateName: 'service_announce_v1',
    },
  ],
  counts: { audience: 120, email: 64, whatsapp: 88, sms: 120, ussd: 118 },
  smsSegmentRange: { min: 1, max: 2 },
};

/** A period preview: the resolved dates and both counts, nothing persisted. */
const eventPeriodPreviewExample = {
  occurrences: [
    { date: '2026-12-28', expected: 410 },
    { date: '2026-12-29', expected: 402 },
    { date: '2026-12-30', expected: 118 },
    { date: '2026-12-31', expected: 96 },
    { date: '2027-01-01', expected: 88 },
    { date: '2027-01-02', expected: 54 },
    { date: '2027-01-03', expected: 76 },
  ],
  audienceCounts: [
    { id: everyoneAudienceExample.id, count: 480 },
    { id: youngAdultsAudienceExample.id, count: 36 },
  ],
};

/** One regenerated occurrence, shared by the two rule-rewrite examples. */
const scheduleWriteOccurrenceExample = {
  id: '5d6e7f80-91a2-4b3c-8d4e-5f60718293a4',
  date: '2026-11-15',
  startTime: '09:00',
  endTime: '11:00',
  status: 'scheduled',
  venueType: 'auditorium',
  capture: null,
  note: null,
  present: 0,
  expected: 150,
  importedRows: 0,
  source: 'none',
  legacyEventNo: null,
};

/** A recurrence rewrite: the stored rule, no period, and the regenerated window. */
const eventScheduleWriteExample = {
  recurrence: {
    schedules: [
      {
        effectiveFrom: '2026-01-04',
        rrule: 'FREQ=WEEKLY;INTERVAL=2;BYDAY=SU;WKST=SU',
        endsOn: null,
      },
    ],
    exceptions: [{ date: '2026-12-27', kind: 'cancelled', note: 'Christmas break' }],
  },
  period: null,
  occurrences: [
    scheduleWriteOccurrenceExample,
    {
      ...scheduleWriteOccurrenceExample,
      id: '6e7f8091-a2b3-4c4d-9e5f-60718293a4b5',
      date: '2026-11-29',
    },
  ],
  generated: true,
};

/** A period rewrite: the stored provenance (no `cycle`) and the regenerated window. */
const eventSchedulePeriodWriteExample = {
  recurrence: null,
  period: { id: 'communion-week', name: 'Communion Week', frequency: 'monthly', days: ['SUN'] },
  occurrences: [
    { ...scheduleWriteOccurrenceExample, date: '2026-11-29' },
    {
      ...scheduleWriteOccurrenceExample,
      id: '7f8091a2-b3c4-4d5e-8f60-718293a4b5c6',
      date: '2026-12-27',
    },
  ],
  generated: true,
};

const legacyEventExample = {
  id: '9a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
  eventNo: 'EVT-2026-101',
  name: 'Sunday Celebration',
  seriesId: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  ministry: { code: 'CHOIR', name: 'Choir' },
  timezone: 'Africa/Lagos',
  startDate: '2026-11-01',
  endDate: '2026-11-01',
  startTime: '09:00',
  endTime: '11:00',
  venueType: 'auditorium',
  venueName: 'Main Auditorium',
  description: 'Sunday service',
  status: 'active',
  source: 'series',
  tracksMembers: true,
  presbyterOnly: false,
  sessions: [
    {
      date: '2026-11-01',
      startTime: '09:00',
      endTime: '11:00',
      status: 'held',
      capture: { asOf: '2026-11-01T10:42:00.000Z', ended: false },
      note: null,
      present: 120,
      expected: 150,
      importedRows: 100,
      source: 'mixed',
    },
  ],
  offerings: [],
  stats: {
    attachedEvents: 0,
    pledgedMinor: 0,
    paidMinor: 0,
    pendingMinor: 0,
    honorRate: 0,
    contributionCount: 0,
  },
};

const legacySeriesExample = {
  id: '1a2b3c4d-5e6f-4a7b-8c9d-0e1f2a3b4c5d',
  name: 'Sunday Celebration',
  ministry: { code: 'CHOIR', name: 'Choir' },
  presbyterOnly: false,
  timezone: 'Africa/Lagos',
  description: 'Sunday service',
  archivedAt: null,
  schedules: [{ effectiveFrom: '2026-01-04', rrule: 'FREQ=WEEKLY;BYDAY=SU', endsOn: null }],
  exceptions: [{ date: '2026-12-27', kind: 'cancelled', note: 'Christmas break' }],
};

const ussdMenuLandingExample = {
  domains: [
    {
      key: 'offerings',
      label: 'Offerings',
      state: 'partial',
      childCount: 4,
      blockedCount: 3,
      screens: [
        { key: 'offerings.give', label: 'Give', blocked: true },
        { key: 'offerings.pledge', label: 'Pledge', blocked: true },
        { key: 'offerings.pledges', label: 'My pledges', blocked: true },
        { key: 'offerings.payments', label: 'My payments', blocked: false },
      ],
    },
    {
      key: 'notifications',
      label: 'Notifications',
      state: 'open',
      childCount: 4,
      blockedCount: 0,
      screens: [
        { key: 'notifications.inbox', label: 'Inbox', blocked: false },
        { key: 'notifications.item', label: 'Item', blocked: false },
        { key: 'notifications.settings', label: 'Alert settings', blocked: false },
        { key: 'notifications.upcoming', label: 'Upcoming', blocked: false },
      ],
    },
  ],
  audit: [
    {
      id: '6f4d6a3e-2a0c-4a4b-9c2e-3f4a5b6c7d8e',
      batchId: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
      domain: 'offerings',
      domainLabel: 'Offerings',
      screenKey: 'offerings.give',
      screenLabel: 'Give',
      blocked: true,
      actor: 'officer-1',
      reason: 'Carrier budget: trim menus',
      at: '2026-12-22T09:41:00.000Z',
    },
  ],
  auditTotal: 1,
};

const ussdMenuBlockResultExample = {
  blocked: ['offerings.give', 'offerings.pledge'],
  batchId: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
};

const ussdMenuUnblockResultExample = {
  unblocked: ['offerings.give'],
  batchId: '0a1b2c3d-4e5f-4a6b-8c7d-9e0f1a2b3c4d',
};

export function buildOpenApiDocument(): Record<string, unknown> {
  return {
    openapi: '3.1.0',
    info: {
      title: 'MemberRegistrations API',
      version: '2.2.0',
      description:
        'Member registrations, ministries, event series, derived attendance, and shepherding. Attendance counts are computed from series schedules, imported occurrence lists and attendance registries; shepherding calls are append-only. Browser clients call /auth/* and /gateway/v1/*; the gateway holds the API bearer and derives X-Actor-Id from the officer session.',
    },
    servers: [{ url: '/', description: 'Current deployment' }],
    'x-gateway': {
      prefix: '/gateway/v1',
      target: '/v1',
      authentication: 'session',
      description:
        'Browser traffic calls this prefix with an officer session; the gateway injects the API bearer and derived X-Actor-Id, then rewrites to /v1.',
    },
    security: [{ bearerAuth: [] }],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Server-to-server API token. Never held by a browser.',
        },
        sessionAuth: {
          type: 'http',
          scheme: 'bearer',
          description: 'Short-lived officer session issued by /auth/exchange.',
        },
      },
      schemas: {
        Problem: toSchema(problemSchema, 'output'),
        Health: toSchema(healthResponseSchema, 'output'),
        MagicLinkRequest: toSchema(magicLinkRequestSchema, 'input'),
        MagicLinkAccepted: toSchema(magicLinkAcceptedSchema, 'output'),
        ExchangeRequest: toSchema(exchangeRequestSchema, 'input'),
        SessionOfficer: toSchema(sessionOfficerSchema, 'output'),
        ExchangeResponse: toSchema(exchangeResponseSchema, 'output'),
        MeResponse: toSchema(meResponseSchema, 'output'),
        MemberSummary: toSchema(memberSummarySchema, 'output'),
        MemberDetail: toSchema(memberDetailSchema, 'output'),
        MemberList: toSchema(memberListSchema, 'output'),
        PhotoUpload: toSchema(photoUploadSchema, 'output'),
        VerificationIssue: toSchema(verificationIssueSchema, 'output'),
        ConfirmationInput: toSchema(confirmationInputSchema, 'input'),
        ConfirmationResult: toSchema(confirmationResultSchema, 'output'),
        AcceptanceResult: toSchema(acceptanceResultSchema, 'output'),
        MemberContributionsSummary: toSchema(memberContributionsSummarySchema, 'output'),
        MemberAttendanceWindow: toSchema(memberAttendanceWindowSchema, 'output'),
        MemberProfile: toSchema(memberProfileSchema, 'output'),
        CreateMember: toSchema(createMemberSchema, 'input'),
        UpdateMember: toSchema(updateMemberSchema, 'input'),
        PurgeMember: toSchema(purgeSchema, 'input'),
        Contact: toSchema(contactResponseSchema, 'output'),
        ContactInput: toSchema(contactInputSchema, 'input'),
        Subscription: toSchema(subscriptionResponseSchema, 'output'),
        SubscriptionInput: toSchema(subscriptionInputSchema, 'input'),
        SubscriptionProduct: toSchema(subscriptionProductSchema, 'output'),
        SubscriptionProductList: toSchema(subscriptionProductListSchema, 'output'),
        SubscriptionProductCreate: toSchema(createSubscriptionProductSchema, 'input'),
        SubscriptionProductActive: toSchema(updateSubscriptionProductSchema, 'input'),
        SubscribeProduct: toSchema(subscribeProductSchema, 'input'),
        MemberSubscription: toSchema(memberSubscriptionSchema, 'output'),
        MemberSubscriptionList: toSchema(memberSubscriptionListSchema, 'output'),
        RenewSubscription: toSchema(renewSubscriptionSchema, 'input'),
        SubscriptionPayment: toSchema(subscriptionPaymentSchema, 'output'),
        SubscriptionPaymentList: toSchema(subscriptionPaymentListSchema, 'output'),
        RecordSubscriptionPayment: toSchema(recordPaymentSchema, 'input'),
        SubscriptionClaim: toSchema(subscriptionClaimSchema, 'output'),
        SubscriptionClaimList: toSchema(subscriptionClaimListSchema, 'output'),
        RecordSubscriptionClaim: toSchema(recordClaimSchema, 'input'),
        DecideSubscriptionClaim: toSchema(decideClaimSchema, 'input'),
        Relationship: toSchema(relationshipResponseSchema, 'output'),
        RelationshipInput: toSchema(relationshipInputSchema, 'input'),
        AttendanceEntry: toSchema(attendanceEntryResponseSchema, 'output'),
        AttendanceInput: toSchema(attendanceInputSchema, 'input'),
        AttendanceList: toSchema(attendanceListSchema, 'output'),
        Ministry: toSchema(ministrySchema, 'output'),
        MemberMinistry: toSchema(memberMinistrySchema, 'output'),
        PresbyterTitleOption: toSchema(presbyterTitleOptionSchema, 'output'),
        PresbyterTitleList: toSchema(presbyterTitleListSchema, 'output'),
        Guardian: toSchema(guardianSchema, 'output'),
        GuardianCandidateList: toSchema(guardianCandidateListSchema, 'output'),
        MinistryPositionInput: toSchema(ministryPositionInputSchema, 'input'),
        MinistryInput: toSchema(ministryInputSchema, 'input'),
        MinistryUpdate: toSchema(ministryUpdateSchema, 'input'),
        Series: toSchema(seriesSchema, 'output'),
        SeriesWrite: toSchema(seriesWriteSchema, 'output'),
        CreateSeries: toSchema(createSeriesSchema, 'input'),
        UpdateSeries: toSchema(updateSeriesSchema, 'input'),
        Schedule: toSchema(scheduleSchema, 'output'),
        ScheduleInput: toSchema(scheduleInputSchema, 'input'),
        SeriesExceptionInput: toSchema(seriesExceptionInputSchema, 'input'),
        SeriesSummary: toSchema(seriesSummarySchema, 'output'),
        OccurrenceList: toSchema(occurrenceListSchema, 'output'),
        Event: toSchema(eventSchema, 'output'),
        EventList: toSchema(eventListSchema, 'output'),
        EventRecurrence: toSchema(eventRecurrenceSchema, 'output'),
        EventScheduleGuard: toSchema(eventScheduleGuardSchema, 'output'),
        EventScheduleWrite: toSchema(eventScheduleWriteSchema, 'input'),
        EventScheduleWriteResult: toSchema(eventScheduleWriteResultSchema, 'output'),
        EventOccurrence: toSchema(eventOccurrenceSchema, 'output'),
        EventWindowSummary: toSchema(eventWindowSummarySchema, 'output'),
        EventParent: toSchema(eventParentSchema, 'output'),
        EventParentPatch: toSchema(eventParentPatchSchema, 'output'),
        EventParentDetail: toSchema(eventParentDetailSchema, 'output'),
        EventParentList: toSchema(eventParentListSchema, 'output'),
        EventPeriod: toSchema(eventPeriodSchema, 'output'),
        EventPeriodList: toSchema(eventPeriodListSchema, 'output'),
        EventPreviewInput: toSchema(eventPreviewInputSchema, 'input'),
        EventPreview: toSchema(eventPreviewSchema, 'output'),
        AudienceSummary: toSchema(audienceSummarySchema, 'output'),
        AudienceRule: toSchema(audienceRuleSchema, 'output'),
        Audience: toSchema(audienceSchema, 'output'),
        AudienceList: toSchema(audienceListSchema, 'output'),
        EventGeneration: toSchema(eventGenerationSchema, 'output'),
        CreateEvent: toSchema(createEventParentSchema, 'input'),
        UpdateEvent: toSchema(updateEventParentSchema, 'input'),
        UpdateEventLegacy: toSchema(updateEventSchema, 'input'),
        CancelOccurrence: toSchema(cancelOccurrenceSchema, 'input'),
        EventScheduleInput: toSchema(recurrenceScheduleInputSchema, 'input'),
        EventExceptionInput: toSchema(recurrenceExceptionInputSchema, 'input'),
        AudienceCreate: toSchema(createAudienceSchema, 'input'),
        AudienceUpdate: toSchema(updateAudienceSchema, 'input'),
        EventAttendance: toSchema(eventAttendanceSchema, 'output'),
        EventAttendanceEntry: toSchema(eventAttendanceEntrySchema, 'output'),
        EventAttendanceInput: toSchema(eventAttendanceInputSchema, 'input'),
        CodeIssue: toSchema(issueCodeSchema, 'input'),
        CodeVoid: toSchema(voidCodeSchema, 'input'),
        CodeIssued: toSchema(issuedCodeSchema, 'output'),
        CodeItem: toSchema(codeItemSchema, 'output'),
        CodeList: toSchema(codeListSchema, 'output'),
        Headcount: toSchema(headcountSchema, 'output'),
        HeadcountList: toSchema(headcountListSchema, 'output'),
        HeadcountInput: toSchema(headcountInputSchema, 'input'),
        Delegation: toSchema(delegationSchema, 'output'),
        DelegationList: toSchema(delegationListSchema, 'output'),
        DelegationInput: toSchema(delegationInputSchema, 'input'),
        RegistrationRequest: toSchema(registrationRequestSchema, 'output'),
        RegistrationRequestList: toSchema(registrationRequestListSchema, 'output'),
        RegistrationApprove: toSchema(registrationApproveSchema, 'input'),
        RegistrationReject: toSchema(registrationRejectSchema, 'input'),
        OfferingTerms: toSchema(termsSchema, 'output'),
        Offering: toSchema(offeringSchema, 'output'),
        OfferingList: toSchema(offeringListSchema, 'output'),
        OfferingInput: toSchema(termsInputSchema, 'input'),
        OfferingTermsPublish: toSchema(termsPublishSchema, 'input'),
        OfferingActiveUpdate: toSchema(setActiveSchema, 'input'),
        OfferingAttachment: toSchema(offeringAttachmentSchema, 'output'),
        OfferingAttachmentList: toSchema(offeringAttachmentListSchema, 'output'),
        OfferingAttach: toSchema(attachSchema, 'input'),
        SeriesOfferingAttach: toSchema(seriesAttachSchema, 'input'),
        OfferingException: toSchema(exceptionRowSchema, 'output'),
        OfferingExceptionList: toSchema(exceptionListSchema, 'output'),
        OfferingExceptionInput: toSchema(exceptionInputSchema, 'input'),
        OfferingCount: toSchema(offeringCountSchema, 'output'),
        OfferingCountList: toSchema(offeringCountListSchema, 'output'),
        OfferingCountInput: toSchema(offeringCountInputSchema, 'input'),
        ChurchOfferingSummary: toSchema(churchOfferingSummarySchema, 'output'),
        Contribution: toSchema(contributionSchema, 'output'),
        ContributionList: toSchema(contributionListSchema, 'output'),
        ContributionSummary: toSchema(contributionSummarySchema, 'output'),
        ContributionCreate: toSchema(createContributionSchema, 'input'),
        Pledge: toSchema(pledgeSchema, 'output'),
        PledgeList: toSchema(pledgeListSchema, 'output'),
        PledgeCreate: toSchema(createPledgeSchema, 'input'),
        PledgeEvent: toSchema(pledgeEventSchema, 'output'),
        PledgeHonor: toSchema(honorSchema, 'input'),
        PledgeDishonor: toSchema(dishonorSchema, 'input'),
        PledgeReassign: toSchema(reassignSchema, 'input'),
        PledgeSettle: toSchema(settleSchema, 'input'),
        PaymentGroup: toSchema(paymentGroupSchema, 'output'),
        PaymentIntent: toSchema(paymentIntentSchema, 'output'),
        PaymentGroupCreate: toSchema(createPaymentGroupSchema, 'input'),
        PaymentGroupResult: toSchema(paymentGroupResultSchema, 'output'),
        PaymentCallback: toSchema(paymentCallbackSchema, 'input'),
        PaymentCallbackResult: toSchema(paymentCallbackResultSchema, 'output'),
        Reminder: toSchema(reminderSchema, 'output'),
        ReminderList: toSchema(reminderListSchema, 'output'),
        ReminderCreate: toSchema(addReminderSchema, 'input'),
        ImportBatch: toSchema(importBatchSchema, 'output'),
        MemberImport: toSchema(memberImportSchema, 'input'),
        AttendanceImport: toSchema(attendanceImportSchema, 'input'),
        Assignment: toSchema(assignmentSchema, 'output'),
        AssignmentInput: toSchema(assignmentInputSchema, 'input'),
        Call: toSchema(callSchema, 'output'),
        CallInput: toSchema(callInputSchema, 'input'),
        CallList: toSchema(callListSchema, 'output'),
        RosterEntry: toSchema(rosterEntrySchema, 'output'),
        Roster: toSchema(rosterSchema, 'output'),
        Officer: toSchema(officerSchema, 'output'),
        OfficerList: toSchema(officerListSchema, 'output'),
        MemberShepherding: toSchema(memberShepherdingSchema, 'output'),
        ShepherdingReport: toSchema(reportSchema, 'output'),
        NotificationSlot: toSchema(notificationSlotSchema, 'output'),
        NotificationPlan: toSchema(notificationPlanSchema, 'output'),
        NotificationPlanRevisionInput: toSchema(notificationPlanRevisionInputSchema, 'input'),
        NotificationPlanRevision: toSchema(notificationRevisionSchema, 'output'),
        NotificationPlanMatchingTemplate: toSchema(
          notificationPlanMatchingTemplateSchema,
          'output',
        ),
        NotificationPlanTemplate: toSchema(notificationPlanTemplateSchema, 'output'),
        NotificationPlanRow: toSchema(notificationPlanRowSchema, 'output'),
        NotificationPlanList: toSchema(notificationPlanListSchema, 'output'),
        NotificationPlansQuery: toSchema(notificationPlansQuerySchema, 'input'),
        NotificationPlanDesign: toSchema(notificationPlanDesignSchema, 'output'),
        NotificationPlanDesignSet: toSchema(notificationPlanDesignSetSchema, 'output'),
        NotificationDesignReach: toSchema(notificationDesignReachSchema, 'output'),
        NotificationDefaults: toSchema(notificationDefaultsSchema, 'output'),
        NotificationDefaultsWrite: toSchema(notificationDefaultsWriteSchema, 'input'),
        NotificationTrigger: toSchema(notificationTriggerSchema, 'output'),
        NotificationCancelResult: toSchema(notificationCancelResultSchema, 'output'),
        NotificationChangeDraft: toSchema(notificationChangeDraftInputSchema, 'input'),
        NotificationChangeDraftResult: toSchema(notificationChangeDraftResultSchema, 'output'),
        NotificationChangeSend: toSchema(notificationChangeSendInputSchema, 'input'),
        NotificationChangeResult: toSchema(notificationChangeResultSchema, 'output'),
        NotificationChangeReason: toSchema(notificationChangeReasonSchema, 'output'),
        NotificationChangeNoticeList: toSchema(notificationChangeNoticeListSchema, 'output'),
        NotificationChangeReasonInput: toSchema(notificationChangeReasonInputSchema, 'input'),
        NotificationChangeReasonList: toSchema(notificationChangeReasonListSchema, 'output'),
        NotificationInstance: toSchema(notificationInstanceSchema, 'output'),
        EventNotificationSuppression: toSchema(eventNotificationSuppressionSchema, 'output'),
        SuppressionCreate: toSchema(suppressionCreateInputSchema, 'input'),
        NotificationDelivery: toSchema(notificationDeliverySchema, 'output'),
        NotificationCounts: toSchema(notificationCountsSchema, 'output'),
        NotificationChannelCounts: toSchema(notificationChannelCountsSchema, 'output'),
        NotificationSummary: toSchema(notificationSummarySchema, 'output'),
        NotificationDeliveryRow: toSchema(notificationDeliveryRowSchema, 'output'),
        NotificationDeliveryList: toSchema(notificationDeliveryListSchema, 'output'),
        NotificationInboxMessage: toSchema(notificationInboxMessageSchema, 'output'),
        NotificationInboxList: toSchema(notificationInboxListSchema, 'output'),
        NotificationReadAllResult: toSchema(notificationReadAllResultSchema, 'output'),
        NotificationPreferenceRow: toSchema(notificationPreferenceRowSchema, 'output'),
        NotificationPreferenceList: toSchema(notificationPreferenceListSchema, 'output'),
        MemberNotificationSettings: toSchema(memberNotificationSettingsSchema, 'output'),
        MemberNotificationCadenceWrite: toSchema(notificationCadenceWriteSchema, 'input'),
        OpenEndedEvent: toSchema(openEndedEventSchema, 'output'),
        OpenEndedEventList: toSchema(openEndedEventListSchema, 'output'),
        MoveReminder: toSchema(moveReminderSchema, 'input'),
        CancelReminder: toSchema(cancelReminderSchema, 'input'),
        AddMemberEventReminder: toSchema(addMemberEventReminderSchema, 'input'),
        EditMemberEventReminder: toSchema(editMemberEventReminderSchema, 'input'),
        CancelMemberEventReminder: toSchema(cancelMemberEventReminderSchema, 'input'),
        MemberEventReminder: toSchema(memberEventReminderSchema, 'output'),
        MemberEventReminderList: toSchema(memberEventReminderListSchema, 'output'),
        NotificationMuteCreate: toSchema(notificationMuteCreateSchema, 'input'),
        NotificationChannelBlockCreate: toSchema(notificationChannelBlockCreateSchema, 'input'),
        NotificationPreferenceRevoke: toSchema(notificationPreferenceRevokeInputSchema, 'input'),
        NotificationPreferenceRevokeResult: toSchema(
          notificationPreferenceRevokeResultSchema,
          'output',
        ),
        NotificationDigestResult: toSchema(notificationDigestResultSchema, 'output'),
        NotificationReplayResult: toSchema(notificationReplayResultSchema, 'output'),
        NotificationBulkRetry: toSchema(notificationBulkRetryInputSchema, 'input'),
        NotificationBulkRetryRow: toSchema(notificationBulkRetryRowSchema, 'output'),
        NotificationBulkRetryResult: toSchema(notificationBulkRetryResultSchema, 'output'),
        NotificationTemplateScopeTarget: toSchema(notificationTemplateScopeTargetSchema, 'output'),
        NotificationTemplateScope: toSchema(notificationTemplateScopeSchema, 'output'),
        NotificationTemplateScheduleSlot: toSchema(
          notificationTemplateScheduleSlotSchema,
          'output',
        ),
        NotificationTemplateScheduleSlotInput: toSchema(
          notificationTemplateScheduleSlotInputSchema,
          'input',
        ),
        NotificationTemplateKindContent: toSchema(notificationTemplateKindContentSchema, 'output'),
        NotificationTemplateContent: toSchema(notificationTemplateContentSchema, 'output'),
        NotificationTemplateRecord: toSchema(notificationTemplateRecordSchema, 'output'),
        NotificationTemplateRevision: toSchema(notificationTemplateRevisionSchema, 'output'),
        NotificationTemplateDetail: toSchema(notificationTemplateDetailSchema, 'output'),
        NotificationTemplateListRow: toSchema(notificationTemplateListRowSchema, 'output'),
        NotificationTemplateList: toSchema(notificationTemplateListSchema, 'output'),
        NotificationTemplateCreate: toSchema(notificationTemplateCreateSchema, 'input'),
        NotificationTemplateUpdate: toSchema(notificationTemplateUpdateSchema, 'input'),
        NotificationTemplateEvent: toSchema(notificationTemplateEventSchema, 'output'),
        NotificationTemplateEventList: toSchema(notificationTemplateEventListSchema, 'output'),
        NotificationTemplateInForceRow: toSchema(notificationTemplateInForceRowSchema, 'output'),
        NotificationTemplateInForceList: toSchema(notificationTemplateInForceListSchema, 'output'),
        NotificationTemplatePreviewBlock: toSchema(
          notificationTemplatePreviewBlockSchema,
          'output',
        ),
        NotificationTemplatePreview: toSchema(notificationTemplatePreviewSchema, 'output'),
        NotificationTemplatePublish: toSchema(notificationTemplatePublishInputSchema, 'input'),
        NotificationTemplatePublishPreview: toSchema(
          notificationTemplatePublishPreviewSchema,
          'output',
        ),
        NotificationPlanPreviewBlock: toSchema(notificationPlanPreviewBlockSchema, 'output'),
        NotificationPlanPreview: toSchema(notificationPlanPreviewSchema, 'output'),
        UssdMenuScreen: toSchema(ussdMenuScreenSchema, 'output'),
        UssdMenuDomain: toSchema(ussdMenuDomainSchema, 'output'),
        UssdMenuAuditEntry: toSchema(ussdMenuAuditEntrySchema, 'output'),
        UssdMenuLanding: toSchema(ussdMenuLandingSchema, 'output'),
        UssdMenuBlockInput: toSchema(ussdMenuBlockInputSchema, 'input'),
        UssdMenuBlockResult: toSchema(ussdMenuBlockResultSchema, 'output'),
        UssdMenuUnblockInput: toSchema(ussdMenuUnblockInputSchema, 'input'),
        UssdMenuUnblockResult: toSchema(ussdMenuUnblockResultSchema, 'output'),
        MarkOccurrenceOpen: toSchema(markOccurrenceOpenInputSchema, 'input'),
        OccurrenceOpenState: toSchema(occurrenceOpenStateSchema, 'output'),
        MarkOccurrenceOpenResult: toSchema(markOccurrenceOpenResultSchema, 'output'),
        SetScheduledOpen: toSchema(setScheduledOpenInputSchema, 'input'),
        VoidOccurrenceOpen: toSchema(voidOccurrenceOpenInputSchema, 'input'),
        VoidOccurrenceOpenResult: toSchema(voidOccurrenceOpenResultSchema, 'output'),
        SubActivityCreate: toSchema(subActivityCreateInputSchema, 'input'),
        SubActivityUpdate: toSchema(subActivityUpdateInputSchema, 'input'),
        SubActivityCancel: toSchema(subActivityCancelInputSchema, 'input'),
        SubActivity: toSchema(subActivitySchema, 'output'),
        SubActivityList: toSchema(subActivityListSchema, 'output'),
        OccurrenceMediaCreate: toSchema(occurrenceMediaCreateSchema, 'input'),
        OccurrenceMediaPatch: toSchema(occurrenceMediaPatchSchema, 'input'),
        OccurrenceMediaReplace: toSchema(occurrenceMediaReplaceSchema, 'input'),
        OccurrenceMediaPost: toSchema(occurrenceMediaPostInputSchema, 'input'),
        OccurrenceMediaWithdraw: toSchema(occurrenceMediaWithdrawInputSchema, 'input'),
        OccurrenceMediaItem: toSchema(occurrenceMediaItemSchema, 'output'),
        OccurrenceMediaList: toSchema(occurrenceMediaListSchema, 'output'),
        OccurrenceMediaMutationResult: toSchema(occurrenceMediaMutationResultSchema, 'output'),
        TriggerPreview: toSchema(triggerPreviewSchema, 'output'),
        MemberOccurrenceMedia: toSchema(memberOccurrenceMediaSchema, 'output'),
        OccurrenceAccessCode: toSchema(accessCodeSchema, 'output'),
        OccurrenceAccessCodeList: toSchema(accessCodeListSchema, 'output'),
        OccurrenceAccessCodeIssue: toSchema(accessCodeIssueInputSchema, 'input'),
        OccurrenceAccessCodeIssueResult: toSchema(accessCodeIssueResultSchema, 'output'),
        OccurrenceAccessCodeVoid: toSchema(accessCodeVoidInputSchema, 'input'),
      },
    },
    paths: {
      '/auth/magic-link': {
        post: {
          summary: 'Request a single-use sign-in link',
          security: [],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('MagicLinkRequest') } },
          },
          responses: {
            202: json(
              'Accepted; the response is identical for every address.',
              'MagicLinkAccepted',
            ),
            422: validation,
          },
        },
      },

      '/auth/exchange': {
        post: {
          summary: 'Exchange a magic-link token for a session',
          security: [],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('ExchangeRequest') } },
          },
          responses: {
            200: json('Session credential and officer.', 'ExchangeResponse'),
            401: problem('The link is invalid, used or expired.'),
            422: validation,
          },
        },
      },

      '/auth/me': {
        get: {
          summary: 'The signed-in officer and derived actor id',
          security: [{ sessionAuth: [] }],
          responses: {
            200: json('Officer identity.', 'MeResponse'),
            401: problem('The session is invalid or expired.'),
          },
        },
      },

      '/auth/logout': {
        post: {
          summary: 'Revoke the current session',
          security: [{ sessionAuth: [] }],
          responses: {
            204: noContent('The session is revoked.'),
          },
        },
      },

      '/health': {
        get: {
          summary: 'Liveness and database reachability',
          security: [],
          responses: {
            200: json('Service is ready.', 'Health'),
            503: problem('The database is unreachable.'),
          },
        },
      },

      '/ussd/session': {
        post: {
          summary: 'USSD gateway entry (HMAC, not bearer)',
          description:
            'The aggregator signs `timestamp + nonce + raw body` with USSD_GATEWAY_SECRET. A timestamp more than 300 seconds from now, a missing or invalid signature and a replayed nonce are 401; the phone is rate-limited per hash (10/min) and client address (30/min). The raw phone is never stored, returned or logged. USSD is disabled by configuration in production (503 ussd_disabled).',
          security: [],
          parameters: [
            {
              name: 'X-USSD-Timestamp',
              in: 'header',
              required: true,
              schema: { type: 'string' },
            },
            {
              name: 'X-USSD-Nonce',
              in: 'header',
              required: true,
              schema: { type: 'string', minLength: 8, maxLength: 128 },
            },
            {
              name: 'X-USSD-Signature',
              in: 'header',
              required: true,
              schema: { type: 'string' },
            },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['phone', 'input', 'seq'],
                  properties: {
                    phone: { type: 'string' },
                    sessionId: { type: 'string', format: 'uuid' },
                    input: { type: 'string', maxLength: 64 },
                    seq: { type: 'integer', minimum: 0 },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'The whole screen for this frame, with Cache-Control: no-store.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['sessionId', 'text', 'done', 'state'],
                    properties: {
                      sessionId: { type: 'string', format: 'uuid' },
                      text: { type: 'string' },
                      done: { type: 'boolean' },
                      state: { type: 'string' },
                      options: {
                        type: 'array',
                        items: {
                          type: 'object',
                          required: ['key', 'label'],
                          properties: {
                            key: { type: 'string' },
                            label: { type: 'string' },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: problem('The signature, timestamp or nonce is invalid.'),
            422: validation,
            429: problem('The phone hash or client address is over the rate limit.'),
            503: problem('USSD is disabled by configuration.'),
          },
        },
      },

      '/ussd/nalo': {
        post: {
          summary: 'Nalo USSD entry (USERID auth, not bearer)',
          description:
            'Nalo Solutions sends `USERID` (matched against USSD_NALO_USER_ID, no signature), `MSISDN`, `USERDATA`, `MSGTYPE` and `SESSIONID`. `SESSIONID` is stored as `external_id` under provider `nalo` so a continuation resolves the internal uuid; `USERDATA` over 64 characters is 422. The response omits `SESSIONID`, echoes `USERID`/`MSISDN`, transliterates `MSG` to the basic GSM 03.38 table before cutting it to maxMsgChars with `...` only when needed, and sets `MSGTYPE` to `!done`. USSD is disabled by configuration (503 ussd_disabled).',
          security: [],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['USERID', 'MSISDN', 'MSGTYPE', 'SESSIONID'],
                  properties: {
                    USERID: { type: 'string', minLength: 1, maxLength: 32 },
                    MSISDN: { type: 'string' },
                    USERDATA: { type: 'string', maxLength: 64 },
                    MSGTYPE: { type: 'boolean' },
                    NETWORK: { type: 'string' },
                    SESSIONID: { type: 'string', minLength: 1, maxLength: 128 },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description:
                'The screen as Nalo wire, with Cache-Control: no-store; SESSIONID is omitted.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['USERID', 'MSG', 'MSGTYPE'],
                    properties: {
                      USERID: { type: 'string' },
                      MSISDN: { type: 'string' },
                      MSG: { type: 'string' },
                      MSGTYPE: { type: 'boolean' },
                    },
                  },
                },
              },
            },
            401: problem('The USERID is absent or does not match USSD_NALO_USER_ID.'),
            422: validation,
            429: problem('The phone hash or client address is over the rate limit.'),
            503: problem('USSD is disabled by configuration.'),
          },
        },
      },

      '/v1/members': {
        get: {
          summary: 'List member registrations',
          parameters: [
            {
              name: 'q',
              in: 'query',
              description:
                'Matches member number and name parts (first, last, other names, alias, maiden name); never owned or linked contact values.',
              schema: { type: 'string' },
            },
            {
              name: 'contact',
              in: 'query',
              description: 'Matches an owned or linked contact value, normalised per channel.',
              schema: { type: 'string' },
            },
            {
              name: 'status',
              in: 'query',
              description: 'Defaults to active; purged members are never returned.',
              schema: { type: 'string', enum: ['active', 'archived'] },
            },
            {
              name: 'includeArchived',
              in: 'query',
              description: 'Deprecated alias for active + archived.',
              deprecated: true,
              schema: { type: 'boolean' },
            },
            {
              name: 'unassigned',
              in: 'query',
              description:
                'Only `true`: active members with no active shepherding assignment. Cannot be combined with status=archived.',
              schema: { type: 'string', enum: ['true'] },
            },
            {
              name: 'guardianEligible',
              in: 'query',
              description:
                'Only `true`: answer the guardian candidates instead of a member page — members aged 18 or over that are reachable through an own contact or a chain of at most three links (Phase 1).',
              schema: { type: 'string', enum: ['true'] },
            },
            {
              name: 'forMemberNo',
              in: 'query',
              description:
                'With guardianEligible: the member whose guardian is being chosen. It and its descendants are excluded; an unknown number excludes nothing.',
              schema: { type: 'string' },
            },
            {
              name: 'include',
              in: 'query',
              description: 'Comma-separated aggregates: attendance, subscriptions.',
              schema: { type: 'string' },
            },
            {
              name: 'seriesId',
              in: 'query',
              description:
                'Legacy name for the parent event id; required when include contains attendance unless eventId is supplied.',
              schema: { type: 'string', format: 'uuid' },
            },
            {
              name: 'eventId',
              in: 'query',
              description:
                'The parent event id when include contains attendance; seriesId remains the legacy name.',
              schema: { type: 'string', format: 'uuid' },
            },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            200: json('A page of member summaries.', 'MemberList'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        post: {
          summary: 'Create a member registration',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CreateMember') } },
          },
          responses: {
            201: json('Member created.', 'MemberDetail'),
            401: unauthorized,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/presbyter-titles': {
        get: {
          summary: 'List the active presbyter titles',
          responses: {
            200: json('The active reference titles, ordered by label.', 'PresbyterTitleList'),
            401: unauthorized,
          },
        },
      },

      '/v1/members/{memberNo}': {
        parameters: [memberNoParam],
        get: {
          summary: 'Look up a member registration',
          parameters: [{ name: 'includeArchived', in: 'query', schema: { type: 'boolean' } }],
          responses: {
            200: json('The full registration, including attendance counts.', 'MemberDetail'),
            401: unauthorized,
            404: notFound,
          },
        },
        put: {
          summary: 'Update demographics',
          parameters: [actorHeader, ifMatchHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('UpdateMember') } },
          },
          responses: {
            200: json('Member updated.', 'MemberDetail'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
        delete: {
          summary: 'Archive a member (soft delete)',
          parameters: [actorHeader],
          responses: {
            204: noContent('Member archived.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/photo': {
        parameters: [memberNoParam],
        put: {
          summary: 'Store the member profile photo',
          description:
            'Raw image bytes (1 byte to 2 MiB) whose Content-Type is image/webp, image/jpeg or image/png. The magic bytes must agree with the header, so a renamed text file is refused. The client re-encodes to a 512-square WebP or JPEG before upload; no filename or EXIF value is stored or logged.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'image/webp': { schema: { type: 'string', format: 'binary' } },
              'image/jpeg': { schema: { type: 'string', format: 'binary' } },
              'image/png': { schema: { type: 'string', format: 'binary' } },
            },
          },
          responses: {
            200: json('The new photo timestamp with Cache-Control: no-store.', 'PhotoUpload'),
            400: problem(
              'The body is empty, the content type is unsupported, or the bytes do not match it (unsupported_photo).',
            ),
            401: unauthorized,
            404: notFound,
            413: problem('The body exceeds 2 MiB (photo_too_large).'),
          },
        },
        get: {
          summary: 'Read the member profile photo',
          description:
            'The stored bytes with their own ETag (`"<memberNo>-<epoch ms>-<byte length>"`), Cache-Control: private, max-age=300, Content-Disposition: inline and nosniff. A matching If-None-Match is 304; a member with no photo is 404 (photo_not_found).',
          responses: {
            200: {
              description: 'The stored image.',
              headers: {
                ETag: { schema: { type: 'string' } },
                'Cache-Control': { schema: { type: 'string' } },
              },
              content: {
                'image/webp': { schema: { type: 'string', format: 'binary' } },
                'image/jpeg': { schema: { type: 'string', format: 'binary' } },
                'image/png': { schema: { type: 'string', format: 'binary' } },
              },
            },
            304: noContent('If-None-Match matched the current ETag.'),
            401: unauthorized,
            404: problem('The member was not found, or has no photo (photo_not_found).'),
          },
        },
        delete: {
          summary: 'Remove the member profile photo',
          parameters: [actorHeader],
          responses: {
            204: noContent('The photo columns are cleared; avatars fall back to initials.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/verification/otp': {
        parameters: [memberNoParam],
        post: {
          summary: 'Start a member verification code',
          description:
            'Resolves one destination from the member’s own contacts: the first unproven email, else the first unproven WhatsApp, else the first unproven phone (a proven contact is skipped, MR-24/AC-MR46). It generates one six-digit code and one single-use acceptance-page token, binds them to that contact and stores only their hashes plus a hash of the contact’s value (MR-26). The message carries the code and the link, for every channel. The response lists the masked destination and the expiry, never the code or the link. A member with no own email, WhatsApp or phone is 409 no_own_contact; a member whose every owned contact is proven, or who is officer-confirmed, is 409 already_verified; one send per 60 seconds and five per hour are 429 too_many_requests; a destination with no configured sender is 503 delivery_unavailable and nothing is stored.',
          parameters: [actorHeader],
          responses: {
            202: json(
              'The code was sent; the masked destination and the expiry, with Cache-Control: no-store.',
              'VerificationIssue',
            ),
            401: unauthorized,
            404: notFound,
            409: problem(
              'The member has no own email, WhatsApp or phone (no_own_contact), or every owned contact is proven or the member is officer-confirmed (already_verified).',
            ),
            429: problem('The send throttle refused the request (too_many_requests).'),
            503: problem('A destination has no configured sender (delivery_unavailable).'),
          },
        },
      },

      '/v1/members/{memberNo}/verification': {
        parameters: [memberNoParam],
        delete: {
          summary: 'Withdraw a member verification',
          description:
            'Withdraws every contact proof and the officer confirmation with an audit, and consumes any live code. It never removes a contact and never blocks an identified number (MR-31).',
          parameters: [actorHeader],
          responses: {
            204: noContent('The proofs, the confirmation and any live code are withdrawn.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/confirmation': {
        parameters: [memberNoParam],
        post: {
          summary: 'Confirm the member with an audited reason',
          description:
            'Records an append-only officer confirmation (actor, reason, instant). MemberDetail.confirmedAt reads the latest non-withdrawn row; a phone proof alone does not make requires_verified pass. The officer never sees or types a code (MR-52).',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('ConfirmationInput') } },
          },
          responses: {
            201: json('The confirmation instant.', 'ConfirmationResult'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        delete: {
          summary: 'Withdraw the officer confirmation',
          description:
            'Withdraws the active confirmation with an audit; contact proofs are untouched. An unknown or purged member is 404 (MR-52).',
          parameters: [actorHeader],
          responses: {
            204: noContent('The active confirmation is withdrawn.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/portal/verification/accept': {
        post: {
          summary: 'Accept a verification code on the public member acceptance page',
          description:
            'Unauthenticated by design: the single-use token and the six-digit code are the credential, whatever channel the code was sent to, and the answer carries only the masked destination. A wrong code is 400 code_invalid, an expired one 400 code_expired, the fifth wrong one 400 too_many_tries, and the per-token and per-address rate limit is 429 too_many_requests. The route answers no member data and the log carries no code, token or destination value (MR-51).',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['token', 'code'],
                  properties: {
                    token: { type: 'string' },
                    code: { type: 'string', pattern: '^\\d{6}$' },
                  },
                },
              },
            },
          },
          responses: {
            200: json('The bound contact was proven.', 'AcceptanceResult'),
            400: problem('code_invalid, code_expired or too_many_tries.'),
            429: problem('The token or the address is over its window (too_many_requests).'),
          },
        },
      },

      '/v1/members/{memberNo}/restore': {
        parameters: [memberNoParam],
        post: {
          summary: 'Restore an archived member',
          parameters: [actorHeader],
          responses: {
            200: json('Member restored.', 'MemberDetail'),
            401: unauthorized,
            409: conflict,
          },
        },
      },

      '/v1/members/{memberNo}/purge': {
        parameters: [memberNoParam],
        post: {
          summary: 'Permanently erase personal data, keeping a tombstone',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('PurgeMember') } },
          },
          responses: {
            204: noContent('Personal data erased.'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/attendance': {
        parameters: [memberNoParam],
        get: {
          summary: 'Attendance per series: attended, expected, remaining',
          responses: {
            200: json('Attendance counts and entries.', 'AttendanceList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Record a manual attendance entry',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('AttendanceInput') } },
          },
          responses: {
            201: json('Attendance recorded.', 'AttendanceEntry'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/attendance/{attendanceId}': {
        parameters: [memberNoParam, idParam('attendanceId')],
        delete: {
          summary:
            'Remove an attendance entry; imported entries are suppressed from future imports',
          parameters: [actorHeader],
          responses: {
            204: noContent('Attendance removed.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/contributions/summary': {
        parameters: [memberNoParam],
        get: {
          summary: 'Week, quarter and year paid totals plus the top three events',
          description:
            'One member-scoped aggregate. Windows are UTC calendar dates ending today (week starts Monday, quarter starts its first day, year starts 1 January). Only paid member contributions count; visitor gifts never appear. Responses carry Cache-Control: no-store.',
          responses: {
            200: json(
              'Payment windows and top events with Cache-Control: no-store.',
              'MemberContributionsSummary',
            ),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/contacts': {
        parameters: [memberNoParam],
        post: {
          summary: 'Add an owned contact',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('ContactInput') } },
          },
          responses: {
            201: json('Contact added.', 'Contact'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/contacts/{contactId}': {
        parameters: [memberNoParam, idParam('contactId')],
        put: {
          summary: 'Update an owned contact',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('ContactInput') } },
          },
          responses: {
            200: json('Contact updated.', 'Contact'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
        delete: {
          summary: 'Remove an owned contact',
          parameters: [actorHeader],
          responses: {
            204: noContent('Contact removed.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/contacts/link': {
        parameters: [memberNoParam],
        post: {
          summary: 'Link a contact owned by another member (dependent sharing)',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['contactId'],
                  properties: { contactId: { type: 'string', format: 'uuid' } },
                },
              },
            },
          },
          responses: {
            201: json('Contact linked.', 'Contact'),
            401: unauthorized,
            404: notFound,
            409: conflict,
          },
        },
      },

      '/v1/members/{memberNo}/contacts/link/{contactId}': {
        parameters: [memberNoParam, idParam('contactId')],
        delete: {
          summary: 'Remove a linked contact',
          parameters: [actorHeader],
          responses: {
            204: noContent('Contact unlinked.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/subscriptions': {
        parameters: [memberNoParam],
        get: {
          summary: 'Owned and inherited welfare cover for a member',
          description:
            'Rows carry source owned|inherited, the policyholder identity and relationship for inherited cover, and the approved-plus-paid claimed total. A product row is expired when periodEnd is before today; a legacy row is active unless ended. Responses carry Cache-Control: no-store.',
          responses: {
            200: {
              description: 'Owned and inherited rows with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('MemberSubscriptionList') } },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Subscribe to a welfare product, or create a legacy subscription',
          description:
            'A product subscription resolves paidBy server-side and evaluates eligibility first (422 not_eligible). The period starts today (UTC); a member-paid period writes one payment row, a church-paid period writes none and leaves premiumMinor null. Household coverage validates the cap, an allowed relationship and an active dependent. The legacy body still creates a life_insurance or credit_union row.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: { oneOf: [ref('SubscribeProduct'), ref('SubscriptionInput')] },
              },
            },
          },
          responses: {
            201: {
              description: 'Subscription created.',
              content: {
                'application/json': {
                  schema: { oneOf: [ref('MemberSubscription'), ref('Subscription')] },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/subscriptions/{subscriptionId}': {
        parameters: [memberNoParam, idParam('subscriptionId')],
        delete: {
          summary: 'End a subscription',
          parameters: [actorHeader],
          responses: {
            204: noContent('Subscription ended.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/subscriptions/{subscriptionId}/coverage': {
        parameters: [idParam('subscriptionId')],
        post: {
          summary: 'Add a covered member to a household subscription',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['memberNo'],
                  properties: { memberNo: { type: 'string' } },
                },
              },
            },
          },
          responses: {
            204: noContent('Coverage added.'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/subscriptions/{subscriptionId}/coverage/{memberNo}': {
        parameters: [idParam('subscriptionId'), memberNoParam],
        delete: {
          summary: 'Remove a covered member from a household subscription',
          parameters: [actorHeader],
          responses: {
            204: noContent('Coverage removed.'),
            401: unauthorized,
            404: problem('The subscription or the active coverage was not found.'),
          },
        },
      },

      '/v1/subscriptions/{subscriptionId}/renew': {
        parameters: [idParam('subscriptionId')],
        post: {
          summary: 'Renew a welfare subscription from max(periodEnd, today)',
          description:
            'paidBy defaults to the stored payer and is required for an either product. A member-paid renewal writes one payment row; a church-paid renewal writes none. A lapsed period restarts today (UTC). 409 subscription_not_active when the subscription has ended.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: { 'application/json': { schema: ref('RenewSubscription') } },
          },
          responses: {
            200: json('The renewed subscription.', 'MemberSubscription'),
            401: unauthorized,
            404: notFound,
            409: problem('The subscription has ended.'),
            422: validation,
          },
        },
      },

      '/v1/subscriptions/{subscriptionId}/payments': {
        parameters: [idParam('subscriptionId')],
        get: {
          summary: 'List the recorded payments for a subscription',
          responses: {
            200: {
              description: 'Payments in period order with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('SubscriptionPaymentList') } },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Record one member-paid premium for an unpaid period',
          description:
            'Idempotent by idempotencyKey: an identical repeat returns 200 with the stored row; a different payload is 409 idempotency_conflict. amountMinor > 0 and the currency must match the product. The period starts today (UTC); paidAt is informational and never anchors it. There is no unpaid period while periodEnd is on or after today (409 period_already_paid). Premiums are recorded, not transacted.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('RecordSubscriptionPayment') } },
          },
          responses: {
            201: {
              description: 'Payment recorded; Location names the row.',
              content: { 'application/json': { schema: ref('SubscriptionPayment') } },
            },
            200: {
              description: 'Identical repeat of the idempotency key; the stored row.',
              content: { 'application/json': { schema: ref('SubscriptionPayment') } },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'The period is already paid, the key or reference was reused, or the subscription ended.',
            ),
            422: validation,
          },
        },
      },

      '/v1/subscriptions/{subscriptionId}/claims': {
        parameters: [idParam('subscriptionId')],
        get: {
          summary: 'List recorded claims, newest first',
          responses: {
            200: {
              description: 'Claims with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('SubscriptionClaimList') } },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Record a back-office claim for the policyholder or a covered member',
          description:
            'The claimant must be the policyholder or actively covered (404 not_covered). amountMinor > 0 and a reason are required; the claim starts pending. There is no member self-service entry and no payout rail.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('RecordSubscriptionClaim') } },
          },
          responses: {
            201: {
              description: 'Claim recorded; Location names the row.',
              content: { 'application/json': { schema: ref('SubscriptionClaim') } },
            },
            401: unauthorized,
            404: problem('The subscription or the covered claimant was not found.'),
            409: problem('The subscription has ended.'),
            422: validation,
          },
        },
      },

      '/v1/subscriptions/{subscriptionId}/claims/{claimId}/decide': {
        parameters: [idParam('subscriptionId'), idParam('claimId')],
        post: {
          summary: 'Decide a claim: pending to approved or rejected, approved to paid',
          description:
            'Any other transition is 409 claim_not_pending. The decision records the actor, timestamp and optional note; "total claimed" is the approved-plus-paid sum.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('DecideSubscriptionClaim') } },
          },
          responses: {
            200: {
              description: 'The decided claim with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('SubscriptionClaim') } },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The claim is not pending, or the subscription has ended.'),
            422: validation,
          },
        },
      },

      '/v1/subscription-products': {
        get: {
          summary: 'List welfare products, active only by default',
          parameters: [
            {
              name: 'includeInactive',
              in: 'query',
              description: 'true also returns deactivated products.',
              schema: { type: 'boolean' },
            },
          ],
          responses: {
            200: json('Welfare products in code order.', 'SubscriptionProductList'),
            401: unauthorized,
          },
        },
        post: {
          summary: 'Create a welfare product',
          description:
            'code is trimmed, stored uppercase and matched case-insensitively (409 conflict on a repeat). premiumMinor > 0 is 422 invalid_amount. A household product requires maxDependents >= 1 and a non-empty allowedRelationships subset; an individual product forces 0 and an empty list. Pricing and eligibility are fixed after creation.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SubscriptionProductCreate') } },
          },
          responses: {
            201: json('Product created; Location names it.', 'SubscriptionProduct'),
            401: unauthorized,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/subscription-products/{code}': {
        parameters: [idParam('code')],
        get: {
          summary: 'Read a welfare product by case-insensitive code',
          responses: {
            200: json('The product.', 'SubscriptionProduct'),
            401: unauthorized,
            404: notFound,
          },
        },
        put: {
          summary: 'Activate or deactivate a product; nothing else is mutable',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SubscriptionProductActive') } },
          },
          responses: {
            200: json('The product with its new active flag.', 'SubscriptionProduct'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/ministries': {
        parameters: [memberNoParam],
        post: {
          summary: 'Assign a ministry by code',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['code'],
                  properties: { code: { type: 'string' } },
                },
              },
            },
          },
          responses: {
            201: json('Ministry assigned.', 'Ministry'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/ministries/{code}': {
        parameters: [
          memberNoParam,
          {
            name: 'code',
            in: 'path',
            required: true,
            description:
              'The ministry code, matched case-insensitively; the wire carries no ministry id.',
            schema: { type: 'string' },
          },
        ],
        put: {
          summary: 'Set, replace or clear the position held in one ministry',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('MinistryPositionInput') } },
          },
          responses: {
            200: json('The membership with its position; null when cleared.', 'MemberMinistry'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        delete: {
          summary: 'Remove a ministry assignment',
          parameters: [actorHeader],
          responses: {
            204: noContent('Ministry assignment removed.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/relationships': {
        parameters: [memberNoParam],
        get: {
          summary: 'List spouse, dependents and guardians',
          responses: {
            200: {
              description: 'Relationships from both directions.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      items: { type: 'array', items: ref('Relationship') },
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Link a spouse, dependent or guardian',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('RelationshipInput') } },
          },
          responses: {
            201: json('Relationship created.', 'Relationship'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/relationships/{relationshipId}': {
        parameters: [memberNoParam, idParam('relationshipId')],
        delete: {
          summary: 'Remove a relationship',
          parameters: [actorHeader],
          responses: {
            204: noContent('Relationship removed.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/ministries': {
        get: {
          summary: 'List ministries',
          responses: {
            200: {
              description: 'All ministries.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { items: { type: 'array', items: ref('Ministry') } },
                  },
                },
              },
            },
            401: unauthorized,
          },
        },
        post: {
          summary: 'Create a ministry',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('MinistryInput') } },
          },
          responses: {
            201: json('Ministry created.', 'Ministry'),
            401: unauthorized,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/ministries/{code}': {
        parameters: [idParam('code')],
        get: {
          summary: 'Read a ministry',
          responses: {
            200: json('The ministry.', 'Ministry'),
            401: unauthorized,
            404: notFound,
          },
        },
        put: {
          summary: 'Rename or deactivate a ministry (code is immutable)',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('MinistryUpdate') } },
          },
          responses: {
            200: json('Ministry updated.', 'Ministry'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        delete: {
          summary: 'Delete an unreferenced ministry',
          parameters: [actorHeader],
          responses: {
            204: noContent('Ministry deleted.'),
            401: unauthorized,
            404: notFound,
            409: conflict,
          },
        },
      },

      '/v1/audiences': {
        get: {
          summary: 'List audiences',
          description:
            'System and custom reference data. Active audiences only by default; includeArchived=true also returns archived custom audiences. `countAt=YYYY-MM-DD` evaluates each audience at that UTC date and adds `memberCount` to every item; without it the field is absent. The counts are each audience on its own and do not sum to an event’s roster, which is the intersection.',
          parameters: [
            {
              name: 'includeArchived',
              in: 'query',
              schema: { type: 'string', enum: ['true', 'false'] },
            },
            {
              name: 'countAt',
              in: 'query',
              description:
                'The UTC date the per-audience `memberCount` is evaluated at; omit to leave it out.',
              schema: { type: 'string', format: 'date' },
            },
          ],
          responses: {
            200: {
              description:
                'Audiences with their structured rule and server-rendered summary, and their member count at `countAt` when it was supplied.',
              content: {
                'application/json': {
                  schema: ref('AudienceList'),
                  examples: {
                    default: {
                      summary: 'System and custom audiences with a count date',
                      value: { items: [audienceExample] },
                    },
                  },
                },
              },
            },
            401: unauthorized,
          },
        },
        post: {
          summary: 'Create a custom audience',
          description:
            'Creates a custom audience from its name and rule; 201 with Location. System audiences are seeded and read-only, so they are never created here. There is no delete: a custom audience is archived through PUT with `{ active: false }`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('AudienceCreate') } },
          },
          responses: {
            201: {
              description: 'The created audience with its structured rule and summary.',
              content: {
                'application/json': {
                  schema: ref('Audience'),
                  examples: {
                    youngAdults: {
                      summary: 'A custom age-band audience',
                      value: youngAdultsAudienceExample,
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/v1/audiences/{id}': {
        parameters: [idParam('id')],
        get: {
          summary: 'Read one audience',
          responses: {
            200: {
              description: 'The audience with its structured rule and summary.',
              content: {
                'application/json': {
                  schema: ref('Audience'),
                  examples: {
                    ministry: { summary: 'A seeded ministry audience', value: audienceExample },
                  },
                },
              },
            },
          },
        },
        put: {
          summary: 'Edit a custom audience',
          description:
            'Edits a custom audience name, rule or active state. A system audience is refused with 409 audience_system. There is no delete: archiving is `{ active: false }`, and an archived audience stays resolvable for events that already reference it.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('AudienceUpdate') } },
          },
          responses: {
            200: {
              description: 'The edited audience with its structured rule and summary.',
              content: {
                'application/json': {
                  schema: ref('Audience'),
                  examples: {
                    renamed: {
                      summary: 'A custom age-band audience edited',
                      value: editedYoungAdultsAudienceExample,
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/v1/series': {
        get: {
          summary: 'List event series',
          parameters: [{ name: 'includeArchived', in: 'query', schema: { type: 'boolean' } }],
          responses: {
            200: {
              description: 'Event series with schedules and exceptions.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: { items: { type: 'array', items: ref('Series') } },
                  },
                },
              },
            },
            401: unauthorized,
          },
        },
        post: {
          summary: 'Create a series with its first schedule version',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CreateSeries') } },
          },
          responses: {
            201: json('Series created.', 'Series'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/series/{id}': {
        parameters: [idParam('id')],
        get: {
          summary: 'Read a series, or its parent detail with view=parent',
          parameters: [
            {
              name: 'view',
              in: 'query',
              description: 'Omit for the legacy series read; `parent` serves the parent detail.',
              schema: { type: 'string', enum: ['parent'] },
            },
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: {
              description: 'The legacy series, or the parent detail with view=parent.',
              content: {
                'application/json': {
                  schema: { oneOf: [ref('Series'), ref('EventParent')] },
                  examples: {
                    legacy: { summary: 'Legacy series read (no view)', value: legacySeriesExample },
                    parent: {
                      summary: 'Parent detail with view=parent',
                      value: parentEventExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        put: {
          summary: 'Update a series; `archived: false` unarchives and opens the plan',
          description:
            'Updates the series’ fields, or archives/unarchives it. **Unarchiving (`archived: false`) publishes the series’ event and opens its plan** (FR-98, the same route the event activation takes, in the same transaction): the save takes the optional `templateId` pick and the typed `acknowledgement` - read only on the `archived -> active` save and ignored on any other - and the response carries the nullable `openedPlan` summary (frozen template, plan revision, instance count, SMS reach) or `null` when nothing opened. Refusals `422 no_matching_template`, `422 template_not_ready`, `422 template_archived`, `422 template_ambiguous` and `422 acknowledgement_required` leave the series archived and write no plan row; a duplicate slot instant or a coarse `starts` cadence publishes held, and a series with **no future occurrence** unarchives **held** - active, no plan row, coverage naming `event_has_no_future_occurrence` - never a refusal, because only the unarchive can repair that fact.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('UpdateSeries') } },
          },
          responses: {
            200: json(
              'The updated series, and the plan summary an unarchive opened.',
              'SeriesWrite',
            ),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/series/{id}/schedule': {
        parameters: [idParam('id')],
        post: {
          summary: 'Add a schedule version (effective from a date)',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('ScheduleInput') } },
          },
          responses: {
            201: json('Schedule version added.', 'Series'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/series/{id}/exceptions': {
        parameters: [idParam('id')],
        post: {
          summary: 'Cancel or add a date',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SeriesExceptionInput') } },
          },
          responses: {
            201: json('Exception saved.', 'Series'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/series/{id}/exceptions/{date}': {
        parameters: [idParam('id'), idParam('date')],
        delete: {
          summary: 'Remove an exception',
          parameters: [actorHeader],
          responses: {
            204: noContent('Exception removed.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/series/{id}/summary': {
        parameters: [idParam('id')],
        get: {
          summary: 'Window summary: attendance, offering money and the next occurrence',
          parameters: [
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: json('The series window summary.', 'SeriesSummary'),
            400: badRequest,
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/series/{id}/occurrences': {
        parameters: [idParam('id')],
        get: {
          summary: 'Resolve the dates a series actually met',
          parameters: [
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: json('Resolved occurrences.', 'OccurrenceList'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/events': {
        get: {
          summary: 'List events in a date window, standalone, series-generated or period-generated',
          parameters: [
            {
              name: 'view',
              in: 'query',
              description: 'Omit for the legacy event list; `parent` serves the parent read.',
              schema: { type: 'string', enum: ['parent'] },
            },
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'seriesId', in: 'query', schema: { type: 'string', format: 'uuid' } },
            { name: 'ministry', in: 'query', schema: { type: 'string' } },
            {
              name: 'venueType',
              in: 'query',
              schema: { type: 'string', enum: ['auditorium', 'virtual', 'hybrid'] },
            },
            {
              name: 'period',
              in: 'query',
              description: 'Only events created from this named period.',
              schema: {
                type: 'string',
                enum: ['communion-week', 'gospel-week', 'home-cells'],
              },
            },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100 } },
            { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0 } },
          ],
          responses: {
            200: {
              description:
                'A legacy page of event instances, or the parent read with `view=parent` and a required from/to. A parent row carries the period’s provenance only; its catalogue shape (`dates`) and prose (`definition`) are the single event read’s.',
              content: {
                'application/json': {
                  schema: { oneOf: [ref('EventList'), ref('EventParentList')] },
                  examples: {
                    legacy: {
                      summary: 'Legacy event-instance list (no view)',
                      value: { items: [legacyEventExample] },
                    },
                    parent: {
                      summary: 'Parent read with view=parent',
                      value: { items: [parentEventExample] },
                    },
                    period: {
                      summary:
                        'A period event in the list: the provenance only, without the detail’s `dates` and `definition`',
                      value: periodEventListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
        post: {
          summary: 'Create the parent, with manual occurrences, one recurrence or one period',
          description:
            'Creates the parent as a draft. Supply exactly one of manual `occurrences` (standalone), one `recurrence` (recurring) or a `period` - `{ id, cycleMonth }` for one cycle or `{ id, frequency: "monthly", days?, effectiveFrom? }` for a monthly rule the server resolves - never more than one; the range is derived from them and is not accepted, so `startDate`/`endDate` are read-only. A period resolves to ordinary occurrences in the same transaction and records its provenance (`period { id, name, cycle?, frequency?, days }`); `effectiveFrom` anchors the 90-day window and is never stored, and a day on a single-date period is refused by name. `days` is the weekdays chosen inside the period, `MON`-`SUN` in canonical order; absent or empty generates the whole period, a legacy `day` is accepted on write only as a one-element `days`, and a request sending both is refused by name. `audienceIds` is the ordered applicability set (at least one, duplicates refused) and defaults to the seeded Everyone audience; `audienceId` remains a one-element alias for one round and, when both are sent, `audienceIds` wins and the alias must equal its first element. Composition is intersection: a member is in the event when they match every audience. `tracksMembers` defaults to true and `timezone` to UTC. `eventNo` is minted by the server and refused here by name (`422`); the retired `ministry` and `presbyterOnly` fields are likewise not part of the payload. 201 with Location naming the new detail URL.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CreateEvent') } },
          },
          responses: {
            201: {
              description: 'The created parent in its draft state, with its occurrences.',
              content: {
                'application/json': {
                  schema: ref('EventParent'),
                  examples: {
                    standalone: {
                      summary: 'A created standalone event with three occurrences',
                      value: createdEventParentExample,
                    },
                  },
                },
              },
            },
            422: validation,
          },
        },
      },

      '/v1/events/generate': {
        post: {
          summary: 'Generate missing occurrences for series and period events',
          description:
            'Idempotent: an event already present for a series or period date is skipped and never overwritten, so a past date is never moved. Walks both kinds over the same `from..to` window - an rrule version, or a monthly period rule that keeps its parent’s times. Cancelled and extra exceptions are honoured for a series.',
          parameters: [
            actorHeader,
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            {
              name: 'to',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
          ],
          responses: {
            200: json('Generation counts and the new event ids.', 'EventGeneration'),
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/events/periods': {
        get: {
          summary: 'List the named periods the event form can choose',
          description:
            'The three declared periods - Communion Week, Gospel Week and Home Cells - as `{ id, name, definition, dates }`, served from the code catalogue. `dates` is the resolver’s `kind` projected onto the wire: `week` resolves to seven dates and may take `days`; `date` resolves to one date and refuses them. A period resolves to UTC calendar dates and is stored as ordinary occurrences, so this is a read-only choice list, not a resource.',
          responses: {
            200: {
              description: 'The three periods with their declared definitions.',
              content: {
                'application/json': {
                  schema: ref('EventPeriodList'),
                  examples: {
                    catalogue: {
                      summary: 'The three declared periods',
                      value: eventPeriodListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
          },
        },
      },

      '/v1/events/preview': {
        post: {
          summary: 'Resolve a recurrence or a named period to dates, without persisting',
          description:
            'Resolves `recurrence` or a `period` - exactly one - to the dates the event would be created with. A period takes either create shape: `{ id, cycleMonth }` resolves one cycle once, and `{ id, frequency: "monthly", days?, effectiveFrom? }` walks the create’s 90-day window from `effectiveFrom` (default today, UTC), skipping dates that have passed, with one occurrence per chosen day per cycle in date order (every date the period resolves when `days` is absent or empty). Nothing is written. `occurrences[].expected` is the intersection count for the supplied audience set at that date; `audienceCounts[]` carries each audience’s own count, which is a secondary label and does not sum to `expected`. An empty intersection is a real answer, not an error.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('EventPreviewInput') } },
          },
          responses: {
            200: {
              description: 'The resolved dates with their intersection and per-audience counts.',
              content: {
                'application/json': {
                  schema: ref('EventPreview'),
                  examples: {
                    period: {
                      summary: 'Communion Week 2027-01 resolved, with both counts',
                      value: eventPeriodPreviewExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/attendance': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Attendance report for one event session',
          description:
            'Lists the stored rows as present and reports expected as the register-derived roster at the session date. A presbyter-only session roster counts only active presbyters. A date outside the event sessions is a validation error.',
          parameters: [
            {
              name: 'date',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
          ],
          responses: {
            200: json('Present, expected and the member rows.', 'EventAttendance'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        post: {
          summary: 'Record manual attendance for a session',
          description:
            'A manual row shadows an imported row for the same member and session; a second manual post is a conflict.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('EventAttendanceInput') } },
          },
          responses: {
            201: json('Attendance recorded; Location names the row.', 'EventAttendanceEntry'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/attendance/{attendanceId}': {
        parameters: [idParam('eventId'), idParam('attendanceId')],
        delete: {
          summary: 'Remove an attendance row for a session',
          description:
            'Deleting an imported row writes a suppression so the next import does not resurrect it.',
          parameters: [actorHeader],
          responses: {
            204: noContent('Attendance removed.'),
            401: unauthorized,
            404: notFound,
            409: conflict,
          },
        },
      },

      '/v1/events/{eventId}': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Read an event with its sessions, offerings and statistics',
          description:
            'Omitting `view` serves the legacy detail. `view=parent` (with from/to) serves the single event read: the parent, its recurrence, the window’s occurrences and the window summary, and, for a period-created event, `period` with the catalogue’s `dates` and `definition` - the two facts the list does not carry.',
          parameters: [
            {
              name: 'view',
              in: 'query',
              description: 'Omit for the legacy detail; `parent` serves the parent read.',
              schema: { type: 'string', enum: ['parent'] },
            },
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: {
              description:
                'The legacy detail, or the parent detail with recurrence, its period’s shape and prose, occurrences and window summary.',
              content: {
                'application/json': {
                  schema: { oneOf: [ref('Event'), ref('EventParentDetail')] },
                  examples: {
                    legacy: { summary: 'Legacy event detail (no view)', value: legacyEventExample },
                    parent: {
                      summary:
                        'Parent detail with view=parent, of an event created from a named period',
                      value: periodEventDetailExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        patch: {
          summary: 'Update the parent (partial); a stale If-Match returns 409',
          description:
            'Updates the parent from its partial fields and is the write the UI uses. `audienceIds` replaces the whole audience set when present (`audienceId` is its one-element alias and must match the first element when both are sent). It carries no occurrence set and no `eventNo` - the event number is minted and immutable, so sending one is refused by name (`422`); `recurrence` and `period` are refused by name too (`422`), because the schedule is written by `PUT /v1/events/{eventId}/schedule` and a stripped key would be a lost edit. A stale If-Match is refused, and the retired `ministry` and `presbyterOnly` fields are not part of the payload. **Activating (`status: "active"`) publishes and opens the plan** (FR-98): the save takes an optional `templateId` pick and the typed `acknowledgement`, the opening runs inside this write’s transaction, and the answer carries `openedPlan` - the frozen template, plan revision 1, the instance count and the SMS reach - or `null` when nothing opened (a non-activating edit, a plan already in force, a cancelled plan, or a publish held). Refusals `422 no_matching_template`, `422 template_not_ready`, `422 template_ambiguous`, `422 template_archived`, `422 event_has_no_future_occurrence` and `422 acknowledgement_required` leave the event `draft` and write no plan row; a duplicate slot instant, a `starts` slot under a too-coarse cadence and a slot whose instants have passed do not refuse - the first two publish **held** (active, no plan row, coverage `held` naming the reason), the last is simply not materialised.',
          parameters: [actorHeader, ifMatchHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('UpdateEvent') } },
          },
          responses: {
            200: {
              description: 'The updated parent, and the plan summary an activation opened.',
              content: {
                'application/json': {
                  schema: ref('EventParentPatch'),
                  examples: {
                    activated: {
                      summary: 'A draft parent activated after "Save and activate"',
                      value: activatedEventParentExample,
                    },
                  },
                },
              },
            },
          },
        },
        put: {
          summary:
            'The legacy per-instance update during the transition; it retires when the UI moves',
          description:
            'The legacy per-instance update kept for the deployed UI; the parent write is PATCH and this form retires when the UI moves. A cancelled or archived event is read-only. The event number is immutable; sessions may be replaced as a set.',
          parameters: [actorHeader, ifMatchHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('UpdateEventLegacy') } },
          },
          responses: {
            200: json('Event updated.', 'Event'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/open-ended': {
        get: {
          summary: 'List open-ended non-attended events for the periodic admin audit',
          description:
            'Open-ended (`endDate` null) non-attended `series`/`manual` events only; member-date events are excluded and no automatic expiry runs. Each row carries the name, created date, age, next occurrence, live offering count and pending pledge count. Archive cancels future instances.',
          responses: {
            200: json('The open-ended audit list.', 'OpenEndedEventList'),
            401: unauthorized,
          },
        },
      },

      '/v1/events/audit/open-ended': {
        get: {
          summary: 'Alias of the open-ended non-attended event audit list',
          description:
            'The same open-ended non-attended event audit list as `/v1/events/open-ended`.',
          responses: {
            200: json('The open-ended audit list.', 'OpenEndedEventList'),
            401: unauthorized,
          },
        },
      },

      '/v1/events/{eventId}/archive': {
        parameters: [idParam('eventId')],
        post: {
          summary: 'Archive the event parent',
          description:
            'Archives the parent; its occurrences, attendance and giving history stay readable and it is never hard deleted.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'The archived parent.',
              content: {
                'application/json': {
                  schema: ref('EventParent'),
                  examples: {
                    archived: {
                      summary: 'An event archived after its last service',
                      value: archivedEventParentExample,
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/v1/events/{eventId}/schedule': {
        parameters: [idParam('eventId')],
        put: {
          summary: 'Replace an event’s rule under the edit guard',
          description:
            'The edit form’s save. The body takes exactly one arm - `{ recurrence: { rrule, endsOn? } }` for a recurring event, `{ period: { frequency, days? } }` for a period event, or `{ period: { cycleMonth } }` for a one-cycle period event - and the arm must match the event’s type, which is fixed at create (`422` otherwise). `days` is `MON`-`SUN`, never the rrule’s `MO`-`SU`; absent or empty means the whole period, and a legacy `day` is accepted on write only as a one-element `days` (both sent is `422` naming both). The guard is enforced server-side: the parent read’s `schedule.locked` is computed by the same function this write calls, and a write while it is closed answers `409 recurrence_locked`. `effectiveFrom` is derived from the version in force, never sent. The write replaces the version in force with the same `effectiveFrom` (or the stored period fields) in one transaction, deletes only future `scheduled` rows - a future `cancelled` row survives, and exceptions re-apply on regeneration - then regenerates the event’s current window; it never extends the horizon, and `generated: false` says the window could not be produced. The answer carries the rule and provenance stored after the write, not an echo of the request.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('EventScheduleWrite') } },
          },
          responses: {
            200: {
              description:
                'The rule in force after the write, its period provenance, and the regenerated window.',
              content: {
                'application/json': {
                  schema: ref('EventScheduleWriteResult'),
                  examples: {
                    recurrence: {
                      summary: 'A recurring event’s rule rewritten to a fortnightly Sunday',
                      value: eventScheduleWriteExample,
                    },
                    period: {
                      summary: 'A period event’s rule rewritten to monthly Sundays',
                      value: eventSchedulePeriodWriteExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'The edit guard is closed (`recurrence_locked`): an occurrence has started, or offering, attendance or import history exists.',
            ),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{date}/cancel': {
        parameters: [idParam('eventId'), dateParam('date')],
        post: {
          summary: 'Cancel one occurrence with a reason',
          description:
            'Cancels the occurrence named by its UTC date and stores the reason as its `note`; the occurrence becomes read-only and its history stays readable.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CancelOccurrence') } },
          },
          responses: {
            200: {
              description: 'The cancelled occurrence.',
              content: {
                'application/json': {
                  schema: ref('EventOccurrence'),
                  examples: {
                    cancelled: {
                      summary: 'An occurrence cancelled for a public holiday',
                      value: cancelledOccurrenceExample,
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/v1/events/{eventId}/recurrence/versions': {
        parameters: [idParam('eventId')],
        post: {
          summary: 'Add a recurrence schedule version',
          description:
            'Appends a schedule version; earlier versions stay readable and only future generation changes. `rrule` carries the RRULE body, never COUNT or UNTIL, because the end is `endsOn`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('EventScheduleInput') } },
          },
          responses: {
            201: {
              description: 'The recurrence with the appended schedule version.',
              content: {
                'application/json': {
                  schema: ref('EventRecurrence'),
                  examples: {
                    appended: {
                      summary: 'A second schedule version appended',
                      value: recurrenceVersionsExample,
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/v1/events/{eventId}/recurrence/exceptions': {
        parameters: [idParam('eventId')],
        post: {
          summary: 'Cancel or add one recurrence date',
          description:
            'Appends an exception: `cancelled` generates no occurrence for its date and requires a non-empty `note`, `extra` generates one. The exception history is append-only.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('EventExceptionInput') } },
          },
          responses: {
            201: {
              description: 'The recurrence with the appended exception.',
              content: {
                'application/json': {
                  schema: ref('EventRecurrence'),
                  examples: {
                    extra: {
                      summary: 'An extra occurrence added',
                      value: recurrenceExceptionExample,
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/v1/events/{eventId}/recurrence/exceptions/{date}': {
        parameters: [idParam('eventId'), dateParam('date')],
        delete: {
          summary: 'Remove an exception',
          description:
            'Removes the exception for one UTC date and returns the recomputed recurrence. The schedules are untouched; only the exception list changes.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'The recurrence with the exception removed.',
              content: {
                'application/json': {
                  schema: ref('EventRecurrence'),
                  examples: {
                    removed: {
                      summary: 'An extra date removed, the schedules untouched',
                      value: recurrenceExceptionRemovedExample,
                    },
                  },
                },
              },
            },
          },
        },
      },

      '/v1/offerings': {
        get: {
          summary: 'List offerings',
          description:
            'Active offerings by default; active=false lists archived only and includeArchived=true lists both. Newest first.',
          parameters: [
            {
              name: 'active',
              in: 'query',
              schema: { type: 'string', enum: ['true', 'false'] },
            },
            {
              name: 'includeArchived',
              in: 'query',
              schema: { type: 'string', enum: ['true', 'false'] },
            },
          ],
          responses: {
            200: json('Offerings with their current terms.', 'OfferingList'),
            401: unauthorized,
            422: validation,
          },
        },
        post: {
          summary: 'Create an offering with terms version 1',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OfferingInput') } },
          },
          responses: {
            201: json('Offering created; Location names it.', 'Offering'),
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/offerings/summary': {
        get: {
          summary: 'Church landing totals for a UTC date window',
          description:
            'One compute-on-read aggregate for the offerings landing. Money is integer minor units and member-only in `total*`; `currency` is the largest paid currency in the window and every other currency is excluded from the totals (no FX). `visitors` reports paid visitor contribution rows separately. `countedMinor` sums only the current counted-cash observation of each event + offering + session group whose `sessionDate` is in the window and whose currency is the reporting currency; superseded history is never added. `varianceMinor = countedMinor − (totalPaidMinor + visitors.paidMinor)` is a reconciliation indicator and is never added to the gifts. Pledge measures use the relevance predicate (`expectedOn` in the window, or still pending as at the report date with `expectedOn` before `from`) and read status from `pledge_events.at` with the inclusive `at < report date + 1 day` boundary, where the report date is `min(to, today)`; `totalPledgedMinor = totalOutstandingMinor + honored`. Responses carry Cache-Control: no-store.',
          parameters: [
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: {
              description: 'Landing totals with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('ChurchOfferingSummary') } },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/offerings/{id}': {
        parameters: [idParam('id')],
        get: {
          summary: 'Read an offering and its current terms',
          responses: {
            200: json('The offering.', 'Offering'),
            401: unauthorized,
            404: notFound,
          },
        },
        put: {
          summary: 'Archive or reactivate an offering; terms never change here',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OfferingActiveUpdate') } },
          },
          responses: {
            200: json('The offering with its new active flag.', 'Offering'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/offerings/{id}/terms': {
        parameters: [idParam('id')],
        get: {
          summary: 'List every published terms version, newest first',
          responses: {
            200: {
              description: 'Published terms versions.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['items'],
                    properties: {
                      items: { type: 'array', items: ref('OfferingTerms') },
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Publish the next terms version',
          description:
            'The body is a full replacement plus baseVersion and a required reason (NFR-3 audit). A stale base returns 409 terms_version_conflict; a published version is immutable.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OfferingTermsPublish') } },
          },
          responses: {
            201: json('The new terms version.', 'OfferingTerms'),
            401: unauthorized,
            404: notFound,
            409: problem('The terms body was built from a stale baseVersion.'),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/offerings': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'List the event active offering attachments',
          responses: {
            200: json('Active attachments with current terms.', 'OfferingAttachmentList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Attach an offering to an event',
          description:
            'A cancelled, archived or past event is 409 event_not_active; an inactive offering is 422; an active duplicate is 409 offering_already_attached. An attachment availableUntil must be on or after the event end.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OfferingAttach') } },
          },
          responses: {
            201: json('Attachment created; Location names it.', 'OfferingAttachment'),
            401: unauthorized,
            404: notFound,
            409: problem('The event is not active, or the offering is already attached.'),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/offerings/{offeringId}': {
        parameters: [idParam('eventId'), idParam('offeringId')],
        delete: {
          summary: 'Detach an offering from an event (end, not delete)',
          parameters: [actorHeader],
          responses: {
            204: noContent('Attachment ended; the row is kept.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/events/{eventId}/offerings/{offeringId}/exceptions': {
        parameters: [idParam('eventId'), idParam('offeringId')],
        get: {
          summary: 'List exception rows for an event attachment, newest first',
          responses: {
            200: json('Exception history.', 'OfferingExceptionList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Append a skip on an event session date',
          description:
            'An event accepts only skip, and the date must be one of its sessions; anything else is 422 invalid_exception_date.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OfferingExceptionInput') } },
          },
          responses: {
            201: json('Exception appended.', 'OfferingException'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/series/{id}/offerings': {
        parameters: [idParam('id')],
        get: {
          summary: 'List the series active offering attachments',
          responses: {
            200: json('Active attachments with current terms.', 'OfferingAttachmentList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Attach an offering to a series for every occurrence',
          description:
            'A series attachment omits availableUntil. An archived series is 409 event_not_active; an active duplicate is 409 offering_already_attached; an inactive offering is 422.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SeriesOfferingAttach') } },
          },
          responses: {
            201: json('Attachment created; Location names it.', 'OfferingAttachment'),
            401: unauthorized,
            404: notFound,
            409: problem('The series is archived, or the offering is already attached.'),
            422: validation,
          },
        },
      },

      '/v1/series/{id}/offerings/{offeringId}': {
        parameters: [idParam('id'), idParam('offeringId')],
        delete: {
          summary: 'Detach an offering from a series (end, not delete)',
          parameters: [actorHeader],
          responses: {
            204: noContent('Attachment ended; the row is kept.'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/series/{id}/offerings/{offeringId}/exceptions': {
        parameters: [idParam('id'), idParam('offeringId')],
        get: {
          summary: 'List exception rows for a series attachment, newest first',
          responses: {
            200: json('Exception history.', 'OfferingExceptionList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Append a skip or opt-in on a series date',
          description:
            'skip requires a date the series meets; opt_in requires an extra date the series records. Anything else is 422 invalid_exception_date.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OfferingExceptionInput') } },
          },
          responses: {
            201: json('Exception appended.', 'OfferingException'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/contributions': {
        get: {
          summary: 'List contributions, newest first',
          description:
            'Visitor rows expose visitorName only; the phone and its hash are never returned. Responses carry Cache-Control: no-store.',
          parameters: [
            { name: 'memberNo', in: 'query', schema: { type: 'string' } },
            { name: 'offeringId', in: 'query', schema: { type: 'string', format: 'uuid' } },
            { name: 'eventId', in: 'query', schema: { type: 'string', format: 'uuid' } },
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
            { name: 'cursor', in: 'query', schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            200: {
              description: 'A page of contributions with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('ContributionList') } },
            },
            401: unauthorized,
            422: validation,
          },
        },
        post: {
          summary: 'Record a member or visitor contribution',
          description:
            'Idempotent by idempotencyKey: an identical canonical payload returns 200 with the same record and reference; a different payload is 409 idempotency_conflict. The server generates the receipt reference. A visitor phone is hashed and never returned. Responses carry Cache-Control: no-store.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('ContributionCreate') } },
          },
          responses: {
            201: {
              description: 'Contribution created with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('Contribution') } },
            },
            200: {
              description:
                'Identical repeat of the idempotency key; the stored record and reference, with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('Contribution') } },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The idempotency key was already used for a different contribution.'),
            422: validation,
          },
        },
      },

      '/v1/contributions/groups': {
        post: {
          summary: 'Commit one payment group for a split gift',
          description:
            'One group owns the idempotency key and the total; each child contribution uses `<key>:<n>` and starts initiated. The group and its one intent are written in one transaction. An identical repeat returns 200 with the stored group; a different payload is 409 idempotency_conflict. A pledgeId group has exactly one item matching the pending pledge. Responses carry Cache-Control: no-store.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('PaymentGroupCreate') } },
          },
          responses: {
            201: {
              description:
                'Payment group, child contributions and intent created; Location names the group.',
              content: { 'application/json': { schema: ref('PaymentGroupResult') } },
            },
            200: {
              description: 'Identical repeat of the idempotency key; the stored rows.',
              content: { 'application/json': { schema: ref('PaymentGroupResult') } },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The idempotency key was already used for a different payment group.'),
            422: validation,
            502: problem('The gateway rejected the payment; the whole commit rolled back.'),
          },
        },
      },

      '/v1/contributions/summary': {
        get: {
          summary: 'Member and visitor totals by currency',
          description:
            'Both bounds are required. Counts only paid contributions grouped by currency, with no names or contact values. Responses carry Cache-Control: no-store.',
          parameters: [
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: {
              description: 'Totals with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('ContributionSummary') } },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/pledges': {
        get: {
          summary: 'List pledges, newest first',
          description:
            '`overdue` is derived from expectedOn (pending and before today, UTC) and is never stored. from/to filter expectedOn inclusively. Rows resolve the member, officer and offering display names server-side and carry `nextReminder` (the next pending reminder, or null). Responses carry Cache-Control: no-store.',
          parameters: [
            {
              name: 'status',
              in: 'query',
              schema: {
                type: 'string',
                enum: ['pending', 'honored', 'dishonored', 'overdue'],
              },
            },
            { name: 'memberNo', in: 'query', schema: { type: 'string' } },
            { name: 'officerMemberNo', in: 'query', schema: { type: 'string' } },
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 200 } },
            { name: 'cursor', in: 'query', schema: { type: 'string', format: 'uuid' } },
          ],
          responses: {
            200: {
              description: 'A page of pledges with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('PledgeList') } },
            },
            401: unauthorized,
            422: validation,
          },
        },
        post: {
          summary: 'Create a pledge with exactly one follow-up officer',
          description:
            'The officer is the member’s active shepherd, or the active presbyter supplied as followUpOfficerMemberNo; otherwise 422 officer_required. officerReason is an optional 1-500 character note for whoever follows up and is stored in reason, accepted with or without a supplied officer. Idempotent by idempotencyKey: an identical canonical payload returns 200 with the stored pledge; a different payload is 409 idempotency_conflict. Three sms reminders are created in the same transaction; one dated before today (UTC) is cancelled. Responses carry Cache-Control: no-store.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('PledgeCreate') } },
          },
          responses: {
            201: {
              description: 'Pledge created with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('Pledge') } },
            },
            200: {
              description:
                'Identical repeat of the idempotency key; the stored pledge, with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('Pledge') } },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/pledges/{id}': {
        get: {
          summary: 'Read one pledge',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'The pledge with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('Pledge') } },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/pledges/{id}/settle': {
        post: {
          summary: 'Settle a pledge with an existing paid contribution',
          description:
            'The contribution must be paid and match the pledge member, offering, currency and amount. An identical repeat returns 200 with the stored settlement and appends no second event; a different contribution on a settled pledge is 409 pledge_already_terminal.',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            actorHeader,
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('PledgeSettle') } },
          },
          responses: {
            200: json('The honored pledge with Cache-Control: no-store.', 'Pledge'),
            401: unauthorized,
            404: notFound,
            409: problem('The pledge is already settled with a different contribution.'),
            422: validation,
          },
        },
      },

      '/v1/pledges/{id}/honor': {
        post: {
          summary: 'Append an honor event',
          description:
            'A pending pledge may be honored after the offering expired. A terminal pledge rejects the transition with 409 pledge_already_terminal.',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            actorHeader,
          ],
          requestBody: {
            required: false,
            content: { 'application/json': { schema: ref('PledgeHonor') } },
          },
          responses: {
            200: json('The honored pledge.', 'Pledge'),
            401: unauthorized,
            404: notFound,
            409: problem('The pledge is already honored or dishonored.'),
          },
        },
      },

      '/v1/pledges/{id}/dishonor': {
        post: {
          summary: 'Append a dishonor event with a reason',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            actorHeader,
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('PledgeDishonor') } },
          },
          responses: {
            200: json('The dishonored pledge.', 'Pledge'),
            401: unauthorized,
            404: notFound,
            409: problem('The pledge is already honored or dishonored.'),
            422: validation,
          },
        },
      },

      '/v1/pledges/{id}/reassign': {
        post: {
          summary: 'Assign or reassign the follow-up officer with a reason',
          description:
            'The new officer must be an active presbyter. The event records both the from and to officer, so both stay in history.',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            actorHeader,
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('PledgeReassign') } },
          },
          responses: {
            200: json('The reassigned pledge.', 'Pledge'),
            401: unauthorized,
            404: notFound,
            409: problem('The pledge is already honored or dishonored.'),
            422: validation,
          },
        },
      },

      '/v1/pledges/{id}/reminders': {
        get: {
          summary: 'List reminder records, newest first',
          parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'Reminder records with Cache-Control: no-store.',
              content: { 'application/json': { schema: ref('ReminderList') } },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Schedule a reminder record',
          description:
            'Only a pending or overdue pledge accepts reminders. Channels are email, sms or whatsapp (ussd is an inbox body, never a reminder delivery channel). A date before today (UTC) is 422 invalid_reminder_date; a duplicate live (pledge, date, channel) is 409.',
          parameters: [
            { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
            actorHeader,
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('ReminderCreate') } },
          },
          responses: {
            201: json('Reminder recorded.', 'Reminder'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/pledges/{id}/reminders/{reminderId}/retry': {
        parameters: [idParam('id'), idParam('reminderId')],
        post: {
          summary: 'Retry a failed pledge reminder once (officer verb)',
          description:
            "Accepts only a `failed` reminder (`409 reminder_not_failed` otherwise). Resets it to `pending`, records `retried` in `reminder_events` with the actor and `source = admin`, reserves its plan unit (an adjustment row when the first reservation was finalised) and re-enqueues one send attempt keyed to the same reminder unit. The tick never auto-resends a failed reminder. When the channel's monthly allowance is exhausted, nothing is enqueued: the row becomes `cancelled` with `reason: plan_allowance`, the `plan_allowance` skip is recorded in the ledger, and the free inbox row is written; the 200 response carries that cancelled row. Responses carry Cache-Control: no-store.",
          parameters: [actorHeader],
          responses: {
            200: json(
              'The reminder after the verb: pending when admitted, or cancelled with reason plan_allowance when the allowance is exhausted.',
              'Reminder',
            ),
            401: unauthorized,
            404: notFound,
            409: problem('The reminder is not failed (reminder_not_failed).'),
          },
        },
      },

      '/v1/pledges/{id}/reminders/{reminderId}/move': {
        parameters: [idParam('id'), idParam('reminderId')],
        post: {
          summary: 'Move or change the channel of a pledge reminder (officer verb)',
          description:
            'Supersede-style edit: cancels the pending/failed row and inserts a new pending row, records `moved` on the new row with the superseded row id in `reason`, and requires the mutes’ authorisation pair (`authorisedVia` + `reference`). The five-live-per-pledge cap and one-per-(date, channel) rule apply.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('MoveReminder') } },
          },
          responses: {
            200: json('The superseding pending reminder.', 'Reminder'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/pledges/{id}/reminders/{reminderId}/cancel': {
        parameters: [idParam('id'), idParam('reminderId')],
        post: {
          summary: 'Cancel a pledge reminder (officer verb)',
          description:
            'Cancels a pending/failed row with the authorisation pair; sent and cancelled rows are immutable (`409 reminder_immutable`).',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CancelReminder') } },
          },
          responses: {
            200: json('The cancelled reminder.', 'Reminder'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/payments/callback': {
        post: {
          summary: 'Gateway callback (signature-verified, not bearer-protected)',
          description:
            'The X-Payment-Signature header is a hex HMAC-SHA-256 of the exact raw JSON body using the shared gateway secret. An invalid or missing signature is 401; a malformed body is 422; an unknown reference is 404. An amount or currency that differs from the group writes nothing and is 422. A paid callback marks the intent, group and child contributions paid in one transaction; a repeated callback answers 200 with duplicate true. A terminal intent never moves to another status.',
          security: [],
          parameters: [
            {
              name: 'X-Payment-Signature',
              in: 'header',
              required: true,
              schema: { type: 'string' },
            },
          ],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('PaymentCallback') } },
          },
          responses: {
            200: json('The reconciled callback result.', 'PaymentCallbackResult'),
            401: problem('The signature is missing or invalid.'),
            404: notFound,
            409: problem('The intent is terminal with a different status.'),
            422: validation,
          },
        },
      },

      '/v1/imports/members': {
        post: {
          summary: 'Import the member register (all-or-nothing)',
          description:
            'Upserts by memberNo, case-insensitively. A duplicate memberNo in the file, an archived member or a purged member fails the whole batch.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('MemberImport') } },
          },
          responses: {
            201: json('Import applied.', 'ImportBatch'),
            401: unauthorized,
            422: problem('The import was rejected; nothing was applied.'),
          },
        },
      },

      '/v1/imports/attendance': {
        post: {
          summary: 'Import an attendance registry (all-or-nothing)',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('AttendanceImport') } },
          },
          responses: {
            201: json('Import applied.', 'ImportBatch'),
            401: unauthorized,
            // Problem does not declare the batchId extension, so the description
            // carries it, mirroring how the reassignment 409 documents currentAssignment.
            422: problem('The import was rejected; nothing was applied.'),
          },
        },
      },

      '/v1/imports/formats': {
        get: {
          summary: 'Column contract for every import kind',
          description:
            'The same registry drives the downloadable Excel templates, so the JSON contract and the workbook always describe the same columns.',
          responses: {
            200: {
              description: 'The import formats.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['formats'],
                    properties: {
                      formats: {
                        type: 'array',
                        items: {
                          type: 'object',
                          required: ['kind', 'filename', 'columns'],
                          properties: {
                            kind: { type: 'string', enum: ['members', 'attendance'] },
                            filename: { type: 'string' },
                            columns: {
                              type: 'array',
                              items: {
                                type: 'object',
                                required: ['name', 'required', 'type', 'example'],
                                properties: {
                                  name: { type: 'string' },
                                  required: { type: 'boolean' },
                                  type: {
                                    type: 'string',
                                    enum: ['text', 'enum', 'date', 'boolean'],
                                  },
                                  example: { type: ['string', 'boolean'] },
                                  notes: { type: 'string' },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
            401: unauthorized,
          },
        },
      },

      '/v1/imports/templates/{kind}': {
        parameters: [idParam('kind')],
        get: {
          summary: 'Download an Excel import template',
          description:
            'An .xlsx workbook with a bold header row, one example row, sensible column widths, a frozen header and a Notes sheet. Unknown kinds return 404.',
          responses: {
            200: {
              description: 'The workbook.',
              content: {
                'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet': {
                  schema: { type: 'string', format: 'binary' },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/imports/{batchId}': {
        parameters: [idParam('batchId')],
        get: {
          summary: 'Read an import batch',
          responses: {
            200: json('The batch record.', 'ImportBatch'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/shepherding/assignments': {
        post: {
          summary: 'Assign a member to a presbyter',
          description:
            'When the member already has an active shepherd, the request must carry replaceAssignmentId and a reason. Otherwise the API returns 409 with a currentAssignment extension so the client can ask for consent.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('AssignmentInput') } },
          },
          responses: {
            201: json('Assignment created.', 'Assignment'),
            401: unauthorized,
            404: notFound,
            409: problem('The member already has a shepherd, or the replacement id is stale.'),
            422: validation,
          },
        },
      },

      '/v1/shepherding/assignments/{assignmentId}': {
        parameters: [idParam('assignmentId')],
        delete: {
          summary: 'End an assignment (history is kept)',
          parameters: [actorHeader],
          responses: {
            204: noContent('Assignment ended.'),
            401: unauthorized,
            404: notFound,
            409: conflict,
          },
        },
      },

      '/v1/shepherding/assignments/{assignmentId}/calls': {
        parameters: [idParam('assignmentId')],
        post: {
          summary: 'Log one call attempt',
          description:
            'Calls are append-only: there is no update and no delete. A correction is another call. stillInChurch is required when outcome is reached.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CallInput') } },
          },
          responses: {
            201: json('Call recorded.', 'Call'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
        get: {
          summary: 'List every call for an assignment',
          responses: {
            200: json('Calls, newest first.', 'CallList'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/shepherding/officers': {
        get: {
          summary: 'List presbyters with list size and call totals',
          parameters: [
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: json('Officers and their totals.', 'OfficerList'),
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/shepherding/officers/{memberNo}/members': {
        parameters: [memberNoParam],
        get: {
          summary: "An officer's shepherding roster",
          parameters: [
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: json(
              'Roster with a contact count (owned and linked, never values), counts and latest reports.',
              'Roster',
            ),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/shepherding/report': {
        get: {
          summary: 'Church-wide shepherding coverage and call totals',
          parameters: [
            { name: 'from', in: 'query', schema: { type: 'string', format: 'date' } },
            { name: 'to', in: 'query', schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: json('Totals plus one row per officer.', 'ShepherdingReport'),
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/shepherding': {
        parameters: [memberNoParam],
        get: {
          summary: "A member's shepherd, assignment history and calls",
          responses: {
            200: json('Current shepherd, history, counts and recent calls.', 'MemberShepherding'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/events/{eventId}/codes': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'List the session codes without the plain value',
          parameters: [
            {
              name: 'sessionDate',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            {
              name: 'status',
              in: 'query',
              schema: { type: 'string', enum: ['active', 'used', 'expired', 'voided'] },
            },
          ],
          responses: {
            200: json('Codes for the session, newest first.', 'CodeList'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        post: {
          summary: 'Issue a six-digit single-use code for one session',
          description:
            'The plain code appears only in the 201 response; only its HMAC-SHA-256 hash under USSD_CODE_PEPPER is stored. The code expires after 15 minutes.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CodeIssue') } },
          },
          responses: {
            201: json('The issued code, shown once.', 'CodeIssued'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/codes/{id}/void': {
        parameters: [idParam('id')],
        post: {
          summary: 'Void an unused, unexpired code',
          description: 'A second void, or a used or expired code, is 409.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: { 'application/json': { schema: ref('CodeVoid') } },
          },
          responses: {
            200: json('The voided code.', 'CodeItem'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/registration-requests': {
        get: {
          summary: 'List anonymous registration requests',
          description:
            'Requests carry only the one-way phone hash, never the raw phone. Responses carry Cache-Control: no-store.',
          parameters: [
            {
              name: 'status',
              in: 'query',
              schema: { type: 'string', enum: ['pending', 'approved', 'rejected'] },
            },
            { name: 'eventId', in: 'query', schema: { type: 'string', format: 'uuid' } },
            { name: 'sessionDate', in: 'query', schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: json('Requests, newest first.', 'RegistrationRequestList'),
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/registration-requests/{id}': {
        parameters: [idParam('id')],
        get: {
          summary: 'Read one registration request',
          responses: {
            200: json('The request and its decision.', 'RegistrationRequest'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/registration-requests/{id}/approve': {
        parameters: [idParam('id')],
        post: {
          summary: 'Approve a request and create the member',
          description:
            'The request names seed the ordinary member create path; gender is undisclosed and joinedOn is today in UTC. The pending request retains the caller’s number encrypted; phoneOwnership decides it: own writes it as the member’s owned phone contact (no guardian is required, and a guardianMemberNo sent with own is 422 validation_error naming the field), borrowed links the number to guardianMemberNo, which is then required and validated like any other (18+, reachable, chain rules). The member, its contact and the guardian link are one transaction, so a refusal is 422 guardian_not_eligible or 422 validation_error naming the missing guardian and the request stays pending; a number already owned by another member is 409 contact_in_use naming the owner, whether the pre-check or the unique index catches it. A decided request, including a second approval, is 409 registration_not_pending. The encrypted value is erased on every decision (MR-50, MR-53).',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('RegistrationApprove') } },
          },
          responses: {
            200: json('The approved request linked to the member.', 'RegistrationRequest'),
            401: unauthorized,
            404: notFound,
            409: problem(
              'contact_in_use when the number belongs to another member, or registration_not_pending when the request was already decided.',
            ),
            422: validation,
          },
        },
      },

      '/v1/registration-requests/{id}/reject': {
        parameters: [idParam('id')],
        post: {
          summary: 'Reject a request without creating a member',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('RegistrationReject') } },
          },
          responses: {
            200: json('The rejected request with its reason.', 'RegistrationRequest'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/ussd-menu': {
        get: {
          summary: 'Read the church-wide USSD menu blocks and their audit',
          description:
            'Returns the seven top-level USSD domains in member-menu order with their child screens, the derived Open/Partial/Blocked state and child counts, and the latest 50 append-only audit rows newest first. Blocks are manual policy, independent of plan caps, and the officer-facing reason is never shown to members. Cache-Control: no-store.',
          responses: {
            200: {
              description: 'The domains, screens and latest audit rows.',
              content: {
                'application/json': {
                  schema: ref('UssdMenuLanding'),
                  examples: { current: { value: ussdMenuLandingExample } },
                },
              },
            },
            401: unauthorized,
          },
        },
      },

      '/v1/ussd-menu/block': {
        post: {
          summary: 'Block one or more USSD child screens with one shared reason',
          description:
            'Blocks every named child screen church-wide with one trimmed required reason (1-500 characters; `422 reason_required` / `422 reason_too_long`). The batch is atomic: every key must be known and currently open in one transaction, and any unknown or already-blocked key refuses the whole batch with `409 stale_selection` and zero audit rows. Each blocked screen writes one append-only audit row sharing the reason, actor (X-Actor-Id), timestamp and batch id.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: ref('UssdMenuBlockInput'),
                examples: {
                  bulk: {
                    value: {
                      screenKeys: ['offerings.give', 'offerings.pledge'],
                      reason: 'Carrier budget: trim menus',
                    },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'The blocked screen keys and the shared batch id.',
              content: {
                'application/json': {
                  schema: ref('UssdMenuBlockResult'),
                  examples: { blocked: { value: ussdMenuBlockResultExample } },
                },
              },
            },
            401: unauthorized,
            409: problem('One or more selected screens are already blocked or unknown.'),
            422: validation,
          },
        },
      },

      '/v1/ussd-menu/unblock': {
        post: {
          summary: 'Unblock one USSD child screen',
          description:
            'Unblocks one child screen with no reason; the append-only audit row records `blocked=false` and a null reason, with the actor (X-Actor-Id), timestamp and a batch id. An unknown screen key is `422 validation_error`; a screen that is not currently blocked is `409 stale_selection`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: ref('UssdMenuUnblockInput'),
                examples: { one: { value: { screenKey: 'offerings.give' } } },
              },
            },
          },
          responses: {
            200: {
              description: 'The unblocked screen key and its batch id.',
              content: {
                'application/json': {
                  schema: ref('UssdMenuUnblockResult'),
                  examples: { unblocked: { value: ussdMenuUnblockResultExample } },
                },
              },
            },
            401: unauthorized,
            409: problem('The screen is not currently blocked.'),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/headcounts': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'List one session’s headcount lanes and observations',
          description:
            'Returns the current observation per lane as a map keyed by mode (each nullable) and the full history, newest first by asOf then recordedAt. The four live lanes are always present; the retired mixed lane appears only when the session has legacy rows. An optional mode filter limits the observations to one lane and returns that lane alone in current. A superseded observation stays valid for its own asOf. Operator-only and no-store; no member DTO returns a headcount.',
          parameters: [
            {
              name: 'sessionDate',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            {
              name: 'mode',
              in: 'query',
              required: false,
              schema: { type: 'string', enum: [...HEADCOUNT_READ_MODES] },
            },
          ],
          responses: {
            200: json(
              'The per-lane current observations (each null when not recorded) and the observations.',
              'HeadcountList',
            ),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        post: {
          summary: 'Record a headcount observation or correct the current one',
          description:
            'Records one mode’s observation. Without supersedesId it supersedes that lane’s current observation and takes asOf (default now) inside the session day in the event timezone. With supersedesId it corrects the current observation of that row’s lane, keeps its asOf, and leaves the corrected row in history; it may move into another lane only when that lane has no current observation, otherwise it is 422 naming that lane. lines are a subset of the mode’s declared buckets with no duplicates, each 0-10000, the total is their sum and at most 30000; an all-zero set writes no lines. The retired mixed mode is refused. A second supersede of the same row is 422.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('HeadcountInput') } },
          },
          responses: {
            201: json('The recorded observation; Location names it.', 'Headcount'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/headcounts/{headcountId}': {
        parameters: [idParam('eventId'), idParam('headcountId')],
        get: {
          summary: 'Read one headcount observation',
          description:
            'Returns the observation named by the Location of a create or correction, including its supersession links. An unknown id, or one belonging to another event, is 404. Operator-only and no-store.',
          responses: {
            200: json('The observation with its supersession links.', 'Headcount'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/offering-counts': {
        parameters: [idParam('eventId')],
        get: {
          summary: "List one session's offering cash count observations",
          description:
            'Returns the current non-superseded observation and the full history of one event + offering + session group, newest first by asOf then recordedAt. Both query parameters are required. The list is the only read target; there is no item GET. Superseded rows stay readable and valid for their own asOf. Operator-only and no-store.',
          parameters: [
            {
              name: 'sessionDate',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            {
              name: 'offeringId',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'uuid' },
            },
          ],
          responses: {
            200: json(
              'The current observation, or null, and the observations.',
              'OfferingCountList',
            ),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        post: {
          summary: 'Record an offering cash count or correct the current one',
          description:
            "Without supersedesId this appends an observation with asOf defaulting to now, inside the session day in the event timezone. With supersedesId it corrects the group's current non-superseded observation, keeps that observation's asOf, and replaces its lines; the corrected row stays in history. Lines are denominationMinor x pieces, each denomination once, and a zero total is 422. The count snapshots the offering's current terms version and its currency; a different currency is 422. An offering not attached to the event is `offering_not_on_event`, a session the event does not hold is `session_not_in_event`, a cancelled event or session is `event_not_active`, and an unknown, already-superseded, other-group or non-current supersedesId is 422. The response is the created observation; Location names the list read target.",
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OfferingCountInput') } },
          },
          responses: {
            201: json(
              'The recorded observation; Location names the list read target.',
              'OfferingCount',
            ),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/delegations': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'List the active clocking delegation for a session',
          parameters: [
            {
              name: 'sessionDate',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
          ],
          responses: {
            200: json('Active delegations.', 'DelegationList'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        post: {
          summary: 'Delegate clocking duty for one session',
          description:
            'The grantor must be an active senior presbyter and the delegate an active presbyter; one active delegation exists per session.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('DelegationInput') } },
          },
          responses: {
            201: json('The delegation.', 'Delegation'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/attendance/summary': {
        parameters: [memberNoParam],
        get: {
          summary: 'Windowed attendance over held sessions that apply to the member',
          description:
            'Counts held, member-trackable, general and member-ministry sessions in the window with the join-date and ministry-assignment floors. `events` lists attended rows only, newest first; absences are never fabricated. Responses carry Cache-Control: no-store.',
          parameters: [
            {
              name: 'from',
              in: 'query',
              required: true,
              schema: { type: 'string', format: 'date' },
            },
            { name: 'to', in: 'query', required: true, schema: { type: 'string', format: 'date' } },
          ],
          responses: {
            200: json(
              'Attended count, expected count and attended event rows.',
              'MemberAttendanceWindow',
            ),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/profile': {
        parameters: [memberNoParam],
        get: {
          summary: 'Identity, ministries, shepherd and attendance regularity',
          description:
            'Regularity uses the last five held scoped sessions ending today, the join-date and ministry-assignment floors, and fewer than three sessions is not_enough_data. Responses carry Cache-Control: no-store.',
          responses: {
            200: json('The profile aggregate.', 'MemberProfile'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/notifications': {
        parameters: [memberNoParam],
        get: {
          summary: 'A member’s inbox, pending first',
          description:
            'That member’s messages, **pending first and then read**, newest first within each group, cursor-paged by `?cursor=&limit=` (limit 1-100, default 50). `pendingCount` is the member’s **whole inbox** pending total on every page, never the pending rows in this window. Each carries the **rendered body** it received — an event notification is a broadcast and not private, so an officer may read it (owner, 2026-11-27) — its event and slot kind, and its read state, `readAt` being null while unread. This read **never sets `read_at`**: only the member’s own read marks a message read, so opening the drawer writes nothing. A member that does not exist is a 404. The response carries `Cache-Control: no-store`.',
          parameters: [
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            {
              name: 'limit',
              in: 'query',
              schema: { type: 'integer', minimum: 1, maximum: 100, default: 50 },
            },
          ],
          responses: {
            200: {
              description: 'A page of messages, pending first.',
              content: {
                'application/json': {
                  schema: ref('NotificationInboxList'),
                  examples: {
                    inbox: {
                      summary: 'A pending event message, a read one, and a system notice',
                      value: notificationInboxListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/notifications/read-all': {
        parameters: [memberNoParam],
        post: {
          summary: 'Mark every pending message read',
          description:
            'Marks **every pending message** in that member’s inbox read at one instant and answers the number of rows it marked. A second call marks nothing and answers `{ marked: 0 }`; a known member with nothing pending answers the same. It is member-scoped and writes **no audit row** — the member’s own read is not a preference write, so `read_at` is its only record. An unknown member is a 404. The response carries `Cache-Control: no-store`.',
          responses: {
            200: {
              description: 'The number of messages this call marked read.',
              content: {
                'application/json': {
                  schema: ref('NotificationReadAllResult'),
                  examples: {
                    marked: {
                      summary: 'Three pending messages marked read',
                      value: notificationReadAllResultExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/notifications/{id}/read': {
        parameters: [memberNoParam, idParam('id')],
        post: {
          summary: 'Mark one message read, once',
          description:
            'Sets `read_at` on one message of that member’s inbox and answers the message with its read instant. It is **idempotent**: the first `read_at` is kept, so a second call answers the same instant and changes nothing. It is member-scoped and writes **no audit row** — the member’s own read is not a preference write. An unknown message, or a message belonging to another member, and an unknown member are each a 404. The response carries `Cache-Control: no-store`.',
          responses: {
            200: {
              description: 'The message, now carrying its read instant.',
              content: {
                'application/json': {
                  schema: ref('NotificationInboxMessage'),
                  examples: {
                    read: {
                      summary: 'A pending event message marked read',
                      value: notificationInboxReadMessageExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/notification-deliveries': {
        parameters: [memberNoParam],
        get: {
          summary: 'That member’s deliveries, event named for grouping',
          description:
            'That member’s deliveries, newest first, cursor-paged by the same microsecond-exact cursor as the cross-event grid, each with its **masked** destination so no contact value is exposed. Every row names its event through `eventId` and `eventName`, so the drawer groups them per event by a stable id rather than a display name, and a group’s **Retry the retryable failures** sends the explicit ids it saw. A row carries the instance `kind` and, when it was sent, its message’s `readAt` (null until the member reads it). `status` accepts the five stored statuses or the derived `queued` (`pending` or `sending`) and `retryable` (`failed` with `transport_unavailable`) options, scoped to this member; without it the read keeps the member’s full history. Unlike the grid, this read includes rows whose occurrence was cancelled, and applies no range. A member that does not exist is a 404. The response carries `Cache-Control: no-store`.',
          parameters: [
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
            {
              name: 'status',
              in: 'query',
              description:
                'A stored status, or the derived `queued` (`pending` or `sending`) or `retryable` (`failed` with `transport_unavailable`).',
              schema: {
                type: 'string',
                enum: ['pending', 'sending', 'sent', 'failed', 'skipped', 'queued', 'retryable'],
              },
            },
          ],
          responses: {
            200: {
              description: 'A page of that member’s deliveries with the event named.',
              content: {
                'application/json': {
                  schema: ref('NotificationDeliveryList'),
                  examples: {
                    page: {
                      summary: 'One failed SMS for the member’s event',
                      value: notificationDeliveryListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/notification-settings': {
        parameters: [memberNoParam],
        get: {
          summary: 'A member’s cadence and live mutes and blocks',
          description:
            'The member’s cadence (`all`, `essential` or `minimal`; `all` when they never set one) and their **live** mutes and channel blocks, in the same row shape the page’s live list uses so a lift names the row’s id and the panel can read the create’s `authorisedVia`. The drawer shows this beside the inbox; the read writes nothing. A member with no settings row still answers, with the default cadence and empty lists; a member that does not exist is a 404. The response carries `Cache-Control: no-store`.',
          responses: {
            200: {
              description: 'The cadence and that member’s live preference rows.',
              content: {
                'application/json': {
                  schema: ref('MemberNotificationSettings'),
                  examples: {
                    member: {
                      summary: 'An essential cadence and one live mute',
                      value: memberNotificationSettingsExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        put: {
          summary: 'Set a member’s cadence',
          description:
            'Writes `cadence` (`all`, `essential` or `minimal`) for the member and answers the full settings payload, so the caller never re-reads. A first write creates the row; every write appends a `cadence` audit row in `notification_preference_events` with the prior value (`all` when there was no row) and the actor from `X-Actor-Id`, even when the new value equals the old. A value outside the set is `422 invalid_cadence`. An unknown member is a 404. The response carries `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: ref('MemberNotificationCadenceWrite'),
                examples: {
                  essential: {
                    summary: 'The member keeps the essentials only',
                    value: notificationCadenceWriteExample,
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'The cadence and that member’s live preference rows.',
              content: {
                'application/json': {
                  schema: ref('MemberNotificationSettings'),
                  examples: {
                    member: {
                      summary: 'The cadence just set, beside one live mute',
                      value: memberNotificationSettingsExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            422: problem('The cadence is outside all, essential, minimal (invalid_cadence).'),
          },
        },
      },

      '/v1/members/{memberNo}/reminders': {
        parameters: [memberNoParam],
        get: {
          summary: 'The member’s upcoming reminder calendar',
          description:
            'Upcoming pending pledge reminders across the member’s pledges plus their member-added event reminders, sorted by date. Event-plan reminders are not listed here (they arrive as inbox messages, and member-date notices stay out of the USSD list in round 2).',
          responses: {
            200: {
              description: 'The combined reminder calendar.',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/members/{memberNo}/event-reminders': {
        parameters: [memberNoParam],
        get: {
          summary: 'List a member’s own member-added event reminders',
          description:
            'Private to the member’s record; church template text only, five live per member per event, one per (member, event, date, channel). Member-date events are excluded.',
          responses: {
            200: json('The member-added reminders.', 'MemberEventReminderList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Add a member-added event reminder (officer verb)',
          description:
            'Adds a personal reminder on a scheduled event the member belongs to; church template text only, capped at five live per member per event. The authorisation pair is optional on add.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('AddMemberEventReminder') } },
          },
          responses: {
            201: json('The created member-added reminder.', 'MemberEventReminder'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/event-reminders/{id}/move': {
        parameters: [memberNoParam, idParam('id')],
        post: {
          summary: 'Move or change the channel of a member-added event reminder (officer verb)',
          description:
            'Supersede-style edit with the mutes’ authorisation pair; the old row is cancelled and a new pending row is recorded as `moved`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('EditMemberEventReminder') } },
          },
          responses: {
            200: json('The superseding reminder.', 'MemberEventReminder'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/event-reminders/{id}/cancel': {
        parameters: [memberNoParam, idParam('id')],
        post: {
          summary: 'Cancel a member-added event reminder (officer verb)',
          description:
            'Cancels a pending/failed member-added reminder with the authorisation pair.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('CancelMemberEventReminder') } },
          },
          responses: {
            200: {
              description: 'The cancelled reminder.',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/event-reminders/{id}/retry': {
        parameters: [memberNoParam, idParam('id')],
        post: {
          summary: 'Retry a failed member-added event reminder once (officer verb)',
          description:
            'Resets a failed member-added reminder to pending and re-enqueues one attempt.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'The retried reminder.',
              content: { 'application/json': { schema: { type: 'object' } } },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
          },
        },
      },

      '/v1/members/{memberNo}/notification-mutes': {
        parameters: [memberNoParam],
        post: {
          summary: 'Mute an event or a period for 30, 90 or 365 days',
          description:
            'Mutes one event or one named period for `durationDays` and answers the created row, whose `scope` is the name snapshotted at creation and whose `expiresAt` is the end date. An existing live mute on the same scope is **revoked first**, so a repeat create answers 201 with a new row rather than a 409 - a narrowed mute and a whole-event mute replace each other the same way. A period mute covers every event in that period, now and later. An **event** mute may carry `kinds`: a non-empty subset of `announce`, `reminder`, `starts`, `last`, `occurrence_opened`, `activity_start` and `media_posted` that narrows the mute to those kinds; all seven is the whole event and is stored as no narrowing, an empty list is `422 invalid_kinds`, and kinds without an event scope (a period mute) are `422 invalid_mute_narrowing`. A narrowed mute never suppresses a `change` notice. The write is audited in `notification_preference_events` with the actor from `X-Actor-Id`; an officer’s create also carries the member’s authorisation pair, `authorisedVia` (`in_person` or `phone`) and a non-empty `reference`, which travel together - one without the other is the generic `422 validation_error` - and a member’s own USSD create sends neither. An unknown scope is `422 event_not_found` or `422 period_not_found`; an out-of-set `scopeType` or `durationDays` is `422 invalid_scope_type` or `422 invalid_duration`; an unknown member is a 404. The response carries `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: ref('NotificationMuteCreate'),
                examples: {
                  event: {
                    summary: 'Mute one event for 90 days',
                    value: notificationMuteCreateExample,
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'The created mute row.',
              content: {
                'application/json': {
                  schema: ref('NotificationPreferenceRow'),
                  examples: {
                    mute: {
                      summary: 'An event mute ending in 90 days',
                      value: notificationMuteRowExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            422: problem(
              'An invalid scope type or duration, or an unknown event or period (invalid_scope_type, invalid_duration, event_not_found, period_not_found).',
            ),
          },
        },
      },

      '/v1/members/{memberNo}/channel-blocks': {
        parameters: [memberNoParam],
        post: {
          summary: 'Block a delivery channel for 30, 90 or 365 days',
          description:
            'Blocks one delivery channel for `durationDays` and answers the created row. The live block on the same channel is **revoked first**, so a repeat create answers 201 with a new row. A block is whole-channel: it carries no kinds and no narrowing. Creating a block writes a **system inbox message** and sends the confirmation notice once on the best channel that is not blocked (email, then WhatsApp, then SMS, then none); the send is attempted after the write commits, and a failed send never fails the block. The write is audited in `notification_preference_events` with the actor from `X-Actor-Id`; an officer’s create also carries the member’s authorisation pair, `authorisedVia` (`in_person` or `phone`) and a non-empty `reference`, which travel together - one without the other is the generic `422 validation_error` - and a member’s own USSD create sends neither. An out-of-set `channel` or `durationDays` is `422 invalid_channel` or `422 invalid_duration`, and a `reason` over 200 characters is `422 reason_too_long`; an unknown member is a 404. The response carries `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: ref('NotificationChannelBlockCreate'),
                examples: {
                  sms: {
                    summary: 'Block SMS for 30 days, with the member’s reason',
                    value: notificationChannelBlockCreateExample,
                  },
                },
              },
            },
          },
          responses: {
            201: {
              description: 'The created channel-block row.',
              content: {
                'application/json': {
                  schema: ref('NotificationPreferenceRow'),
                  examples: {
                    block: {
                      summary: 'An SMS block ending in 30 days',
                      value: notificationBlockRowExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            422: problem(
              'An invalid channel or duration, or a reason over 200 characters (invalid_channel, invalid_duration, reason_too_long).',
            ),
          },
        },
      },

      '/v1/members/{memberNo}/notification-mutes/{id}/revoke': {
        parameters: [memberNoParam, idParam('id')],
        post: {
          summary: 'Lift a live mute, recording the member’s authorisation',
          description:
            'Lifts a live mute before its end date, which needs the member’s own authorisation: the request **must** carry `authorisedVia` (`in_person`, `phone` or `ussd_code`) and `reference`, and the audit in `notification_preference_events` records both, the actor from `X-Actor-Id` and the time. The mute row is **revoked, never deleted**, so the result carries `revokedAt` and `revokedBy`, and the member’s next matching instance reaches them again. A row already revoked or expired answers `409 preference_not_live`. The result is the revoked row.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: ref('NotificationPreferenceRevoke'),
                examples: {
                  inPerson: {
                    summary: 'Authorised in person',
                    value: notificationPreferenceRevokeExample,
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'The revoked mute row.',
              content: {
                'application/json': {
                  schema: ref('NotificationPreferenceRevokeResult'),
                  examples: {
                    revoked: {
                      summary: 'A mute lifted in person',
                      value: notificationPreferenceRevokeResultExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'The mute is already revoked or has expired, so there is nothing to lift (preference_not_live).',
            ),
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/channel-blocks/{id}/revoke': {
        parameters: [memberNoParam, idParam('id')],
        post: {
          summary: 'Lift a live channel block, recording the member’s authorisation',
          description:
            'Lifts a live channel block before its end date, which needs the member’s own authorisation: the request **must** carry `authorisedVia` (`in_person`, `phone` or `ussd_code`) and `reference`, and the audit in `notification_preference_events` records both, the actor from `X-Actor-Id` and the time. The block row is **revoked, never deleted**, so the result carries `revokedAt` and `revokedBy`, and the member’s next matching instance reaches them again. An unconfigured channel is unaffected: this lifts a preference, it does not wire a provider. A row already revoked or expired answers `409 preference_not_live`. The result is the revoked row.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: ref('NotificationPreferenceRevoke'),
                examples: {
                  inPerson: {
                    summary: 'Authorised in person',
                    value: notificationPreferenceRevokeExample,
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description: 'The revoked block row.',
              content: {
                'application/json': {
                  schema: ref('NotificationPreferenceRevokeResult'),
                  examples: {
                    revoked: {
                      summary: 'A block lifted by phone',
                      value: notificationPreferenceRevokeResultExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'The block is already revoked or has expired, so there is nothing to lift (preference_not_live).',
            ),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Read the event’s notification plan',
          description:
            'The plan an event has or would have: the revision in force (or the latest cancelled one), its frozen `(templateId, templateRevision)` pointer, its matching templates, the derived **coverage** (`coverage`: `covered` | `held` | `waiting` | `uncovered`, with `coverageReason`; `null` while a cancelled plan reads its plan state - FR-99), its slots with the template `slotId`s and the resolver’s kind positions, its instances (with `inboxSkipped`), each revision’s design set with each slot’s resolution, `newerReadyRevision`, the stored `acknowledgement` (FR-46) and the revision history. An event never revised reads `not_revised`, not a 404; a missing event is a 404. The response carries `Cache-Control: no-store`; there is no plan ETag - authoring lives on the template and a re-freeze is its own verb.',
          responses: {
            200: {
              description: 'The plan state, its slots, instances and history.',
              content: {
                'application/json': {
                  schema: ref('NotificationPlan'),
                  examples: {
                    inForce: {
                      summary: 'A revision in force with a newer ready template revision',
                      value: notificationPlanExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/revisions': {
        parameters: [idParam('eventId')],
        post: {
          summary: 'Make a plan revision in force and materialise its instances',
          description:
            'Freezes the newest ready revision of the named template (or the single ready match when `templateId` is omitted) and copies its schedule slots with the template `slotId` verbatim. While in force, the same-template Revise applies only when a newer ready revision **changes the plan’s schedule**: the revision in force is superseded, its still-`scheduled` future instances stop (sent and processing history untouched) and the new revision materialises the new schedule. An identical schedule changes nothing and stays a Re-freeze, and a differing `templateId` answers `409 plan_in_force`. Refusals: `409 event_not_active`, `422 no_matching_template`, `422 template_ambiguous`, `422 template_not_ready`, `422 template_archived`, `422 slot_in_past`, `422 duplicate_slot_time`, `422 event_has_no_future_occurrence` when the event has no future occurrence at all, `422 acknowledgement_required` when the send policy would defer a `starts` slot or the act’s SMS reach exceeds `sms_confirm_threshold` and the request carries no acknowledgement (FR-46, N-3), `409 cadence_too_coarse`, and `409 plan_in_force` when a revision is already in force with a differing `templateId`. A repeat of the pair already in force is idempotent and returns the same revision.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: {
              'application/json': { schema: ref('NotificationPlanRevisionInput') },
            },
          },
          responses: {
            201: {
              description: 'The plan with its new revision in force.',
              content: {
                'application/json': {
                  schema: ref('NotificationPlan'),
                  examples: {
                    revised: {
                      summary: 'A first revision in force',
                      value: notificationPlanExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/re-freeze': {
        parameters: [idParam('eventId')],
        post: {
          summary: 'Adopt the newest ready revision of the frozen template',
          description:
            'Writes revision + 1 with identical slots and moves the frozen pointer to the newest ready revision of the template the plan already froze. It moves no instance and needs no acknowledgement. Refusals: `409 plan_not_in_force`, `422 template_not_ready`, `409 no_newer_revision` when the plan already holds the newest ready revision, and `409 template_schedule_changed` when the newer revision’s schedule differs slot-for-slot.',
          parameters: [actorHeader],
          responses: {
            201: {
              description: 'The plan with its re-frozen revision.',
              content: {
                'application/json': {
                  schema: ref('NotificationPlan'),
                  examples: {
                    reFrozen: {
                      summary: 'A content-only newer revision adopted',
                      value: notificationPlanExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/designs/{key}': {
        parameters: [
          idParam('eventId'),
          {
            name: 'key',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
              pattern: '^(default|(announce|reminder|starts|last)-[1-9][0-9]*)$',
            },
          },
        ],
        put: {
          summary: 'Upload or replace a plan design, or record explicit none',
          description:
            'Writes the next plan revision in force carrying the slots, the template pointer, `default_snapshot` and the acknowledgement verbatim, with this key’s entry replaced: an image body (`image/webp`, `image/jpeg` or `image/png`, at most 2 MiB, sniffed by its magic bytes; an animated WebP or APNG is refused) stores a design with a new token, and a JSON body `{"none": true}` records the explicit-none marker for the key. Carried designs take new tokens with copied objects, so a sent URL keeps resolving. An explicit upload to a slot the revision does not schedule answers `422 design_slot_not_scheduled`; no revision in force answers `409 plan_not_in_force`. Scheduled future instances are re-pointed to their newly resolved design row.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'image/webp': { schema: { type: 'string', format: 'binary' } },
              'image/jpeg': { schema: { type: 'string', format: 'binary' } },
              'image/png': { schema: { type: 'string', format: 'binary' } },
              'application/json': {
                schema: {
                  type: 'object',
                  properties: { none: { type: 'boolean', enum: [true] } },
                  required: ['none'],
                  additionalProperties: false,
                },
              },
            },
          },
          responses: {
            201: {
              description: 'The plan with its new revision in force.',
              content: {
                'application/json': {
                  schema: ref('NotificationPlan'),
                  examples: {
                    designed: {
                      summary: 'A revision in force with the design written',
                      value: notificationPlanExample,
                    },
                  },
                },
              },
            },
            400: badRequest,
            401: unauthorized,
            404: notFound,
            409: conflict,
            413: problem('The design exceeds the 2 MiB limit.'),
            422: validation,
            503: problem('A carried design object is no longer in the store.'),
          },
        },
        delete: {
          summary: 'Remove a plan design entry',
          description:
            'Removes whichever entry the key holds (the design or the none marker) and writes the next plan revision in force carrying the rest verbatim: a slot key returns to inheritance, and `default` leaves inheriting slots text-only. Claimed, sending and sent instances keep their frozen design, and the removed object’s token keeps resolving.',
          parameters: [actorHeader],
          responses: {
            201: {
              description: 'The plan with its new revision in force.',
              content: {
                'application/json': {
                  schema: ref('NotificationPlan'),
                  examples: {
                    designed: {
                      summary: 'A revision in force with the entry removed',
                      value: notificationPlanExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
            503: problem('A carried design object is no longer in the store.'),
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/designs/{key}/reach': {
        parameters: [
          idParam('eventId'),
          {
            name: 'key',
            in: 'path',
            required: true,
            schema: {
              type: 'string',
              pattern: '^(default|(announce|reminder|starts|last)-[1-9][0-9]*)$',
            },
          },
        ],
        get: {
          summary: 'Read how many future sends a design change would re-point',
          description:
            'The count of `scheduled`, unclaimed instances with `send_at` after the request whose resolution runs through this key, as `{ futureSendCount }` for the confirmation’s up to N future sends. No revision in force reads 0.',
          responses: {
            200: {
              description: 'The future-send ceiling for this key.',
              content: {
                'application/json': { schema: ref('NotificationDesignReach') },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/preview': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Preview the plan in force against its own event',
          description:
            'One block per slot per content channel rendered from the in-force revision’s design set, in the same block shape as the template preview, each block carrying its `html` with its header media taken from the design set and naming the design it resolves (`own`, `default` or `none`). Writes nothing and calls no provider. No revision in force answers `409 plan_not_in_force`.',
          responses: {
            200: {
              description: 'The rendered blocks for the event’s own plan.',
              content: {
                'application/json': { schema: ref('NotificationPlanPreview') },
              },
            },
            401: unauthorized,
            404: notFound,
            409: conflict,
          },
        },
      },

      '/v1/notification-plans': {
        get: {
          summary: 'The Notifications section’s Plans landing',
          description:
            'One row per active event, left-joined to its plan, so a never-revised event reads **Not revised**. `state` (`all | in_force | not_revised | cancelled`) and `q` are resolved server-side. Each row carries the event’s name, cycle and next occurrence, the plan state with its in-force or cancelled date, the template record’s live name and description beside the frozen revision, the next send’s date and kind, and the event’s audience count. It carries no authoring or destructive verb. `Cache-Control: no-store`.',
          parameters: [
            {
              name: 'state',
              in: 'query',
              schema: { type: 'string', enum: ['all', 'in_force', 'not_revised', 'cancelled'] },
            },
            { name: 'q', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            200: {
              description: 'The landing rows.',
              content: {
                'application/json': {
                  schema: ref('NotificationPlanList'),
                  examples: {
                    landing: {
                      summary: 'Two active events, one in force',
                      value: {
                        items: [
                          {
                            eventId: '5b0f0c1e-2a3b-4c5d-8e9f-001122334455',
                            eventName: 'The Convention',
                            eventCycle: null,
                            nextOccurrence: '2026-12-06',
                            state: 'in_force',
                            statusAt: '2026-12-01T09:00:00.000Z',
                            templateName: 'Convention 2026',
                            templateDescription: 'The annual convention',
                            templateRevision: 3,
                            nextSendAt: '2026-12-05T09:00:00.000Z',
                            nextSendKind: 'reminder',
                            audienceCount: 240,
                          },
                          {
                            eventId: '5b0f0c1e-2a3b-4c5d-8e9f-667788990011',
                            eventName: 'Carols by Candlelight',
                            eventCycle: null,
                            nextOccurrence: '2026-12-21',
                            state: 'not_revised',
                            statusAt: null,
                            templateName: null,
                            templateDescription: null,
                            templateRevision: null,
                            nextSendAt: null,
                            nextSendKind: null,
                            audienceCount: 120,
                          },
                        ],
                        total: 2,
                      },
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/cancel': {
        parameters: [idParam('eventId')],
        post: {
          summary: 'Cancel the revision in force',
          description:
            'Cancels the revision in force and all still-`scheduled` slot instances of the plan across revisions; created inbox messages and sent deliveries remain. The body carries a **required reason** - a missing or blank one is `422 reason_required` - which is stored on the revision’s cancel stamp and shown in its History row; it is never sent to members. A queued change notice is a future instance of the plan, so it is cancelled too and **named** in the response with its id, date, title and instant. A queued job drains as a no-op because the handler claims with a status re-check. Refused `409 plan_not_in_force` when no revision is in force.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  required: ['reason'],
                  properties: { reason: { type: 'string', minLength: 1 } },
                },
                examples: {
                  cancelled: {
                    summary: 'The reason the plan stopped',
                    value: { reason: 'The service is off this week.' },
                  },
                },
              },
            },
          },
          responses: {
            200: {
              description:
                'The cancelled revision, the reason, how many instances stopped and the queued notices that were cancelled.',
              content: {
                'application/json': {
                  schema: ref('NotificationCancelResult'),
                  examples: {
                    cancelled: { summary: 'A cancelled plan', value: notificationCancelExample },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The plan has no revision in force (plan_not_in_force).'),
            422: problem('The body carries no reason (reason_required).'),
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/change-notice-draft': {
        parameters: [idParam('eventId')],
        put: {
          summary: 'Compose a change notice for one date',
          description:
            'Validates and renders the notice for one date of the event and returns the document and a `composeEtag`; it **stores nothing and sends nothing**. The draft lives client-side under its `draftId`, which the client may supply so a refresh keeps it. The etag covers the event’s rendered values, the live **channel** suppressions, the reason’s instant and the plan revision, so a fact that moved is re-approved rather than silently changing what sends. A reason supplies each channel and the officer’s entry wins; the reason sentence fills `{{reason}}` and is substituted last, never re-scanned.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationChangeDraft') } },
          },
          responses: {
            200: {
              description: 'The composed document, its etag and the sample render.',
              content: {
                'application/json': { schema: ref('NotificationChangeDraftResult') },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The plan has no revision in force (plan_not_in_force).'),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/change': {
        parameters: [idParam('eventId')],
        post: {
          summary: 'Send the drafted change notice',
          description:
            'Writes the notice’s own append-only row and its own `change` instance, re-validating the carried document and the WhatsApp template against the allowlist at send time. The draft id is the idempotency key: a repeat creates nothing and returns the notice the first send made. `send with the plan` obeys the window and the send hour but not cadence, and is refused once that instant falls after the occurrence’s start. A notice obeys a **channel** suppression and nothing else.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationChangeSend') } },
          },
          responses: {
            201: {
              description: 'The notice and its instance.',
              content: { 'application/json': { schema: ref('NotificationChangeResult') } },
            },
            200: {
              description: 'A repeat send of the same draft id: the notice already written.',
              content: { 'application/json': { schema: ref('NotificationChangeResult') } },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'A fact moved (compose_stale), no revision in force (plan_not_in_force), the event is not active (event_not_active), the WhatsApp template is withdrawn (whatsapp_template_retired), or the unique index refused a row it cannot return (notice_conflict).',
            ),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/change-notices': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Read the plan’s change notices, newest first',
          description:
            'The newest 50 change notices for the event’s plan, with no pager this round. Each row names its occurrence date, title, **timing** (`now` or `with_plan`), its instance’s status with the per-channel counts the notice reached (`inbox` is the written message rows, `email`/`whatsapp`/`sms` the `sent` delivery rows, and `recipients` is the audience the history reads `121/128` against), the reason’s label or the reason text it sent, its author and its published instant. Timing and the counts are **derived at read**: the notice row stores neither, and a notice whose plan was cancelled reads its instance’s `cancelled` status. A missing event is a 404; an event with no plan reads an empty list. `Cache-Control: no-store`.',
          responses: {
            200: {
              description: 'The plan’s notices, newest first, at most 50.',
              content: {
                'application/json': { schema: ref('NotificationChangeNoticeList') },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/deliveries': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Read the plan’s delivery log',
          description:
            'That plan’s deliveries, newest first and cursor-paged, the same row shape the cross-event grid serves (member named, masked destination, the instance `kind` and `instanceId` so one instance’s failed rows assemble client-side). Unlike the cross-event grid this is the plan’s own log and **keeps** rows whose occurrence was cancelled. `status` accepts the five stored statuses plus the derived `queued` (`pending` ∪ `sending`) and `retryable` (`failed` with `transport_unavailable`); `kind` narrows to a slot kind or a `change` notice. `q` matches the **member number only**: the plan log is one event, so the cross-event grid’s event-name half does not apply and an event-name needle returns nothing. A missing event is a 404; an event with no plan reads an empty page. `Cache-Control: no-store`.',
          parameters: [
            {
              name: 'kind',
              in: 'query',
              description: 'Only that instance kind’s rows.',
              schema: {
                type: 'string',
                enum: ['announce', 'reminder', 'starts', 'last', 'change'],
              },
            },
            {
              name: 'status',
              in: 'query',
              description:
                'A stored status, or the derived `queued` (`pending` ∪ `sending`) or `retryable` (`failed` with `transport_unavailable`).',
              schema: {
                type: 'string',
                enum: ['pending', 'sending', 'sent', 'failed', 'skipped', 'queued', 'retryable'],
              },
            },
            {
              name: 'q',
              in: 'query',
              description:
                'Matches the member number, joined server-side. The plan log is one event, so the event-name half of the cross-event search does not apply.',
              schema: { type: 'string' },
            },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            200: {
              description: 'A page of the plan’s deliveries with the member joined.',
              content: {
                'application/json': { schema: ref('NotificationDeliveryList') },
              },
            },
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/notification-change-reasons': {
        get: {
          summary: 'Read the change-reason catalogue',
          description:
            'The reasons an officer may start a notice from: label, what the sentence is about (`about`), the channels each drafts, the notices that used it (`usedInCount`), retirement, author and instants; `fromScratchCount` is the catalogue’s count of sent notices written with no reason. A retired reason is listed with its own count and never offered in the composer.',
          responses: {
            200: {
              description: 'Every reason, live first, each with the notices that used it.',
              content: {
                'application/json': { schema: ref('NotificationChangeReasonList') },
              },
            },
            401: unauthorized,
          },
        },
        post: {
          summary: 'Create a reason',
          description:
            'One label, what the sentence is about, and the channel-complete content: **one body** for SMS and the inbox, an optional email deviation with its own subject, and a WhatsApp binding by approved template name plus the name-to-slot map. `about` is required and is one of `date`, `announce`, `reminder`, `starts`, `last` or `plan`; an omitted one is `422 validation_error` naming `about`, and a value outside the set is `422 about_invalid`. A body or email subject without `{{reason}}` is refused.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationChangeReasonInput') } },
          },
          responses: {
            201: {
              description: 'The reason.',
              content: { 'application/json': { schema: ref('NotificationChangeReason') } },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/notification-change-reasons/{id}': {
        parameters: [idParam('id')],
        put: {
          summary: 'Edit a reason',
          description:
            'The same refusals as create: `about` is required on every write, an out-of-set value answers `422 about_invalid`, and an omitted one answers `422 validation_error` naming `about`. A sent notice keeps the document it sent, so an edit never rewrites history.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationChangeReasonInput') } },
          },
          responses: {
            200: {
              description: 'The reason.',
              content: { 'application/json': { schema: ref('NotificationChangeReason') } },
            },
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/notification-change-reasons/{id}/retire': {
        parameters: [idParam('id')],
        post: {
          summary: 'Retire a reason',
          description:
            'Retired, never deleted: it is not offered in the composer, and every notice that used it still reads the text it sent. A second retire is idempotent.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'The retired reason.',
              content: { 'application/json': { schema: ref('NotificationChangeReason') } },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/events/{eventId}/notification-plan/instances': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Read the plan’s instances and their counts',
          responses: {
            200: {
              description: 'Every instance for the plan, ordered by send instant.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['instances'],
                    properties: {
                      instances: { type: 'array', items: ref('NotificationInstance') },
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/events/{eventId}/notification-suppressions': {
        parameters: [idParam('eventId')],
        get: {
          summary: 'Read the event’s live send suppressions',
          responses: {
            200: {
              description:
                'Every live suppression: its axis, the named kind, slot or channel, note, author and instant.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['suppressions'],
                    properties: {
                      suppressions: {
                        type: 'array',
                        items: ref('EventNotificationSuppression'),
                      },
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Suppress a kind, a slot or a channel for this event',
          description:
            'The control is **live**: it is read at fan-out and at delivery time, is never copied into a frozen revision, and is revoked rather than deleted. A **kind** or **slot** suppression cancels the scheduled instances it covers and writes no delivery; a **channel** suppression skips that channel’s pending deliveries and keeps the inbox row. A slot is named by its kind and its 1-based position, so the row means the same slot after a revision or re-freeze.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SuppressionCreate') } },
          },
          responses: {
            201: {
              description: 'The suppression, live.',
              content: { 'application/json': { schema: ref('EventNotificationSuppression') } },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The event is archived.'),
            422: problem(
              'A value outside the closed sets (`suppression_invalid`): `ussd`, a position outside 1-20, or an unknown kind or channel.',
            ),
          },
        },
      },

      '/v1/events/{eventId}/notification-suppressions/{id}': {
        parameters: [idParam('eventId'), idParam('id')],
        delete: {
          summary: 'Revoke a suppression',
          description: 'Revoked, never deleted, so the history keeps what was stopped and by whom.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'Revoked.',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    required: ['id', 'revokedAt'],
                    properties: { id: { type: 'string' }, revokedAt: { type: 'string' } },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The suppression is already revoked (`suppression_revoked`).'),
          },
        },
      },

      '/v1/notification-deliveries/{id}/retry': {
        parameters: [idParam('id')],
        post: {
          summary: 'Retry a failed delivery once (audited)',
          description:
            'Accepts only a `failed` delivery (`409 delivery_not_failed` otherwise), re-renders from the revision the instance pinned, re-checks live mutes and blocks (so a retry may end `skipped`), and records `field = delivery_retry`, `source = admin` and the actor.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'The delivery, now pending.',
              content: {
                'application/json': {
                  schema: ref('NotificationDelivery'),
                  examples: {
                    retried: { summary: 'A retried delivery', value: notificationDeliveryExample },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'The delivery is not failed (delivery_not_failed), or its failure is terminal (delivery_not_retryable) — a retry cannot fix a rejected destination or a missing provider.',
            ),
          },
        },
      },

      '/v1/notification-deliveries/{id}/replay': {
        parameters: [idParam('id')],
        post: {
          summary: 'Replay one sent delivery as a new row (audited)',
          description:
            'Writes a **new** delivery row that points at the original through `replayOf`, leaves the original untouched, and records the actor and the original id in `notification_delivery_events`. One delivery at a time, never for a list or a group: a bulk replay is how an officer duplicates a message to many members. Only an original with `replayOf` null is replayable, and each original at most once, so a second attempt is refused with `already_replayed` among the failed checks, and a failed replay is retried rather than replayed again. Every other delivery is refused `409 replay_not_valid` naming the failed checks unless each holds at the request: the instance and its event are not cancelled or archived; the message still exists and is not anonymised, or — for a guardian-routed delivery — the guardian route is still live; a live contact exists for the channel, or the guardian’s; no live mute covers that event or period and no live channel block applies; the cadence would not filter it; and the occurrence is today or later. A `change` notice is never replayed, and a `skipped` delivery stays refused until its reason is lifted through the preferences surface.',
          parameters: [actorHeader],
          responses: {
            201: {
              description: 'The new delivery row, pointing at the original.',
              content: {
                'application/json': {
                  schema: ref('NotificationReplayResult'),
                  examples: {
                    replayed: {
                      summary: 'A replay of a sent SMS',
                      value: notificationReplayExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'The original is not replayable (replay_not_valid, naming the failed checks — including already_replayed for an original already replayed once).',
            ),
          },
        },
      },

      '/v1/notification-deliveries/retry': {
        post: {
          summary: 'Retry up to 100 failed deliveries by explicit id (audited)',
          description:
            'The page’s “Retry all failed”, by the **explicit ids** the officer saw and never by a filter. Each id is re-checked against the live row — still `failed`, still `transport_unavailable` — and a row that is no longer failed, whose failure is terminal, or that no longer exists is reported **refused** rather than silently retried; the response names both counts and every id’s outcome. The actor is recorded per retried row in `notification_delivery_events`. One call carries at most 100 ids: a body of more than 100 answers `422 batch_too_large`, not the generic `validation_error`, because the cap is a policy refusal rather than a malformed body.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationBulkRetry') } },
          },
          responses: {
            200: {
              description: 'Both counts and the per-id outcome.',
              content: {
                'application/json': {
                  schema: ref('NotificationBulkRetryResult'),
                  examples: {
                    mixed: {
                      summary: 'One retried, one terminal refusal',
                      value: notificationBulkRetryExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: problem('An invalid body, or more than 100 ids (batch_too_large).'),
          },
        },
      },

      '/fliers/{token}': {
        parameters: [idParam('token')],
        get: {
          summary: 'The public flier image (no bearer)',
          description:
            'Public by design and outside `/v1`: the 32-byte token is the whole credential and the URL is forwarded with every email and shown as the WhatsApp template’s header media. The app streams the object from the configured store, so no bucket is ever exposed directly. Immutable for a year, because a token names one object for ever.',
          security: [],
          responses: {
            200: {
              description: 'The image bytes.',
              content: {
                'image/webp': { schema: { type: 'string', format: 'binary' } },
                'image/jpeg': { schema: { type: 'string', format: 'binary' } },
                'image/png': { schema: { type: 'string', format: 'binary' } },
              },
            },
            404: notFound,
          },
        },
      },

      '/f/{token}': {
        parameters: [idParam('token')],
        get: {
          summary: 'The short public flier link (no bearer)',
          description:
            'The short first-party form SMS and the derived inbox render (N-9): the same poster for any token prefix of at least sixteen hex characters that matches exactly one stored flier, `404` otherwise. Public by design and outside `/v1`, immutable for a year. No bearer, no stored codes and no third party, so a preview stays provider-free.',
          security: [],
          responses: {
            200: {
              description: 'The image bytes.',
              content: {
                'image/webp': { schema: { type: 'string', format: 'binary' } },
                'image/jpeg': { schema: { type: 'string', format: 'binary' } },
                'image/png': { schema: { type: 'string', format: 'binary' } },
              },
            },
            404: notFound,
          },
        },
      },

      '/v1/notification-summary': {
        get: {
          summary:
            'The four counts overall and per channel over a range, plus the retryable sub-count',
          description:
            'Computed **live** from `notification_deliveries` over `from`–`to` with no rollup table: `sent` is a delivery a provider accepted and carries no receipt claim, `failed` and `skipped` are their own statuses, and `queued` is `pending` or `sending`, so the four partition every delivery in the range. A skipped delivery is never counted as a failure — a mute is the member’s choice, not an outage. `retryableFailed` is a **sub-count of `failed`**, the rows whose `lastErrorCode` is `transport_unavailable` (FR-45, FR-53); it labels the `Retryable failures` filter and is not a fifth partition member. Dates are UTC calendar dates and default to the last seven days. The response carries `Cache-Control: no-store`.',
          parameters: [
            {
              name: 'from',
              in: 'query',
              description: 'The range’s first UTC date; defaults to six days before `to`.',
              schema: { type: 'string', format: 'date' },
            },
            {
              name: 'to',
              in: 'query',
              description: 'The range’s last UTC date; defaults to today.',
              schema: { type: 'string', format: 'date' },
            },
          ],
          responses: {
            200: {
              description:
                'The overall counts, the retryable sub-count, and the same four per channel.',
              content: {
                'application/json': {
                  schema: ref('NotificationSummary'),
                  examples: {
                    week: { summary: 'The default seven days', value: notificationSummaryExample },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/notification-deliveries': {
        get: {
          summary: 'Cross-event deliveries, member and event joined',
          description:
            'Every delivery across events, newest first, with the member named by **name and member number** beside the event, the instance `kind`, the channel, the status, `attempts` and the **masked** destination, so a failed row is traced to the person without exposing a contact value. A sent row also carries `readAt`, its message’s read mark (null until the member reads it); every other row carries null. `q` is a server-side join over the event name and the member number, never a client-side filter. `from`–`to` scopes the list exactly as it scopes the summary’s counts, so the list’s total is the summary’s population, and the list applies the counts’ own occurrence-cancelled exclusion. `status` accepts the five stored statuses plus the two **derived** options: `queued` (`pending` or `sending`) and `retryable` (`failed` with `transport_unavailable`, the rows a retry can fix). Cursor-paged by a microsecond-exact cursor; a malformed one answers `422 cursor_not_valid`, never a 500. `Cache-Control: no-store`.',
          parameters: [
            {
              name: 'channel',
              in: 'query',
              description: 'Only that delivery channel’s rows.',
              schema: { type: 'string', enum: ['email', 'sms', 'whatsapp'] },
            },
            {
              name: 'status',
              in: 'query',
              description:
                'A stored status, or the derived `queued` (`pending` ∪ `sending`) or `retryable` (`failed` with `transport_unavailable`).',
              schema: {
                type: 'string',
                enum: ['pending', 'sending', 'sent', 'failed', 'skipped', 'queued', 'retryable'],
              },
            },
            {
              name: 'q',
              in: 'query',
              description:
                'Matches the event name or the member number, joined server-side rather than filtered in the client.',
              schema: { type: 'string' },
            },
            {
              name: 'from',
              in: 'query',
              description: 'The range’s first UTC date, inclusive, as the summary reads it.',
              schema: { type: 'string', format: 'date' },
            },
            {
              name: 'to',
              in: 'query',
              description: 'The range’s last UTC date, inclusive, as the summary reads it.',
              schema: { type: 'string', format: 'date' },
            },
            { name: 'cursor', in: 'query', schema: { type: 'string' } },
          ],
          responses: {
            200: {
              description: 'A page of deliveries with the member and event joined.',
              content: {
                'application/json': {
                  schema: ref('NotificationDeliveryList'),
                  examples: {
                    page: {
                      summary: 'One failed SMS with its member and event',
                      value: notificationDeliveryListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/notification-preferences': {
        get: {
          summary: 'Live mutes and channel blocks, named',
          description:
            'FR-44’s one named exception: the Notifications page lists the live mutes and channel blocks with the member’s name and number, the kind, the scope or channel, the end date and how it was set (`ussd` or `admin`), because lifting one early means finding the person who asked. Each row also carries the member’s `gender` and `age` (completed UTC years, null without a date of birth) for the shared identity label, the `authorisedVia` pair its create event recorded (`in_person` or `phone`; null for a member-set row and for a legacy officer row without one), and a mute carries its narrowing: the `kinds` it covers, or null for a whole-event mute, a period mute and a channel block. A lift’s pair never overwrites the create’s. A row is live while it is neither revoked nor expired, and every row names its end date. No event surface lists members who declined, and this list is not reachable from one. `Cache-Control: no-store`.',
          parameters: [
            {
              name: 'live',
              in: 'query',
              description:
                '`true` is the contracted value: the list holds rows that are neither revoked nor expired.',
              schema: { type: 'boolean' },
            },
          ],
          responses: {
            200: {
              description: 'The live mutes and channel blocks.',
              content: {
                'application/json': {
                  schema: ref('NotificationPreferenceList'),
                  examples: {
                    live: {
                      summary: 'A muted event and a blocked channel',
                      value: notificationPreferenceListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/notification-digest': {
        post: {
          summary: 'Send the failure digest on demand (audited)',
          description:
            'Composes the **same digest the daily job sends** — each failed delivery since the previous digest, with its event, slot, channel, masked destination, attempts, sanitised error code and time — and emails it **once** to `failure_digest_to`, recording the actor so a manual send is not mistaken for the scheduled one. A second call while one is in flight does not send twice. A deployment with no recipient configured is refused and sends nothing.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'The digest that was sent and how many failures it listed.',
              content: {
                'application/json': {
                  schema: ref('NotificationDigestResult'),
                  examples: {
                    sent: {
                      summary: 'A manual failure report',
                      value: notificationDigestResultExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            409: problem(
              'No failure-digest recipient is configured (`failure_digest_to` is unset), so nothing is sent (digest_unconfigured).',
            ),
          },
        },
      },

      '/v1/notification-defaults': {
        get: {
          summary: 'Read the church notification defaults',
          description:
            'The standard slot template a new plan copies, the church name, the email signature and reply-to, the SMS confirmation threshold, the approved WhatsApp template names and the send-time policy fields. A deployment with no stored row answers the built-in defaults rather than a 404.',
          responses: {
            200: {
              description: 'The stored defaults, or the built-in ones when none is stored.',
              content: {
                'application/json': {
                  schema: ref('NotificationDefaults'),
                  examples: {
                    stored: { summary: 'The church row', value: notificationDefaultsExample },
                  },
                },
              },
            },
            401: unauthorized,
          },
        },
        put: {
          summary: 'Edit the church notification defaults',
          description:
            'A partial write; every omitted field keeps its stored value. The standard slot template is validated against the same kind/anchor pairing a plan uses. The deployed trigger cadence is configuration, not a default, and is not writable here.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationDefaultsWrite') } },
          },
          responses: {
            200: {
              description: 'The defaults after the write.',
              content: {
                'application/json': {
                  schema: ref('NotificationDefaults'),
                  examples: {
                    edited: {
                      summary: 'The row after an edit',
                      value: notificationDefaultsExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
      },

      '/v1/notification-templates': {
        get: {
          summary: 'List the template library',
          description:
            'One row per template: its name and description, the head revision’s number, the derived state (`archived` when the record is archived, otherwise `draft` when the head revision is unpublished and `ready` when it is), the kinds and content channels the head revision carries, the Applies-to scope with its labels resolved server-side, and three counts - matching events derived at read time from the same scope query materialisation uses, events in force from this template, and those still in force from an older revision. `state` filters (`all`, `draft`, `ready`, `archived`) and `q` matches the name or description server-side. `total` is the count of matching rows. A `state` outside its closed set is `422 validation_error`. The response carries `Cache-Control: no-store`.',
          parameters: [
            {
              name: 'state',
              in: 'query',
              description:
                'Which rows: `all`, `draft` (the head revision is unpublished), `ready`, or `archived`.',
              schema: {
                type: 'string',
                enum: ['all', 'draft', 'ready', 'archived'],
                default: 'all',
              },
            },
            {
              name: 'q',
              in: 'query',
              description: 'Matches the name or the description, joined server-side.',
              schema: { type: 'string' },
            },
          ],
          responses: {
            200: {
              description: 'The library rows and their total.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateList'),
                  examples: {
                    library: {
                      summary: 'One ready template',
                      value: notificationTemplateListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            422: validation,
          },
        },
        post: {
          summary: 'Create a template and its draft revision 1',
          description:
            'Creates the record and revision 1 as a **draft**, carrying the whole write including the preset slots the client copied; there is no server-side defaulting, and an absent schedule is an empty draft. A draft is listed but never offered for a revision and never frozen until **Publish** flips it to ready. Refusals: `409 template_name_in_use` because the name is unique across the library, `422 template_name_too_long` over 120 characters, `422 template_description_empty` and `422 template_description_too_long` over 60, and the structural save-time codes `422 body_not_allowed`, `422 unknown_variable`, `422 flier_variable_not_alone` when `flierImage` sits beside other text, `422 template_empty` for an empty body the officer touched, `422 slot_override_invalid` for an override on the first slot of its kind or on a `slotId` the schedule does not carry, `422 inbox_without_sms` for a `ussd` body with no `sms` body on the same kind, and `422 unknown_target` naming `tag`, because the tag entity does not exist yet. A body outside the contract is `422 validation_error`. A `bodyTextGenerated` an email payload echoes is accepted and ignored, because the server derives it (FR-61).',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationTemplateCreate') } },
          },
          responses: {
            201: {
              description: 'The record and its draft revision 1.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateDetail'),
                  examples: {
                    created: { summary: 'A new draft', value: notificationTemplateDetailExample },
                  },
                },
              },
            },
            401: unauthorized,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/notification-templates/{id}': {
        parameters: [idParam('id')],
        get: {
          summary: 'Read a template, its head and every revision',
          description:
            'The record, its head revision, its newest **ready** revision and every revision newest first; `revisionCount` is the head number, so the head is `revisions[0]`. A draft sits beside the ready revision that still serves, and the detail carries the head draft’s `If-Match` token as its `ETag`. Every email payload carries `bodyTextGenerated`: `true` when the server generated the plain-text alternative, `false` when the officer edited it, and a row stored before the flag existed reads `false` (FR-61). A missing id is a 404. The response carries `Cache-Control: no-store`.',
          responses: {
            200: {
              description: 'The record, its head and ready revisions, and its history.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateDetail'),
                  examples: {
                    detail: {
                      summary: 'A published r3 beside no draft',
                      value: notificationTemplateDetailExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
        put: {
          summary: 'Save the next draft revision',
          description:
            'Writes `revision + 1` as a **draft** beside the ready revision, or overwrites the existing draft in place at the same number: a template holds at most one draft, and the ready revision keeps serving until the draft is published. Every save carries the head revision’s `If-Match` token, which names the stored draft’s content - the canonical `{ scope, schedule, content }` - so an absent token is `422 if_match_required` and a stale one is `409 template_revision_stale`. The same structural save-time codes as create apply (`422 body_not_allowed`, `422 unknown_variable`, `422 flier_variable_not_alone` when `flierImage` sits beside other text, `422 template_empty`, `422 slot_override_invalid`, `422 inbox_without_sms`, `422 unknown_target`), plus `409 template_name_in_use` when the name moves onto another row. A `bodyTextGenerated` an email payload echoes is accepted and ignored - the server derives it and a save drops it before the revision is stored - so a client can never assert `true` over an edited body (FR-61). A save never sends and never moves a plan.',
          parameters: [actorHeader, ifMatchHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('NotificationTemplateUpdate') } },
          },
          responses: {
            200: {
              description: 'The template after the save, with the draft as its head.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateDetail'),
                  examples: {
                    saved: {
                      summary: 'A draft saved over the ready revision',
                      value: notificationTemplateDetailExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem(
              'The name is in use (template_name_in_use) or the draft moved past the token in `If-Match` (template_revision_stale).',
            ),
            422: validation,
          },
        },
      },

      '/v1/notification-templates/{id}/publish': {
        parameters: [idParam('id'), ifMatchHeader],
        post: {
          summary: 'Publish the draft revision',
          description:
            'Flips the head draft to **ready** and the ready revision it replaces to `superseded`. The call carries the officer’s required `publishReason` (trimmed 1-500; `422 reason_required` when missing or blank, `422 reason_too_long` over 500) and the head revision’s `If-Match` token (`422 if_match_required` absent, `409 template_revision_stale` stale), both checked before anything is written. In the same transaction the server compiles a **change summary** against the ready revision the draft supersedes - **Applies to**, **Schedule**, **Messages**, over the resolved per-slot content, with a slot that did not exist in the baseline reported under Schedule only and inherited-content changes named through the owning first slot - and stores it frozen as `publishSummary` beside `publishReason` on the revision. A publish whose resolved content is identical still succeeds, its summary naming that nothing changed. A refused publish writes nothing. When the head is already ready the call is idempotent `200` and changes nothing, ignoring the carried reason and token. Publish also refuses incompleteness: `422 no_content` when a scheduled kind carries no body on any content channel, `422 template_empty` for an empty body anywhere in the revision, `422 template_schedule_empty` when the revision carries no slots (publish requires 1-20), and `422 unknown_target` naming the type and id of an include or exclude target that does not exist. Returns the full detail; materialisation and re-freeze take the newest ready revision and ignore a draft.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: ref('NotificationTemplatePublish') },
            },
          },
          responses: {
            200: {
              description: 'The template with the published revision as its head and newest ready.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateDetail'),
                  examples: {
                    published: {
                      summary: 'The draft flipped to ready',
                      value: notificationTemplateDetailExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The draft moved past the token in `If-Match` (template_revision_stale).'),
            422: validation,
          },
        },
      },

      '/v1/notification-templates/{id}/publish-preview': {
        parameters: [idParam('id')],
        get: {
          summary: 'Read the publish summary the draft would freeze',
          description:
            'The compiled change summary for the head draft against the newest **ready** revision it would supersede: the same grouped sections and rendered text the publish transaction stores (`Applies to`, `Schedule`, `Messages`; `unchanged` and a no-change `summary` when nothing moved; a first publish lists what the template sets). It also carries the in-force plan counts by frozen template revision (`inForce.total` and `inForce.byRevision[]`) for the confirmation’s consequence line. Writes nothing; the head must be a draft, else `409 template_not_draft`. A missing template is a 404; `Cache-Control: no-store`.',
          responses: {
            200: {
              description: 'The compiled summary and the in-force plan counts.',
              content: {
                'application/json': { schema: ref('NotificationTemplatePublishPreview') },
              },
            },
            401: unauthorized,
            404: notFound,
            409: problem('The head revision is not a draft (template_not_draft).'),
          },
        },
      },

      '/v1/notification-templates/{id}/archive': {
        parameters: [idParam('id')],
        post: {
          summary: 'Archive the template',
          description:
            'Retires the template: it leaves new picks (a revise that names it answers `422 template_archived`) and every plan that materialised it keeps rendering its frozen revision. Idempotent, and there is no un-archive. An archived template still accepts edits, still publishes a newer ready revision and is still re-freezable. Returns the full detail with `archivedAt` and `archivedBy` set.',
          parameters: [actorHeader],
          responses: {
            200: {
              description: 'The archived template.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateDetail'),
                  examples: {
                    archived: {
                      summary: 'A retired template',
                      value: notificationTemplateDetailExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/notification-templates/{id}/events': {
        parameters: [idParam('id')],
        get: {
          summary: 'List the events the scope selects',
          description:
            'The events the Applies-to scope selects, derived at read time from the same query materialisation uses, with each event’s number, name, status and next occurrence. Matching is scope only: it does not mean a plan is in force, and eligibility for a revision is scope plus a ready revision. A missing id is a 404. The response carries `Cache-Control: no-store`.',
          responses: {
            200: {
              description: 'The matching events and their total.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateEventList'),
                  examples: {
                    matching: {
                      summary: 'One matching draft event',
                      value: notificationTemplateEventListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/notification-templates/{id}/in-force': {
        parameters: [idParam('id')],
        get: {
          summary: 'List the events in force from the template',
          description:
            'The events whose plan revision is in force from this template: the event’s name and status, the frozen template revision and when it came into force. Cursor-paged, newest first, with `total` and `olderRevisionCount` - the events still frozen on a revision older than the newest ready one. A missing id is a 404. The response carries `Cache-Control: no-store`.',
          parameters: [{ name: 'cursor', in: 'query', schema: { type: 'string' } }],
          responses: {
            200: {
              description: 'The events in force, the total and the older-revision count.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplateInForceList'),
                  examples: {
                    inForce: {
                      summary: 'One event on the newest ready revision',
                      value: notificationTemplateInForceListExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/v1/notification-templates/{id}/preview': {
        parameters: [idParam('id')],
        get: {
          summary: 'Preview every slot and content channel',
          description:
            'Renders one block per slot per content channel with the sample event’s real values and a fixed placeholder name, the per-channel recipient counts and the SMS segment range measured over the audience’s shortest and longest names. Each block carries its `html` - email the message as it sends, the inline shell with its footer and signature, substituted variables and the resolved flier, and `null` on the other channels - and a slot whose design chain resolves none draws the labelled **Sample flier** placeholder rather than the literal token (FR-78). The read carries the sample event’s `sampleEventTimezone` and one `slots[]` entry per schedule slot in schedule order - `resolvedAt`, the slot’s first instant against the sample event as UTC ISO-8601 with a past instant included, and `occurrenceCount`, the number of its live instants; both are null together for the `revision` anchor, and an occurrence anchor with no live occurrence reads `resolvedAt: null` and `occurrenceCount: 0`. A slot whose effective payload carries SMS and no stored `ussd` renders the **derived inbox block** from that SMS body, so a block exists per slot per content channel. `sampleEventId` defaults to the first matching event, and `revision` defaults to the head revision and selects that revision’s blocks and counts; a revision the template does not have is `422 template_revision_not_found`. A request that names no sample while the scope selects no event answers `200` with `sampleEventTimezone: null`, `slots: []`, no blocks and zero counts; a named event the scope does not select is `422 validation_error`. It writes nothing and calls no provider. A missing id is a 404.',
          parameters: [
            {
              name: 'sampleEventId',
              in: 'query',
              description: 'The event whose values the preview uses; defaults to the first match.',
              schema: { type: 'string' },
            },
            {
              name: 'revision',
              in: 'query',
              description: 'The template revision previewed; defaults to the head revision.',
              schema: { type: 'integer', minimum: 1 },
            },
          ],
          responses: {
            200: {
              description:
                'The timezone, the per-slot resolutions, the blocks, the per-channel counts and the SMS segment range.',
              content: {
                'application/json': {
                  schema: ref('NotificationTemplatePreview'),
                  examples: {
                    preview: {
                      summary: 'The announce on SMS and the inbox',
                      value: notificationTemplatePreviewExample,
                    },
                  },
                },
              },
            },
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/trigger-preview': {
        parameters: [idParam('eventId'), idParam('occurrenceId')],
        get: {
          summary: 'Preview projected recipients and channels for a trigger kind',
          description:
            'Server-computed projection at the occurrence date: audience recipients, per-channel reachable counts, SMS reach against `sms_confirm_threshold` and whether the typed acknowledgement is required. Returns `willNotify: false` and a reason (`no_plan`, `no_content`, `not_eligible`, `suppressed`) with the message "No trigger notice will send." when no notice would send. Counts only; never a member list. `Cache-Control: no-store`.',
          parameters: [
            {
              name: 'kind',
              in: 'query',
              required: true,
              schema: {
                type: 'string',
                enum: ['occurrence_opened', 'activity_start', 'media_posted'],
              },
            },
          ],
          responses: {
            200: json('The projected recipient and channel counts.', 'TriggerPreview'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/open': {
        parameters: [idParam('eventId'), idParam('occurrenceId')],
        get: {
          summary: 'Read the occurrence opened and scheduled-open state',
          description:
            'The current unvoided `occurrence_opened` fact, the explicit future scheduled open instant, and the latest void fact, all derived from the append-only facts. `Cache-Control: no-store`.',
          responses: {
            200: json('The occurrence opened state.', 'OccurrenceOpenState'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Mark an occurrence opened now',
          description:
            'Records an append-only `occurrence_opened` fact (`opened_at` server instant, `opened_by` actor) on an active event\'s non-cancelled shared occurrence dated today in the event timezone. Repeated calls return the existing fact and send nothing; re-opening after a void records the fact but does not notify again in v1. Above `sms_confirm_threshold` the action requires the typed `acknowledgement`; with no plan or content for `occurrence_opened` the fact still commits and `notice.reason` names `no_plan`/`no_content` ("No trigger notice will send."). Creates a slot-less trigger instance when the trigger fires and reports any plan-allowance shortfall in `notice.shortfall`. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: {
              'application/json': { schema: ref('MarkOccurrenceOpen') },
            },
          },
          responses: {
            201: json('The opened fact and trigger notice result.', 'MarkOccurrenceOpenResult'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/open-schedule': {
        parameters: [idParam('eventId'), idParam('occurrenceId')],
        put: {
          summary: 'Set an explicit future scheduled open instant',
          description:
            'Appends a `scheduled` open fact with a future-only instant (validated server-side; past or equal instants answer `422 scheduled_open_in_past`). The notification tick fires the scheduled open at that instant on an active non-cancelled occurrence. No default schedule is ever created. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SetScheduledOpen') } },
          },
          responses: {
            200: json(
              'The occurrence opened state with the scheduled instant.',
              'OccurrenceOpenState',
            ),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
        delete: {
          summary: 'Clear the explicit scheduled open instant',
          description:
            'Appends a `scheduled_cleared` fact; idempotent when no schedule is active. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          responses: {
            200: json(
              'The occurrence opened state with no scheduled instant.',
              'OccurrenceOpenState',
            ),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/open/void': {
        parameters: [idParam('eventId'), idParam('occurrenceId')],
        post: {
          summary: 'Void the current occurrence opening with a reason',
          description:
            'Appends an `opening_voided` fact (actor, at, required reason) and suppresses the pending `occurrence_opened` trigger if it has not fanned out (`suppressedInstance: true`). A sent notice cannot be unsent; no second automatic notice follows and re-opening after a void does not notify again in v1. Repeated void is idempotent. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('VoidOccurrenceOpen') } },
          },
          responses: {
            200: json(
              'The voided state and whether a pending instance was suppressed.',
              'VoidOccurrenceOpenResult',
            ),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/sub-activities': {
        parameters: [idParam('eventId'), idParam('occurrenceId')],
        get: {
          summary: "List an occurrence's sub-activities",
          description:
            'Occurrence-owned children with their inherited venue, ordered by start time. `Cache-Control: no-store`.',
          responses: {
            200: json('The sub-activity list.', 'SubActivityList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Create a sub-activity on an occurrence',
          description:
            'Creates a `scheduled` child with a required name and start time and optional end time (must be after start), actor/timestamps and inherited venue. Allowed on draft or active events; archived events and cancelled occurrences are read-only. No automatic change notice and no trigger for a start already in the past. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SubActivityCreate') } },
          },
          responses: {
            201: json('The created sub-activity.', 'SubActivity'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/sub-activities/{subActivityId}': {
        parameters: [idParam('eventId'), idParam('occurrenceId'), idParam('subActivityId')],
        patch: {
          summary: 'Edit a scheduled sub-activity',
          description:
            'Edits name, start time or end time. Retiming before the start retimes the tick job; a start set after its instant records no trigger. A cancelled sub-activity is read-only (`409 sub_activity_cancelled`). `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('SubActivityUpdate') } },
          },
          responses: {
            200: json('The updated sub-activity.', 'SubActivity'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/sub-activities/{subActivityId}/cancel': {
        parameters: [idParam('eventId'), idParam('occurrenceId'), idParam('subActivityId')],
        post: {
          summary: 'Cancel a sub-activity',
          description:
            'Sets status `cancelled` with actor/at and optional reason; a cancelled sub-activity never fires `activity_start` and is idempotent. No automatic change notice is sent in v1. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: { 'application/json': { schema: ref('SubActivityCancel') } },
          },
          responses: {
            200: json('The cancelled sub-activity.', 'SubActivity'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/media': {
        parameters: [idParam('eventId'), idParam('occurrenceId')],
        get: {
          summary: "List an occurrence's media items",
          description:
            'All media items owned by the occurrence or its sub-activities, including drafts and withdrawn history, with token URLs and the per-item `allowVerifiedAnonymous` flag (default false). `Cache-Control: no-store`.',
          responses: {
            200: json('The occurrence media list.', 'OccurrenceMediaList'),
            401: unauthorized,
            404: notFound,
          },
        },
        post: {
          summary: 'Create a draft occurrence media item (link or PDF)',
          description:
            'A JSON body creates a draft HTTPS `link` (max 2048 chars, validated, never fetched). An `application/pdf` raw body (max 10 MiB, `%PDF-` magic bytes sniffed) creates a draft PDF with metadata in query parameters (`title`, `description`, `subActivityId`, `visibleUntil`, `copyToFutureOccurrences`). Overflowing PDFs answer `413 pdf_too_large`, non-PDFs `400 unsupported_pdf`. `copyToFutureOccurrences: true` creates separate draft rows with their own tokens for future scheduled non-cancelled occurrences. Archived events and cancelled occurrences are read-only (`409`). `Cache-Control: no-store`.',
          parameters: [
            actorHeader,
            { name: 'title', in: 'query', schema: { type: 'string' } },
            { name: 'description', in: 'query', schema: { type: 'string' } },
            { name: 'subActivityId', in: 'query', schema: { type: 'string' } },
            { name: 'visibleUntil', in: 'query', schema: { type: 'string', format: 'date-time' } },
            { name: 'copyToFutureOccurrences', in: 'query', schema: { type: 'boolean' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: ref('OccurrenceMediaCreate') },
              'application/pdf': { schema: { type: 'string', format: 'binary' } },
            },
          },
          responses: {
            201: json('The created draft item.', 'OccurrenceMediaMutationResult'),
            400: badRequest,
            401: unauthorized,
            404: notFound,
            409: conflict,
            413: problem('The PDF exceeds the 10 MiB limit (pdf_too_large).'),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/media/{mediaId}': {
        parameters: [idParam('eventId'), idParam('occurrenceId'), idParam('mediaId')],
        patch: {
          summary: 'Edit occurrence media metadata',
          description:
            'Edits title, description (max 280 chars), sub-activity ownership, `visibleUntil` or the per-item `allowVerifiedAnonymous` flag. Every item response carries `allowVerifiedAnonymous`; a flag change records actor/time and appends an audit event. Editing posted metadata never retriggers `media_posted`; a replacement keeps the flag and actor/time, while copy-to-future rows start off. Draft events allow flag preparation; a withdrawn item is read-only (`409 media_withdrawn`); archived events and cancelled occurrences are `409 event_archived`/`409 occurrence_cancelled`; a non-shared (member-scoped) or member-date occurrence is `422 occurrence_not_eligible`. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: true,
            content: { 'application/json': { schema: ref('OccurrenceMediaPatch') } },
          },
          responses: {
            200: json('The updated item.', 'OccurrenceMediaMutationResult'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/access-codes': {
        parameters: [idParam('eventId'), idParam('occurrenceId')],
        get: {
          summary: "List an occurrence's event access codes",
          description:
            'Newest-first access-code metadata (`id`, `occurrenceId`, derived `status` active/expired/voided, issuer, issue/expiry, void actor/time/optional reason, aggregate redemption count, last redeemed timestamp and `codeHint` masked `NN***N` such as `48***1`, or `null` for pre-existing legacy rows which clients display as `******`); never the plaintext code or hash. Unknown or mismatched occurrence `404 not_found`; non-shared (member-scoped) or member-date occurrence `422 occurrence_not_eligible`; draft/active/archived/cancelled occurrences return their readable history. `Cache-Control: no-store`.',
          responses: {
            200: json('The access-code list.', 'OccurrenceAccessCodeList'),
            401: unauthorized,
            404: notFound,
            422: validation,
          },
        },
        post: {
          summary: 'Issue an occurrence event access code',
          description:
            'Issues one occurrence-scoped six-digit code (`201` `{ code: "NNNNNN", item }`) with the full plaintext shown once only; `item.codeHint` carries the masked `NN***N` display hint (e.g. `48***1`) and the code is stored only as `HMAC-SHA-256(USSD_CODE_PEPPER, "event-access:" || code)` lowercase hex plus that hint, never the plaintext. Default expiry is the occurrence end in the event timezone; `expiresAt` must be a future instant no later than occurrence end + 7 days, and is required when issuing after the occurrence end. Atomically voids any active code on the occurrence with `void_reason = "superseded"` and appends `code_superseded`/`code_issued` audit rows. Shared, non-member-date, non-cancelled occurrence of an active event only: `409 event_archived`, `409 occurrence_cancelled`, `409 event_not_active`, `422 occurrence_not_eligible`, bad expiry `422 validation_error`. `X-Actor-Id` required; no per-officer authorization. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: {
              'application/json': { schema: ref('OccurrenceAccessCodeIssue') },
            },
          },
          responses: {
            201: json(
              'The six-digit plaintext code (shown once) and its metadata.',
              'OccurrenceAccessCodeIssueResult',
            ),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/access-codes/{codeId}/void': {
        parameters: [idParam('eventId'), idParam('occurrenceId'), idParam('codeId')],
        post: {
          summary: 'Void an active occurrence event access code',
          description:
            'Sets `voidedAt`, `voidedBy` and the optional trimmed `reason` (1–500 chars), appends a `code_voided` audit row and returns the `OccurrenceAccessCode` including its masked `codeHint` (or `null` for a legacy row). Allowed on archived/cancelled occurrence history as safe revocation; an already-voided or expired code answers `409 code_not_active`; unknown or wrong-occurrence code `404 not_found`; non-shared (member-scoped) or member-date occurrence `422 occurrence_not_eligible`. `X-Actor-Id` required; `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: {
              'application/json': { schema: ref('OccurrenceAccessCodeVoid') },
            },
          },
          responses: {
            200: json('The voided access code.', 'OccurrenceAccessCode'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/media/{mediaId}/replace': {
        parameters: [idParam('eventId'), idParam('occurrenceId'), idParam('mediaId')],
        post: {
          summary: 'Replace media content with a new immutable revision under the same token',
          description:
            'Appends revision n+1 under the stable item token (JSON `linkUrl` or raw `application/pdf` with optional `title`/`description` query parameters) without retriggering `media_posted`. Old revisions remain stored and immutable. `Cache-Control: no-store`.',
          parameters: [
            actorHeader,
            { name: 'title', in: 'query', schema: { type: 'string' } },
            { name: 'description', in: 'query', schema: { type: 'string' } },
          ],
          requestBody: {
            required: true,
            content: {
              'application/json': { schema: ref('OccurrenceMediaReplace') },
              'application/pdf': { schema: { type: 'string', format: 'binary' } },
            },
          },
          responses: {
            200: json('The item at its new revision.', 'OccurrenceMediaMutationResult'),
            400: badRequest,
            401: unauthorized,
            404: notFound,
            409: conflict,
            413: problem('The PDF exceeds the 10 MiB limit (pdf_too_large).'),
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/media/{mediaId}/post': {
        parameters: [idParam('eventId'), idParam('occurrenceId'), idParam('mediaId')],
        post: {
          summary: 'Post a draft occurrence media item',
          description:
            'Publishes the item (`posted_at`/`posted_by` set) and fires `media_posted` once, creating a slot-less trigger instance when the event is active, a plan revision is in force and the frozen template has `media_posted` content. Needs an active event and non-cancelled occurrence; allowed before or after the occurrence end. Above `sms_confirm_threshold` requires the typed `acknowledgement`. Repeated Post is idempotent and sends nothing new; with no plan/content the publication commits and `notice` says "No trigger notice will send."; a plan-allowance shortfall is named in `notice.shortfall` while the publication still commits. `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: { 'application/json': { schema: ref('OccurrenceMediaPost') } },
          },
          responses: {
            200: json(
              'The posted item and trigger notice result.',
              'OccurrenceMediaMutationResult',
            ),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/events/{eventId}/occurrences/{occurrenceId}/media/{mediaId}/withdraw': {
        parameters: [idParam('eventId'), idParam('occurrenceId'), idParam('mediaId')],
        post: {
          summary: 'Withdraw a posted occurrence media item',
          description:
            'Marks the item `withdrawn` with actor/at and optional reason; the capability token stops serving immediately (410) and the member listing excludes it. Idempotent; history and bytes are retained. Only a posted item can be withdrawn (`409 media_not_published` for a draft). `Cache-Control: no-store`.',
          parameters: [actorHeader],
          requestBody: {
            required: false,
            content: { 'application/json': { schema: ref('OccurrenceMediaWithdraw') } },
          },
          responses: {
            200: json('The withdrawn item.', 'OccurrenceMediaMutationResult'),
            401: unauthorized,
            404: notFound,
            409: conflict,
            422: validation,
          },
        },
      },

      '/v1/members/{memberNo}/occurrences/{occurrenceId}/media': {
        parameters: [memberNoParam, idParam('occurrenceId')],
        get: {
          summary: 'List occurrence media available to a member at the occurrence date',
          description:
            "Member-scoped read (bearer-authenticated; anonymous callers have no listing). Evaluates the event audience at the occurrence date for the member, and for an under-18 member's direct guardian per A-4 (only the direct `guardian` edge). Hidden, cancelled, archived or member-date occurrences answer the same 404. Returns only published non-expired items with `url` the full `/m/{token}` path, `shortUrl` the absolute shortened first-party link `https://<short-host>/<10-char code>` and `shortToken` the 10-character Crockford base32 code (top 50 token bits, 0-9 + letters excluding I/L/O/U; input case-insensitive, I/L->1, O->0, hyphens ignored); never exposes other members' data. `Cache-Control: no-store`.",
          responses: {
            200: json('The member-visible occurrence media.', 'MemberOccurrenceMedia'),
            401: unauthorized,
            404: notFound,
          },
        },
      },

      '/m/{token}': {
        parameters: [
          {
            name: 'token',
            in: 'path',
            required: true,
            schema: { type: 'string', pattern: '^[a-f0-9]{16,64}$' },
          },
        ],
        get: {
          summary: 'Public occurrence-media capability route',
          description:
            'The public, unauthenticated capability route outside `/v1`: the unguessable token (full 64-hex or legacy 16-hex prefix) is the only credential and the response never carries member data. A live PDF streams with `Content-Type: application/pdf`, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff` and `Cache-Control: private, no-store`. A live link answers `302` to the stored HTTPS target with `Cache-Control: no-store` after a live token check. Withdrawn or expired items answer `410`; unknown, draft, cancelled-occurrence or archived-event tokens answer `404`. Both `/m/*` and the configured short-host root route share one live resolver and one per-client-IP fixed-window rate limiter (60 requests/min/IP, Postgres-backed with key `m:<ip>`, counting 200/302/404/410 equally; over the limit answers `429 rate_limited` with `Cache-Control: no-store` and never echoes the token).',
          security: [],
          responses: {
            200: {
              description: 'The PDF bytes.',
              headers: {
                'Content-Type': { schema: { type: 'string', enum: ['application/pdf'] } },
                'Content-Disposition': { schema: { type: 'string', enum: ['attachment'] } },
                'X-Content-Type-Options': { schema: { type: 'string', enum: ['nosniff'] } },
                'Cache-Control': { schema: { type: 'string', enum: ['private, no-store'] } },
              },
              content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
            },
            302: {
              description: 'Redirect to the stored HTTPS link target.',
              headers: {
                Location: { schema: { type: 'string' } },
                'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
              },
            },
            404: notFound,
            410: problem('The media is withdrawn or expired (media_gone).'),
            429: problem('Too many media requests from this address (rate_limited).'),
          },
        },
      },

      '/{code}': {
        parameters: [
          {
            name: 'code',
            in: 'path',
            required: true,
            description:
              'A 10-character Crockford base32 code (50 bits from the token prefix); input is case-insensitive, with I/L->1, O->0 and hyphens ignored.',
            schema: { type: 'string', pattern: '^[0-9A-Za-z-]{10,20}$' },
          },
        ],
        get: {
          summary: 'Shortened first-party occurrence-media capability route (short host only)',
          description:
            'Served only at the root of the configured `MEDIA_SHORT_BASE_URL` short host (never under `/m`): decodes the 10-character Crockford base32 code to its 50-bit value, looks up the 12-hex token prefix (at most two rows) and verifies the full re-encoded code before running the same live resolver, statuses and headers as `/m/{token}`. Invalid alphabet or length answers `404 media_not_found`. The same per-client-IP limiter answers `429 rate_limited` with `no-store`. Reserved paths (`/v1`, `/m`, `/auth`, `/gateway`, static/SPA paths) are never handled here.',
          security: [],
          responses: {
            200: {
              description: 'The PDF bytes.',
              headers: {
                'Content-Type': { schema: { type: 'string', enum: ['application/pdf'] } },
                'Content-Disposition': { schema: { type: 'string', enum: ['attachment'] } },
                'X-Content-Type-Options': { schema: { type: 'string', enum: ['nosniff'] } },
                'Cache-Control': { schema: { type: 'string', enum: ['private, no-store'] } },
              },
              content: { 'application/pdf': { schema: { type: 'string', format: 'binary' } } },
            },
            302: {
              description: 'Redirect to the stored HTTPS link target.',
              headers: {
                Location: { schema: { type: 'string' } },
                'Cache-Control': { schema: { type: 'string', enum: ['no-store'] } },
              },
            },
            404: notFound,
            410: problem('The media is withdrawn or expired (media_gone).'),
            429: problem('Too many media requests from this address (rate_limited).'),
          },
        },
      },
    },
  };
}
