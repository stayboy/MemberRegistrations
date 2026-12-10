import type {
  NotificationSlotKind,
  NotificationTemplateContent,
  NotificationTemplateScheduleSlot,
} from '../api/notification-templates';
import {
  applySlotBodies,
  cloneSlotBodies,
  effectiveSlotBodies,
  isFirstSlotOfKind,
  readSlotBodies,
  type EmailBody,
  type SlotBodies,
  type TextBody,
  type WhatsappBody,
} from './notification-payloads';

/**
 * The wizard's local draft: one slot's four channel bodies, the ownership the
 * officer chose, and the message fields (FR-70).
 *
 * The draft is **local**: nothing is written until the officer presses
 * **Save slot**, and a failed save keeps the draft exactly as it was.
 */
export interface SlotDraft {
  /** The slot's kind; fixed once the slot is added (FR-70). */
  readonly kind: NotificationSlotKind;
  readonly anchor: NotificationTemplateScheduleSlot['anchor'];
  readonly offsetMinutes: number;
  /**
   * Whether this slot carries its own message. A first-of-kind slot is
   * implicitly **own** (its bodies are the kind's); a later slot owns when it
   * has an override, and inherits the kind's message otherwise.
   */
  readonly owns: boolean;
  readonly bodies: SlotBodies;
}

/**
 * The draft a slot opens with.
 *
 * A first-of-kind slot owns the kind's message and edits it in place. A later
 * slot owns its own message when it has an override, and otherwise inherits
 * the kind's - the bodies it shows are the effective ones either way.
 */
export function draftForSlot(
  content: NotificationTemplateContent,
  schedule: readonly NotificationTemplateScheduleSlot[],
  slotId: string,
): SlotDraft {
  const slot = schedule.find((candidate) => candidate.slotId === slotId);
  const kind = slot?.kind ?? 'announce';
  const first = isFirstSlotOfKind(schedule, slotId);
  const owns = first || Boolean(content.slotOverrides?.[slotId]);
  return {
    kind,
    anchor: slot?.anchor ?? 'revision',
    offsetMinutes: slot?.offsetMinutes ?? 0,
    owns,
    bodies: cloneSlotBodies(effectiveSlotBodies(content, kind, slotId)),
  };
}

/**
 * The bodies the kind of a slot carries: the first slot of a kind owns them,
 * and an override on it is refused by the server, so the kind's payloads are
 * what every slot of that kind inherits.
 */
function kindBodies(content: NotificationTemplateContent, kind: string): SlotBodies {
  return cloneSlotBodies(readSlotBodies(content.kinds[kind]));
}

/**
 * The draft after the officer chose **Own message** on a later slot: all four
 * channel bodies are deep-copied from the kind, so the slot stands alone on
 * each of them and its override replaces the whole kind payload (FR-70).
 *
 * The first slot of a kind owns the kind's message already, so the choice does
 * not apply to it and the draft is left as it is.
 */
export function draftAsOwn(
  draft: SlotDraft,
  content: NotificationTemplateContent,
  schedule: readonly NotificationTemplateScheduleSlot[],
  slotId: string,
): SlotDraft {
  if (isFirstSlotOfKind(schedule, slotId)) return draft;
  return { ...draft, owns: true, bodies: kindBodies(content, draft.kind) };
}

/**
 * The draft after the officer chose **Inherit** again on a slot that owned its
 * own message: the override key goes and the bodies shown are the kind's
 * again (FR-70).
 */
export function draftAsInherit(
  draft: SlotDraft,
  content: NotificationTemplateContent,
  schedule: readonly NotificationTemplateScheduleSlot[],
  slotId: string,
): SlotDraft {
  if (isFirstSlotOfKind(schedule, slotId)) return draft;
  return { ...draft, owns: false, bodies: kindBodies(content, draft.kind) };
}

/** The slot id of the first slot of a kind, which owns the kind's message. */
export function firstSlotIdOfKind(
  schedule: readonly NotificationTemplateScheduleSlot[],
  kind: NotificationSlotKind,
): string {
  return schedule.find((candidate) => candidate.kind === kind)?.slotId ?? '';
}

/**
 * The content a saved draft writes.
 *
 * A first-of-kind slot's bodies land in `kinds[kind]`; a later slot's land in
 * its own override, and a slot that inherits again drops that override key
 * (FR-70). The empty channels are omitted, so a slot that carries nothing for
 * a channel sends nothing for it.
 */
export function contentAfterDraft(
  content: NotificationTemplateContent,
  schedule: readonly NotificationTemplateScheduleSlot[],
  slotId: string,
  draft: SlotDraft,
): NotificationTemplateContent {
  const first = isFirstSlotOfKind(schedule, slotId);
  return applySlotBodies(content, draft.kind, slotId, draft.bodies, draft.owns, first);
}

/** The email body a draft carries, or null when it carries none. */
export function draftEmail(draft: SlotDraft): EmailBody | null {
  return draft.bodies.email;
}

/** The plain-text body a draft carries for SMS or the inbox. */
export function draftText(draft: SlotDraft, channel: 'sms' | 'ussd'): TextBody | null {
  return channel === 'sms' ? draft.bodies.sms : draft.bodies.ussd;
}

/** The WhatsApp body a draft carries. */
export function draftWhatsapp(draft: SlotDraft): WhatsappBody | null {
  return draft.bodies.whatsapp;
}
