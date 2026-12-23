import { createHash } from 'node:crypto';
import { z } from 'zod';

/**
 * The notification plan's wire contract (member-registrations-event-notifications.md
 * N-2, N-3, N-7, N-12, N-14).
 *
 * Zod is the contract and OpenAPI is generated from it (AGENTS §11). Two rules
 * live outside the schema because they need the event or the defaults: the
 * kind/anchor pairing (FR-3), and the duplicate-instant check, which resolves the
 * slots against the event's occurrences in its own timezone.
 */

export const NOTIFICATION_SLOT_KINDS = ['announce', 'reminder', 'starts', 'last'] as const;
export type NotificationSlotKind = (typeof NOTIFICATION_SLOT_KINDS)[number];

/**
 * The occurrence trigger kinds (member-registrations-event-occurrence-media.md
 * Q1–Q3, Q13): slot-less instances in the same engine, with their own template
 * content, mute/suppression kinds and skip/cadence classification.
 */
export const NOTIFICATION_TRIGGER_KINDS = [
  'occurrence_opened',
  'activity_start',
  'media_posted',
] as const;
export type NotificationTriggerKind = (typeof NOTIFICATION_TRIGGER_KINDS)[number];

/** Every kind a template revision or send-control axis may carry. */
export const NOTIFICATION_CONTENT_KINDS = [
  ...NOTIFICATION_SLOT_KINDS,
  ...NOTIFICATION_TRIGGER_KINDS,
] as const;
export type NotificationContentKind = (typeof NOTIFICATION_CONTENT_KINDS)[number];

/** Every instance kind: the four slots, the change notice and the three triggers. */
export const NOTIFICATION_INSTANCE_KINDS = [...NOTIFICATION_CONTENT_KINDS, 'change'] as const;
export type NotificationInstanceKind = (typeof NOTIFICATION_INSTANCE_KINDS)[number];

/**
 * The kinds a mute may be narrowed to (N-10, FR-27; event-occurrence-media Q13).
 * The set is every muteable content kind: a `change` notice is never muteable,
 * so a narrowed mute never suppresses one.
 */
export const NOTIFICATION_MUTE_KINDS = NOTIFICATION_CONTENT_KINDS;
export type NotificationMuteKind = NotificationContentKind;

/**
 * How the member authorised a preference write (FR-50). The lift wire also
 * carries `ussd_code` - a member's own handset action, which records no pair
 * and leaves no live row - but an officer's create pair is these two only.
 */
export const NOTIFICATION_AUTHORISATION_VIAS = ['in_person', 'phone'] as const;
export type NotificationAuthorisationVia = (typeof NOTIFICATION_AUTHORISATION_VIAS)[number];

/** What a reason's sentence is about (FR-83): the date, a kind, or the whole plan. */
export const NOTIFICATION_CHANGE_REASON_ABOUTS = [
  'date',
  ...NOTIFICATION_SLOT_KINDS,
  'plan',
] as const;
export type NotificationChangeReasonAbout = (typeof NOTIFICATION_CHANGE_REASON_ABOUTS)[number];

export const NOTIFICATION_SLOT_ANCHORS = [
  'revision',
  'event_start',
  'event_end',
  'occurrence_start',
  'occurrence_end',
] as const;
export type NotificationSlotAnchor = (typeof NOTIFICATION_SLOT_ANCHORS)[number];

export const NOTIFICATION_CHANNELS = ['email', 'whatsapp', 'sms', 'ussd'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

/** The delivery channels; `ussd` is the inbox body and never a delivery. */

export const NOTIFICATION_OFFSET_MINUTES = { min: -20160, max: 20160 } as const;
export const NOTIFICATION_MAX_SLOTS = 20;

const offsetMinutesSchema = z
  .number()
  .int()
  .min(NOTIFICATION_OFFSET_MINUTES.min)
  .max(NOTIFICATION_OFFSET_MINUTES.max);

export const notificationSlotInputSchema = z.object({
  kind: z.enum(NOTIFICATION_SLOT_KINDS),
  anchor: z.enum(NOTIFICATION_SLOT_ANCHORS),
  offsetMinutes: offsetMinutesSchema,
});

export const notificationSlotsInputSchema = z
  .array(notificationSlotInputSchema)
  .min(1)
  .max(NOTIFICATION_MAX_SLOTS);

export type NotificationSlotInput = z.infer<typeof notificationSlotInputSchema>;

/**
 * Email is the only rich surface and its document is structured JSON, never
 * HTML (FR-15). The closed node set is checked by `validateEmailDocument`, so
 * this schema only insists on a JSON object: a string body is the client trying
 * to send HTML and is refused before it reaches the renderer.
 */
const emailDocumentSchema = z.record(z.string(), z.unknown());

/** A plan slot as the read serves it: the frozen `slotId` and the resolver's positions. */
export const notificationSlotSchema = notificationSlotInputSchema.extend({
  slotId: z.string(),
  sortOrder: z.number().int().min(0),
  positionInKind: z.number().int().min(1).max(NOTIFICATION_MAX_SLOTS).nullable(),
  kindCount: z.number().int().min(1).max(NOTIFICATION_MAX_SLOTS).nullable(),
  /** FR-22: this slot's derived design key (`<kind>-<positionInKind>`), on the plan read. */
  designKey: z.string().optional(),
  /** FR-22: how the slot resolves in its revision's design set, on the plan read. */
  designResolution: z.enum(['own', 'explicit_none', 'plan_default', 'text_only']).optional(),
});

/**
 * One entry of a plan revision's design set (FR-22, 0043): a design (`design`:
 * type, size, hash and public URL) or an explicit-none marker (`explicit_none`:
 * no type, size or URL — those fields are absent). Absent keys are not entries at
 * all: absence is inheritance, visible only in each slot's resolution.
 */
export const notificationPlanDesignSchema = z.object({
  key: z.string(),
  state: z.enum(['design', 'explicit_none']),
  contentType: z.enum(['image/webp', 'image/jpeg', 'image/png']).optional(),
  byteSize: z.number().int().positive().optional(),
  sha256: z.string().optional(),
  url: z.string().optional(),
  uploadedAt: z.string().optional(),
});

/** A revision's whole design set, as the plan read carries it (FR-22). */
export const notificationPlanDesignSetSchema = z.object({
  revision: z.number().int().positive(),
  designs: z.array(notificationPlanDesignSchema),
});

/** The reach read's answer (FR-22): the ceiling a design write states. */
export const notificationDesignReachSchema = z.object({
  futureSendCount: z.number().int().nonnegative(),
});

/**
 * FR-46's typed acknowledgement: the officer's own note that the instant a
 * `starts` send would defer is the instant they meant. It is stored on the plan
 * revision and read back by the plan read.
 */
export const notificationAcknowledgementSchema = z.object({ note: z.string() }).strict();

/** The write shape: a note the officer typed, trimmed and bounded. */
export const notificationAcknowledgementInputSchema = z
  .object({ note: z.string().trim().min(1).max(500) })
  .strict();

export const notificationRevisionSchema = z.object({
  revision: z.number().int().positive(),
  status: z.enum(['in_force', 'superseded', 'cancelled']),
  /** The frozen template revision this plan revision materialised from (FR-12). */
  templateId: z.string(),
  templateRevision: z.number().int().positive(),
  madeInForceAt: z.string().nullable(),
  madeInForceBy: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  cancelledBy: z.string().nullable(),
  cancelReason: z.string().nullable(),
  /** FR-46: the acknowledgement this revision carries, when one was required. */
  acknowledgement: notificationAcknowledgementSchema.nullable(),
});

/**
 * FR-99: the event's coverage is derived at read and never stored. **covered**
 * when a revision is in force; **held** when an offerable match exists and an
 * opening's structural checks would refuse it; **waiting** when a match exists
 * but no revision is in force (not ready yet, or ready to open); **uncovered**
 * when no head scope selects the event. A **cancelled** plan reads its plan
 * state, never a coverage word, so the value is null there - the wire carries
 * `null` rather than a fifth word, which is the build round's choice where the
 * spec names only the four words.
 */
export const NOTIFICATION_COVERAGE_STATES = ['covered', 'held', 'waiting', 'uncovered'] as const;

/**
 * Why the coverage state is what it is (FR-80, FR-99). The held reasons are the
 * structural opening faults plus the event-level fact a **series unarchive**
 * holds on (`event_has_no_future_occurrence`, FR-98); the three waiting reasons
 * are FR-80's caption branches, which the read's matching entries also carry.
 */
export const NOTIFICATION_COVERAGE_REASONS = [
  'duplicate_slot_time',
  'cadence_too_coarse',
  'event_has_no_future_occurrence',
  'template_not_ready',
  'template_archived',
  'template_ready_to_open',
] as const;

export const notificationCoverageSchema = z.enum(NOTIFICATION_COVERAGE_STATES);
export const notificationCoverageReasonSchema = z.enum(NOTIFICATION_COVERAGE_REASONS);
export type NotificationCoverage = z.infer<typeof notificationCoverageSchema>;
export type NotificationCoverageReason = z.infer<typeof notificationCoverageReasonSchema>;

/** A template the event's scope selects, with the readiness the pick reads (FR-79, FR-80). */
export const notificationPlanMatchingTemplateSchema = z.object({
  id: z.string(),
  name: z.string(),
  description: z.string(),
  archived: z.boolean(),
  /** The newest ready revision; null when the template has none. */
  readyRevision: z.number().int().positive().nullable(),
});

/** The frozen pair, named by the template record's live labels (FR-12, FR-97). */
export const notificationPlanTemplateSchema = z.object({
  id: z.string(),
  revision: z.number().int().positive(),
  name: z.string(),
  description: z.string(),
});

/**
 * The plan read (N-15, FR-12, FR-63, FR-82, FR-97). An event with no revision
 * reads `not_revised`; the in-force revision is the one the plan page acts on.
 * `newerReadyRevision` names the newest ready revision of the frozen template
 * when the plan does not hold it, so Re-freeze answers "is there anything to
 * take" where the officer is.
 */
export const notificationPlanSchema = z.object({
  planId: z.string().nullable(),
  eventId: z.string(),
  /** The highest revision number, or 1 before the first revision. */
  revision: z.number().int().positive(),
  status: z.enum(['not_revised', 'in_force', 'cancelled']),
  template: notificationPlanTemplateSchema.nullable(),
  matchingTemplates: z.array(notificationPlanMatchingTemplateSchema),
  /**
   * FR-99: the derived coverage state and the reason it holds. `null` while a
   * cancelled plan reads its plan state (`status: 'cancelled'`); the reason is
   * non-null only for `held` and `waiting`.
   */
  coverage: notificationCoverageSchema.nullable(),
  coverageReason: notificationCoverageReasonSchema.nullable(),
  /** The newest ready revision of the frozen template, when newer than the frozen one. */
  newerReadyRevision: z.number().int().positive().nullable(),
  /**
   * FR-46: the acknowledgement the current revision carries, when a `starts`
   * send instant would have been deferred. Null when none was required.
   */
  acknowledgement: notificationAcknowledgementSchema.nullable(),
  slots: z.array(notificationSlotSchema),
  instances: z.array(z.lazy(() => notificationInstanceSchema)),
  /** FR-22 (0043): each revision's design set; the template's flier is gone. */
  designSets: z.array(notificationPlanDesignSetSchema),
  revisions: z.array(notificationRevisionSchema),
});

/** A revision's optional pick and typed acknowledgement (FR-46, FR-79, FR-85). */
export const notificationPlanRevisionInputSchema = z
  .object({
    templateId: z.string().uuid().optional(),
    /**
     * FR-46/N-3: the typed acknowledgement at the committing act. Required when
     * the act's SMS reach exceeds `sms_confirm_threshold`, or when a `starts`
     * send instant is deferred. `confirmed` retires: there is one field and one
     * rule (N-3).
     */
    acknowledgement: notificationAcknowledgementInputSchema.optional(),
  })
  .strict();

export type NotificationPlanRevisionInput = z.infer<typeof notificationPlanRevisionInputSchema>;

/**
 * FR-98: the opened-plan summary an activation carries when its publish opened
 * the plan - the frozen template, plan revision 1, the instances it materialised
 * and the SMS reach that act committed.
 */
export const notificationOpenedPlanSchema = z.object({
  templateId: z.string(),
  templateName: z.string(),
  templateRevision: z.number().int().positive(),
  revision: z.number().int().positive(),
  instanceCount: z.number().int().nonnegative(),
  /** The SMS messages the act commits, measured before materialisation (N-3). */
  smsReach: z.number().int().nonnegative(),
});

export type NotificationOpenedPlan = z.infer<typeof notificationOpenedPlanSchema>;

const smsRenderSchema = z.object({
  body: z.string(),
  encoding: z.enum(['gsm7', 'ucs2']),
  length: z.number().int().nonnegative(),
  segments: z.number().int().nonnegative(),
});

const ussdRenderSchema = z.object({
  body: z.string(),
  screens: z.array(z.string()),
  budget: z.number().int().positive(),
});

/** The deployed cadence, read-only (N-8, FR-41). `0` is continuous. */
export const notificationTriggerSchema = z.union([
  z.object({ kind: z.literal('continuous') }),
  z.object({ kind: z.literal('interval'), minutes: z.number().int().positive() }),
]);

export type NotificationTrigger = z.infer<typeof notificationTriggerSchema>;

export const notificationDefaultsSchema = z.object({
  slots: notificationSlotsInputSchema,
  churchName: z.string(),
  emailSignature: z.string(),
  emailReplyTo: z.string().nullable(),
  smsConfirmThreshold: z.number().int().nonnegative(),
  smsMaxSegments: z.number().int().min(1).max(10),
  whatsappTemplates: z.record(z.string(), z.string()),
  sendMode: z.enum(['always', 'window', 'daily']),
  sendFrom: z.string(),
  sendTo: z.string(),
  sendHour: z.string(),
  churchTimezone: z.string(),
  digestHour: z.string(),
  failureDigestTo: z.string().nullable(),
  failureDigestEnabled: z.boolean(),
  /** Deployment configuration, not an editable default. */
  trigger: notificationTriggerSchema,
  updatedAt: z.string().nullable(),
  updatedBy: z.string().nullable(),
});

const clockSchema = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/, 'must be a wall-clock time');

