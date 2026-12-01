import { describe, expect, it } from 'vitest';
import {
  EXCEPTION_KIND_LABELS,
  exceptionKindLabel,
  exceptionNoteLabel,
  nextOccurrenceLabel,
  scheduleLabel,
  seriesStatusLabel,
} from './series';
import { createEmptySchedule, toScheduleRrule, type EventScheduleForm } from './event-form';
import { WEEKDAYS, type WeekdayCode } from './rrule';
import { formatCalendarDate } from './datetime';

const formatDate = (value: string) =>
  formatCalendarDate(value, { dateStyle: 'dmy', timeCycle: 'h24' });

describe('scheduleLabel', () => {
  it('names the daily form', () => {
    expect(scheduleLabel('FREQ=DAILY')).toBe('Daily');
    expect(scheduleLabel('FREQ=DAILY;INTERVAL=3')).toBe('Every 3 days');
  });

  it('names a weekly form with one day and with several days', () => {
    expect(scheduleLabel('FREQ=WEEKLY;BYDAY=SU')).toBe('Weekly on Sunday');
    expect(scheduleLabel('FREQ=WEEKLY;BYDAY=MO,WE,FR')).toBe(
      'Weekly on Monday, Wednesday and Friday',
    );
  });

  it('names a weekly interval before the day list', () => {
    expect(scheduleLabel('FREQ=WEEKLY;INTERVAL=2;BYDAY=MO,WE')).toBe(
      'Every 2 weeks on Monday and Wednesday',
    );
    expect(scheduleLabel('FREQ=WEEKLY;BYDAY=SU;INTERVAL=2')).toBe('Every 2 weeks on Sunday');
  });

  it('names the monthly day-of-month form', () => {
    expect(scheduleLabel('FREQ=MONTHLY;BYMONTHDAY=15')).toBe('Monthly on day 15');
    expect(scheduleLabel('FREQ=MONTHLY;BYMONTHDAY=1,15')).toBe('Monthly on days 1 and 15');
    expect(scheduleLabel('FREQ=MONTHLY;INTERVAL=2;BYMONTHDAY=1')).toBe('Every 2 months on day 1');
  });

  it('names the monthly positional form', () => {
    expect(scheduleLabel('FREQ=MONTHLY;BYSETPOS=-1;BYDAY=SA')).toBe(
      'Monthly on the last Saturday of the month',
    );
    expect(scheduleLabel('FREQ=MONTHLY;BYSETPOS=1;BYDAY=MO')).toBe(
      'Monthly on the first Monday of the month',
    );
    expect(scheduleLabel('FREQ=MONTHLY;BYSETPOS=2;BYDAY=SA')).toBe(
      'FREQ=MONTHLY;BYSETPOS=2;BYDAY=SA',
    );
  });

  it('ignores WKST, which the vocabulary emits on an interval-bearing weekly rule', () => {
    expect(scheduleLabel('FREQ=WEEKLY;INTERVAL=2;WKST=SU;BYDAY=SU')).toBe(
      'Every 2 weeks on Sunday',
    );
  });

  it('accepts lower-case input, because the API normalises before storage', () => {
    expect(scheduleLabel('freq=weekly;byday=su')).toBe('Weekly on Sunday');
  });

  it('falls back to the raw RRULE for unsupported shapes', () => {
    expect(scheduleLabel('FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=25')).toBe(
      'FREQ=YEARLY;BYMONTH=12;BYMONTHDAY=25',
    );
    expect(scheduleLabel('FREQ=WEEKLY;COUNT=5')).toBe('FREQ=WEEKLY;COUNT=5');
    expect(scheduleLabel('FREQ=WEEKLY')).toBe('FREQ=WEEKLY');
    expect(scheduleLabel('FREQ=MONTHLY;BYDAY=1MO')).toBe('FREQ=MONTHLY;BYDAY=1MO');
    expect(scheduleLabel('not-an-rrule')).toBe('not-an-rrule');
    expect(scheduleLabel('FREQ=DAILY;INTERVAL=0')).toBe('FREQ=DAILY;INTERVAL=0');
  });

  it('trims the raw fallback without rewriting it', () => {
    expect(scheduleLabel('  FREQ=YEARLY  ')).toBe('FREQ=YEARLY');
  });
});

