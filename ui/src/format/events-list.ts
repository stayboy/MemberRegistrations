import type { EventParentItem, EventParentStatus } from '../api/events';

/**
 * The events-list deep link from a series occurrence (FR-43):
 * `/events?series=<id>&from=<date>&to=<date>`. The page reads it once at mount.
 * The `from`/`to` window belongs to `useDateWindow`; only the series filter is
 * seeded here so the two paths cannot disagree.
 */
export interface EventsListSeed {
  readonly seriesId: string;
}

export function seedEventsListQuery(searchParams: Pick<URLSearchParams, 'get'>): EventsListSeed {
  return { seriesId: searchParams.get('series')?.trim() ?? '' };
}

export type EventTypeFilter = 'all' | 'attended' | 'non_attended';
export type OccurrenceSourceFilter = 'all' | 'series' | 'manual' | 'member_date';
export type MemberDateAnchorFilter = 'all' | 'dob' | 'joined_on' | 'wedding_on';
export type EventStatusFilter = 'all' | EventParentStatus;

export interface EventsListFilters {
  readonly search: string;
  readonly eventType: EventTypeFilter;
  readonly occurrenceSource: OccurrenceSourceFilter;
  readonly memberDateField: MemberDateAnchorFilter;
  readonly status: EventStatusFilter;
  readonly openEndedOnly: boolean;
}

export const EMPTY_EVENTS_LIST_FILTERS: EventsListFilters = {
  search: '',
  eventType: 'all',
  occurrenceSource: 'all',
  memberDateField: 'all',
  status: 'all',
  openEndedOnly: false,
};

export function memberDateFieldLabel(
  field: 'dob' | 'joined_on' | 'wedding_on' | null | undefined,
): string {
  if (field === 'dob') return 'Birthday';
  if (field === 'joined_on') return 'Membership anniversary';
  if (field === 'wedding_on') return 'Wedding anniversary';
  return 'Member-date';
}

export function eventAnchorLabel(event: Pick<EventParentItem, 'memberDateField'>): string {
  return memberDateFieldLabel(event.memberDateField);
}

/** Client-side search and axis filters over the loaded window rows. */
export function filterEventParents(
  events: readonly EventParentItem[],
  filters: EventsListFilters,
): EventParentItem[] {
  const search = filters.search.trim().toLowerCase();
  return events.filter((event) => {
    const eventType = event.eventType ?? 'attended';
    const source = event.occurrenceSource ?? null;
    if (filters.eventType !== 'all' && eventType !== filters.eventType) return false;
    if (filters.occurrenceSource !== 'all' && source !== filters.occurrenceSource) return false;
    if (
      filters.memberDateField !== 'all' &&
      (source !== 'member_date' || event.memberDateField !== filters.memberDateField)
    ) {
      return false;
    }
    if (filters.status !== 'all' && event.status !== filters.status) return false;
    if (filters.openEndedOnly && !(eventType === 'non_attended' && event.endDate === null)) {
      return false;
    }
    if (!search) return true;
    const subjects = event.occurrences
      .map((occurrence) => occurrence.subject ?? '')
      .join(' ')
      .toLowerCase();
    const venues = [
      event.venueName ?? '',
      ...event.occurrences.map((occurrence) => occurrence.venue ?? ''),
    ]
      .join(' ')
      .toLowerCase();
    return (
      event.name.toLowerCase().includes(search) ||
      (event.eventNo ?? '').toLowerCase().includes(search) ||
      venues.includes(search) ||
      subjects.includes(search)
    );
  });
}

export function eventsFooterLabel(events: readonly EventParentItem[]): string {
  const attended = events.filter((event) => (event.eventType ?? 'attended') === 'attended').length;
  const nonAttended = events.length - attended;
  const memberDate = events.filter((event) => event.occurrenceSource === 'member_date').length;
  const openEnded = events.filter(
    (event) => (event.eventType ?? 'attended') === 'non_attended' && event.endDate === null,
  ).length;
  return `${events.length} ${events.length === 1 ? 'event' : 'events'} in this window · ${attended} attended · ${nonAttended} non-attended · ${memberDate} member-date · ${openEnded} open-ended`;
}

export function isOpenEndedEvent(event: EventParentItem): boolean {
  return (event.eventType ?? 'attended') === 'non_attended' && event.endDate === null;
}
