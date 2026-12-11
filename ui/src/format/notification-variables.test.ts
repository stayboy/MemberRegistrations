import { describe, expect, it } from 'vitest';
import {
  NOTIFICATION_BODY_VARIABLE_NAMES,
  NOTIFICATION_VARIABLES,
  notificationVariableGroups,
  notificationVariablesForKinds,
} from './notification-variables';

/**
 * The sixteen names are a **UI copy** of `src/domain/notifications/variables.ts`;
 * the root suite excludes `ui/`, so there is no import path across the two
 * workspaces. Asserting the literal names here is what keeps the copy honest: a
 * change on either side shows up as a failing test rather than as a silent
 * difference in the reference panel.
 */
const SERVER_NAMES = [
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
];

describe('notification variables', () => {
  it('names the sixteen body variables and nothing else', () => {
    expect([...NOTIFICATION_BODY_VARIABLE_NAMES].sort()).toEqual([...SERVER_NAMES].sort());
    expect(NOTIFICATION_VARIABLES).toHaveLength(16);
    expect(NOTIFICATION_VARIABLES.map((variable) => variable.name).sort()).toEqual(
      [...SERVER_NAMES].sort(),
    );
  });

  it('keeps {{flierUrl}} out of the set: it is the email alternative only', () => {
    expect(NOTIFICATION_BODY_VARIABLE_NAMES).not.toContain('flierUrl');
    expect(NOTIFICATION_VARIABLES.map((variable) => variable.name)).not.toContain('flierUrl');
  });

  it('gives every name a description and a scope', () => {
    for (const variable of NOTIFICATION_VARIABLES) {
      expect(variable.description.length).toBeGreaterThan(0);
      expect(variable.scope.length).toBeGreaterThan(0);
    }
  });

  it('groups the names as Event & member and Positional & dates', () => {
    const groups = notificationVariableGroups(['announce', 'reminder', 'starts']);
    expect(groups.map((group) => group.label)).toEqual(['Event & member', 'Positional & dates']);
    expect(groups[0]?.variables.map((variable) => variable.name)).toEqual([
      'firstName',
      'fullName',
      'memberNo',
      'eventName',
      'eventDate',
      'startTime',
      'endTime',
      'venue',
      'periodName',
      'churchName',
    ]);
    expect(groups[1]?.variables.map((variable) => variable.name)).toEqual([
      'daysToGo',
      'reminderNumber',
      'reminderCount',
      'weekday',
      'occurrenceDate',
      'eventEndDate',
    ]);
  });

  it('hides the reminder counters until the revision carries a reminder slot', () => {
    const withReminder = notificationVariablesForKinds(['announce', 'reminder']);
    expect(withReminder).toHaveLength(16);
    expect(withReminder.map((variable) => variable.name)).toContain('reminderNumber');
    expect(withReminder.map((variable) => variable.name)).toContain('reminderCount');

    const withoutReminder = notificationVariablesForKinds(['announce', 'starts']);
    expect(withoutReminder).toHaveLength(14);
    expect(withoutReminder.map((variable) => variable.name)).not.toContain('reminderNumber');
    expect(withoutReminder.map((variable) => variable.name)).not.toContain('reminderCount');
  });

  it('drops an empty group rather than drawing a heading with no rows', () => {
    const groups = notificationVariableGroups(['announce']);
    expect(groups).toHaveLength(2);
    expect(groups.every((group) => group.variables.length > 0)).toBe(true);
  });
});