/**
 * FR-42f: the pending rule reads in the same words as a stored one inside the
 * vocabulary, and the raw string shows only outside it. This sweeps the builder's
 * whole output space - every cadence, daily and weekly intervals in range, every
 * non-empty weekday set, and both monthly arms - so a vocabulary the builder
 * accepts can never fall through to the raw rule.
 */
describe('the builder vocabulary reads in words (FR-42f)', () => {
  // A Thursday, so the weekday fallbacks are exercised against a known date.
  const EFFECTIVE_FROM = '2026-01-15';

  function ruleFor(patch: Partial<EventScheduleForm>): string {
    const rule = toScheduleRrule(
      { ...createEmptySchedule(EFFECTIVE_FROM), ...patch },
      EFFECTIVE_FROM,
    );
    expect(rule).not.toBeNull();
    return rule as string;
  }

  function weekdaySets(): WeekdayCode[][] {
    const sets: WeekdayCode[][] = [];
    for (let mask = 1; mask < 1 << WEEKDAYS.length; mask += 1) {
      sets.push(WEEKDAYS.filter((_, index) => (mask & (1 << index)) !== 0));
    }
    return sets;
  }

  function builderRules(): string[] {
    const rules: string[] = [];

    for (let interval = 1; interval <= 7; interval += 1) {
      rules.push(ruleFor({ cadence: 'daily', interval: String(interval) }));
    }

    for (const weekdays of weekdaySets()) {
      for (let interval = 1; interval <= 4; interval += 1) {
        rules.push(ruleFor({ cadence: 'weekly', weekdays, interval: String(interval) }));
      }
      rules.push(ruleFor({ cadence: 'fortnightly', weekdays, interval: '2' }));
    }

    for (let day = 1; day <= 31; day += 1) {
      rules.push(ruleFor({ cadence: 'monthly', monthlyMode: 'day', dayOfMonth: String(day) }));
    }

    for (const position of ['first', 'last'] as const) {
      for (const positionWeekday of WEEKDAYS) {
        rules.push(
          ruleFor({ cadence: 'monthly', monthlyMode: 'position', position, positionWeekday }),
        );
      }
    }

    return rules;
  }

  it('labels every rule the builder can author, never the raw string', () => {
    const rules = builderRules();
    // 7 daily + (4 weekly intervals + 1 fortnightly) x 127 weekday sets
    // + 31 monthly days + 2 positions x 7 weekdays. The count keeps the sweep
    // from passing vacuously if the builder stops emitting a shape.
    expect(rules).toHaveLength(7 + 5 * 127 + 31 + 14);
    expect(rules.filter((rule) => scheduleLabel(rule) === rule)).toEqual([]);
    expect(rules.filter((rule) => scheduleLabel(rule).includes('FREQ='))).toEqual([]);
  });
});

describe('nextOccurrenceLabel', () => {
  it('formats the API-supplied first occurrence as a UTC calendar date', () => {
    expect(nextOccurrenceLabel('2026-11-05', 90, formatDate)).toBe('5 November 2026');
  });

  it('names the requested window instead of inventing a date', () => {
    expect(nextOccurrenceLabel(null, 90, formatDate)).toBe('None in 90 days');
    expect(nextOccurrenceLabel(null, 30, formatDate)).toBe('None in 30 days');
  });
});

describe('exception labels', () => {
  it('names both exception kinds', () => {
    expect(EXCEPTION_KIND_LABELS).toEqual({ cancelled: 'Cancelled', extra: 'Extra' });
    expect(exceptionKindLabel('cancelled')).toBe('Cancelled');
    expect(exceptionKindLabel('extra')).toBe('Extra');
  });

  it('shows the reason, says one is missing on a legacy cancellation, and keeps extras bare', () => {
    expect(exceptionNoteLabel('cancelled', 'Public holiday')).toBe('Public holiday');
    expect(exceptionNoteLabel('cancelled', null)).toBe('No reason recorded');
    expect(exceptionNoteLabel('cancelled', '   ')).toBe('No reason recorded');
    expect(exceptionNoteLabel('extra', null)).toBe('—');
  });
});

describe('seriesStatusLabel', () => {
  it('is active until the API supplies an archive timestamp', () => {
    expect(seriesStatusLabel(null)).toBe('Active');
    expect(seriesStatusLabel('2026-11-05T10:00:00.000Z')).toBe('Archived');
  });
});
