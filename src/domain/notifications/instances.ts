import { ConflictError, DomainError, ValidationError } from '../../errors/domain-errors.js';
import { todayIn } from '../series.js';
import {
  assertSlots,
  type PlanEventFacts,
  type PlanSlotInput,
  type ResolvedSlotInstant,
} from './plan.js';

/**
 * Materialisation and the publish refusals
 * (member-registrations-event-notifications.md N-2, FR-4, FR-5, FR-42).
 *
 * A published plan resolves one instance per slot and occurrence over the 90
 * day horizon. The past-slot and coarse-trigger refusals are pure so publish
 * and the tests agree on the same rules before any row is written.
 */

export const NOTIFICATION_HORIZON_DAYS = 90;

/** A `starts` slot promises an alert at the session time; a coarser poll cannot. */
export const MIN_STARTS_TRIGGER_MINUTES = 15;

const DAY_MS = 24 * 60 * 60 * 1000;

export function horizonEnd(now: Date, days = NOTIFICATION_HORIZON_DAYS): Date {
  return new Date(now.getTime() + days * DAY_MS);
}

/**
 * FR-4: a slot resolved into the past at publish is refused. `announce` at
 * offset 0 is "now" by construction; a change notice never takes this path.
 *
 * A recurring event has past occurrences, so only a slot with **no future
 * instant left** is refused; the past instants are dropped from materialisation
 * rather than making a live series unpublishable.
 */
export function futureInstances(
  resolved: readonly ResolvedSlotInstant[],
  now: Date,
): ResolvedSlotInstant[] {
  const bySlot = new Map<number, ResolvedSlotInstant[]>();
  for (const entry of resolved) {
    const group = bySlot.get(entry.sortOrder) ?? [];
    group.push(entry);
    bySlot.set(entry.sortOrder, group);
  }

  const future: ResolvedSlotInstant[] = [];
  for (const entries of bySlot.values()) {
    const remaining = entries.filter((entry) => entry.instant.getTime() >= now.getTime());
    if (remaining.length === 0) {
      const first = entries[0]!;
      if (first.kind === 'announce' && first.offsetMinutes === 0) continue;
      throw new ValidationError(
        `slots: slot ${first.sortOrder} (${first.kind}) resolves to ${first.instant.toISOString()}, ` +
          'which is in the past',
        'slot_in_past',
      );
    }
    future.push(...remaining);
  }
  return future.sort((left, right) => left.instant.getTime() - right.instant.getTime());
}

/** The 90-day horizon, applied to the resolved set (N-2, FR-5). */
export function withinHorizon(
  resolved: readonly ResolvedSlotInstant[],
  now: Date,
  days = NOTIFICATION_HORIZON_DAYS,
): ResolvedSlotInstant[] {
  const limit = horizonEnd(now, days).getTime();
  return resolved.filter(
    (entry) => entry.instant.getTime() >= now.getTime() && entry.instant.getTime() <= limit,
  );
}

/**
 * The **publish opening**'s past-instant rule (N-2, FR-98): a slot's past
 * instants are dropped and the opening succeeds on the ones that remain. Unlike
 * {@link futureInstances} it never refuses a slot, because a publish cannot
 * deadlock on an instant that has merely passed.
 */
export function upcomingInstances(
  resolved: readonly ResolvedSlotInstant[],
  now: Date,
): ResolvedSlotInstant[] {
  return resolved
    .filter((entry) => entry.instant.getTime() >= now.getTime())
    .sort((left, right) => left.instant.getTime() - right.instant.getTime());
}

/**
 * FR-98/AC-108: whether the **event has a future occurrence at all** - the
 * occurrence fact, not a count of resolved instants, because the
 * `revision`-anchored announce always resolves "now". An occurrence is future
 * while its calendar date is today or later in the event's timezone; what instant
 * a slot lands on is the slot rule's business (`slot_in_past` at a Revise,
 * dropped at an opening).
 *
 * The **event** publish door refuses on this fact; the **series** unarchive door
 * holds instead (FR-98), and the read derives `held` from the same predicate.
 */
export function hasFutureOccurrence(facts: PlanEventFacts, now: Date): boolean {
  const today = todayIn(facts.timezone, now);
  const live = facts.occurrences.filter((occurrence) => occurrence.status !== 'cancelled');
  if (live.length > 0) {
    const last = live
      .map((occurrence) => occurrence.date)
      .reduce((latest, date) => (date > latest ? date : latest));
    return last >= today;
  }
  // An occurrence-less non-attended event is future while it is open-ended or
  // its stored endDate is today or later.
  if (facts.eventType === 'non_attended') {
    return facts.endDate === null || facts.endDate >= today;
  }
  return false;
}

/** FR-98/AC-108: the **event publish door** refuses when nothing can be scheduled. */
export function assertEventHasFutureOccurrence(facts: PlanEventFacts, now: Date): void {
  if (hasFutureOccurrence(facts, now)) return;
  throw new ValidationError(
    'The event has no future occurrence to notify; nothing can be scheduled',
    'event_has_no_future_occurrence',
  );
}

/** The structural opening faults (N-2, FR-98): they hold a publish, never refuse it. */
export const STRUCTURAL_OPEN_FAULTS = ['duplicate_slot_time', 'cadence_too_coarse'] as const;
export type StructuralOpenFault = (typeof STRUCTURAL_OPEN_FAULTS)[number];

export function isStructuralOpenFault(code: unknown): code is StructuralOpenFault {
  return typeof code === 'string' && (STRUCTURAL_OPEN_FAULTS as readonly string[]).includes(code);
}

/**
 * FR-99: whether an opening's structural checks would refuse this schedule -
 * the two facts the derived `held` state names. It resolves the same way the
 * materialiser does (`assertSlots`), so the read and the publish cannot disagree;
 * anything that is not one of the two structural faults is rethrown, because it
 * is a defect rather than a held plan.
 */
export function structuralOpenFault(
  slots: readonly PlanSlotInput[],
  facts: PlanEventFacts,
  now: Date,
  triggerMinutes: number,
): StructuralOpenFault | null {
  try {
    assertTriggerCanHonourStarts(slots, triggerMinutes);
    assertSlots(slots, facts, now);
  } catch (error) {
    const code = error instanceof DomainError ? error.code : null;
    if (isStructuralOpenFault(code)) return code;
    throw error;
  }
  return null;
}

export function hasStartsSlot(slots: readonly PlanSlotInput[]): boolean {
  return slots.some((slot) => slot.kind === 'starts');
}

/**
 * FR-42/AC-36: publishing a plan with a `starts` slot is refused when the
 * deployed trigger is an interval coarser than 15 minutes. `0` is continuous.
 */
export function assertTriggerCanHonourStarts(
  slots: readonly PlanSlotInput[],
  triggerMinutes: number,
): void {
  if (triggerMinutes > MIN_STARTS_TRIGGER_MINUTES && hasStartsSlot(slots)) {
    throw new ConflictError(
      `The deployed notification trigger runs every ${triggerMinutes} minutes; a starts slot ` +
        `needs ${MIN_STARTS_TRIGGER_MINUTES} minutes or finer`,
      'cadence_too_coarse',
    );
  }
}