export const notificationDefaultsWriteSchema = z.object({
  slots: notificationSlotsInputSchema.optional(),
  churchName: z.string().trim().min(1).max(200).optional(),
  emailSignature: z.string().max(2000).optional(),
  emailReplyTo: z.string().email().nullable().optional(),
  smsConfirmThreshold: z.number().int().nonnegative().optional(),
  smsMaxSegments: z.number().int().min(1).max(10).optional(),
  whatsappTemplates: z.record(z.string(), z.string().min(1).max(120)).optional(),
  sendMode: z.enum(['always', 'window', 'daily']).optional(),
  sendFrom: clockSchema.optional(),
  sendTo: clockSchema.optional(),
  sendHour: clockSchema.optional(),
  churchTimezone: z.string().min(1).max(64).optional(),
  digestHour: clockSchema.optional(),
  failureDigestTo: z.string().email().nullable().optional(),
  failureDigestEnabled: z.boolean().optional(),
});

export type NotificationDefaultsWrite = z.infer<typeof notificationDefaultsWriteSchema>;
export type NotificationDefaults = z.infer<typeof notificationDefaultsSchema>;

// -- the send side (R3) -------------------------------------------------------

export const notificationInstanceSchema = z.object({
  id: z.string(),
  planId: z.string(),
  kind: z.enum(NOTIFICATION_INSTANCE_KINDS),
  revision: z.number().int().positive(),
  occurrenceDate: z.string().nullable(),
  /** Ceremony venue of the occurrence (venue-keyed same-day occurrences). */
  occurrenceVenue: z.string().nullable().optional(),
  /** Target member of a member-date occurrence; null on shared occurrences. */
  memberNo: z.string().nullable().optional(),
  memberName: z.string().nullable().optional(),
  sendAt: z.string(),
  deliveryAt: z.string().nullable(),
  status: z.enum(['scheduled', 'fanning_out', 'sent', 'cancelled', 'failed']),
  recipientCount: z.number().int().nonnegative(),
  sentCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  failedCount: z.number().int().nonnegative(),
  /** True when the slot carried no SMS body, so no inbox row was written (FR-84). */
  inboxSkipped: z.boolean(),
  /** The change notice this instance carries; null for a slot instance (FR-83). */
  noticeId: z.string().nullable(),
  /** Why the instance stopped, and who stopped it (FR-9, FR-90, FR-96). */
  cancellationCode: z
    .enum([
      'occurrence_cancelled',
      'kind_suppressed',
      'slot_suppressed',
      'plan_cancelled',
      'plan_allowance',
      'trigger_voided',
    ])
    .nullable(),
  cancellationReason: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  cancelledBy: z.string().nullable(),
});

/**
 * One queued change notice a plan cancel stopped, named in the response
 * (FR-18): its id, the date it was for, its title and the instant it would
 * have sent.
 */
export const notificationCancelledNoticeSchema = z
  .object({
    id: z.string(),
    /** The occurrence date the notice was for. */
    date: z.string(),
    title: z.string(),
    /** The instant the notice would have sent. */
    instant: z.string(),
  })
  .strict();

export const notificationCancelResultSchema = z.object({
  planId: z.string(),
  revision: z.number().int().positive(),
  status: z.literal('cancelled'),
  cancelledAt: z.string(),
  cancelledInstances: z.number().int().nonnegative(),
  /** FR-18: the officer's reason, stored on the revision's cancel stamp. */
  cancelReason: z.string(),
  /** FR-18: the queued notices the cancel stopped, each one named. */
  cancelledNotices: z.array(notificationCancelledNoticeSchema),
});

/**
 * The change-notice composer (FR-19, FR-83; owner, 2026-12-04).
 *
 * A notice is authored per date and held **client-side** under its draft id: the
 * draft write validates, renders with the synthetic sample recipient and returns
 * the document; the send carries that document back beside the id and the
 * `composeEtag`. Nothing is stored until the send, and the unique
 * `(plan_id, draft_id)` index is what makes a repeat send idempotent.
 */

/** The channels a notice drafts. `inbox` is the USSD screen sequence, never a delivery. */
export const NOTICE_DOCUMENT_CHANNELS = ['sms', 'inbox', 'email', 'whatsapp'] as const;
export type NoticeDocumentChannel = (typeof NOTICE_DOCUMENT_CHANNELS)[number];

/** One text channel's body; `{{atoms}}` stay unrendered until fan-out (FR-16). */
const noticeTextSchema = z.object({ text: z.string().min(1).max(4000) }).strict();

/**
 * A reason's authored content: **one body** for SMS and the inbox, an optional
 * email deviation with its own subject, and a WhatsApp binding by approved
 * template name plus the explicit name-to-slot map (FR-83). `{{reason}}` is
 * required in the body and in the email subject, and refused at the reason editor.
 */
export const notificationChangeReasonContentSchema = z
  .object({
    body: z.string().min(1).max(4000),
    email: z
      .object({
        subject: z.string().trim().min(1).max(200),
        body: z.string().min(1).max(8000).optional(),
      })
      .strict()
      .optional(),
    whatsapp: z
      .object({
        template: z.string().trim().min(1).max(120),
        /** Variable name -> its 1-based ordered body slot, one grammar with the templates. */
        parameterMap: z.record(z.string(), z.number().int().min(1).max(20)),
      })
      .strict()
      .optional(),
  })
  .strict();

