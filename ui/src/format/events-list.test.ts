import { describe, expect, it } from 'vitest';
import type { EventParentItem, EventWindowSummary } from '../api/events';
import {
  EMPTY_EVENTS_LIST_FILTERS,
  eventAnchorLabel,
  eventsFooterLabel,
  filterEventParents,
  isOpenEndedEvent,
  memberDateFieldLabel,
  seedEventsListQuery,
} from './events-list';

function params(values: Record<string, string>): URLSearchParams {
  return new URLSearchParams(values);
}

describe('seedEventsListQuery', () => {
  it('seeds the series filter from a series occurrence link', () => {
    const seed = seedEventsListQuery(
      params({ series: 'series-1', from: '2027-06-15', to: '2027-06-15' }),
    );

    expect(seed).toEqual({ seriesId: 'series-1' });
  });

  it('returns an empty series id when the link has no series filter', () => {
    expect(seedEventsListQuery(params({}))).toEqual({ seriesId: '' });
    expect(seedEventsListQuery(params({ from: '2027-06-15', to: '2027-06-15' }))).toEqual({
      seriesId: '',
    });
  });

  it('trims the series id', () => {
    expect(seedEventsListQuery(params({ series: '  series-1  ' })).seriesId).toBe('series-1');
  });
});

const SUMMARY: EventWindowSummary = {
  from: '2026-09-01',
  to: '2026-12-01',
  nextOccurrence: '2026-12-25',
  attendance: {
    memberSessions: { held: 1, expected: 3, present: 3, rate: 1 },
    lastHeld: { date: '2026-11-01', expected: 3, present: 3 },
    headcountSessions: { held: 0 },
    cancelled: 0,
    upcoming: 1,
  },
  offerings: {
    attachedCount: 0,
    currency: 'GHS',
    paidMinor: 0,
    pledgedMinor: 0,
    outstandingMinor: 0,
    countedMinor: 0,
    visitors: { count: 0, paidMinor: 0 },
  },
};

function parent(overrides: Partial<EventParentItem> = {}): EventParentItem {
  return {
    id: 'event-1',
    eventNo: 'EVT-2026-001',
    name: 'Funeral',
    audienceIds: ['aud-everyone'],
    audiences: [{ id: 'aud-everyone', name: 'Everyone', system: true, summary: 'Everyone' }],
    audienceId: 'aud-everyone',
    audience: { id: 'aud-everyone', name: 'Everyone', system: true, summary: 'Everyone' },
    period: null,
    ministry: null,
    presbyterOnly: false,
    timezone: 'UTC',
    description: null,
    venueType: 'auditorium',
    venueName: null,
    startDate: '2026-12-01',
    endDate: null,
    startTime: '10:00',
    endTime: null,
    tracksMembers: false,
    status: 'active',
    eventType: 'non_attended',
    occurrenceSource: 'manual',
    memberDateField: null,
    schedule: { locked: false, reasons: [] },
    recurrence: null,
    occurrences: [
      {
        id: 'occ-1',
        date: '2026-12-26',
        startTime: '10:00',
        endTime: null,
        status: 'scheduled',
        venue: "St. Peter's, Tema",
        subject: 'Funeral for Akosua Boakye',
        capture: null,
        note: null,
        present: 0,
        expected: 0,
        importedRows: 0,
        source: 'none',
        legacyEventNo: null,
      },
    ],
    offerings: [],
    stats: {
      attachedEvents: 0,
      pledgedMinor: 0,
      paidMinor: 0,
      pendingMinor: 0,
      honorRate: 0,
      contributionCount: 0,
    },
    summary: SUMMARY,
    ...overrides,
  };
}

describe('the events list filter and footer (facelift row 33/26)', () => {
  const birthday = parent({
    id: 'event-birthday',
    eventNo: 'EVT-2026-043',
    name: 'Birthday blessing',
    occurrenceSource: 'member_date',
    memberDateField: 'dob',
    occurrences: [],
  });
  const funeral = parent();
  const attended = parent({
    id: 'event-service',
    eventNo: 'EVT-2026-002',
    name: 'Sunday Service',
    eventType: 'attended',
    occurrenceSource: null,
    memberDateField: null,
    tracksMembers: true,
    occurrences: [],
    endDate: '2026-12-31',
  });
  const rows = [birthday, funeral, attended];

  it('labels the member-date anchors and the footer counts by the new axes', () => {
    expect(memberDateFieldLabel('dob')).toBe('Birthday');
    expect(memberDateFieldLabel('joined_on')).toBe('Membership anniversary');
    expect(memberDateFieldLabel('wedding_on')).toBe('Wedding anniversary');
    expect(eventAnchorLabel(birthday)).toBe('Birthday');
    expect(isOpenEndedEvent(birthday)).toBe(true);
    expect(isOpenEndedEvent(attended)).toBe(false);
    expect(eventsFooterLabel(rows)).toBe(
      '3 events in this window · 1 attended · 2 non-attended · 1 member-date · 2 open-ended',
    );
  });

  it('searches name, event number, venue and subject free text', () => {
    expect(
      filterEventParents(rows, { ...EMPTY_EVENTS_LIST_FILTERS, search: 'akosua' }).map((e) => e.id),
    ).toEqual(['event-1']);
    expect(
      filterEventParents(rows, { ...EMPTY_EVENTS_LIST_FILTERS, search: 'peter' }).map((e) => e.id),
    ).toEqual(['event-1']);
    expect(
      filterEventParents(rows, { ...EMPTY_EVENTS_LIST_FILTERS, search: 'EVT-2026-043' }).map(
        (e) => e.id,
      ),
    ).toEqual(['event-birthday']);
  });

  it('filters by eventType, occurrenceSource, memberDateField, status and open-ended', () => {
    expect(
      filterEventParents(rows, { ...EMPTY_EVENTS_LIST_FILTERS, eventType: 'non_attended' }).map(
        (e) => e.id,
      ),
    ).toEqual(['event-birthday', 'event-1']);
    expect(
      filterEventParents(rows, { ...EMPTY_EVENTS_LIST_FILTERS, occurrenceSource: 'manual' }).map(
        (e) => e.id,
      ),
    ).toEqual(['event-1']);
    expect(
      filterEventParents(rows, { ...EMPTY_EVENTS_LIST_FILTERS, memberDateField: 'wedding_on' }),
    ).toEqual([]);
    expect(
      filterEventParents(rows, { ...EMPTY_EVENTS_LIST_FILTERS, openEndedOnly: true }).map(
        (e) => e.id,
      ),
    ).toEqual(['event-birthday', 'event-1']);
  });
});
