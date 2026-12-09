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

/** What a reason's sentence is about (FR-83): the date, a kind, or the whole plan. */
export const NOTIFICATION_CHANGE_REASON_ABOUTS = [
  'date',
  ...NOTIFICATION_SLOT_KINDS,
  'plan',
] as const;
export type NotificationChangeReasonAbout = (typeof NOTIFICATION_CHANGE_REASON_ABOUTS)[number];

export const NOTIFICATION_SLOT_ANCHORS = [
  'publish',
  'event_start',
  'event_end',
  'occurrence_start',
  'occurrence_end',
] as const;
export type NotificationSlotAnchor = (typeof NOTIFICATION_SLOT_ANCHORS)[number];

export const NOTIFICATION_CHANNELS = ['email', 'whatsapp', 'sms', 'ussd'] as const;
export type NotificationChannel = (typeof NOTIFICATION_CHANNELS)[number];

/** The delivery channels; `ussd` is the inbox body and never a delivery. */

export const NOTIFICATION_OFFSET_MINUTES = { min: -10080, max: 10080 } as const;
export const NOTIFICATION_MAX_SLOTS = 12;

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

const emailTemplateInputSchema = z.object({
  channel: z.literal('email'),
  subject: z.string().trim().min(1).max(200),
  /** TipTap document. */
  body: emailDocumentSchema,
  /** The stored plain-text alternative. */
  bodyText: z.string().min(1),
});

const whatsappTemplateInputSchema = z.object({
  channel: z.literal('whatsapp'),
  /** The approved template's name. */
  templateName: z.string().trim().min(1).max(120),
  /** Closed variable name -> its ordered body slot (`{ firstName: 1 }`). */
  parameterMap: z.record(z.string(), z.number().int().min(1)),
});

const smsTemplateInputSchema = z.object({
  channel: z.literal('sms'),
  bodyText: z.string().min(1),
});

const ussdTemplateInputSchema = z.object({
  channel: z.literal('ussd'),
  bodyText: z.string().min(1),
});

export const notificationTemplateInputSchema = z.discriminatedUnion('channel', [
  emailTemplateInputSchema,
  whatsappTemplateInputSchema,
  smsTemplateInputSchema,
  ussdTemplateInputSchema,
]);

export const notificationTemplatesInputSchema = z.array(notificationTemplateInputSchema);

/**
 * One PUT carries the whole draft revision (round grill 5): the slot set, the
 * templates and nothing else. The flier has its own verb, and a revision is not
 * a status write.
 */
export const notificationPlanWriteSchema = z.object({
  slots: notificationSlotsInputSchema.optional(),
  templates: notificationTemplatesInputSchema,
});

export type NotificationTemplateInput = z.infer<typeof notificationTemplateInputSchema>;
export type NotificationPlanWrite = z.infer<typeof notificationPlanWriteSchema>;

export const notificationSlotSchema = notificationSlotInputSchema.extend({
  id: z.string(),
  sortOrder: z.number().int().min(0),
});

export const notificationTemplateSchema = z.object({
  channel: z.enum(NOTIFICATION_CHANNELS),
  subject: z.string().nullable(),
  body: z.record(z.string(), z.unknown()).nullable(),
  bodyText: z.string().nullable(),
  templateName: z.string().nullable(),
  parameterMap: z.record(z.string(), z.number()).nullable(),
});

export const notificationFlierSchema = z.object({
  token: z.string(),
  contentType: z.enum(['image/webp', 'image/jpeg', 'image/png']),
  byteSize: z.number().int().positive(),
  sha256: z.string(),
  /** The public, immutable URL the email attaches and WhatsApp shows as a header. */
  url: z.string(),
  uploadedAt: z.string(),
});

export const notificationRevisionSchema = z.object({
  revision: z.number().int().positive(),
  status: z.enum(['draft', 'published', 'superseded', 'cancelled']),
  publishedAt: z.string().nullable(),
  cancelledAt: z.string().nullable(),
});

/**
 * The plan read. `publish` states plainly that the verb is absent in this round
 * rather than leaving a gap a client could mistake for a permission problem
 * (round grill 1: R2 is the plan an officer can author and preview, not publish).
 */
export const notificationPlanSchema = z.object({
  planId: z.string().nullable(),
  eventId: z.string(),
  revision: z.number().int().positive(),
  status: z.enum(['draft', 'published', 'superseded', 'cancelled']),
  etag: z.string(),
  /**
   * The publish precondition: a hash over slots, templates and flier, not the
   * revision. A draft edits in place, so the revision cannot tell two drafts
   * apart (N-3, FR-17).
   */
  contentEtag: z.string(),
  slots: z.array(notificationSlotSchema),
  templates: z.array(notificationTemplateSchema),
  flier: notificationFlierSchema.nullable(),
  revisions: z.array(notificationRevisionSchema),
  publish: z.object({
    enabled: z.boolean(),
    reason: z.string(),
  }),
});

const emailRenderSchema = z.object({
  subject: z.string(),
  html: z.string(),
  text: z.string(),
  /** The flier is attached inline and as a download, never a body URL (FR-13). */
  attachments: z.array(
    z.object({
      filename: z.string(),
      contentType: z.string(),
      url: z.string(),
      inline: z.boolean(),
    }),
  ),
});

