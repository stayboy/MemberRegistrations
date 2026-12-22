import { ValidationError } from '../../errors/domain-errors.js';
import {
  NOTIFICATION_MAX_SLOTS,
  type NotificationSlotAnchor,
  type NotificationSlotKind,
} from '../../schemas/notifications.js';

/**
 * The slot rules and the revision machinery
 * (member-registrations-event-notifications.md N-2, N-3; FR-3, FR-4).
 *
 * Resolution is pure: event facts and occurrences go in, instants come out. The
 * repository reads the event and passes them, and the same code runs on the write
 * (refusing a duplicate instant) and on the preview, so the two can never
 * disagree about what a slot means.
 */

/** Which anchors a kind may use (N-2). A fifth kind is not in the contract. */
export const SLOT_ANCHORS_BY_KIND: Readonly<Record<NotificationSlotKind, readonly string[]>> = {
  announce: ['revision', 'event_start'],
  reminder: ['event_start', 'occurrence_start', 'event_end'],
  starts: ['occurrence_start'],
  last: ['occurrence_end', 'event_end'],
};

export interface PlanSlotInput {
  kind: NotificationSlotKind;
  anchor: NotificationSlotAnchor;
  offsetMinutes: number;
}

export interface PlanOccurrenceFact {
  id?: string;
  date: string;
  startTime: string | null;
  endTime: string | null;
  status: string;
  memberId?: string | null;
}

export interface PlanEventFacts {
  startDate: string;
  endDate: string | null;
  startTime: string | null;
  endTime: string | null;
  timezone: string;
  occurrences: PlanOccurrenceFact[];
  /** Round 2: non-attended events and their occurrence source. Default `attended`. */
  eventType?: 'attended' | 'non_attended';
  occurrenceSource?: 'series' | 'manual' | 'member_date' | null;
  memberDateField?: 'dob' | 'joined_on' | null;
}

export interface ResolvedSlotInstant {
  /** The slot's position in the authored set, its identity on the wire. */
  sortOrder: number;
  kind: NotificationSlotKind;
  anchor: NotificationSlotAnchor;
  offsetMinutes: number;
  /** The occurrence date the instant belongs to; null for event-anchored slots. */
  occurrenceDate: string | null;
  /** The member-date occurrence id and target member; null for shared occurrences. */
  occurrenceId?: string | null;
  memberId?: string | null;
  instant: Date;
}

const MINUTE_MS = 60_000;

function wallClock(date: string, time: string): { date: string; time: string } {
  const clock = /^\d{2}:\d{2}/.test(time) ? time.slice(0, 5) : '00:00';
  return { date, time: clock };
}

function zoneParts(at: Date, timeZone: string): Record<string, number> {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  }).formatToParts(at);
  const values: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') values[part.type] = Number(part.value);
  }
  return values;
}

function zoneOffsetMs(at: Date, timeZone: string): number {
  const parts = zoneParts(at, timeZone);
  const asUtc = Date.UTC(
    parts.year!,
    parts.month! - 1,
    parts.day!,
    parts.hour!,
    parts.minute!,
    parts.second!,
  );
  return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

/**
 * A wall-clock date and time in the event's timezone, as a UTC instant (FR-4).
 * The offset is read from the zone at the guessed instant and re-applied twice,
 * which is enough for every DST transition.
 */
export function zonedWallClockToUtc(date: string, time: string, timeZone: string): Date {
  const [year, month, day] = date.split('-').map(Number);
  const [hour, minute] = time.split(':').map(Number);
  const naive = Date.UTC(year!, month! - 1, day!, hour!, minute!, 0);
  let instant = naive;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const next = naive - zoneOffsetMs(new Date(instant), timeZone);
    if (next === instant) break;
    instant = next;
  }
  return new Date(instant);
}

function shift(instant: Date, offsetMinutes: number): Date {
  return new Date(instant.getTime() + offsetMinutes * MINUTE_MS);
}

