import type { NotificationSlotAnchor } from '../api/notification-templates';

/**
 * The wizard's five standard instants (FR-70). They are the editor's own
 * suggestions and are distinct from the standard schedule preset a new
 * template copies (`notification_defaults.slots`, FR-31); each one lands its
 * anchor and offset in a single choice.
 *
 * The order below is the order the wizard draws them: the event's start, then
 * the run-up to each occurrence from furthest to nearest, then its end.
 */
export interface NotificationSlotPreset {
  readonly id: string;
  readonly label: string;
  readonly anchor: NotificationSlotAnchor;
  readonly offsetMinutes: number;
}

export const NOTIFICATION_SLOT_PRESETS: readonly NotificationSlotPreset[] = [
  { id: 'event-start', label: "At the event's start", anchor: 'event_start', offsetMinutes: 0 },
  {
    id: 'hour-before',
    label: '1 hour before each occurrence',
    anchor: 'occurrence_start',
    offsetMinutes: -60,
  },
  {
    id: 'day-before',
    label: '1 day before each occurrence',
    anchor: 'occurrence_start',
    offsetMinutes: -1440,
  },
  {
    id: 'week-before',
    label: '1 week before each occurrence',
    anchor: 'occurrence_start',
    offsetMinutes: -10080,
  },
  {
    id: 'minutes-after',
    label: '30 minutes after each occurrence',
    anchor: 'occurrence_end',
    offsetMinutes: 30,
  },
];

/** One preset by its stable id, or null when the id is not one of the five. */
export function notificationSlotPreset(id: string): NotificationSlotPreset | null {
  return NOTIFICATION_SLOT_PRESETS.find((preset) => preset.id === id) ?? null;
}
