import type { NotificationSlotKind, NotificationTriggerKind } from '../api/notification-templates';

/**
 * The **sixteen** body names (N-7, FR-14): the closed set a notification body may
 * carry. The list is a UI copy of `src/domain/notifications/variables.ts` - the
 * root suite excludes `ui/`, so there is no import path across the two
 * workspaces. `notification-variables.test.ts` therefore asserts the sixteen
 * literal names, so a change on either side is a visible diff.
 *
 * `{{flierUrl}}` is deliberately **not** here: it is available to email's
 * plain-text alternative only, it is not one of the sixteen, and the Variables
 * reference names it in its caption alone (FR-61, N-7).
 */
export const NOTIFICATION_BODY_VARIABLE_NAMES = [
  'firstName',
  'fullName',
  'eventName',
  'eventDate',
  'startTime',
  'endTime',
  'venue',
  'periodName',
  'memberNo',
  'churchName',
  'daysToGo',
  'reminderNumber',
  'reminderCount',
  'weekday',
  'occurrenceDate',
  'eventEndDate',
] as const;

export type NotificationBodyVariableName = (typeof NOTIFICATION_BODY_VARIABLE_NAMES)[number];

/** The groups the reference draws (N-7's two families plus trigger content). */
export type NotificationVariableGroupId = 'event-member' | 'positional-dates' | 'trigger-content';

export interface NotificationVariableInfo {
  readonly name: string;
  readonly group: NotificationVariableGroupId;
  /** What the name resolves to, in the officer's words. */
  readonly description: string;
  /** When the value is frozen: the occurrence, the event, the church record. */
  readonly scope: string;
  /** The kind the name only resolves on; null when it resolves everywhere. */
  readonly requiresKind: NotificationSlotKind | null;
}

/** The three closed trigger-content names (event-occurrence-media Q14). */
export const NOTIFICATION_TRIGGER_VARIABLES: readonly NotificationVariableInfo[] = [
  {
    name: 'subActivityName',
    group: 'trigger-content',
    description: "The sub-activity's name · Bible study.",
    scope: 'activity_start · title and sub-activity name on WhatsApp',
    requiresKind: null,
  },
  {
    name: 'mediaTitle',
    group: 'trigger-content',
    description: "The posted item's title · Order of service.",
    scope: 'media_posted · every channel',
    requiresKind: null,
  },
  {
    name: 'mediaUrl',
    group: 'trigger-content',
    description: "The item's shortened first-party link · bit.ly/9c1e4a7b2d.",
    scope: 'media_posted · email, SMS, inbox, USSD · refused on WhatsApp',
    requiresKind: null,
  },
];

/**
 * The reference list, in the order the panel draws it. The order inside a group
 * is the panel's; the *set* is the server's sixteen.
 */