/** The event's own start and end instants, used by the event-anchored slots. */
function eventAnchor(
  anchor: 'event_start' | 'event_end',
  facts: PlanEventFacts,
): { occurrenceDate: null; instant: Date } {
  if (anchor === 'event_start') {
    const clock = wallClock(facts.startDate, facts.startTime ?? '00:00');
    return {
      occurrenceDate: null,
      instant: zonedWallClockToUtc(clock.date, clock.time, facts.timezone),
    };
  }
  if (facts.endDate === null) {
    throw new ValidationError(
      'slots: an event_end anchor cannot resolve on an open-ended event',
      'slot_anchor_unresolved',
    );
  }
  const clock = wallClock(facts.endDate, facts.endTime ?? facts.startTime ?? '00:00');
  return {
    occurrenceDate: null,
    instant: zonedWallClockToUtc(clock.date, clock.time, facts.timezone),
  };
}

/**
 * Every instant a slot resolves to. A cancelled occurrence produces none (N-2),
 * and a slot repeated per occurrence is repeated because its anchor says so -
 * there is no repeat flag to store.
 */
export function resolveSlot(
  slot: PlanSlotInput & { sortOrder: number },
  facts: PlanEventFacts,
  now: Date,
): ResolvedSlotInstant[] {
  if (slot.anchor === 'revision') {
    return [
      {
        ...slot,
        occurrenceDate: null,
        instant: shift(now, slot.offsetMinutes),
      },
    ];
  }
  if (slot.anchor === 'event_start' || slot.anchor === 'event_end') {
    const anchor = eventAnchor(slot.anchor, facts);
    return [{ ...slot, ...anchor, instant: shift(anchor.instant, slot.offsetMinutes) }];
  }

  const starts = slot.anchor === 'occurrence_start';
  const memberDate = facts.eventType === 'non_attended' && facts.occurrenceSource === 'member_date';
  return facts.occurrences
    .filter((occurrence) => occurrence.status !== 'cancelled')
    .map((occurrence) => {
      // Member-date occurrences default to 09:00 local when no start time is set.
      const defaultStart = memberDate ? '09:00' : '00:00';
      const clock = starts
        ? wallClock(occurrence.date, occurrence.startTime ?? facts.startTime ?? defaultStart)
        : wallClock(
            occurrence.date,
            occurrence.endTime ?? facts.endTime ?? facts.startTime ?? defaultStart,
          );
      const instant = zonedWallClockToUtc(clock.date, clock.time, facts.timezone);
      return {
        ...slot,
        occurrenceDate: occurrence.date,
        occurrenceId: occurrence.id ?? null,
        memberId: occurrence.memberId ?? null,
        instant: shift(instant, slot.offsetMinutes),
      };
    });
}

/** The pair FR-3 refuses: one plan, one occurrence, one instant, twice. */
export function assertNoDuplicateInstants(resolved: readonly ResolvedSlotInstant[]): void {
  const seen = new Map<string, ResolvedSlotInstant>();
  for (const entry of resolved) {
    // A member-date occurrence is identified by its occurrence id, so two
    // members sharing a calendar date remain distinct instants.
    const key = `${entry.occurrenceId ?? entry.occurrenceDate ?? ''}|${entry.instant.toISOString()}`;
    const previous = seen.get(key);
    if (previous) {
      throw new ValidationError(
        `slots: slot ${previous.sortOrder} and slot ${entry.sortOrder} both resolve to ` +
          `${entry.instant.toISOString()}${entry.occurrenceDate ? ` on ${entry.occurrenceDate}` : ''}`,
        'duplicate_slot_time',
      );
    }
    seen.set(key, entry);
  }
}

/**
 * The kind/anchor pairing (FR-3), separate from the event-dependent checks so a
 * caller with no event (the defaults template) can still refuse an impossible
 * pair.
 */
export function assertSlotAnchors(slots: readonly PlanSlotInput[]): void {
  slots.forEach((slot, index) => {
    const allowed = SLOT_ANCHORS_BY_KIND[slot.kind];
    if (!allowed.includes(slot.anchor)) {
      throw new ValidationError(
        `slots.${index}.anchor: ${slot.kind} may be anchored to ${allowed.join(', ')}`,
        'invalid_slot_anchor',
      );
    }
  });
}

/**
 * Validates the authored set against the event. The count and the offset range
 * are the schema's; the kind/anchor pairing and the duplicate instant need the
 * event's own facts, so they live here.
 */
