import {
  DEFAULT_USSD_BUDGET,
  inboxSource,
  renderDerivedInbox,
  renderEmail,
  renderSms,
  renderUssd,
  renderWhatsApp,
  smsSegments,
  type EmailNode,
  type FlierReference,
  type PosterPlaceholder,
} from '../domain/notifications/render.js';
import {
  reminderPositions,
  resolveSlot,
  type PlanEventFacts,
} from '../domain/notifications/plan.js';
import {
  NOTIFICATION_TRIGGER_KINDS,
  type NotificationTemplateContent,
  type NotificationTemplatePreview,
  type NotificationTemplatePreviewSlot,
  type NotificationTemplateScheduleSlot,
  type NotificationTemplateTriggerPreviewBlock,
} from '../schemas/notifications.js';
import { memberMatchesEventAudiences } from '../domain/event-audiences.js';
import {
  TRIGGER_EMAIL_BODY_VARIABLES,
  TRIGGER_EMAIL_TEXT_VARIABLES,
  TRIGGER_SMS_VARIABLES,
  TRIGGER_USSD_VARIABLES,
  TRIGGER_WHATSAPP_VARIABLES,
  SMS_VARIABLES,
  resolvedValues,
  substitutePlain,
  type NotificationValues,
} from '../domain/notifications/variables.js';
import { audienceRegister, type RegisterMember } from './audience-members.js';
import { audienceRules, eventAudiences } from './event-audiences.js';
import { resolveRecipients } from './notification-recipients.js';
import {
  mediaShortAbsoluteUrl,
  mediaShortCode,
  mediaShortDisplayUrl,
} from '../domain/occurrence-media.js';
import type { DbClient } from '../db/sql.js';

/**
 * The one preview builder the template preview and the plan-scoped preview share
 * (FR-78, AC-85; the 2026-12-12 amendment).
 *
 * Both reads render the same payload against the same schedule; they differ only
 * in **which plan design set a slot resolves** - the template route resolves the
 * sample event's plan revision in force, the plan route its own - so the flier is
 * a per-slot resolver here, never a second copy of the loop. A block carries its
 * server-escaped `html`; the template preview reads it without the plan's
 * `design` tag, which Q1 kept off that shape.
 */

/** A reminder's cardinal position in its run-up, and the run-up's size (FR-14). */
export interface PreviewPosition {
  reminderNumber: number;
  reminderCount: number;
}

/** The resolved design state a plan block names (Q1 keeps it off template blocks). */
export type PreviewDesign = 'own' | 'default' | 'none';

/**
 * The labelled stand-in a preview shows for a slot whose design set resolves
 * none (FR-78): the poster's place and every `{{flierUrl}}` occurrence read
 * **Sample flier**, captioned with the gap, never empty and never the token.
 */
export const SAMPLE_FLIER_PLACEHOLDER: PosterPlaceholder = {
  label: 'Sample flier',
  caption: "This event's plan carries no design yet.",
};

/** The church name and reply-to a preview draws in the email shell. */
export interface PreviewDefaults {
  churchName: string;
  emailReplyTo: string | null;
}

/**
 * The frozen `default_snapshot` values a preview renders (FR-78, AC-85): a send
 * draws the same two keys from the revision it froze, so the preview reads them
 * from that revision instead of live `notification_defaults`. An empty or legacy
 * snapshot (`{}`), and an empty reply-to string, yield the same fallbacks a send
 * renders - `'The Church'` and no reply-to - never a live read.
 */
export function frozenPreviewDefaults(snapshot: unknown): PreviewDefaults {
  const record =
    snapshot && typeof snapshot === 'object' ? (snapshot as Record<string, unknown>) : {};
  return {
    churchName: typeof record.churchName === 'string' ? record.churchName : 'The Church',
    emailReplyTo:
      typeof record.emailReplyTo === 'string' && record.emailReplyTo.length > 0
        ? record.emailReplyTo
        : null,
  };
}

/** What a slot's design chain resolved to, and how. */
export interface PreviewFlierResolution {
  flier: FlierReference | null;
  design?: PreviewDesign;
}

/** One slot × one channel, before the route decides which shape it returns. */
export interface PreviewBlock {
  slotId: string;
  kind: NotificationTemplateScheduleSlot['kind'];
  anchor: NotificationTemplateScheduleSlot['anchor'];
  offsetMinutes: number;
  channel: 'email' | 'whatsapp' | 'sms' | 'ussd';
  subject: string | null;
  body: string;
  screens: string[];
  headerMediaUrl: string | null;
  html: string | null;
  /**
   * The approved WhatsApp template's name; null on the other channels (FR-78:
   * the WhatsApp block draws its name, ordered parameters and header).
   */
  templateName: string | null;
  design?: PreviewDesign;
}

