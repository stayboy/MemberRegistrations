import type { EventParentDetailItem } from '../api/events';
import type { NotificationChannel, NotificationSlotKind } from '../api/notification-templates';
import type {
  NotificationChangeReason,
  NotificationChangeReasonAbout,
} from '../api/notification-change';
import type { NotificationPlan, NotificationSuppression } from '../api/notification-plans';
import { venueLabel } from './events';
import { zonedDateTime } from './datetime';
import { NOTIFICATION_BODY_VARIABLE_NAMES } from './notification-variables';
import { slotKindWord, suppressionValue } from './notification-plans';
import { smsCapViolation } from './notification-counters';

/**
 * The change-notice composer's pure facts and copy (FR-83; drawings 31, 32, 59,
 * 72).
 *
 * The Why step decides and routes and never acts. Its facts are read from the
 * register - the plan read's instances for the date, the event read's
 * occurrence, the live channel controls - and the one free text it takes is the
 * opaque sentence that fills `{{reason}}`. Nothing here reads or derives the
 * reason's `about`: the officer asserts it, and the register only corroborates
 * it through the kinds the date stopped.
 */

export type ComposeStep = 'why' | 'content' | 'review';

/** The three-step rail, in order, with the hint each step carries. */
export const COMPOSE_STEPS: ReadonlyArray<{
  readonly id: ComposeStep;
  readonly label: string;
  readonly hint: string;
}> = [
  { id: 'why', label: 'Why', hint: 'what changed' },
  { id: 'content', label: 'Content', hint: 'what each channel sends' },
  { id: 'review', label: 'Review and send', hint: 'counts, timing, send' },
];

/** The Content step's pager pages, named by channel (FR-83, 2026-12-11). */
export const COMPOSE_PAGE_ORDER: readonly NotificationChannel[] = [
  'sms',
  'ussd',
  'email',
  'whatsapp',
];

export const COMPOSE_PAGE_LABELS: Readonly<Record<NotificationChannel, string>> = {
  sms: 'SMS',
  ussd: 'Inbox',
  email: 'Email',
  whatsapp: 'WhatsApp',
};

/** The option value the scratch entry carries; never a reason's id. */
export const SCRATCH_OPTION_VALUE = '__scratch__';
export const SCRATCH_LABEL = 'Write it from scratch';
export const SCRATCH_CAPTION = 'No reason template - you write the notice yourself';

/** The dropdown's option list: the scratch entry first, then the reasons. */
export interface ReasonOption {
  readonly value: string;
  readonly label: string;
  /** The caption beneath the label; only the scratch entry carries one. */
  readonly caption: string | null;
  /** Null for the scratch entry. */
  readonly reasonId: string | null;
}

/**
 * FR-83's order: a reason whose `about` names a **stopped kind** first, then
 * `date`, then `plan`, then the updated instant descending, and the label last.
 * A reason about a kind this date did not stop sorts after `plan` - the list
 * orders, it never filters, so every non-retired reason stays selectable.
 */
export function reasonRank(
  about: NotificationChangeReasonAbout,
  stoppedKinds: readonly NotificationSlotKind[],
): number {
  if ((stoppedKinds as readonly string[]).includes(about)) return 0;
  if (about === 'date') return 1;
  if (about === 'plan') return 2;
  return 3;
}

/** The live reasons, in FR-83's order (retired reasons are never offered). */
export function orderChangeReasons(
  reasons: readonly NotificationChangeReason[],
  stoppedKinds: readonly NotificationSlotKind[],
): readonly NotificationChangeReason[] {
  return reasons
    .filter((reason) => reason.retiredAt === null)
    .slice()
    .sort(
      (left, right) =>
        reasonRank(left.about, stoppedKinds) - reasonRank(right.about, stoppedKinds) ||
        right.updatedAt.localeCompare(left.updatedAt) ||
        left.label.localeCompare(right.label),
    );
}

/** The dropdown's options in all states: the scratch entry always leads. */
export function reasonOptions(
  reasons: readonly NotificationChangeReason[],
  stoppedKinds: readonly NotificationSlotKind[],
): readonly ReasonOption[] {
  return [
    { value: SCRATCH_OPTION_VALUE, label: SCRATCH_LABEL, caption: SCRATCH_CAPTION, reasonId: null },
    ...orderChangeReasons(reasons, stoppedKinds).map((reason) => ({
      value: reason.id,
      label: reason.label,
      caption: null,
      reasonId: reason.id,
    })),
  ];
}