export function assertSlots(
  slots: readonly (PlanSlotInput & { sortOrder?: number })[],
  facts: PlanEventFacts,
  now: Date,
): ResolvedSlotInstant[] {
  if (slots.length < 1 || slots.length > NOTIFICATION_MAX_SLOTS) {
    throw new ValidationError(
      `slots: a plan has between 1 and ${NOTIFICATION_MAX_SLOTS} slots`,
      'invalid_slot_count',
    );
  }
  const eventType = facts.eventType ?? 'attended';
  const source = facts.occurrenceSource ?? null;
  const hasOccurrences = facts.occurrences.some((entry) => entry.status !== 'cancelled');

  if (eventType === 'attended') {
    assertSlotAnchors(slots);
  } else {
    const memberDate = source === 'member_date';
    slots.forEach((slot, index) => {
      const allowed = memberDate
        ? slot.kind === 'announce'
          ? ['revision', 'event_start', 'occurrence_start']
          : slot.kind === 'reminder'
            ? ['event_start', 'event_end', 'occurrence_start', 'occurrence_end']
            : []
        : slot.kind === 'announce'
          ? ['revision', 'event_start', 'occurrence_start']
          : slot.kind === 'reminder'
            ? ['event_start', 'event_end', 'occurrence_start', 'occurrence_end']
            : slot.kind === 'starts'
              ? source === 'series' || source === 'manual'
                ? ['occurrence_start']
                : []
              : ['event_end'];
      if (!allowed.includes(slot.anchor)) {
        throw new ValidationError(
          `slots.${index}.anchor: ${slot.kind} may be anchored to ${allowed.length ? allowed.join(', ') : '(none for this event)'}`,
          'invalid_slot_anchor',
        );
      }
      if (
        (slot.anchor === 'occurrence_start' || slot.anchor === 'occurrence_end') &&
        !hasOccurrences
      ) {
        throw new ValidationError(
          `slots.${index}.anchor: an occurrence anchor needs occurrences on the event`,
          'invalid_slot_anchor',
        );
      }
      if (slot.anchor === 'event_end' && facts.endDate === null) {
        throw new ValidationError(
          `slots.${index}.anchor: an event_end anchor cannot resolve on an open-ended event`,
          'slot_anchor_unresolved',
        );
      }
    });
  }

  const resolved = slots.flatMap((slot, sortOrder) =>
    resolveSlot({ ...slot, sortOrder }, facts, now),
  );
  assertNoDuplicateInstants(resolved);

  if (eventType === 'non_attended') {
    const memberDate = source === 'member_date';
    if (memberDate) {
      const announces = slots.filter((slot) => slot.kind === 'announce');
      const reminders = slots.filter((slot) => slot.kind === 'reminder');
      if (announces.length !== 1 || reminders.length > 1) {
        throw new ValidationError(
          'slots: a member-date plan carries exactly one announce and at most one reminder slot',
          'member_date_slots',
        );
      }
      // Per occurrence the reminder must precede the announce.
      const byOccurrence = new Map<string, ResolvedSlotInstant[]>();
      for (const entry of resolved) {
        if (entry.occurrenceDate === null) continue;
        const group = byOccurrence.get(entry.occurrenceDate) ?? [];
        group.push(entry);
        byOccurrence.set(entry.occurrenceDate, group);
      }
      for (const entries of byOccurrence.values()) {
        const reminderEntry = entries.find((entry) => entry.kind === 'reminder');
        const announceEntry = entries.find((entry) => entry.kind === 'announce');
        if (
          reminderEntry &&
          announceEntry &&
          reminderEntry.instant.getTime() >= announceEntry.instant.getTime()
        ) {
          throw new ValidationError(
            `slots: the member-date reminder on ${reminderEntry.occurrenceDate} must precede the announce`,
            'reminder_before_announce',
          );
        }
      }
    } else {
      const hasAnnounce = slots.some((slot) => slot.kind === 'announce');
      if (!hasAnnounce) {
        throw new ValidationError(
          'slots: a series/manual non-attended plan must have at least one announce slot',
          'announce_required',
        );
      }
      // Per occurrence frame (or the event frame when occurrence-less), every
      // announce resolves strictly before every reminder.
      const frames = new Map<string, ResolvedSlotInstant[]>();
      for (const entry of resolved) {
        const frame = entry.occurrenceDate ?? 'event';
        const group = frames.get(frame) ?? [];
        group.push(entry);
        frames.set(frame, group);
      }
      for (const entries of frames.values()) {
        const announces = entries.filter((entry) => entry.kind === 'announce');
        const reminders = entries.filter((entry) => entry.kind === 'reminder');
        if (announces.length === 0 || reminders.length === 0) continue;
        const lastAnnounce = Math.max(...announces.map((entry) => entry.instant.getTime()));
        const firstReminder = Math.min(...reminders.map((entry) => entry.instant.getTime()));
        if (lastAnnounce >= firstReminder) {
          throw new ValidationError(
            'slots: every announce must resolve before the reminders of its occurrence',
            'reminder_before_announce',
          );
        }
      }
    }
  }
  return resolved;
}

