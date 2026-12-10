import type { NotificationSlotAnchor } from '../api/notification-templates';

/**
 * A slot's offset in the officer's words (FR-70, AC-96):
 * `<n> <unit> before|after <anchor>`, using the largest whole unit so a week
 * reads as a week and ninety minutes never reads as "1.5 hours". The event
 * anchor is "the event" (once) and the occurrence anchor is "each occurrence"
 * (every time), so the two cadences are visibly distinct.
 */
const ANCHOR_WORDS: Readonly<Record<NotificationSlotAnchor, string>> = {
  event_start: 'the event',
  event_end: "the event's end",
  occurrence_start: 'each occurrence',
  occurrence_end: "each occurrence's end",
  revision: 'when the template is revised',
};

interface OffsetUnit {
  readonly unit: 'week' | 'day' | 'hour' | 'minute';
  readonly minutes: number;
}

const OFFSET_UNITS: readonly OffsetUnit[] = [
  { unit: 'week', minutes: 10080 },
  { unit: 'day', minutes: 1440 },
  { unit: 'hour', minutes: 60 },
  { unit: 'minute', minutes: 1 },
];

function largestWholeUnit(minutes: number): { readonly value: number; readonly unit: string } {
  for (const candidate of OFFSET_UNITS) {
    if (minutes >= candidate.minutes && minutes % candidate.minutes === 0) {
      return { value: minutes / candidate.minutes, unit: candidate.unit };
    }
  }
  return { value: minutes, unit: 'minute' };
}

/**
 * The offset in words. Zero reads "at the event" (or "at each occurrence"),
 * because a direction would describe a move that is not made. A
 * revision-anchored slot has no instant to move from, so it always reads
 * "when the template is revised" (FR-70, AC-96).
 */
export function offsetInWords(anchor: NotificationSlotAnchor, offsetMinutes: number): string {
  if (anchor === 'revision') return ANCHOR_WORDS.revision;

  const minutes = Math.abs(offsetMinutes);
  if (minutes === 0) return `at ${ANCHOR_WORDS[anchor]}`;

  const { value, unit } = largestWholeUnit(minutes);
  const noun = value === 1 ? unit : `${unit}s`;
  const direction = offsetMinutes < 0 ? 'before' : 'after';
  return `${value} ${noun} ${direction} ${ANCHOR_WORDS[anchor]}`;
}

/** The editor's two bounds (FR-70): 20 slots and an offset of ±14 days. */
export const NOTIFICATION_SLOT_MAX = 20;
export const NOTIFICATION_OFFSET_BOUNDS = { min: -20160, max: 20160 } as const;

/** Whether a whole number of minutes sits inside the ±20160-minute bound. */
export function isNotificationOffsetInBounds(offsetMinutes: number): boolean {
  return (
    Number.isInteger(offsetMinutes) &&
    offsetMinutes >= NOTIFICATION_OFFSET_BOUNDS.min &&
    offsetMinutes <= NOTIFICATION_OFFSET_BOUNDS.max
  );
}

/** Whether a schedule carries a saveable count of slots (1-20). */
export function isNotificationSlotCountInBounds(count: number): boolean {
  return Number.isInteger(count) && count >= 1 && count <= NOTIFICATION_SLOT_MAX;
}

/** Whether one more slot may be added to a schedule that already holds `count`. */
export function canAddNotificationSlot(count: number): boolean {
  return count < NOTIFICATION_SLOT_MAX;
}
