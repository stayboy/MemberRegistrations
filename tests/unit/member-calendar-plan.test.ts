import { describe, expect, it } from 'vitest';
import { assertSlots, type PlanEventFacts } from '../../src/domain/notifications/plan.js';
import { anniversaryDate, anniversariesBetween } from '../../src/repos/member-date-occurrences.js';
import { hasFutureOccurrence } from '../../src/domain/notifications/instances.js';

const NOW = new Date('2026-12-21T10:00:00Z');

function facts(overrides: Partial<PlanEventFacts> = {}): PlanEventFacts {
  return {
    startDate: '2027-01-03',
    endDate: null,
    startTime: '07:00',
    endTime: null,
    timezone: 'UTC',
    occurrences: [],
    eventType: 'non_attended',
    occurrenceSource: 'series',
    memberDateField: null,
    ...overrides,
  };
}

describe('member-date occurrence dates', () => {
  it('maps 29 February to 28 February in non-leap years', () => {
    expect(anniversaryDate('1990-02-29', 2027)).toBe('2027-02-28');
    expect(anniversaryDate('1990-02-29', 2028)).toBe('2028-02-29');
    expect(anniversariesBetween('1990-02-29', '2027-01-01', '2028-12-31')).toEqual([
      '2027-02-28',
      '2028-02-29',
    ]);
  });
});

describe('non-attended plan rules', () => {
  it('refuses an occurrence anchor on an occurrence-less event', () => {
    expect(() =>
      assertSlots(
        [{ kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 }],
        facts({ occurrenceSource: 'manual', occurrences: [] }),
        NOW,
      ),
    ).toThrow(/occurrence anchor/);
  });

  it('requires an announce slot and announce-before-reminder for series/manual plans', () => {
    const occurrences = [
      { date: '2027-01-10', startTime: '07:00', endTime: null, status: 'scheduled' },
    ];
    expect(() =>
      assertSlots(
        [{ kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 }],
        facts({ occurrenceSource: 'series', occurrences }),
        NOW,
      ),
    ).toThrow(/announce slot/);
    expect(() =>
      assertSlots(
        [
          { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 0 },
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -60 },
        ],
        facts({ occurrenceSource: 'series', occurrences }),
        NOW,
      ),
    ).toThrow(/announce must resolve before/);
    expect(
      assertSlots(
        [
          { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: -2880 },
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
        ],
        facts({ occurrenceSource: 'series', occurrences }),
        NOW,
      ),
    ).toHaveLength(2);
  });

  it('member-date plans allow announce/reminder only, one announce, reminder before announce, default 09:00', () => {
    const occurrences = [
      {
        id: 'occ-1',
        date: '2027-01-10',
        startTime: null,
        endTime: null,
        status: 'scheduled',
        memberId: 'm1',
      },
    ];
    const memberDate = facts({
      occurrenceSource: 'member_date',
      memberDateField: 'dob',
      startTime: null,
      occurrences,
    });
    expect(
      assertSlots(
        [
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: -1440 },
          { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 0 },
        ],
        memberDate,
        NOW,
      ).map((entry) => [entry.kind, entry.instant.toISOString()]),
    ).toEqual([
      ['reminder', '2027-01-09T09:00:00.000Z'],
      ['announce', '2027-01-10T09:00:00.000Z'],
    ]);
    expect(() =>
      assertSlots(
        [{ kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0 }],
        memberDate,
        NOW,
      ),
    ).toThrow();
    expect(() =>
      assertSlots([{ kind: 'last', anchor: 'event_end', offsetMinutes: 0 }], memberDate, NOW),
    ).toThrow();
    expect(() =>
      assertSlots(
        [
          { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 0 },
          { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 60 },
        ],
        memberDate,
        NOW,
      ),
    ).toThrow(/exactly one announce/);
    expect(() =>
      assertSlots(
        [
          { kind: 'reminder', anchor: 'occurrence_start', offsetMinutes: 60 },
          { kind: 'announce', anchor: 'occurrence_start', offsetMinutes: 0 },
        ],
        memberDate,
        NOW,
      ),
    ).toThrow(/must precede the announce/);
  });

  it('future check uses last non-cancelled occurrence, or endDate for occurrence-less events', () => {
    const pastOccurrence = [
      { date: '2026-12-20', startTime: null, endTime: null, status: 'scheduled' },
    ];
    expect(
      hasFutureOccurrence(facts({ occurrenceSource: 'manual', occurrences: pastOccurrence }), NOW),
    ).toBe(false);
    expect(hasFutureOccurrence(facts({ occurrenceSource: 'manual', occurrences: [] }), NOW)).toBe(
      true,
    );
    expect(
      hasFutureOccurrence(
        facts({ occurrenceSource: 'manual', occurrences: [], endDate: '2026-12-20' }),
        NOW,
      ),
    ).toBe(false);
  });
});