/**
 * The dropdown's empty-state sentence (drawing 72): with no live reason the list
 * says so rather than presenting an empty list as a choice. The date is the
 * officer's own style, so the sentence never hard-codes "13 Dec".
 *
 * The wording is the signed drawing's, verbatim: it says **non-retired**, since a
 * retired reason is not offered. The drawn clause is a little odd when the
 * catalogue is empty - there is then no non-retired reason for "every" to range
 * over - but mock parity wins here; a future mock re-cut may address that case,
 * and the sentence stays one until the owner signs it.
 */
export function noReasonNotice(dateLabel: string): string {
  return `No reason template fits this date: every non-retired reason is about a kind ${dateLabel} did not stop.`;
}

/** The foot's hint while Next is unavailable (drawing 59). */
export const NEEDS_CANCELLATION = 'Next needs the date cancelled first.';

/**
 * FR-83: the sentence is opaque - trimmed, never empty from a reason, never
 * carrying `{{`, and capped at the draft schema's 2000 characters. The merged
 * body's own cap is the server's `422 reason_too_long`, which names the channel.
 */
export const SENTENCE_MAX_LENGTH = 2000;

export function reasonSentenceProblem(value: string): string | null {
  const sentence = value.trim();
  if (sentence.length === 0) return 'Enter the one sentence the notice carries.';
  if (sentence.includes('{{'))
    return 'The sentence must not contain {{; it is substituted last and never re-read.';
  if (sentence.length > SENTENCE_MAX_LENGTH)
    return `The sentence is ${sentence.length} characters; the cap is ${SENTENCE_MAX_LENGTH}.`;
  return null;
}

/** From scratch the email subject is the officer's own, and it is required. */
export const SUBJECT_MAX_LENGTH = 200;

export function emailSubjectProblem(value: string): string | null {
  const subject = value.trim();
  if (subject.length === 0) return 'An email subject is required.';
  if (subject.length > SUBJECT_MAX_LENGTH)
    return `The subject is ${subject.length} characters; the cap is ${SUBJECT_MAX_LENGTH}.`;
  return null;
}

/** The one body SMS and the inbox share; the draft write refuses an empty one. */
export const BODY_MAX_LENGTH = 4000;

export function noticeBodyProblem(value: string): string | null {
  if (value.trim().length === 0) return 'Write the notice body.';
  if (value.length > BODY_MAX_LENGTH)
    return `The body is ${value.length} characters; the cap is ${BODY_MAX_LENGTH}.`;
  return null;
}

/** The field a refusal lands on, so the banner is never the only answer. */
export type ComposeField = 'reason' | 'body' | 'subject' | 'whatsapp' | 'form';

/**
 * The draft write's refusals, by the field that owns them. A code the composer
 * does not know stays on the form's banner rather than guessing a field.
 */
export function refusalField(code: string | undefined): ComposeField {
  switch (code) {
    case 'reason_empty':
    case 'reason_not_plain':
    case 'reason_too_long':
    case 'reason_not_found':
      return 'reason';
    case 'body_empty':
    case 'unknown_variable':
      return 'body';
    case 'whatsapp_parameter_missing':
    case 'whatsapp_parameter_gap':
    case 'whatsapp_parameter_empty':
      return 'whatsapp';
    default:
      return 'form';
  }
}

/** The date's band facts: the split, the live channel state and any notice. */
export interface ComposeDateFacts {
  readonly dateLabel: string;
  /** The occurrence's wall-clock window, already formatted; null when absent. */
  readonly timeLabel: string | null;
  readonly venue: string | null;
  readonly sentKinds: readonly NotificationSlotKind[];
  readonly stoppedKinds: readonly NotificationSlotKind[];
  /** The live channel controls' words, e.g. `SMS off for this event`. */
  readonly channelsOff: readonly string[];
  /** A `scheduled` change notice for the date, which the cancellation stops. */
  readonly scheduledNotice: boolean;
  /** True when the date carries an instance the occurrence cancel swept. */
  readonly cancelled: boolean;
}

export interface ComposeFactsInput {
  readonly plan: NotificationPlan;
  readonly event: EventParentDetailItem;
  readonly date: string;
  readonly suppressions: readonly NotificationSuppression[];
  readonly format: {
    date(value: string | null | undefined): string;
    time(value: string | null | undefined): string;
  };
}

const KIND_ORDER: readonly NotificationSlotKind[] = ['announce', 'reminder', 'starts', 'last'];

/**
 * Band facts recomputed at open and carrying no control (FR-83). The split is
 * computed from the plan read's own instances for the date: what has already
 * sent, and what the cancellation stopped, by kind. A `change` instance is the
 * notice itself, never one of the split's kinds.
 */