/**
 * One slot's SMS body **with the values it rendered under**, so the segment
 * range measures exactly the text a member would receive - today's short flier
 * link included (FR-78, N-9, rework).
 */
export interface PreviewSmsBody {
  body: string;
  values: NotificationValues;
}

export interface ResolvedPreviewSlots {
  resolvedSlots: Array<{
    slot: NotificationTemplateScheduleSlot;
    sortOrder: number;
    instants: ReturnType<typeof resolveSlot>;
  }>;
  positions: Map<string, PreviewPosition>;
}

/**
 * The schedule resolved against the sample event, and the reminder positions the
 * same resolution produces. One representative instant per slot is enough: an
 * offset-stable slot holds the same position in every occurrence (FR-14, FR-78).
 */
export function resolvePreviewSlots(
  schedule: readonly NotificationTemplateScheduleSlot[],
  facts: PlanEventFacts,
  now: Date,
): ResolvedPreviewSlots {
  const resolvedSlots = schedule.map((slot, sortOrder) => ({
    slot,
    sortOrder,
    instants: resolveSlot(
      { kind: slot.kind, anchor: slot.anchor, offsetMinutes: slot.offsetMinutes, sortOrder },
      facts,
      now,
    ),
  }));
  const positions = reminderPositions(
    resolvedSlots.flatMap(({ slot, sortOrder, instants }) => {
      const [instant] = instants;
      return instant
        ? [
            {
              key: slot.slotId,
              kind: slot.kind,
              anchor: slot.anchor,
              sortOrder,
              sendAt: instant.instant,
              occurrenceDate: instant.occurrenceDate,
            },
          ]
        : [];
    }),
  );
  return { resolvedSlots, positions };
}

/** One entry per schedule slot, in schedule order (FR-78). */
export function previewSlotList(
  resolvedSlots: ResolvedPreviewSlots['resolvedSlots'],
): NotificationTemplatePreviewSlot[] {
  return resolvedSlots.map(({ slot, instants }) => ({
    slotId: slot.slotId,
    // A `revision` slot resolves at the act of revising, so it has no instant
    // against the sample event and nothing to count (FR-78).
    resolvedAt:
      slot.anchor === 'revision' || !instants[0] ? null : instants[0].instant.toISOString(),
    occurrenceCount: slot.anchor === 'revision' ? null : instants.length,
  }));
}