export const NOTIFICATION_VARIABLES: readonly NotificationVariableInfo[] = [
  {
    name: 'firstName',
    group: 'event-member',
    description: "The member's first name.",
    scope: 'per member, at fan-out',
    requiresKind: null,
  },
  {
    name: 'fullName',
    group: 'event-member',
    description: "The member's full name.",
    scope: 'per member, at fan-out',
    requiresKind: null,
  },
  {
    name: 'memberNo',
    group: 'event-member',
    description: "The member's number, e.g. M-0431.",
    scope: 'per member, at fan-out',
    requiresKind: null,
  },
  {
    name: 'eventName',
    group: 'event-member',
    description: "The event's name · Sunday Service.",
    scope: 'the event, frozen at send',
    requiresKind: null,
  },
  {
    name: 'eventDate',
    group: 'event-member',
    description: "The occurrence's date · 6 Dec 2026.",
    scope: 'the occurrence, frozen at send',
    requiresKind: null,
  },
  {
    name: 'startTime',
    group: 'event-member',
    description: "The occurrence's start · 09:00.",
    scope: 'the occurrence, frozen at send',
    requiresKind: null,
  },
  {
    name: 'endTime',
    group: 'event-member',
    description: "The occurrence's end · 11:00.",
    scope: 'the occurrence, frozen at send',
    requiresKind: null,
  },
  {
    name: 'venue',
    group: 'event-member',
    description: "The occurrence's venue · Auditorium.",
    scope: 'the occurrence, frozen at send',
    requiresKind: null,
  },
  {
    name: 'periodName',
    group: 'event-member',
    description: 'The period the event falls in · Advent.',
    scope: 'the event, frozen at send',
    requiresKind: null,
  },
  {
    name: 'churchName',
    group: 'event-member',
    description: "The church's name · Grace Chapel.",
    scope: 'the church record, frozen at send',
    requiresKind: null,
  },
  {
    name: 'daysToGo',
    group: 'positional-dates',
    description: 'Days from the send to the occurrence · 2 on Fri 4 Dec.',
    scope: 'the occurrence',
    requiresKind: null,
  },
  {
    name: 'reminderNumber',
    group: 'positional-dates',
    description: "This reminder's position among the reminder slots · 2 on this one.",
    scope: "the slot's anchor frame",
    requiresKind: 'reminder',
  },
  {
    name: 'reminderCount',
    group: 'positional-dates',
    description: 'How many reminder slots that frame carries · 2 here.',
    scope: "the slot's anchor frame",
    requiresKind: 'reminder',
  },
  {
    name: 'weekday',
    group: 'positional-dates',
    description: "The occurrence's weekday · Sunday.",
    scope: 'the occurrence',
    requiresKind: null,
  },
  {
    name: 'occurrenceDate',
    group: 'positional-dates',
    description: "The occurrence's date · Sun 6 Dec 2026.",
    scope: 'the occurrence',
    requiresKind: null,
  },
  {
    name: 'eventEndDate',
    group: 'positional-dates',
    description: "The series' last occurrence · 20 Dec 2026.",
    scope: 'the event',
    requiresKind: null,
  },
];

export interface NotificationVariableGroup {
  readonly id: NotificationVariableGroupId;
  readonly label: string;
  readonly variables: readonly NotificationVariableInfo[];
}

/**
 * The names a revision's kinds carry, filtered to the kinds it has: a reminder
 * counter resolves on a reminder body only, so a revision with no reminder slot
 * does not list them (N-7).
 */
export function notificationVariablesForKinds(
  kinds: readonly NotificationSlotKind[],
  triggerKinds: readonly NotificationTriggerKind[] = [],
): readonly NotificationVariableInfo[] {
  const base = NOTIFICATION_VARIABLES.filter(
    (variable) => variable.requiresKind === null || kinds.includes(variable.requiresKind),
  );
  return triggerKinds.length > 0 ? [...base, ...NOTIFICATION_TRIGGER_VARIABLES] : base;
}

/** How many names the revision's kinds carry; the tab strip counts them. */
export function notificationVariableCount(
  kinds: readonly NotificationSlotKind[],
  triggerKinds: readonly NotificationTriggerKind[] = [],
): number {
  return notificationVariablesForKinds(kinds, triggerKinds).length;
}

/** The filtered names, grouped the way the reference draws them. */
export function notificationVariableGroups(
  kinds: readonly NotificationSlotKind[],
  triggerKinds: readonly NotificationTriggerKind[] = [],
): readonly NotificationVariableGroup[] {
  const variables = notificationVariablesForKinds(kinds, triggerKinds);
  const groups: NotificationVariableGroup[] = [
    { id: 'event-member', label: 'Event & member', variables: [] },
    { id: 'positional-dates', label: 'Positional & dates', variables: [] },
    { id: 'trigger-content', label: 'Trigger content · 3 closed', variables: [] },
  ];
  for (const variable of variables) {
    const group = groups.find((candidate) => candidate.id === variable.group);
    if (!group) continue;
    (group.variables as NotificationVariableInfo[]).push(variable);
  }
  return groups.filter((group) => group.variables.length > 0);
}
