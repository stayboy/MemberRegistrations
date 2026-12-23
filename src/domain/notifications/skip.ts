/**
 * The fixed skip precedence and the cadence filter
 * (member-registrations-event-notifications.md N-5, N-6; FR-9, FR-10).
 *
 * One pure decision, so two surfaces cannot report different reasons for the
 * same skipped delivery. The precedence is the contract: the first applicable
 * reason is the one recorded, `channel_blocked` always before a mute, a mute
 * before cadence, cadence before a missing destination.
 */

export type Cadence = 'all' | 'essential' | 'minimal';

export type SkipReason =
  | 'channel_blocked'
  | 'life_event_opt_out'
  | 'event_muted'
  | 'period_muted'
  | 'cadence_filtered'
  | 'no_contact';

export type SkipKind =
  | 'announce'
  | 'reminder'
  | 'starts'
  | 'last'
  | 'change'
  | 'occurrence_opened'
  | 'activity_start'
  | 'media_posted';

export interface OccurrenceCadence {
  /** The occurrence has a `starts` instance in the published plan. */
  hasStarts: boolean;
  /** The occurrence has a `last` instance. */
  hasLast: boolean;
  /** This instance is the occurrence's first by `sendAt`. */
  isFirst: boolean;
  /** This instance is the occurrence's last by `sendAt`. */
  isLast: boolean;
}

/**
 * Cadence is evaluated per occurrence (N-6). `minimal` keeps `starts` and
 * `last`; when the plan has neither, the occurrence's first and last instance
 * stand in, so a member is never silent.
 */
export function cadenceAllows(
  cadence: Cadence,
  kind: SkipKind,
  occurrence: OccurrenceCadence,
): boolean {
  // FR-10: cadence MUST NOT suppress a change notice - a cancellation is not a preference.
  if (kind === 'change') return true;
  if (cadence === 'all') return true;
  if (cadence === 'essential') return kind !== 'reminder';

  // Essential-like triggers ride minimal like `starts`; media_posted is
  // announce-like and is filtered on minimal (event-occurrence-media Q13).
  if (
    kind === 'starts' ||
    kind === 'last' ||
    kind === 'occurrence_opened' ||
    kind === 'activity_start'
  )
    return true;
  if (kind === 'media_posted') return false;
  if (!occurrence.hasStarts && occurrence.isFirst) return true;
  if (!occurrence.hasLast && occurrence.isLast) return true;
  return false;
}

export interface SkipInput {
  channelBlocked: boolean;
  /**
   * The member's persistent life-event opt-out, evaluated after the channel
   * block and before mutes on member-date sends only (round 2).
   */
  lifeEventOptOut?: boolean;
  /** The whole event is muted: a mute with no narrowing (N-10). */
  eventMuted: boolean;
  /**
   * The kinds a **narrowed** event mute covers (N-10, FR-27). Empty or absent
   * is a whole-event mute, which `eventMuted` already carries. The narrowing
   * applies to its kinds only, so a `change` notice is never suppressed by it.
   */
  eventMutedKinds?: readonly SkipKind[] | null;
  periodMuted: boolean;
  cadenceAllowed: boolean;
  hasDestination: boolean;
  /** The delivery's own kind; a narrowed mute applies only to its kinds. */
  kind?: SkipKind;
}

/** The first applicable reason, in FR-9's order; null means deliver. */
export function evaluateSkip(input: SkipInput): SkipReason | null {
  if (input.channelBlocked) return 'channel_blocked';
  if (input.lifeEventOptOut) return 'life_event_opt_out';
  if (input.eventMuted) return 'event_muted';
  // A narrowed mute skips its own kinds only, and never a change notice: a
  // cancellation is not a preference (N-10, FR-27).
  if (
    input.kind !== undefined &&
    input.kind !== 'change' &&
    input.eventMutedKinds &&
    input.eventMutedKinds.includes(input.kind)
  ) {
    return 'event_muted';
  }
  if (input.periodMuted) return 'period_muted';
  if (!input.cadenceAllowed) return 'cadence_filtered';
  if (!input.hasDestination) return 'no_contact';
  return null;
}