/** Every slot's payload, in schedule order, rendered for the sample values. */
export function buildPreviewBlocks(input: {
  schedule: readonly NotificationTemplateScheduleSlot[];
  content: NotificationTemplateContent;
  values: NotificationValues;
  positions: Map<string, PreviewPosition>;
  /** The per-slot design resolution: sample-plan for a template, own set for a plan. */
  resolveFlier: (slot: NotificationTemplateScheduleSlot, index: number) => PreviewFlierResolution;
  /** The configured email reply-to, injected into every previewed email block. */
  replyTo?: string | null;
  /**
   * Preview-only (FR-78): what a flier variable and the poster's place read
   * when no design resolves. Deliveries pass nothing.
   */
  placeholder?: PosterPlaceholder | null;
}): { blocks: PreviewBlock[]; smsBodies: PreviewSmsBody[] } {
  const blocks: PreviewBlock[] = [];
  const smsBodies: PreviewSmsBody[] = [];
  const placeholder = input.placeholder ?? null;
  const replyTo = input.replyTo ?? null;
  for (const [index, slot] of input.schedule.entries()) {
    const payload = input.content.slotOverrides?.[slot.slotId] ?? input.content.kinds[slot.kind];
    if (!payload) continue;
    const position = input.positions.get(slot.slotId);
    const { flier, design } = input.resolveFlier(slot, index);
    // The base values omit the flier; email names the absolute long URL, SMS and
    // the derived inbox the short first-party one (N-9). With no resolved design
    // a preview substitutes the labelled placeholder instead of an empty string.
    const base: NotificationValues = {
      ...input.values,
      flierUrl: null,
      ...(position
        ? {
            reminderNumber: String(position.reminderNumber),
            reminderCount: String(position.reminderCount),
          }
        : {}),
    };
    const longValues: NotificationValues = {
      ...base,
      flierUrl: flier?.url ?? placeholder?.label ?? null,
    };
    const shortValues: NotificationValues = {
      ...base,
      flierUrl: flier?.shortUrl ?? placeholder?.label ?? null,
    };
    const frame = {
      slotId: slot.slotId,
      kind: slot.kind,
      anchor: slot.anchor,
      offsetMinutes: slot.offsetMinutes,
    };
    const tag = design ? { design } : {};
    if (payload.email) {
      const rendered = renderEmail(
        {
          subject: payload.email.subject,
          body: payload.email.body as unknown as EmailNode,
          bodyText: payload.email.bodyText ?? '',
        },
        longValues,
        flier,
        replyTo,
        flier ? null : placeholder,
      );
      blocks.push({
        ...frame,
        channel: 'email',
        subject: rendered.subject,
        body: rendered.text,
        screens: [],
        headerMediaUrl: null,
        html: rendered.html,
        templateName: null,
        ...tag,
      });
    }
    if (payload.sms) {
      const rendered = renderSms(payload.sms.bodyText, shortValues);
      smsBodies.push({ body: payload.sms.bodyText, values: shortValues });
      blocks.push({
        ...frame,
        channel: 'sms',
        subject: null,
        body: rendered.body,
        screens: [],
        headerMediaUrl: null,
        html: null,
        templateName: null,
        ...tag,
      });
    }
    // The inbox body is the stored `ussd` payload, or the SMS body when the slot
    // carries no stored `ussd` - the one helper the fan-out also calls, so the
    // block previewed here is the body a member receives (FR-70, FR-78, AC-85,
    // AC-90). A derived body may name `{{flierUrl}}` and renders the short form.
    const inbox = inboxSource(payload);
    if (inbox) {
      const rendered = inbox.derived
        ? renderDerivedInbox(inbox.text, shortValues, DEFAULT_USSD_BUDGET)
        : renderUssd(inbox.text, base, DEFAULT_USSD_BUDGET);
      blocks.push({
        ...frame,
        channel: 'ussd',
        subject: null,
        body: rendered.body,
        screens: rendered.screens,
        headerMediaUrl: null,
        html: null,
        templateName: null,
        ...tag,
      });
    }
    if (payload.whatsapp) {
      const rendered = renderWhatsApp(
        {
          templateName: payload.whatsapp.templateName,
          parameterMap: payload.whatsapp.parameterMap,
        },
        longValues,
        flier,
      );
      blocks.push({
        ...frame,
        channel: 'whatsapp',
        subject: null,
        body: rendered.body,
        screens: [],
        headerMediaUrl: rendered.headerMediaUrl,
        html: null,
        templateName: rendered.templateName,
        ...tag,
      });
    }
  }
  return { blocks, smsBodies };
}

/**
 * Trigger kinds rendered per channel with sample sub-activity/media values (Q14).
 * The media URL follows the channel: absolute `https://<short-host>/<code>` in
 * email and SMS, host and path without the scheme in the inbox/USSD body;
 * WhatsApp carries the names only and refuses `mediaUrl`.
 */
