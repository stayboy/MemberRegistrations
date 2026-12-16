import type { EventParentDetailItem } from '../api/events';
import type { NotificationChannel, NotificationSlotKind } from '../api/notification-templates';
import type {
  NotificationChangeReason,
  NotificationChangeReasonAbout,
} from '../api/notification-change';
import type { NotificationPlan, NotificationSuppression } from '../api/notification-plans';
import { venueLabel } from './events';
import { slotKindWord, suppressionValue } from './notification-plans';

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
 */
export function noReasonNotice(dateLabel: string): string {
  return `No reason template fits this date: every live reason is about a kind ${dateLabel} did not stop.`;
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
export type ComposeField = 'reason' | 'body' | 'subject' | 'form';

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
      return 'form';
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