export function composeDateFacts({
  plan,
  event,
  date,
  suppressions,
  format,
}: ComposeFactsInput): ComposeDateFacts {
  const rows = plan.instances.filter(
    (instance) => instance.occurrenceDate === date && instance.kind !== 'change',
  );
  const sent = new Set(rows.filter((row) => row.status === 'sent').map((row) => row.kind));
  const stopped = new Set(
    rows
      .filter((row) => row.cancellationCode !== null)
      .map((row) => row.kind as NotificationSlotKind),
  );
  const occurrence = event.occurrences.find((candidate) => candidate.date === date) ?? null;
  const start = format.time(occurrence?.startTime ?? event.startTime);
  const end = format.time(occurrence?.endTime ?? event.endTime);
  const window = start && end ? `${start}–${end}` : start || null;
  const venue = event.venueName?.trim()
    ? event.venueName.trim()
    : venueLabel(occurrence?.venueType ?? event.venueType);

  return {
    dateLabel: format.date(date),
    timeLabel: window,
    venue: venue || null,
    sentKinds: KIND_ORDER.filter((kind) => sent.has(kind)),
    stoppedKinds: KIND_ORDER.filter((kind) => stopped.has(kind)),
    channelsOff: planChannelOffWords(suppressions),
    scheduledNotice: plan.instances.some(
      (instance) =>
        instance.kind === 'change' &&
        instance.occurrenceDate === date &&
        instance.status === 'scheduled',
    ),
    cancelled: rows.some((row) => row.cancellationCode === 'occurrence_cancelled'),
  };
}

/** The live channel controls, in the plan's channel order, as their own words. */
function planChannelOffWords(suppressions: readonly NotificationSuppression[]): readonly string[] {
  const order: readonly NotificationChannel[] = ['sms', 'email', 'whatsapp'];
  return order
    .map((channel) =>
      suppressions.find(
        (suppression) =>
          suppression.revokedAt === null &&
          suppression.axis === 'channel' &&
          suppression.channel === channel,
      ),
    )
    .filter((suppression): suppression is NotificationSuppression => suppression !== undefined)
    .map((suppression) => `${suppressionValue(suppression)} off for this event`);
}

/** `['already sent: announce', 'stopped: reminder, starts']`, in the band's words. */
export function sentSplitText(facts: ComposeDateFacts): readonly string[] {
  const parts: string[] = [];
  if (facts.sentKinds.length > 0) {
    parts.push(`already sent: ${facts.sentKinds.map(slotKindWord).join(', ')}`);
  }
  if (facts.stoppedKinds.length > 0) {
    parts.push(`stopped: ${facts.stoppedKinds.map(slotKindWord).join(', ')}`);
  }
  return parts;
}

/** The band's scheduled-notice sentence (FR-83: the stop will cancel it). */
export const SCHEDULED_NOTICE_TEXT =
  'a notice is scheduled for this date · cancelling the date stops it';

// -- the Content step (FR-83; drawings 56, 58) -------------------------------

/**
 * A channel page's state marker: `ready` rendered from the reason template,
 * `off` suppressed for this event, `own` carrying the officer's own words -
 * either a draft written from scratch or a channel taken over (FR-83).
 */
export type ComposeChannelState = 'ready' | 'off' | 'own';

export const CHANNEL_STATE_WORDS: Readonly<Record<ComposeChannelState, string>> = {
  ready: 'ready',
  off: 'off · suppressed',
  own: 'own',
};

export interface ComposeChannelStateFacts {
  /** The channel is suppressed live for the event (the inbox never is). */
  readonly suppressed: boolean;
  /** The draft carries this channel's own facts (scratch, or taken over). */
  readonly own: boolean;
}

/** The marker a channel page carries: off wins over own, own over ready. */
export function composeChannelState(facts: ComposeChannelStateFacts): ComposeChannelState {
  if (facts.suppressed) return 'off';
  return facts.own ? 'own' : 'ready';
}

/**
 * The caps a notice's body is measured against - the inbox's ceiling
 * (`INBOX_SCREEN_CAP` 4) and the church's own SMS segment cap, which travels on
 * the defaults read (`smsMaxSegments`). A notice claims **no range** (C4): its
 * counters are the draft result's sample counts.
 */
export const INBOX_SCREEN_CAP = 4;

export const SAMPLE_RECIPIENT = 'Sample recipient';