/** The validated document a notice sends, one entry per channel it drafts. */
export const notificationNoticeDocumentSchema = z
  .object({
    sms: noticeTextSchema,
    inbox: noticeTextSchema,
    email: z
      .object({
        subject: z.string().trim().min(1).max(200),
        text: z.string().min(1).max(8000),
      })
      .strict(),
    whatsapp: z
      .object({
        template: z.string().trim().min(1).max(120),
        /** Ordered body parameters, 1..n with no gap; each may still carry atoms. */
        parameters: z.array(z.string().min(1).max(1024)).min(1).max(20),
      })
      .strict()
      .optional(),
  })
  .strict();

const occurrenceDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'must be a calendar date');

/**
 * The officer's authored content on the draft write: optional per channel, so a
 * compose from a reason sends only the sentence and the fields it overrides.
 */
export const notificationChangeAuthoredContentSchema = z
  .object({
    body: z.string().max(4000).optional(),
    email: z
      .object({
        subject: z.string().trim().min(1).max(200),
        body: z.string().min(1).max(8000).optional(),
      })
      .strict()
      .optional(),
    whatsapp: z
      .object({
        template: z.string().trim().min(1).max(120),
        parameterMap: z.record(z.string(), z.number().int().min(1).max(20)),
      })
      .strict()
      .optional(),
  })
  .strict();

export const notificationChangeDraftInputSchema = z
  .object({
    /** The client's own id, so a refresh keeps it; generated when absent. */
    draftId: z.string().uuid().optional(),
    occurrenceDate: occurrenceDateSchema,
    /** The reason template it started from; absent from scratch. */
    reasonId: z.string().uuid().optional(),
    /** The one reason sentence, substituted last into `{{reason}}` (FR-83). */
    reason: z.string().max(2000).optional(),
    /** The inbox title; defaults to the reason's label, then the event's name. */
    title: z.string().trim().min(1).max(200).optional(),
    /** The authored content; from a reason it overrides that reason per channel. */
    content: notificationChangeAuthoredContentSchema.optional(),
  })
  .strict();

/** What one channel would send to the sample recipient, for the dialog's panes. */
const noticeSampleSchema = z.object({
  /** FR-83's label: the dialog names the sample, never the member behind it. */
  recipient: z.literal('Sample recipient'),
  sms: smsRenderSchema,
  inbox: ussdRenderSchema,
  email: z.object({ subject: z.string(), text: z.string() }).strict(),
  whatsapp: z
    .object({ template: z.string(), parameters: z.array(z.string()) })
    .strict()
    .nullable(),
});

export const notificationChangeDraftResultSchema = z
  .object({
    draftId: z.string(),
    composeEtag: z.string(),
    /** The validated document, atoms unresolved; the send echoes it back. */
    document: notificationNoticeDocumentSchema,
    title: z.string(),
    sample: noticeSampleSchema,
  })
  .strict();

export const notificationChangeSendInputSchema = z
  .object({
    draftId: z.string().uuid(),
    composeEtag: z.string().min(16).max(128),
    occurrenceDate: occurrenceDateSchema,
    reasonId: z.string().uuid().optional(),
    reason: z.string().max(2000).optional(),
    title: z.string().trim().min(1).max(200),
    /** The document the draft write returned; re-validated here (FR-83). */
    document: notificationNoticeDocumentSchema,
    /** FR-19: a notice sends now by default; `with_plan` is the explicit choice. */
    timing: z.enum(['now', 'with_plan']).default('now'),
  })
  .strict();

export const notificationChangeResultSchema = z
  .object({
    noticeId: z.string(),
    /** False when this draft id had already been sent: the repeat returns the first row. */
    created: z.boolean(),
    instance: notificationInstanceSchema,
  })
  .strict();

/** The reason catalogue's write: one label and the channel-complete content. */
export const notificationChangeReasonInputSchema = z
  .object({
    label: z.string().trim().min(1).max(120),
    /** The officer asserts it; the register never derives it (FR-83). */
    about: z.enum(NOTIFICATION_CHANGE_REASON_ABOUTS),
    content: notificationChangeReasonContentSchema,
  })
  .strict();