export type PlanRevisionStatus = 'in_force' | 'superseded' | 'cancelled';

/**
 * The resolver's per-kind positions (FR-3, FR-70, FR-90): a slot's 1-based
 * position within its kind, in schedule order, and the kind's total. A slot
 * suppression names a slot by kind + position, so the counters travel with the
 * plan's own slot rows and never move with a template edit.
 */
export function slotPositions(
  slots: readonly Pick<PlanSlotInput, 'kind'>[],
): Array<{ positionInKind: number; kindCount: number }> {
  const totals = new Map<NotificationSlotKind, number>();
  for (const slot of slots) totals.set(slot.kind, (totals.get(slot.kind) ?? 0) + 1);
  const positions = new Map<NotificationSlotKind, number>();
  return slots.map((slot) => {
    const position = (positions.get(slot.kind) ?? 0) + 1;
    positions.set(slot.kind, position);
    return { positionInKind: position, kindCount: totals.get(slot.kind)! };
  });
}

/** A positional name counts only its own anchor frame, ranked by `sendAt` then `sortOrder`. */
export function rankBySendAt<T extends { sendAt: Date; sortOrder: number }>(
  entries: readonly T[],
): T[] {
  return [...entries].sort(
    (left, right) =>
      left.sendAt.getTime() - right.sendAt.getTime() || left.sortOrder - right.sortOrder,
  );
}

/** One scheduled reminder as the positional resolver sees it: a slot's resolved instant. */
export interface ReminderInstant {
  kind: NotificationSlotKind;
  anchor: NotificationSlotAnchor;
  /** The slot's authored position; ties an identical instant. */
  sortOrder: number;
  /** The resolved send instant: the materialised `send_at`, or the sample event's. */
  sendAt: Date;
  /** The occurrence the instant belongs to; null for an event-anchored slot. */
  occurrenceDate: string | null;
  /** The caller's identity for the answer: a template `slotId` or an instance id. */
  key: string;
}

export interface ReminderPosition {
  reminderNumber: number;
  reminderCount: number;
}

/**
 * FR-14's **one** positional resolver: a reminder's 1-based position among the
 * reminders of its own anchor frame, and that frame's size. An occurrence
 * anchored slot counts within its occurrence and restarts each week; an
 * event-anchored slot counts within the event. Frames never mix.
 *
 * The rank is by resolved `sendAt`, tie-broken by `sortOrder` - never by the
 * schedule array order - so the editor preview and the fan-out send read the
 * same answer. Callers pass one entry per scheduled reminder: the preview one
 * per slot (the sample event's first resolved instant; offset-stable, so a slot
 * holds the same position in every occurrence), fan-out one per materialised
 * instance. An entry whose kind is not `reminder` is ignored.
 */
export function reminderPositions(
  entries: readonly ReminderInstant[],
): Map<string, ReminderPosition> {
  const frames = new Map<string, ReminderInstant[]>();
  for (const entry of entries) {
    if (entry.kind !== 'reminder') continue;
    const frame =
      entry.anchor === 'occurrence_start' || entry.anchor === 'occurrence_end'
        ? `occurrence:${entry.occurrenceDate ?? ''}`
        : 'event';
    const group = frames.get(frame) ?? [];
    group.push(entry);
    frames.set(frame, group);
  }
  const positions = new Map<string, ReminderPosition>();
  for (const group of frames.values()) {
    const ranked = rankBySendAt(group);
    ranked.forEach((entry, index) => {
      positions.set(entry.key, {
        reminderNumber: index + 1,
        reminderCount: ranked.length,
      });
    });
  }
  return positions;
}