const whatsappRenderSchema = z.object({
  templateName: z.string(),
  /**
   * The ordered parameter values the provider interpolates into `{{1}}…{{n}}`.
   * The approved template supplies the words; nothing here is prose.
   */
  parameters: z.array(
    z.object({ name: z.string(), slot: z.number().int().positive(), value: z.string() }),
  ),
  body: z.string(),
  /** The flier as the template header; no channel body carries a URL (N-7). */
  headerMediaUrl: z.string().nullable(),
});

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

export const notificationPreviewSchema = z.object({
  /** The revision the preview renders; a draft renders itself. */
  revision: z.number().int().positive(),
  /** The UTC date the audience and the sample recipient were evaluated at. */
  at: z.string(),
  renders: z.object({
    email: emailRenderSchema,
    whatsapp: whatsappRenderSchema,
    sms: smsRenderSchema,
    ussd: ussdRenderSchema,
  }),
  /**
   * `audience` is the event's audience intersection; the four channel counts
   * apply N-5's destination resolution to it. The exclusion sample is R3's,
   * because it needs the preference tables (round grill 2).
   */
  counts: z.object({
    audience: z.number().int().nonnegative(),
    email: z.number().int().nonnegative(),
    whatsapp: z.number().int().nonnegative(),
    sms: z.number().int().nonnegative(),
    /** Members who can authenticate, so they get an inbox row (N-4). */
    ussd: z.number().int().nonnegative(),
  }),
  /** The member the rendered variables came from; null when nobody matched. */
  sample: z.object({ memberNo: z.string(), displayName: z.string() }).nullable(),
  /**
   * FR-16/FR-44: aggregate counts by reason, and a named sample only of the
   * `no_contact` exclusions. Members who muted or blocked are counted, never
   * named.
   */
  excluded: z.object({
    counts: z.object({
      channel_blocked: z.number().int().nonnegative(),
      event_muted: z.number().int().nonnegative(),
      period_muted: z.number().int().nonnegative(),
      cadence_filtered: z.number().int().nonnegative(),
      no_contact: z.number().int().nonnegative(),
    }),
    sample: z.array(z.object({ memberNo: z.string(), displayName: z.string() })),
  }),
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

// -- the send side (R3) -------------------------------------------------------

export const notificationPublishInputSchema = z.object({
  /** The UI's typed confirmation above the SMS threshold (N-3). */
  confirmed: z.boolean().optional(),
});

export const notificationInstanceSchema = z.object({
  id: z.string(),
  planId: z.string(),
  kind: z.enum(['announce', 'reminder', 'starts', 'last', 'change']),
  revision: z.number().int().positive(),
  occurrenceDate: z.string().nullable(),
  sendAt: z.string(),
  deliveryAt: z.string().nullable(),
  status: z.enum(['scheduled', 'fanning_out', 'sent', 'cancelled', 'failed']),
  recipientCount: z.number().int().nonnegative(),
  sentCount: z.number().int().nonnegative(),
  skippedCount: z.number().int().nonnegative(),
  failedCount: z.number().int().nonnegative(),
  /** The change notice this instance carries; null for a slot instance (FR-83). */
  noticeId: z.string().nullable(),
  /** Why the instance stopped, and who stopped it (FR-9, FR-90, FR-96). */
  cancellationCode: z
    .enum(['occurrence_cancelled', 'kind_suppressed', 'slot_suppressed', 'plan_cancelled'])
    .nullable(),
  cancellationReason: z.string().nullable(),
  cancelledAt: z.string().nullable(),
  cancelledBy: z.string().nullable(),
});

export const notificationPublishResultSchema = z.object({
  planId: z.string(),
  revision: z.number().int().positive(),
  status: z.literal('published'),
  contentEtag: z.string(),
  /** How many instances this call created; a republish creates none. */
  created: z.number().int().nonnegative(),
  instances: z.array(notificationInstanceSchema),
});

export const notificationCancelResultSchema = z.object({
  planId: z.string(),
  revision: z.number().int().positive(),
  status: z.literal('cancelled'),
  cancelledAt: z.string(),
  cancelledInstances: z.number().int().nonnegative(),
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
    /** A retired reason is never offered, and a sent notice keeps the text it sent. */
    retiredAt: z.string().nullable(),
    createdBy: z.string(),
    createdAt: z.string(),
    updatedBy: z.string(),
    updatedAt: z.string(),
  })
  .strict();

export const notificationChangeReasonListSchema = z
  .object({ reasons: z.array(notificationChangeReasonSchema) })
  .strict();

export const notificationDeliverySchema = z.object({
  id: z.string(),
  instanceId: z.string(),
  memberId: z.string(),
  memberNo: z.string(),
  channel: z.enum(['email', 'sms', 'whatsapp']),
  routedVia: z.enum(['own', 'guardian']),
  contactId: z.string().nullable(),
  destinationMasked: z.string().nullable(),
  status: z.enum(['pending', 'sending', 'sent', 'failed', 'skipped']),
  /**
   * Every reason a delivery never reached the provider, as the row stores it:
   * the five live-preference skips and the two `0035` additions - a live
   * suppression and a cancelled date (FR-9, FR-96).
   */
  skipReason: z
    .enum([
      'channel_blocked',
      'event_muted',
      'period_muted',
      'cadence_filtered',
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
  /** `event` is a slot's broadcast; `system` is a notice with no event (N-14). */
  kind: z.enum(['event', 'system']),
  /** The derived title: the event name and slot kind, or the system notice's title. */
  title: z.string(),
  /** The rendered body, as the text the member received. */
  bodyText: z.string(),
  eventId: z.string().nullable(),
  eventName: z.string().nullable(),
  instanceId: z.string().nullable(),
  /** The slot the message came from; null for a system message. */
  slotKind: z.enum(['announce', 'reminder', 'starts', 'last', 'change']).nullable(),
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
   * The mute's stable scope id (`notification_mutes.scope_id`): the event or
   * period it covers. Null for a channel block, which covers a channel instead.
   */
  scopeId: z.string().nullable(),
  /** The scope's display name, never an id. Null for a channel block. */
  scope: z.string().nullable(),
  /** The blocked channel; null for a mute. */
  channel: z.enum(['email', 'sms', 'whatsapp']).nullable(),
  /** When the mute or block ends; every one expires (N-10). */
  expiresAt: z.string(),
  /** How it was set, which the officer needs before lifting it. */
  source: z.enum(['ussd', 'admin']),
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

export type NotificationPublishInput = z.infer<typeof notificationPublishInputSchema>;
export type NotificationPublishResult = z.infer<typeof notificationPublishResultSchema>;
export type NotificationCancelResult = z.infer<typeof notificationCancelResultSchema>;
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
export type NotificationNoticeDocument = z.infer<typeof notificationNoticeDocumentSchema>;
export type NotificationInstance = z.infer<typeof notificationInstanceSchema>;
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

/** Send suppressions (FR-90..FR-94). The axes and their values are closed sets. */
export const suppressionAxisSchema = z.enum(['kind', 'slot', 'channel']);
export const suppressionKindSchema = z.enum(['announce', 'reminder', 'starts', 'last']);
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
    bodyText: z.string().min(1),
  })
  .strict();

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

/**
 * A revision's content: `kind -> channel -> payload`, with an optional
 * `slotId -> channel -> payload` override for a later slot of a kind (FR-68,
 * FR-70). There is no `default` and no cross-kind fallback (FR-69).
 */
export const notificationTemplateContentSchema = z
  .object({
    kinds: z.partialRecord(z.enum(NOTIFICATION_SLOT_KINDS), notificationTemplateKindContentSchema),
    /** An override copies the inherited text and then stands alone. */
    slotOverrides: z.record(z.string(), notificationTemplateKindContentSchema).optional(),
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
    content: notificationTemplateContentSchema,
    createdBy: z.string(),
    createdAt: z.string(),
    updatedBy: z.string(),
    updatedAt: z.string(),
    publishedBy: z.string().nullable(),
    publishedAt: z.string().nullable(),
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
    /** The kinds the head revision carries. */
    kinds: z.array(z.enum(NOTIFICATION_SLOT_KINDS)),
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
  })
  .strict();

export const notificationTemplatePreviewSchema = z
  .object({
    revision: z.number().int().positive(),
    /** The event the values came from; null when nothing matches the scope yet. */
    sampleEventId: z.string().nullable(),
    blocks: z.array(notificationTemplatePreviewBlockSchema),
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
  })
  .strict();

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
export type NotificationTemplateRecord = z.infer<typeof notificationTemplateRecordSchema>;
export type NotificationTemplateRevision = z.infer<typeof notificationTemplateRevisionSchema>;
export type NotificationTemplateDetail = z.infer<typeof notificationTemplateDetailSchema>;
export type NotificationTemplateListRow = z.infer<typeof notificationTemplateListRowSchema>;
export type NotificationTemplateList = z.infer<typeof notificationTemplateListSchema>;
export type NotificationTemplateListQuery = z.infer<typeof notificationTemplateListQuerySchema>;
export type NotificationTemplateCreate = z.infer<typeof notificationTemplateCreateSchema>;
export type NotificationTemplateUpdate = z.infer<typeof notificationTemplateUpdateSchema>;
export type NotificationTemplateEvent = z.infer<typeof notificationTemplateEventSchema>;
export type NotificationTemplateEventList = z.infer<typeof notificationTemplateEventListSchema>;
export type NotificationTemplateInForceRow = z.infer<typeof notificationTemplateInForceRowSchema>;
export type NotificationTemplateInForceList = z.infer<typeof notificationTemplateInForceListSchema>;
export type NotificationTemplatePreviewBlock = z.infer<
  typeof notificationTemplatePreviewBlockSchema
>;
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
  content: NotificationTemplateContent;
}): string {
  const body = canonicalJson({
    scope: input.scope,
    schedule: input.schedule,
    content: input.content,
  });
  return `r${input.revision}.${createHash('sha256').update(body).digest('hex')}`;
}