export function buildTriggerPreviewBlocks(input: {
  content: NotificationTemplateContent;
  values: NotificationValues;
  replyTo?: string | null;
  publicBaseUrl: string;
  mediaShortBaseUrl?: string;
}): NotificationTemplateTriggerPreviewBlock[] {
  const shortBase = input.mediaShortBaseUrl ?? input.publicBaseUrl;
  const sampleToken = '0123456789abcdef'.repeat(4);
  const code = mediaShortCode(sampleToken);
  const absoluteUrl = mediaShortAbsoluteUrl(shortBase, code);
  const displayUrl = mediaShortDisplayUrl(shortBase, code);
  const replyTo = input.replyTo ?? null;
  const sample = {
    ...input.values,
    subActivityName: 'Sample sub-activity',
    mediaTitle: 'Sample media',
  };
  const absoluteValues: NotificationValues = {
    ...sample,
    mediaUrl: absoluteUrl,
  };
  const displayValues: NotificationValues = {
    ...sample,
    mediaUrl: displayUrl,
  };
  const longValues = absoluteValues;
  const blocks: NotificationTemplateTriggerPreviewBlock[] = [];
  for (const kind of NOTIFICATION_TRIGGER_KINDS) {
    const payload = input.content.kinds[kind];
    if (!payload) continue;
    if (payload.email) {
      const rendered = renderEmail(
        {
          subject: payload.email.subject,
          body: payload.email.body as unknown as EmailNode,
          bodyText: payload.email.bodyText ?? '',
        },
        longValues,
        null,
        replyTo,
        null,
        {
          subject: TRIGGER_EMAIL_BODY_VARIABLES,
          body: TRIGGER_EMAIL_BODY_VARIABLES,
          text: TRIGGER_EMAIL_TEXT_VARIABLES,
        },
      );
      blocks.push({
        kind,
        channel: 'email',
        subject: rendered.subject,
        body: rendered.text,
        screens: [],
        html: rendered.html,
        templateName: null,
      });
    }
    if (payload.sms) {
      const rendered = renderSms(payload.sms.bodyText, absoluteValues, TRIGGER_SMS_VARIABLES);
      blocks.push({
        kind,
        channel: 'sms',
        subject: null,
        body: rendered.body,
        screens: [],
        html: null,
        templateName: null,
      });
    }
    const inbox = inboxSource(payload);
    if (inbox) {
      const rendered = inbox.derived
        ? renderDerivedInbox(inbox.text, displayValues, DEFAULT_USSD_BUDGET, TRIGGER_SMS_VARIABLES)
        : renderUssd(inbox.text, displayValues, DEFAULT_USSD_BUDGET, TRIGGER_USSD_VARIABLES);
      blocks.push({
        kind,
        channel: 'ussd',
        subject: null,
        body: rendered.body,
        screens: rendered.screens,
        html: null,
        templateName: null,
      });
    }
    if (payload.whatsapp) {
      const rendered = renderWhatsApp(
        {
          templateName: payload.whatsapp.templateName,
          parameterMap: payload.whatsapp.parameterMap,
        },
        absoluteValues,
        null,
        TRIGGER_WHATSAPP_VARIABLES,
      );
      blocks.push({
        kind,
        channel: 'whatsapp',
        subject: null,
        body: rendered.body,
        screens: [],
        html: null,
        templateName: rendered.templateName,
      });
    }
  }
  return blocks;
}

export interface PreviewCountsResult {
  /** The register rows the event's audience matches, for the segment range. */
  matched: RegisterMember[];
  counts: NotificationTemplatePreview['counts'];
}

/** The per-channel recipient counts over the sample date (FR-78). */
export async function previewCounts(
  db: DbClient,
  eventId: string,
  at: string,
  now: Date,
): Promise<PreviewCountsResult> {
  const rules = audienceRules(await eventAudiences(db, eventId));
  const register = await audienceRegister(db, at);
  const matched = register.filter((member) => memberMatchesEventAudiences(rules, member, at));
  const resolved = await resolveRecipients(
    db,
    matched.map((member) => member.id),
    now,
  );
  return {
    matched,
    counts: {
      audience: matched.length,
      email: matched.filter((member) => resolved.destinations.get(member.id)?.has('email')).length,
      whatsapp: matched.filter((member) => resolved.destinations.get(member.id)?.has('whatsapp'))
        .length,
      sms: matched.filter((member) => resolved.destinations.get(member.id)?.has('sms')).length,
      ussd: matched.filter((member) => resolved.inboxEligible.has(member.id)).length,
    },
  };
}

export interface PreviewRange {
  min: number;
  max: number;
}

/**
 * The SMS segment range over the audience's shortest and longest names
 * (FR-78). Each body is measured with **its own** slot values, so a legal
 * `{{flierUrl}}` substitutes the short link the member receives and its length
 * counts toward the range; a base with a null flier would undercount it.
 */
export function previewSmsSegmentRange(
  bodies: readonly PreviewSmsBody[],
  members: readonly RegisterMember[],
): PreviewRange {
  if (bodies.length === 0 || members.length === 0) return { min: 0, max: 0 };
  const named = members
    .map((member) => ({
      firstName: member.firstName,
      fullName: previewDisplayName(member.firstName, member.lastName, member.otherNames),
    }))
    .sort((left, right) => left.fullName.length - right.fullName.length);
  const shortest = named[0]!;
  const longest = named[named.length - 1]!;
  let min = Number.POSITIVE_INFINITY;
  let max = 0;
  for (const entry of bodies) {
    for (const name of [shortest, longest]) {
      const value = resolvedValues({
        ...entry.values,
        firstName: name.firstName,
        fullName: name.fullName,
      });
      const segments = smsSegments(substitutePlain(entry.body, value, SMS_VARIABLES)).segments;
      min = Math.min(min, segments);
      max = Math.max(max, segments);
    }
  }
  return { min: Number.isFinite(min) ? min : 0, max };
}

/** A member's display name, as the delivery and preview reads spell it. */
export function previewDisplayName(
  firstName: string | null,
  lastName: string | null,
  otherNames: string | null,
): string {
  return [firstName, lastName, otherNames].filter((part) => part && part.trim()).join(' ');
}