/**
 * `Sample recipient · 1 segment · the cap is 3`, or `Sample recipient · 1
 * segment` while the defaults read is in flight (no cap, never a 0 fallback),
 * with ` · over the cap` when the measured count exceeds it (FR-57).
 */
export function smsCounterText(segments: number, cap: number | undefined): string {
  const base = `${SAMPLE_RECIPIENT} · ${segments} segment${segments === 1 ? '' : 's'}`;
  if (cap === undefined) return base;
  const check = smsCapViolation(segments, cap);
  return `${base} · the cap is ${cap}${check.overCap ? ' · over the cap' : ''}`;
}

/** `Sample recipient · 2 screens · the cap is 4`. */
export function inboxCounterText(screens: number): string {
  return `${SAMPLE_RECIPIENT} · ${screens} screen${screens === 1 ? '' : 's'} · the cap is ${INBOX_SCREEN_CAP}`;
}

/** The WhatsApp render's caption (drawing 58). */
export const WHATSAPP_SAMPLE_CAPTION = 'Sample recipient · approved template, parameters filled';

/** The render block's per-date fact: the sample writes nothing (drawing 56). */
export const WRITES_NOTHING = 'writes nothing';

/** The Content step's sub-head, beside "What each channel sends" (drawing 56). */
export const CONTENT_SUBHEAD = "one body · this event's values";

/** The takeover control and its sentence (drawing 58; FR-83). */
export const TAKEOVER_LABEL = 'Write this channel myself';
export const TAKEOVER_LINE =
  'takes the shown channel over as a scratch body; a later reason edit will not reach it.';

/**
 * The parameter names a notice's WhatsApp binding may carry: the closed body
 * variables plus `reason`, the one prose value a notice adds (FR-83). The server
 * accepts exactly this set in a notice's name-to-slot map.
 */
export const NOTICE_WHATSAPP_PARAMETER_NAMES: readonly string[] = [
  'reason',
  ...NOTIFICATION_BODY_VARIABLE_NAMES,
];

/**
 * What stops a taken-over WhatsApp binding from being sent: a chosen template
 * with no parameter (the server refuses `whatsapp_parameter_missing`). A blank
 * template is not an error - the notice simply does not send on WhatsApp - and a
 * binding whose names are all filled is the server's own check.
 */
export function whatsappBindingProblem(template: string, parameters: number): string | null {
  if (template.trim().length === 0) return null;
  if (parameters === 0)
    return 'Choose at least one parameter; a template with none cannot be sent.';
  return null;
}

/** The suppressed page's own line: `SMS is off for this event - 0 will send.` */
export function suppressionLine(channelLabelText: string): string {
  return `${channelLabelText} is off for this event - 0 will send.`;
}

/**
 * The suppressed page's explanation (drawing 56): the control is live, so the
 * page neither toggles it nor pretends the channel will send. SMS keeps its own
 * clause - the inbox still receives the shared body.
 */
export function suppressionExplanation(channel: NotificationChannel): string {
  if (channel === 'sms') {
    return 'The control is live: turn SMS back on in Send controls, or revoke the suppression there. The inbox keeps the SMS body, and every other channel still sends.';
  }
  return `The control is live: turn ${COMPOSE_PAGE_LABELS[channel]} back on in Send controls, or revoke the suppression there. Every other channel still sends.`;
}

/** The render's own note while a channel is off; SMS names the inbox's copy. */
export function suppressedRenderNote(channel: NotificationChannel): string {
  if (channel === 'sms') {
    return 'Suppressed: 0 will send while SMS is off; the inbox still receives this body.';
  }
  return `Suppressed: 0 will send while ${COMPOSE_PAGE_LABELS[channel]} is off.`;
}

/** The WhatsApp page's line when nothing is bound: the notice skips the channel. */
export const NO_WHATSAPP_BINDING =
  'No WhatsApp template is bound, so this notice will not send on WhatsApp.';

/** The Email page's note while it renders from the reason (drawing 56). */
export const EMAIL_INHERITS_NOTE =
  'Inherits the body - its own subject - shell, signature and reply-to injected';

// -- the Review and send step (FR-83; drawings 57, 60, 73) -------------------

/** The two timings the send carries; `now` is the default (FR-19). */
export type ComposeTiming = 'now' | 'with_plan';

/** The caption over the repeated renders (drawing 57). */
export const REVIEW_CAPTION = 'The final render, read-only: this is what the officer approves.';

/** What the notice does not touch (drawing 57; FR-83's naming line). */
export const UNTOUCHED_LINE = 'The plan and every other date are untouched.';