export const notificationChangeReasonSchema = z
  .object({
    id: z.string(),
    label: z.string(),
    about: z.enum(NOTIFICATION_CHANGE_REASON_ABOUTS),
    content: notificationChangeReasonContentSchema,
    /**
     * FR-83 (2026-12-17): the sent notices that used this reason - the "Used in"
     * count the Reasons page lists. An unused reason reads 0, and a retired
     * reason keeps the count it earned.
     */
    usedInCount: z.number().int().min(0),
    /** A retired reason is never offered, and a sent notice keeps the text it sent. */
    retiredAt: z.string().nullable(),
    createdBy: z.string(),
    createdAt: z.string(),
    updatedBy: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export const notificationChangeReasonListSchema = z
  .object({
    reasons: z.array(notificationChangeReasonSchema),
    /** FR-83: the sent notices written from scratch, with no reason (`reason_id` null). */
    fromScratchCount: z.number().int().min(0),
  })
  .strict();

/**
 * What one sent change notice reached, per channel (FR-19, AC-92): the inbox
 * count is the written message rows, the three delivery channels count the
 * `sent` rows, and `recipients` is the instance's audience so the history can
 * read `email 121/128`. A notice that has not fanned out yet counts zero.
 */
export const notificationChangeNoticeCountsSchema = z
  .object({
    inbox: z.number().int().nonnegative(),
    email: z.number().int().nonnegative(),
    whatsapp: z.number().int().nonnegative(),
    sms: z.number().int().nonnegative(),
  })
  .strict();

/**
 * One row of the plan page's Change notices tab (AC-92): the notice's date,
 * title, timing, its instance's status with the per-channel counts, the reason
 * label (or the reason text it sent), its author and sent instant.
 *
 * `timing` is derived, never stored: the notice row has no timing column, so a
 * `with_plan` notice is one whose instance `send_at` is more than the
 * immediate-send tolerance past `published_at` (see the repository). A notice
 * whose plan was cancelled reads its instance's `cancelled` status.
 */
export const notificationChangeNoticeRowSchema = z
  .object({
    id: z.string(),
    occurrenceDate: z.string(),
    title: z.string(),
    timing: z.enum(['now', 'with_plan']),
    status: z.enum(['scheduled', 'fanning_out', 'sent', 'cancelled', 'failed']),
    counts: notificationChangeNoticeCountsSchema,
    /** The instance's audience; the denominator the per-channel counts sit beside. */
    recipients: z.number().int().nonnegative(),
    /** The reason's label, else the reason text the notice sent; null without either. */
    reason: z.string().nullable(),
    author: z.string(),
    /** The instant the notice was published (queued for a `with_plan` notice). */
    sentAt: z.string(),
  })
  .strict();

export const notificationChangeNoticeListSchema = z
  .object({ notices: z.array(notificationChangeNoticeRowSchema) })
  .strict();

/** The five statuses a delivery row stores (N-14). */
export const NOTIFICATION_DELIVERY_STATUSES = [
  'pending',
  'sending',
  'sent',
  'failed',
  'skipped',
] as const;
export type NotificationDeliveryStatus = (typeof NOTIFICATION_DELIVERY_STATUSES)[number];

/**
 * The status select's values (FR-49, N-12): the five stored statuses plus two
 * **derived** filters the list read maps rather than stores - `queued`
 * (`pending` ∪ `sending`) and `retryable` (`failed` with `transport_unavailable`,
 * the rows a retry can fix). A derived value is never a row's own status.
 */
export const NOTIFICATION_DELIVERY_STATUS_FILTERS = [
  ...NOTIFICATION_DELIVERY_STATUSES,
  'queued',
  'retryable',
] as const;
export type NotificationDeliveryStatusFilter =
  (typeof NOTIFICATION_DELIVERY_STATUS_FILTERS)[number];

export const notificationDeliverySchema = z.object({
  id: z.string(),
  instanceId: z.string(),
  memberId: z.string(),
  memberNo: z.string(),
  channel: z.enum(['email', 'sms', 'whatsapp']),
  routedVia: z.enum(['own', 'guardian']),
  contactId: z.string().nullable(),
  destinationMasked: z.string().nullable(),
  status: z.enum(NOTIFICATION_DELIVERY_STATUSES),
  /**
   * Every reason a delivery never reached the provider, as the row stores it:
   * the five live-preference skips and the two `0035` additions - a live
   * suppression and a cancelled date (FR-9, FR-96).
   */
  skipReason: z
    .enum([
      'channel_blocked',
      'life_event_opt_out',
      'event_muted',
      'period_muted',
      'cadence_filtered',
      'no_template',
      'no_contact',
      'event_suppressed',
      'occurrence_cancelled',
    ])
    .nullable(),
  attempts: z.number().int().nonnegative(),
  lastErrorCode: z
    .enum(['channel_unconfigured', 'transport_unavailable', 'provider_rejected'])
    .nullable(),
  sentAt: z.string().nullable(),
  createdAt: z.string(),
});

// -- the Notifications page's reads, replay and bulk retry (R3b) ---------------

/**
 * One range's four counts. They partition the deliveries — every row is exactly
 * one of them, `queued` being `pending` or `sending` — and a skipped delivery is
 * never counted as a failure, because a mute is the member's choice (FR-49).
 */
export const notificationCountsSchema = z.object({
  sent: z.number().int().nonnegative(),
  skipped: z.number().int().nonnegative(),
  failed: z.number().int().nonnegative(),
  /** `pending` plus `sending`. */
  queued: z.number().int().nonnegative(),
});

export const notificationChannelCountsSchema = notificationCountsSchema.extend({
  /** `ussd` is the inbox body and never a delivery. */
  channel: z.enum(['email', 'sms', 'whatsapp']),
});

/**
 * `GET /v1/notification-summary`: computed live from the deliveries, no rollup
 * (FR-49).
 *
 * `retryableFailed` is the part of `overall.failed` a retry can fix: a `failed`
 * row whose `lastErrorCode` is `transport_unavailable` (FR-45, FR-53). It labels
 * the `Retryable failures` filter and is a sub-count, so it does not join the
 * four-count partition - the counts stay `sent | skipped | failed | queued`.
 */
export const notificationSummarySchema = z.object({
  from: z.string(),
  to: z.string(),
  overall: notificationCountsSchema,
  /** A sub-count of `overall.failed`, never a fifth partition member. */
  retryableFailed: z.number().int().nonnegative(),
  channels: z.array(notificationChannelCountsSchema),
});

/**
 * One delivery row with the member and the event named: the cross-event grid's
 * row, and the drawer's Deliveries tab, which groups rows per event by
 * `eventId`. The destination stays masked, so a failed row is traced to the
 * person and never to a contact value (AC-53, FR-35).
 */
export const notificationDeliveryRowSchema = notificationDeliverySchema.extend({
  /** The member's name, beside `memberNo`. */
  displayName: z.string(),
  /** The event the delivery belongs to, which the grid's Event column names. */
  eventName: z.string(),
  /**
   * The event's id, so the drawer's Deliveries tab groups rows per event by a
   * stable key rather than the display name (FR-51).
   */
  eventId: z.string(),
  /**
   * The instance's kind: the slot the delivery came from (`announce`,
   * `reminder`, `starts`, `last`) or a `change` notice (FR-49, AC-53).
   */
  kind: z.enum(NOTIFICATION_INSTANCE_KINDS),
  /**
   * The member's read instant on the message this delivery's send recorded
   * (FR-51, AC-55): null until the member reads it, and null for a non-sent row
   * or a guardian-routed row that has no message of its own.
   */
  readAt: z.string().nullable(),
});

export const notificationDeliveryListSchema = z.object({
  items: z.array(notificationDeliveryRowSchema),
  nextCursor: z.string().optional(),
});

/**
 * One message in a member's inbox (FR-51, AC-55). `bodyText` is the rendered
 * body the member received: an event notification is a broadcast and not
 * private, so an officer may read it (owner, 2026-11-27). Reading this list
 * never sets `read_at` - only the member's own read does.
 */
export const notificationInboxMessageSchema = z.object({
  id: z.string(),
  /** `event` is a slot's broadcast; `system` is a notice with no event (N-14); `reminder` is a pledge reminder. */
  kind: z.enum(['event', 'system', 'reminder']),
  /** The derived title: the event name and slot kind, the system notice's title, or the event/offering label. */
  title: z.string(),
  /** The rendered body, as the text the member received. */
  bodyText: z.string(),
  eventId: z.string().nullable(),
  eventName: z.string().nullable(),
  instanceId: z.string().nullable(),
  /** The reminder the message came from (`reminder:<id>`); null for other kinds. */
  reminderId: z.string().nullable(),
  /** The instance kind the message came from; null for a system message. */
  slotKind: z.enum(NOTIFICATION_INSTANCE_KINDS).nullable(),
  /** The instant its instance was due, which the drawer dates the message by; null for a system message. */
  sentAt: z.string().nullable(),
  createdAt: z.string(),
  /** Null while unread; set only by the member's own read, never by this read. */
  readAt: z.string().nullable(),
});

/** Pending first, then read; cursor-paged and `Cache-Control: no-store`. */
export const notificationInboxListSchema = z.object({
  items: z.array(notificationInboxMessageSchema),
  nextCursor: z.string().optional(),
  /**
   * The whole inbox's pending total, on every page: the count is the member's
   * unread messages, not the pending rows in this window (N-10).
   */
  pendingCount: z.number().int().nonnegative(),
});

/**
 * A live mute or channel block. This is FR-44's one named exception: the
 * Notifications page lists who declined, because lifting one early means finding
 * the person who asked (AC-54).
 */
export const notificationPreferenceRowSchema = z.object({
  /** The row a lift revokes; the row is never deleted. */
  id: z.string(),
  kind: z.enum(['event_mute', 'period_mute', 'channel_block']),
  memberNo: z.string(),
  displayName: z.string(),
  /**
   * The member's gender, for the shared identity label (FR-22a). Null when the
   * register holds none; `undisclosed` is a value, not an absence.
   */
  gender: z.enum(['male', 'female', 'other', 'undisclosed']).nullable(),
  /** The member's age in completed UTC years; null without a date of birth. */
  age: z.number().int().nonnegative().nullable(),
  /**
   * The mute's stable scope id (`notification_mutes.scope_id`): the event or
   * period it covers. Null for a channel block, which covers a channel instead.
   */
  scopeId: z.string().nullable(),
  /** The scope's display name, never an id. Null for a channel block. */
  scope: z.string().nullable(),
  /** The blocked channel; null for a mute. */
  channel: z.enum(['email', 'sms', 'whatsapp']).nullable(),
  /**
   * The narrowing: the kinds this event mute covers (N-10, FR-27). Null is a
   * whole-event mute; a period mute and a channel block carry none.
   */
  kinds: z.array(z.enum(NOTIFICATION_MUTE_KINDS)).nullable(),
  /** When the mute or block ends; every one expires (N-10). */
  expiresAt: z.string(),
  /** How it was set, which the officer needs before lifting it. */
  source: z.enum(['ussd', 'admin']),
  /**
   * How the member authorised an officer's create, read from the pair its
   * `notification_preference_events` create row recorded (FR-50, FR-51). Null
   * for a member-set row (`source: 'ussd'`) and for a legacy officer row with
   * no recorded pair; a lift's pair never overwrites it.
   */
  authorisedVia: z.enum(NOTIFICATION_AUTHORISATION_VIAS).nullable(),
});

export const notificationPreferenceListSchema = z.object({
  items: z.array(notificationPreferenceRowSchema),
});

/**
 * `GET /v1/members/{memberNo}/notification-settings`: the drawer's cadence
 * line and its live mutes and blocks, in the same row shape the page's live
 * list uses so a lift names the same id (FR-51, AC-54). A member with no
 * settings row reads `all`, the default.
 */
export const memberNotificationSettingsSchema = z.object({
  memberNo: z.string(),
  displayName: z.string(),
  /** `all`, `essential` or `minimal` (FR-10). */
  cadence: z.enum(['all', 'essential', 'minimal']),
  /** When the cadence was last written; null while it is the default. */
  updatedAt: z.string().nullable(),
  /** Quiet window start (`HH:MM`, church timezone) and length 1-4; null is off. */
  quietFrom: z
    .string()
    .regex(/^([01]\d|2[0-3]):[0-5]\d$/)
    .nullable(),
  quietHours: z.number().int().min(1).max(4).nullable(),
  /** Persistent stop for member-date sends only (default false). */
  lifeEventOptOut: z.boolean(),
  /** That member's live `event_mute` and `period_mute` rows only. */
  mutes: z.array(notificationPreferenceRowSchema),
  /** That member's live `channel_block` rows only. */
  blocks: z.array(notificationPreferenceRowSchema),
});

/**
 * FR-50's lift, shared by the mute and block revokes. Both fields are required
 * here - a lift without them is not a lift - and land in
 * `notification_preference_events` with the actor and the time.
 */
export const notificationPreferenceRevokeInputSchema = z.object({
  /** How the member gave it: in person, by phone, or by USSD code. */
  authorisedVia: z.enum(['in_person', 'phone', 'ussd_code']),
  /** What the member said or gave, in their own words. */
  reference: z.string().trim().min(1),
});

/** The revoked row: revoked, never deleted, so `revokedAt` proves the lift. */
export const notificationPreferenceRevokeResultSchema = notificationPreferenceRowSchema.extend({
  revokedAt: z.string(),
  revokedBy: z.string(),
});

/**
 * The cadence write (N-10, FR-26): one of the three stored values. A value
 * outside the set is refused `422 invalid_cadence` at the member write route.
 */
export const notificationCadenceWriteSchema = z
  .object({
    cadence: z.enum(['all', 'essential', 'minimal']).optional(),
    quietFrom: z
      .string()
      .regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'must be a 24-hour time (HH:MM)')
      .nullable()
      .optional(),
    quietHours: z.number().int().min(1).max(4).nullable().optional(),
    lifeEventOptOut: z.boolean().optional(),
  })
  .strict()
  .superRefine((value, ctx) => {
    if (
      value.cadence === undefined &&
      value.quietFrom === undefined &&
      value.quietHours === undefined &&
      value.lifeEventOptOut === undefined
    ) {
      ctx.addIssue({
        code: 'custom',
        path: ['cadence'],
        message: 'supply at least one setting to update',
      });
    }
    if (value.quietFrom !== undefined || value.quietHours !== undefined) {
      const from = value.quietFrom;
      const hours = value.quietHours;
      if ((from === null || from === undefined) !== (hours === null || hours === undefined)) {
        ctx.addIssue({
          code: 'custom',
          path: ['quietHours'],
          message:
            'quietFrom and quietHours must be supplied together, or both null to turn quiet hours off',
        });
      }
    }
  });

export type NotificationCadenceWrite = z.infer<typeof notificationCadenceWriteSchema>;

/**
 * A mute write (N-10, FR-27): an event or a named period, for one of the three
 * durations. An unknown event or period is `422 event_not_found` /
 * `422 period_not_found` from the repository; an out-of-set `scopeType` or
 * `durationDays` is the same route's `invalid_scope_type` / `invalid_duration`.
 *
 * `kinds` narrows an **event** mute to a subset of the four muteable kinds:
 * kinds without an event scope (a period mute) are `422
 * invalid_mute_narrowing` and an empty list is `422 invalid_kinds`. All four
 * kinds is the whole event, and the repository stores it as no narrowing.
 *
 * The authorisation pair is the officer's record of how the member gave it
 * (FR-50). Both fields travel together: one without the other is the generic
 * `422 validation_error`, because a half pair is a malformed body rather than
 * a named refusal. A member's own USSD create sends neither.
 */
export const notificationMuteCreateSchema = z
  .object({
    scopeType: z.enum(['event', 'period']),
    scopeId: z.string().min(1),
    durationDays: z.union([z.literal(30), z.literal(90), z.literal(365)]),
    kinds: z.array(z.enum(NOTIFICATION_MUTE_KINDS)).optional(),
    authorisedVia: z.enum(NOTIFICATION_AUTHORISATION_VIAS).optional(),
    reference: z.string().trim().min(1).optional(),
  })
  .strict()
  .refine((value) => (value.authorisedVia === undefined) === (value.reference === undefined), {
    message: 'authorisedVia and reference must be sent together',
    path: ['authorisedVia'],
  });

export type NotificationMuteCreate = z.infer<typeof notificationMuteCreateSchema>;

/**
 * A channel-block write (N-10, FR-28). The reason is the member's own words,
 * trimmed and capped at 200 characters (`422 reason_too_long`); the write's
 * confirmation notice and its one best-effort send belong to the repository.
 *
 * A block is whole-channel: it carries no kinds and no narrowing (FR-28).
 * The authorisation pair travels as it does on a mute: both fields or
 * neither, and a half pair is the generic `422 validation_error`.
 */
export const notificationChannelBlockCreateSchema = z
  .object({
    channel: z.enum(['email', 'whatsapp', 'sms']),
    durationDays: z.union([z.literal(30), z.literal(90), z.literal(365)]),
    reason: z.string().trim().max(200).optional(),
    authorisedVia: z.enum(NOTIFICATION_AUTHORISATION_VIAS).optional(),
    reference: z.string().trim().min(1).optional(),
  })
  .strict()
  .refine((value) => (value.authorisedVia === undefined) === (value.reference === undefined), {
    message: 'authorisedVia and reference must be sent together',
    path: ['authorisedVia'],
  });

export type NotificationChannelBlockCreate = z.infer<typeof notificationChannelBlockCreateSchema>;

/** `POST .../notifications/read-all`: the number of messages this call marked (N-10). */
export const notificationReadAllResultSchema = z.object({
  marked: z.number().int().nonnegative(),
});

export type NotificationReadAllResult = z.infer<typeof notificationReadAllResultSchema>;

/**
 * `POST /v1/notification-digest`: the daily failure digest, sent once on demand
 * and audited with the actor (FR-33, AC-51). The recipient is masked (FR-35).
 */
export const notificationDigestResultSchema = z.object({
  recipient: z.string(),
  /** How many failed deliveries the digest listed. */
  failureCount: z.number().int().nonnegative(),
  sentAt: z.string(),
});

/** The new row a replay writes; the original is untouched (FR-52). */
export const notificationReplayResultSchema = notificationDeliverySchema.extend({
  /** The original delivery this row replayed. */
  replayOf: z.string(),
});

/** One call retries at most this many ids (FR-53). */
export const NOTIFICATION_MAX_BULK_RETRY = 100;

/**
 * The explicit ids the officer saw — never a filter. An id that is no longer
 * `failed`, or whose failure is terminal, comes back refused rather than being
 * silently retried (FR-53).
 *
 * `.max` is a contract statement, not the whole rule: a body carrying more than
 * 100 ids must be refused `422 batch_too_large`, not the generic
 * `validation_error`, so the handler owes that mapping (FR-53, AC-57).
 */
export const notificationBulkRetryInputSchema = z.object({
  ids: z.array(z.string()).min(1).max(NOTIFICATION_MAX_BULK_RETRY),
});

export const notificationBulkRetryRowSchema = z.object({
  id: z.string(),
  outcome: z.enum(['retried', 'refused']),
  /** Why the row was refused; null when it was retried. */
  reason: z.enum(['delivery_not_failed', 'delivery_not_retryable', 'not_found']).nullable(),
});

export const notificationBulkRetryResultSchema = z.object({
  retried: z.number().int().nonnegative(),
  refused: z.number().int().nonnegative(),
  results: z.array(notificationBulkRetryRowSchema),
});

export type NotificationCancelResult = z.infer<typeof notificationCancelResultSchema>;
export type NotificationCancelledNotice = z.infer<typeof notificationCancelledNoticeSchema>;
export type NotificationAcknowledgement = z.infer<typeof notificationAcknowledgementSchema>;
export type NotificationChangeDraftInput = z.infer<typeof notificationChangeDraftInputSchema>;
export type NotificationChangeDraftResult = z.infer<typeof notificationChangeDraftResultSchema>;
export type NotificationChangeSendInput = z.infer<typeof notificationChangeSendInputSchema>;
export type NotificationChangeResult = z.infer<typeof notificationChangeResultSchema>;
export type NotificationChangeReasonContent = z.infer<typeof notificationChangeReasonContentSchema>;
export type NotificationChangeReasonInput = z.infer<typeof notificationChangeReasonInputSchema>;
export type NotificationChangeAuthoredContent = z.infer<
  typeof notificationChangeAuthoredContentSchema
>;
export type NotificationChangeReason = z.infer<typeof notificationChangeReasonSchema>;
export type NotificationChangeReasonList = z.infer<typeof notificationChangeReasonListSchema>;
export type NotificationChangeNoticeRow = z.infer<typeof notificationChangeNoticeRowSchema>;
export type NotificationChangeNoticeList = z.infer<typeof notificationChangeNoticeListSchema>;
export type NotificationNoticeDocument = z.infer<typeof notificationNoticeDocumentSchema>;
export type NotificationInstance = z.infer<typeof notificationInstanceSchema>;
export type NotificationPlan = z.infer<typeof notificationPlanSchema>;
export type NotificationPlanMatchingTemplate = z.infer<
  typeof notificationPlanMatchingTemplateSchema
>;
export type NotificationPlanTemplate = z.infer<typeof notificationPlanTemplateSchema>;
export type NotificationPlanRevision = z.infer<typeof notificationRevisionSchema>;
export type NotificationDelivery = z.infer<typeof notificationDeliverySchema>;
export type NotificationCounts = z.infer<typeof notificationCountsSchema>;
export type NotificationSummary = z.infer<typeof notificationSummarySchema>;
export type NotificationDeliveryRow = z.infer<typeof notificationDeliveryRowSchema>;
export type NotificationInboxMessage = z.infer<typeof notificationInboxMessageSchema>;
export type NotificationInboxList = z.infer<typeof notificationInboxListSchema>;
export type NotificationPreferenceRow = z.infer<typeof notificationPreferenceRowSchema>;
export type MemberNotificationSettings = z.infer<typeof memberNotificationSettingsSchema>;
export type NotificationPreferenceRevokeInput = z.infer<
  typeof notificationPreferenceRevokeInputSchema
>;
export type NotificationPreferenceRevokeResult = z.infer<
  typeof notificationPreferenceRevokeResultSchema
>;
export type NotificationDigestResult = z.infer<typeof notificationDigestResultSchema>;
export type NotificationReplayResult = z.infer<typeof notificationReplayResultSchema>;
export type NotificationBulkRetryInput = z.infer<typeof notificationBulkRetryInputSchema>;
export type NotificationBulkRetryRow = z.infer<typeof notificationBulkRetryRowSchema>;
export type NotificationBulkRetryResult = z.infer<typeof notificationBulkRetryResultSchema>;

/** The plans landing's filter and row (FR-97, AC-106). */
export const NOTIFICATION_PLAN_LIST_STATES = [
  'all',
  'in_force',
  'not_revised',
  'cancelled',
] as const;
export type NotificationPlanListState = (typeof NOTIFICATION_PLAN_LIST_STATES)[number];

export const notificationPlansQuerySchema = z.object({
  state: z.enum(NOTIFICATION_PLAN_LIST_STATES).default('all'),
  q: z.string().trim().max(200).optional(),
});

export const notificationPlanRowSchema = z
  .object({
    eventId: z.string(),
    eventName: z.string(),
    /** The event's cycle, when it has one; the next occurrence otherwise. */
    eventCycle: z.string().nullable(),
    nextOccurrence: z.string().nullable(),
    state: z.enum(['in_force', 'not_revised', 'cancelled']),
    /** The in-force or cancelled instant, the chip's date. */
    statusAt: z.string().nullable(),
    /** The template record's live name and description beside the frozen revision. */
    templateName: z.string().nullable(),
    templateDescription: z.string().nullable(),
    templateRevision: z.number().int().positive().nullable(),
    nextSendAt: z.string().nullable(),
    nextSendKind: z.enum(NOTIFICATION_INSTANCE_KINDS).nullable(),
    audienceCount: z.number().int().nonnegative(),
  })
  .strict();

export const notificationPlanListSchema = z
  .object({
    items: z.array(notificationPlanRowSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

export type NotificationPlansQuery = z.infer<typeof notificationPlansQuerySchema>;
export type NotificationPlanRow = z.infer<typeof notificationPlanRowSchema>;
export type NotificationPlanList = z.infer<typeof notificationPlanListSchema>;

/** Send suppressions (FR-90..FR-94). The axes and their values are closed sets. */
export const suppressionAxisSchema = z.enum(['kind', 'slot', 'channel']);
export const suppressionKindSchema = z.enum(NOTIFICATION_CONTENT_KINDS);
export const suppressionChannelSchema = z.enum(['email', 'sms', 'whatsapp']);

export const eventNotificationSuppressionSchema = z.object({
  id: z.string(),
  eventId: z.string(),
  axis: suppressionAxisSchema,
  kind: suppressionKindSchema.nullable(),
  positionInKind: z.number().int().min(1).max(20).nullable(),
  channel: suppressionChannelSchema.nullable(),
  note: z.string().nullable(),
  createdBy: z.string(),
  createdAt: z.string(),
  revokedBy: z.string().nullable(),
  revokedAt: z.string().nullable(),
});

/** The body is lenient here; the route answers `422 suppression_invalid` itself. */
export const suppressionCreateInputSchema = z.object({
  axis: z.string(),
  kind: z.string().optional(),
  positionInKind: z.number().int().optional(),
  channel: z.string().optional(),
  note: z.string().max(280).optional(),
});

export type EventNotificationSuppression = z.infer<typeof eventNotificationSuppressionSchema>;
export type SuppressionCreateInput = z.infer<typeof suppressionCreateInputSchema>;

// -- the template library (N-15, FR-64..FR-89, 2026-12-02) --------------------
//
// Additive: the plan-scoped schemas above stay until R2 retires them with the
// plan write. One record is the authoring point; its revision carries scope,
// schedule and content, and its state is `draft | ready | superseded`.

/** The revision's readiness, which is the only state that moves on an existing row (FR-87). */
export const NOTIFICATION_TEMPLATE_STATES = ['draft', 'ready', 'superseded'] as const;
export type NotificationTemplateState = (typeof NOTIFICATION_TEMPLATE_STATES)[number];

/** The landing's filter. `archived` is derived from the record, never stored on a revision. */
export const NOTIFICATION_TEMPLATE_LIST_STATES = ['all', 'draft', 'ready', 'archived'] as const;
export type NotificationTemplateListState = (typeof NOTIFICATION_TEMPLATE_LIST_STATES)[number];

/** A row's derived state: `archived` wins, otherwise the head revision's readiness. */
export const NOTIFICATION_TEMPLATE_ROW_STATES = ['draft', 'ready', 'archived'] as const;
export type NotificationTemplateRowState = (typeof NOTIFICATION_TEMPLATE_ROW_STATES)[number];

/** The six Applies-to target types; `tag` is accepted here and refused at save (FR-89). */
export const NOTIFICATION_TEMPLATE_SCOPE_TARGET_TYPES = [
  'event',
  'period',
  'audience',
  'venueType',
  'weekday',
  'tag',
] as const;
export type NotificationTemplateScopeTargetType =
  (typeof NOTIFICATION_TEMPLATE_SCOPE_TARGET_TYPES)[number];

/**
 * 1-20 slots is a **publish** rule (`422 template_schedule_empty`); a draft may
 * be saved with none, so the bound is a maximum here and the minimum lives in
 * the description and the route (FR-70, FR-71).
 */
export const NOTIFICATION_TEMPLATE_MAX_SLOTS = 20;
export const NOTIFICATION_TEMPLATE_OFFSET_MINUTES = { min: -20160, max: 20160 } as const;

/**
 * The template's anchor set: `revision` replaces the plan's `publish`, because a
 * template is authored once and resolves its revision-anchored slots at the act
 * of revising, not at a publish (FR-70, AC-96).
 */
export const NOTIFICATION_TEMPLATE_SLOT_ANCHORS = [
  'revision',
  'event_start',
  'event_end',
  'occurrence_start',
  'occurrence_end',
] as const;
export type NotificationTemplateSlotAnchor = (typeof NOTIFICATION_TEMPLATE_SLOT_ANCHORS)[number];

/** One Applies-to target. The read resolves `label`; the write omits it (FR-65, FR-89). */
export const notificationTemplateScopeTargetSchema = z
  .object({
    type: z.enum(NOTIFICATION_TEMPLATE_SCOPE_TARGET_TYPES),
    /**
     * The target's id: an event, period, audience or tag id; for `venueType` one
     * of `auditorium | virtual | hybrid`; for `weekday` a `MON`-`SUN` code. The
     * ids are validated at publish, except `tag`, which save refuses (FR-88).
     */
    id: z.string().min(1).max(120),
    /** The display name a read resolves; never authored, so a rename is picked up. */
    label: z.string().optional(),
  })
  .strict();

export const notificationTemplateScopeSchema = z
  .object({
    /** No include rows means global (FR-65). */
    include: z.array(notificationTemplateScopeTargetSchema),
    exclude: z.array(notificationTemplateScopeTargetSchema),
  })
  .strict();

const templateOffsetMinutesSchema = z
  .number()
  .int()
  .min(NOTIFICATION_TEMPLATE_OFFSET_MINUTES.min)
  .max(NOTIFICATION_TEMPLATE_OFFSET_MINUTES.max);

/** A slot as the client writes it; `slotId` is server-assigned (FR-70). */
export const notificationTemplateScheduleSlotInputSchema = z
  .object({
    kind: z.enum(NOTIFICATION_SLOT_KINDS),
    anchor: z.enum(NOTIFICATION_TEMPLATE_SLOT_ANCHORS),
    offsetMinutes: templateOffsetMinutesSchema,
  })
  .strict();

/** A stored slot. `slotId` is read-only on the client and the key overrides hang on. */
export const notificationTemplateScheduleSlotSchema = notificationTemplateScheduleSlotInputSchema
  .extend({
    slotId: z.string(),
  })
  .strict();

export const notificationTemplateScheduleInputSchema = z
  .array(notificationTemplateScheduleSlotInputSchema)
  .max(NOTIFICATION_TEMPLATE_MAX_SLOTS);

export const notificationTemplateScheduleSchema = z
  .array(notificationTemplateScheduleSlotSchema)
  .max(NOTIFICATION_TEMPLATE_MAX_SLOTS);

const templateEmailPayloadSchema = z
  .object({
    subject: z.string().min(1).max(200),
    /** TipTap document, never HTML (FR-15). */
    body: emailDocumentSchema,
    /**
     * Optional on the **write** (FR-61): omitted, the save derives the plain-text
     * alternative from the body and records `bodyTextGenerated: true`. No
     * `min(1)` here - an emptied alternative must reach the save rule and be
     * refused `422 template_empty`, not `validation_error` - and the non-empty
     * rule applies on the read.
     */
    bodyText: z.string().optional(),
    /**
     * Accepted and ignored (FR-61, AC-72): the server derives the flag, so a
     * client echoing the content it just read back is not refused. A save drops
     * it through `storedContent` before the JSONB is written, so a client can
     * never assert `true` over an edited body.
     */
    bodyTextGenerated: z.boolean().optional(),
  })
  .strict();

/**
 * The email payload as a **read** serves it (FR-61, AC-72). `bodyText` is
 * required here, because the read is what the client renders, though it may be
 * empty while a draft was created with an untouched body; the save and publish
 * rules are what refuse an empty one. The flag is required too, and
 * `.default(false)` is what makes a row stored before the flag existed normalise
 * to "edited" instead of failing a strict parse.
 */
const templateEmailPayloadReadSchema = templateEmailPayloadSchema.extend({
  bodyText: z.string(),
  bodyTextGenerated: z.boolean().default(false),
});

const templateWhatsappPayloadSchema = z
  .object({
    /** The approved template's name. */
    templateName: z.string().min(1).max(120),
    /** Variable name -> its 1-based ordered body slot. */
    parameterMap: z.record(z.string(), z.number().int().min(1)),
  })
  .strict();

const templateTextPayloadSchema = z.object({ bodyText: z.string().min(1) }).strict();

/** One kind's payloads: `channel -> payload`, any subset of the four (FR-68). */
export const notificationTemplateKindContentSchema = z
  .object({
    email: templateEmailPayloadSchema.optional(),
    whatsapp: templateWhatsappPayloadSchema.optional(),
    sms: templateTextPayloadSchema.optional(),
    ussd: templateTextPayloadSchema.optional(),
  })
  .strict();

/** The same payloads on the read, with the email flag its stored rows may predate (FR-61). */
const notificationTemplateKindContentReadSchema = notificationTemplateKindContentSchema
  .extend({ email: templateEmailPayloadReadSchema.optional() })
  .strict();

/**
 * A revision's content: `kind -> channel -> payload`, with an optional
 * `slotId -> channel -> payload` override for a later slot of a kind (FR-68,
 * FR-70). There is no `default` and no cross-kind fallback (FR-69).
 */
export const notificationTemplateContentSchema = z
  .object({
    kinds: z.partialRecord(
      z.enum(NOTIFICATION_CONTENT_KINDS),
      notificationTemplateKindContentSchema,
    ),
    /** An override copies the inherited text and then stands alone. */
    slotOverrides: z.record(z.string(), notificationTemplateKindContentSchema).optional(),
  })
  .strict();

/**
 * The content as a read parses stored JSONB: the write shape, with each email
 * payload carrying its `bodyTextGenerated` flag (FR-61, AC-72). Only reads use
 * this - a save still validates the write shape above.
 */
export const notificationTemplateContentReadSchema = notificationTemplateContentSchema
  .extend({
    kinds: z.partialRecord(
      z.enum(NOTIFICATION_CONTENT_KINDS),
      notificationTemplateKindContentReadSchema,
    ),
    slotOverrides: z.record(z.string(), notificationTemplateKindContentReadSchema).optional(),
  })
  .strict();

/** The record: name, description and archived state; no content (FR-64, N-15). */
export const notificationTemplateRecordSchema = z
  .object({
    id: z.string(),
    /** Unique across the library, 1-120 characters. */
    name: z.string(),
    /** Trimmed, 1-60 characters. */
    description: z.string(),
    archivedAt: z.string().nullable(),
    archivedBy: z.string().nullable(),
    createdBy: z.string(),
    createdAt: z.string(),
    updatedBy: z.string(),
    updatedAt: z.string(),
  })
  .strict();

/** The revision: immutable in content except the state transition (FR-72). */
export const notificationTemplateRevisionSchema = z
  .object({
    revision: z.number().int().positive(),
    state: z.enum(NOTIFICATION_TEMPLATE_STATES),
    scope: notificationTemplateScopeSchema,
    schedule: notificationTemplateScheduleSchema,
    /** Parsed as a read, so a legacy email payload carries `bodyTextGenerated: false` (FR-61). */
    content: notificationTemplateContentReadSchema,
    createdBy: z.string(),
    createdAt: z.string(),
    updatedBy: z.string(),
    updatedAt: z.string(),
    publishedBy: z.string().nullable(),
    publishedAt: z.string().nullable(),
    /** The frozen compiled change summary; null until published (FR-87). */
    publishSummary: z.string().nullable(),
    /** The officer's publish reason, trimmed 1-500; null until published. */
    publishReason: z.string().nullable(),
    /** When a plan revision froze this one; null until then. */
    frozenAt: z.string().nullable(),
  })
  .strict();

/**
 * The detail read. `revisionCount` is the head number; `revisions` is newest
 * first, so the head is `revisions[0]` and a draft sits beside the ready one
 * that still serves (FR-87).
 */
export const notificationTemplateDetailSchema = notificationTemplateRecordSchema
  .extend({
    revisionCount: z.number().int().positive(),
    headRevision: notificationTemplateRevisionSchema,
    /** The newest ready revision, which materialisation freezes; null before the first publish. */
    readyRevision: notificationTemplateRevisionSchema.nullable(),
    revisions: z.array(notificationTemplateRevisionSchema),
  })
  .strict();

/** One landing row: the head's kinds and channels, the scope and the three counts (FR-77). */
export const notificationTemplateListRowSchema = z
  .object({
    id: z.string(),
    name: z.string(),
    description: z.string(),
    state: z.enum(NOTIFICATION_TEMPLATE_ROW_STATES),
    /** The head revision's number, which the landing shows as the revision count. */
    headRevision: z.number().int().positive(),
    /** The content kinds the head revision carries. */
    kinds: z.array(z.enum(NOTIFICATION_CONTENT_KINDS)),
    /** The content channels the head revision carries across every kind. */
    channels: z.array(z.enum(NOTIFICATION_CHANNELS)),
    scope: notificationTemplateScopeSchema,
    /** Events the scope selects, derived at read time (FR-66). */
    matchingEventCount: z.number().int().nonnegative(),
    /** Events whose plan revision is in force from this template. */
    inForceCount: z.number().int().nonnegative(),
    /** Those still frozen on a revision older than the newest ready one. */
    inForceOlderRevisionCount: z.number().int().nonnegative(),
    lastEditedAt: z.string(),
    archivedAt: z.string().nullable(),
  })
  .strict();

export const notificationTemplateListSchema = z
  .object({
    items: z.array(notificationTemplateListRowSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

/** The landing's filter: `state` is closed and `q` is matched server-side, never client-side. */
export const notificationTemplateListQuerySchema = z.object({
  state: z.enum(NOTIFICATION_TEMPLATE_LIST_STATES).default('all'),
  q: z.string().trim().max(200).optional(),
});

const templateNameSchema = z.string().trim().min(1).max(120);
const templateDescriptionSchema = z.string().trim().min(1).max(60);

/**
 * Create: the record and revision 1 as a **draft**, carrying the whole write
 * including the preset slots the client copied. There is no server-side
 * defaulting; an absent schedule is an empty draft (N-15, FR-76).
 */
export const notificationTemplateCreateSchema = z
  .object({
    name: templateNameSchema,
    description: templateDescriptionSchema,
    scope: notificationTemplateScopeSchema.optional(),
    schedule: notificationTemplateScheduleInputSchema.optional(),
    content: notificationTemplateContentSchema.optional(),
  })
  .strict();

/**
 * Save: the whole draft revision. `scope`, `schedule` and `content` are
 * required because a save replaces the revision; an empty `schedule` is how a
 * draft with no slots is expressed (FR-70, FR-88). Name and description are the
 * record's and stay optional so a revision-only save need not repeat them.
 */
export const notificationTemplateUpdateSchema = z
  .object({
    name: templateNameSchema.optional(),
    description: templateDescriptionSchema.optional(),
    scope: notificationTemplateScopeSchema,
    schedule: notificationTemplateScheduleInputSchema,
    content: notificationTemplateContentSchema,
  })
  .strict();

/**
 * The publish body (FR-87): the officer's required reason. The route maps a
 * missing, blank or over-500-character reason to `422 reason_required` /
 * `422 reason_too_long` rather than the generic validation error, and trims it
 * before it is stored.
 */
export const notificationTemplatePublishInputSchema = z
  .object({ publishReason: z.string() })
  .strict();

/** The summary's three section ids, in reading order. */
export const NOTIFICATION_PUBLISH_SUMMARY_SECTIONS = [
  'applies-to',
  'schedule',
  'messages',
] as const;

export const notificationTemplatePublishSummarySectionSchema = z
  .object({
    id: z.enum(NOTIFICATION_PUBLISH_SUMMARY_SECTIONS),
    title: z.string(),
    lines: z.array(z.string()),
  })
  .strict();

/** One frozen template revision still serving a plan, and how many plans hold it. */
export const notificationTemplatePublishPlanCountSchema = z
  .object({
    revision: z.number().int().positive(),
    count: z.number().int().nonnegative(),
  })
  .strict();

/**
 * `GET …/publish-preview` (FR-87): the compiled summary for the head draft
 * against the ready revision it would supersede, plus the in-force plan counts
 * the confirmation's consequence line states by revision.
 */
export const notificationTemplatePublishPreviewSchema = z
  .object({
    templateId: z.string(),
    /** The draft being published. */
    draftRevision: z.number().int().positive(),
    /** The ready revision it supersedes; null on a first publish. */
    baselineRevision: z.number().int().positive().nullable(),
    unchanged: z.boolean(),
    /** The same text the publish transaction will store frozen. */
    summary: z.string(),
    sections: z.array(notificationTemplatePublishSummarySectionSchema),
    inForce: z
      .object({
        total: z.number().int().nonnegative(),
        byRevision: z.array(notificationTemplatePublishPlanCountSchema),
      })
      .strict(),
    /** Q18: projected member-date sends across member-date events in scope. */
    projectedMemberDateSends: z.number().int().nonnegative(),
    /** True when projected member-date sends exceed the warning threshold. */
    memberDateSendWarning: z.boolean(),
    memberDateSendWarningThreshold: z.number().int().positive(),
  })
  .strict();

/** One event the scope selects; derived at read time, never stored (FR-66). */
export const notificationTemplateEventSchema = z
  .object({
    id: z.string(),
    eventNo: z.string(),
    name: z.string(),
    status: z.enum(['draft', 'active', 'archived']),
    nextOccurrence: z.string().nullable(),
  })
  .strict();

export const notificationTemplateEventListSchema = z
  .object({
    items: z.array(notificationTemplateEventSchema),
    total: z.number().int().nonnegative(),
  })
  .strict();

/** One event whose plan revision is in force from this template. */
export const notificationTemplateInForceRowSchema = z
  .object({
    eventId: z.string(),
    eventName: z.string(),
    eventStatus: z.enum(['draft', 'active', 'archived']),
    /** The frozen template revision the plan holds. */
    revision: z.number().int().positive(),
    inForceSince: z.string(),
  })
  .strict();

export const notificationTemplateInForceListSchema = z
  .object({
    items: z.array(notificationTemplateInForceRowSchema),
    total: z.number().int().nonnegative(),
    /** Events still frozen on a revision older than the newest ready one. */
    olderRevisionCount: z.number().int().nonnegative(),
    nextCursor: z.string().optional(),
  })
  .strict();

/** One slot rendered for one content channel (FR-78). */
export const notificationTemplatePreviewBlockSchema = z
  .object({
    slotId: z.string(),
    kind: z.enum(NOTIFICATION_SLOT_KINDS),
    anchor: z.enum(NOTIFICATION_TEMPLATE_SLOT_ANCHORS),
    offsetMinutes: z.number().int(),
    channel: z.enum(NOTIFICATION_CHANNELS),
    /** Email's subject; null on the other channels. */
    subject: z.string().nullable(),
    body: z.string(),
    /** The inbox's USSD screen sequence; empty on the other channels. */
    screens: z.array(z.string()),
    /** WhatsApp's flier header; null when the channel has none. */
    headerMediaUrl: z.string().nullable(),
    /** Email's rendered HTML as it sends; null on the other channels (FR-78). */
    html: z.string().nullable(),
    /**
     * WhatsApp's approved template name - the block draws its name beside the
     * ordered parameters and header; null on the other channels (FR-78).
     */
    templateName: z.string().nullable(),
  })
  .strict();

/**
 * One slot's resolution against the sample event (FR-78). `resolvedAt` is the
 * slot's **first** instant as UTC ISO-8601, a past instant included; the pair is
 * null together for the `revision` anchor, and `resolvedAt` alone is null for an
 * occurrence anchor with no live occurrence (`occurrenceCount` 0).
 */
/** One trigger kind rendered for one content channel with sample sub-activity/media values (Q14). */
export const notificationTemplateTriggerPreviewBlockSchema = z
  .object({
    kind: z.enum(NOTIFICATION_TRIGGER_KINDS),
    channel: z.enum(NOTIFICATION_CHANNELS),
    subject: z.string().nullable(),
    body: z.string(),
    screens: z.array(z.string()),
    html: z.string().nullable(),
    templateName: z.string().nullable(),
  })
  .strict();

export const notificationTemplatePreviewSlotSchema = z
  .object({
    slotId: z.string(),
    resolvedAt: z.string().datetime().nullable(),
    occurrenceCount: z.number().int().nonnegative().nullable(),
  })
  .strict();

export const notificationTemplatePreviewSchema = z
  .object({
    revision: z.number().int().positive(),
    /** The event the values came from; null when nothing matches the scope yet. */
    sampleEventId: z.string().nullable(),
    /** The sample event's series timezone; null when there is no sample (FR-78). */
    sampleEventTimezone: z.string().nullable(),
    /** One entry per schedule slot, in schedule order (FR-78). */
    slots: z.array(notificationTemplatePreviewSlotSchema),
    blocks: z.array(notificationTemplatePreviewBlockSchema),
    /** Trigger kinds defined on the revision, rendered with sample values (Q14). */
    triggers: z.array(notificationTemplateTriggerPreviewBlockSchema).optional(),
    counts: z
      .object({
        audience: z.number().int().nonnegative(),
        email: z.number().int().nonnegative(),
        whatsapp: z.number().int().nonnegative(),
        sms: z.number().int().nonnegative(),
        ussd: z.number().int().nonnegative(),
      })
      .strict(),
    /** The audience's shortest and longest name, measured (FR-78). */
    smsSegmentRange: z
      .object({
        min: z.number().int().nonnegative(),
        max: z.number().int().nonnegative(),
      })
      .strict(),
    /** Q18: projected member-date sends for the sample event (eligible audience × slots/year). */
    projectedMemberDateSends: z.number().int().nonnegative(),
    memberDateSendWarning: z.boolean(),
    memberDateSendWarningThreshold: z.number().int().positive(),
  })
  .strict();

/**
 * One block of the plan-scoped preview (FR-22, FR-78): the template preview's
 * block shape - `html` included since the 2026-12-12 amendment - plus the design
 * the block resolves (`own`, `default`, or `none` for a marker/text-only slot).
 */
export const notificationPlanPreviewBlockSchema = notificationTemplatePreviewBlockSchema.extend({
  design: z.enum(['own', 'default', 'none']),
});

/** The plan-scoped preview (FR-22): the in-force revision rendered against its own event. */
export const notificationPlanPreviewSchema = z
  .object({
    revision: z.number().int().positive(),
    sampleEventId: z.string().nullable(),
    sampleEventTimezone: z.string().nullable(),
    slots: z.array(notificationTemplatePreviewSlotSchema),
    blocks: z.array(notificationPlanPreviewBlockSchema),
    triggers: z.array(notificationTemplateTriggerPreviewBlockSchema).optional(),
    counts: z
      .object({
        audience: z.number().int().nonnegative(),
        email: z.number().int().nonnegative(),
        whatsapp: z.number().int().nonnegative(),
        sms: z.number().int().nonnegative(),
        ussd: z.number().int().nonnegative(),
      })
      .strict(),
    smsSegmentRange: z
      .object({
        min: z.number().int().nonnegative(),
        max: z.number().int().nonnegative(),
      })
      .strict(),
    /** Q18: projected member-date sends (eligible audience × slots per year). */
    projectedMemberDateSends: z.number().int().nonnegative(),
    /** True when projected member-date sends exceed the warning threshold. */
    memberDateSendWarning: z.boolean(),
    memberDateSendWarningThreshold: z.number().int().positive(),
  })
  .strict();

export type NotificationPlanPreview = z.infer<typeof notificationPlanPreviewSchema>;
export type NotificationPlanDesign = z.infer<typeof notificationPlanDesignSchema>;
export type NotificationPlanDesignSet = z.infer<typeof notificationPlanDesignSetSchema>;

export type NotificationTemplateScopeTarget = z.infer<typeof notificationTemplateScopeTargetSchema>;
export type NotificationTemplateScope = z.infer<typeof notificationTemplateScopeSchema>;
export type NotificationTemplateScheduleSlotInput = z.infer<
  typeof notificationTemplateScheduleSlotInputSchema
>;
export type NotificationTemplateScheduleSlot = z.infer<
  typeof notificationTemplateScheduleSlotSchema
>;
export type NotificationTemplateKindContent = z.infer<typeof notificationTemplateKindContentSchema>;
export type NotificationTemplateContent = z.infer<typeof notificationTemplateContentSchema>;
export type NotificationTemplateContentRead = z.infer<typeof notificationTemplateContentReadSchema>;
export type NotificationTemplateRecord = z.infer<typeof notificationTemplateRecordSchema>;
export type NotificationTemplateRevision = z.infer<typeof notificationTemplateRevisionSchema>;
export type NotificationTemplateDetail = z.infer<typeof notificationTemplateDetailSchema>;
export type NotificationTemplateListRow = z.infer<typeof notificationTemplateListRowSchema>;
export type NotificationTemplateList = z.infer<typeof notificationTemplateListSchema>;
export type NotificationTemplateListQuery = z.infer<typeof notificationTemplateListQuerySchema>;
export type NotificationTemplateCreate = z.infer<typeof notificationTemplateCreateSchema>;
export type NotificationTemplateUpdate = z.infer<typeof notificationTemplateUpdateSchema>;
export type NotificationTemplatePublishInput = z.infer<
  typeof notificationTemplatePublishInputSchema
>;
export type NotificationTemplatePublishSummarySection = z.infer<
  typeof notificationTemplatePublishSummarySectionSchema
>;
export type NotificationTemplatePublishPlanCount = z.infer<
  typeof notificationTemplatePublishPlanCountSchema
>;
export type NotificationTemplatePublishPreview = z.infer<
  typeof notificationTemplatePublishPreviewSchema
>;
export type NotificationTemplateEvent = z.infer<typeof notificationTemplateEventSchema>;
export type NotificationTemplateEventList = z.infer<typeof notificationTemplateEventListSchema>;
export type NotificationTemplateInForceRow = z.infer<typeof notificationTemplateInForceRowSchema>;
export type NotificationTemplateInForceList = z.infer<typeof notificationTemplateInForceListSchema>;
export type NotificationTemplatePreviewBlock = z.infer<
  typeof notificationTemplatePreviewBlockSchema
>;
export type NotificationTemplateTriggerPreviewBlock = z.infer<
  typeof notificationTemplateTriggerPreviewBlockSchema
>;
export type NotificationTemplatePreviewSlot = z.infer<typeof notificationTemplatePreviewSlotSchema>;
export type NotificationTemplatePreview = z.infer<typeof notificationTemplatePreviewSchema>;

export type NotificationTemplateSaveIssueCode = 'slot_override_invalid' | 'inbox_without_sms';

export type NotificationTemplateSaveIssue = {
  code: NotificationTemplateSaveIssueCode;
  /** The slot the refusal names; null for a kind-level issue. */
  slotId: string | null;
};

/**
 * The two save-time rules that span the schedule and the content, kept in one
 * pure function so the handler maps them to their codes rather than the Zod
 * object refusing them as a generic `validation_error` (FR-70, FR-71, FR-88).
 *
 * - An override keyed on the **first slot of its kind** (schedule order), or on
 *   a `slotId` the schedule does not carry, is `422 slot_override_invalid`.
 * - A `ussd` payload without an `sms` payload on the same kind or override has
 *   no inbox body to inherit and is `422 inbox_without_sms` (FR-84).
 */
export function checkNotificationTemplateDraft(input: {
  schedule: ReadonlyArray<Pick<NotificationTemplateScheduleSlot, 'slotId' | 'kind'>>;
  content: NotificationTemplateContent;
}): NotificationTemplateSaveIssue[] {
  const issues: NotificationTemplateSaveIssue[] = [];

  for (const payload of Object.values(input.content.kinds)) {
    if (payload?.ussd && !payload.sms) {
      issues.push({ code: 'inbox_without_sms', slotId: null });
    }
  }

  const firstSlotOfKind = new Map<NotificationSlotKind, string>();
  for (const slot of input.schedule) {
    if (!firstSlotOfKind.has(slot.kind)) firstSlotOfKind.set(slot.kind, slot.slotId);
  }

  for (const [slotId, payload] of Object.entries(input.content.slotOverrides ?? {})) {
    const slot = input.schedule.find((candidate) => candidate.slotId === slotId);
    if (!slot || firstSlotOfKind.get(slot.kind) === slotId) {
      issues.push({ code: 'slot_override_invalid', slotId });
    }
    if (payload.ussd && !payload.sms) {
      issues.push({ code: 'inbox_without_sms', slotId });
    }
  }

  return issues;
}

/** JSON with sorted object keys, no insignificant whitespace and array order kept. */
function canonicalJson(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null';
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0));
  return `{${entries.map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`).join(',')}}`;
}

/** One kind's payloads as the write schema models them, which is what a save stores. */
type StoredPayload = NonNullable<NotificationTemplateContent['kinds'][NotificationContentKind]>;

/**
 * The **stored** shape of a revision's content: the same payloads with the email
 * payload's `bodyTextGenerated` dropped.
 *
 * Two consumers share it, so there is one rule rather than two. A save writes
 * this, so a client's echo is accepted on the write and never persists - the
 * server derives the flag, and a client cannot assert `true` over an edited body
 * (FR-61, AC-72). The `If-Match` token hashes it too, so a legacy row and its
 * normalised read hash the same and the token keeps naming the stored content
 * (FR-87).
 */
export function storedContent(
  content: NotificationTemplateContent | NotificationTemplateContentRead,
): NotificationTemplateContent {
  const payload = (entry: StoredPayload | undefined): StoredPayload | undefined => {
    if (!entry) return entry;
    const { email, ...rest } = entry;
    if (!email) return rest;
    // Only the derived flag is dropped; every other key is kept, so a channel or
    // field added later can neither silently stop moving the token nor vanish on
    // a save.
    const { bodyTextGenerated: _derived, ...stored } = email;
    return { ...rest, email: stored };
  };

  const kinds: NotificationTemplateContent['kinds'] = {};
  for (const [kind, entry] of Object.entries(content.kinds) as Array<
    [NotificationContentKind, StoredPayload | undefined]
  >) {
    const stored = payload(entry);
    if (stored) kinds[kind] = stored;
  }
  if (!content.slotOverrides) return { kinds };

  const slotOverrides: Record<string, StoredPayload> = {};
  for (const [slotId, entry] of Object.entries(content.slotOverrides)) {
    const stored = payload(entry);
    if (stored) slotOverrides[slotId] = stored;
  }
  return { kinds, slotOverrides };
}

/**
 * A revision's `If-Match` token: `r<revision>.<sha256>` over the canonical
 * `{ scope, schedule, content }` (FR-87).
 *
 * The token names the **stored draft's content**, not the revision number, so a
 * peer's save is detected while an officer's own failed save is not punished:
 * the same draft hashes to the same token and a changed one to a new token.
 */
export function canonicalTemplateRevisionEtag(input: {
  revision: number;
  scope: NotificationTemplateScope;
  schedule: NotificationTemplateScheduleSlot[];
  content: NotificationTemplateContent | NotificationTemplateContentRead;
}): string {
  const body = canonicalJson({
    scope: input.scope,
    schedule: input.schedule,
    content: storedContent(input.content),
  });
  return `r${input.revision}.${createHash('sha256').update(body).digest('hex')}`;
}