/** The send-with-the-plan label when the plan has no next send to wait for. */
export const PLAN_NO_NEXT_SEND = 'The plan has no next send to wait for.';

/** The reason `with_plan` is unavailable once its instant passes the start. */
export const PLAN_SEND_AFTER_START = 'The plan’s next send falls after the start of this date.';

export const TIMING_NOW_LABEL =
  'Send now - queued immediately, delivered on the next worker tick (within 15 minutes)';

/** `Send with the plan - 5 Dec 2026, 09:00` (drawing 57). */
export function timingWithPlanLabel(instant: string): string {
  return `Send with the plan - ${instant}`;
}

const KIND_NOTICE_WORDS: Readonly<Record<NotificationSlotKind, string>> = {
  announce: 'announce',
  reminder: 'reminder',
  starts: 'start',
  last: 'last call',
};

/**
 * The reach warning above the counts (drawing 60): a reason whose `about` is a
 * kind or the plan reaches **everyone** for the date, not only the people that
 * one notification reached. A date reason carries no warning - the date's own
 * cancellation is the subject.
 */
export function noticeReachWarning(
  about: NotificationChangeReasonAbout | null,
  dateLabel: string,
): string | null {
  if (about === null || about === 'date') return null;
  const subject =
    about === 'plan'
      ? 'The reason is about the plan, so it is not limited to the people one notification reached.'
      : `The reason is about the ${KIND_NOTICE_WORDS[about]} notification, so it is not limited to the people that notification reached.`;
  return `This notice reaches everyone on ${dateLabel}. ${subject}`;
}

export interface ReviewCounts {
  readonly audience: number;
  readonly email: number;
  readonly whatsapp: number;
  readonly sms: number;
  readonly ussd: number;
}

/**
 * The counts line (drawing 57): the audience, then every channel in the pager's
 * order. A suppressed channel reads `0 - off` - never a bare zero, so a zero is
 * never a silence.
 */
export function reviewCountsLine(
  counts: ReviewCounts,
  offChannels: readonly NotificationChannel[],
): string {
  const count = (channel: NotificationChannel, value: number): string =>
    offChannels.includes(channel) ? '0 - off' : String(value);
  return [
    `${counts.audience} on the audience`,
    `Inbox ${count('ussd', counts.ussd)}`,
    `Email ${count('email', counts.email)}`,
    `SMS ${count('sms', counts.sms)}`,
    `WhatsApp ${count('whatsapp', counts.whatsapp)}`,
  ].join(' · ');
}

/** The sentence that keeps a suppressed channel's zero from reading as silence. */
export function suppressedCountGrammar(offChannels: readonly NotificationChannel[]): string | null {
  if (offChannels.length === 0) return null;
  const names = offChannels.map((channel) => COMPOSE_PAGE_LABELS[channel]);
  const listed =
    names.length === 1
      ? names[0]
      : `${names.slice(0, -1).join(', ')} and ${names[names.length - 1]}`;
  const verb = names.length === 1 ? 'reads' : 'read';
  const reason = names.length === 1 ? 'its reason' : 'their reasons';
  return `A suppressed channel never disappears from this count: ${listed} ${verb} 0 - off with ${reason}, so a zero is never a silence.`;
}

export interface WithPlanAvailability {
  readonly available: boolean;
  /** Why the timing is unavailable; null when it is. */
  readonly reason: string | null;
}

/**
 * Whether **Send with the plan** can be chosen (FR-83, FR-19): the plan's own
 * next send must fall before this date's start. The comparison is made in the
 * event's zone at a minute's precision, so the officer's display preference
 * never moves the answer.
 *
 * The boundary is the server's own (`src/repos/notification-change-notices.ts`
 * refuses only a send **strictly after** the start), so an instant exactly at
 * the start is offerable here and sendable there.
 */
export function withPlanAvailability(args: {
  readonly nextSendAt: string | null;
  readonly occurrenceDate: string;
  readonly startTime: string | null;
  readonly timeZone: string;
}): WithPlanAvailability {
  if (!args.nextSendAt) return { available: false, reason: PLAN_NO_NEXT_SEND };
  if (!args.startTime) return { available: true, reason: null };

  const send = zonedDateTime(args.nextSendAt, args.timeZone);
  if (!send) return { available: false, reason: PLAN_NO_NEXT_SEND };
  const start = args.startTime.slice(0, 5);
  const afterStart =
    send.date > args.occurrenceDate || (send.date === args.occurrenceDate && send.time > start);
  return afterStart
    ? { available: false, reason: PLAN_SEND_AFTER_START }
    : { available: true, reason: null };
}
