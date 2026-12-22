import {
  Badge,
  Button,
  Dropdown,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Option,
  ProgressBar,
  Spinner,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Tag,
  Text,
} from '@fluentui/react-components';
import { ArrowClockwiseRegular, CalendarAddRegular, SearchRegular } from '@fluentui/react-icons';
import { useInfiniteQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type ComponentProps } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isUnauthorized } from '../api/errors';
import {
  DEFAULT_EVENT_LIMIT,
  listEventParents,
  type EventParentItem,
  type EventParentStatus,
  type EventRecurrenceSchedule,
} from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { DateWindowControl, useDateWindow } from '../components/DateWindowControl';
import { PageFrame } from '../components/PageFrame';
import { eventStatusLabel, venueLabel } from '../format/events';
import {
  EMPTY_EVENTS_LIST_FILTERS,
  eventAnchorLabel,
  eventsFooterLabel,
  filterEventParents,
  isOpenEndedEvent,
} from '../format/events-list';
import { scheduleLabel } from '../format/series';
import { useEventStyles } from './events-styles';
import { useDateTimeFormat } from '../shell/DateTimeProvider';

type BadgeColor = ComponentProps<typeof Badge>['color'];

const PAGE_SIZE = DEFAULT_EVENT_LIMIT;

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Check the API connection and try again.';
}

function eventHref(eventId: string): string {
  return `/events/${encodeURIComponent(eventId)}`;
}

function statusColor(status: EventParentStatus): BadgeColor {
  if (status === 'active') return 'success';
  if (status === 'archived') return 'subtle';
  return 'informative';
}

/** The summary's server-computed ratio; the browser only formats the number. */
function percentLabel(rate: number): string {
  return new Intl.NumberFormat(undefined, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(rate);
}

function isNonAttended(event: EventParentItem): boolean {
  return (event.eventType ?? 'attended') === 'non_attended';
}

function isMemberDate(event: EventParentItem): boolean {
  return event.occurrenceSource === 'member_date';
}

function memberDatePhrase(event: EventParentItem): string {
  if (event.memberDateField === 'dob') return "Each member's date of birth";
  if (event.memberDateField === 'joined_on') return "Each member's joined date";
  if (event.memberDateField === 'wedding_on') return "Each member's wedding date";
  return "Each member's date";
}

function anchorCode(event: EventParentItem): string {
  if (event.memberDateField === 'dob') return 'dob';
  if (event.memberDateField === 'joined_on') return 'joined on';
  if (event.memberDateField === 'wedding_on') return 'wedding on';
  return 'member date';
}

/** The event number and, after it, the period's line or the venue the mock's first cell carries. */
function identityLine(event: EventParentItem): string {
  const number = event.eventNo || 'No number yet';
  if (event.period) {
    const period =
      event.period.frequency === 'monthly' ? `${event.period.name} · monthly` : event.period.name;
    return `${number} · ${period}`;
  }
  if (isNonAttended(event)) {
    if (isMemberDate(event)) return `${number} · Member dates · ${anchorCode(event)}`;
    if (event.occurrenceSource === 'manual') {
      const ceremonies = event.occurrences.length;
      return ceremonies > 0
        ? `${number} · Manual dates · ${ceremonies} ${ceremonies === 1 ? 'ceremony' : 'ceremonies'}`
        : `${number} · Manual dates`;
    }
    return `${number} · Series`;
  }
  const venue = event.venueName?.trim() || venueLabel(event.venueType);
  return `${number} · ${venue}`;
}

function footerLabel(events: readonly EventParentItem[]): string {
  return eventsFooterLabel(events);
}

/**
 * The detail's rule (FR-6): the schedule version with the latest `effectiveFrom`
 * wins. The list labels that version's RRULE through `scheduleLabel` and never
 * expands it into dates (FR-5).
 */
function latestSchedule(event: EventParentItem): EventRecurrenceSchedule | null {
  if (!event.recurrence) return null;
  return (
    [...event.recurrence.schedules].sort((left, right) =>
      right.effectiveFrom.localeCompare(left.effectiveFrom),
    )[0] ?? null
  );
}

/**
 * A `draft` or `archived` parent's summary still computes its figures, but the
 * badge says why the row is not running: the progress and next date are a dash
 * rather than a draft's zeros or an archived event's cancelled rows (owner,
 * 2026-12-01).
 */
function showsWindowFigures(event: EventParentItem): boolean {
  return event.status !== 'draft' && event.status !== 'archived';
}

/**
 * `3 of 5 held · 1 cancelled` from the summary's own partition (events FR-2,
 * AC-2): `held` is the member-tracking sessions held plus the headcount-only
 * ones, and the total adds cancelled and upcoming so one date is never counted
 * twice. `occurrences` stays on the wire and is never counted here.
 */
function occurrencesLabel(event: EventParentItem): string {
  const { memberSessions, headcountSessions, cancelled, upcoming } = event.summary.attendance;
  const held = memberSessions.held + headcountSessions.held;
  const label = `${held} of ${held + cancelled + upcoming} held`;
  return cancelled > 0 ? `${label} · ${cancelled} cancelled` : label;
}

/**
 * Events → Events (events FR-1/FR-2/FR-5, UI FR-42): the date-window list read
 * through `view=parent`, one row per event. Each row shows the event name and
 * its Repeats/Period/Standalone tag, the event number with its venue, the
 * audience summary exactly as the server renders it (as a tag), and its dates: a
 * recurring event's human-readable schedule label and, whatever the kind, the
 * server's next occurrence (or an explicit empty state) beside a standalone or
 * period event's own date range. The window's occurrence progress (`3 of 5
 * held`), the window attendance (text plus its bar) and offering figures and the
 * stored status follow. A draft parent carries the FR-42 Draft badge. Selecting
 * the event name opens the detail.
 */
export function EventsListPage() {
  const styles = useEventStyles();
  const navigate = useNavigate();
  const { baseUrl, session, signOut } = useSession();
  const { formatDate, formatRange } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [window, setWindow] = useDateWindow();

  const eventsQuery = useInfiniteQuery({
    queryKey: ['events', baseUrl, 'list', window.from, window.to],
    queryFn: ({ signal, pageParam }) =>
      listEventParents(baseUrl, token, {
        ...window,
        limit: PAGE_SIZE,
        offset: pageParam === 0 ? undefined : pageParam,
        signal,
      }),
    initialPageParam: 0,
    getNextPageParam: (lastPage, _pages, lastPageParam) =>
      lastPage.length < PAGE_SIZE ? undefined : lastPageParam + PAGE_SIZE,
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (isUnauthorized(eventsQuery.error)) {
      void signOut();
    }
  }, [eventsQuery.error, signOut]);

  const events = useMemo(() => eventsQuery.data?.pages.flat() ?? [], [eventsQuery.data]);
  const loadedCount = events.length;
  const [filters, setFilters] = useState(EMPTY_EVENTS_LIST_FILTERS);
  const filtered = useMemo(() => filterEventParents(events, filters), [events, filters]);

  function whenContent(event: EventParentItem): { main: string; sub: string } {
    const schedule = latestSchedule(event);
    const nextOccurrence = event.summary.nextOccurrence;
    const startTime = event.startTime?.trim();
    const next = event.occurrences.find(
      (occurrence) => occurrence.date === nextOccurrence && occurrence.status !== 'cancelled',
    );
    const venue = next?.venue?.trim() || event.venueName?.trim() || venueLabel(event.venueType);
    const openEnded = isOpenEndedEvent(event);
    if (isMemberDate(event)) {
      const main = memberDatePhrase(event);
      if (nextOccurrence) {
        return {
          main,
          sub: `Next ${formatDate(nextOccurrence)}${startTime ? ` · ${startTime}` : ''}${openEnded ? ' · open-ended' : ''}`,
        };
      }
      return {
        main: 'No future occurrence',
        sub: `Started ${formatDate(event.startDate)} · open-ended since`,
      };
    }
    if (isNonAttended(event)) {
      const ceremonies = event.occurrences.filter(
        (occurrence) => occurrence.status !== 'cancelled',
      ).length;
      const main =
        event.occurrenceSource === 'manual'
          ? nextOccurrence
            ? `${ceremonies} ${ceremonies === 1 ? 'ceremony' : 'ceremonies'} · next ${formatDate(nextOccurrence)}`
            : 'No future occurrence'
          : schedule
            ? scheduleLabel(schedule.rrule)
            : nextOccurrence
              ? `Next ${formatDate(nextOccurrence)}`
              : 'No future occurrence';
      const sub = nextOccurrence
        ? `${startTime ? `${startTime} · ` : ''}${venue}${openEnded ? ' · open-ended' : ''}`
        : `Started ${formatDate(event.startDate)}${openEnded ? ' · open-ended since' : ''}`;
      return { main, sub };
    }
    if (event.recurrence) {
      return {
        main: schedule ? scheduleLabel(schedule.rrule) : 'Repeats',
        sub: nextOccurrence ? `Next ${formatDate(nextOccurrence)}` : 'None in 90 days',
      };
    }
    return {
      main: formatRange(event.startDate, event.endDate ?? event.startDate),
      sub: nextOccurrence ? `Next ${formatDate(nextOccurrence)}` : 'None in 90 days',
    };
  }

  return (
    <PageFrame
      sectionId="events"
      title="Events"
      submenu="Events"
      description="Every dated event, whether generated from a series or created for a one-off conference. Attendance is per event date."
      actions={[
        {
          id: 'new-event',
          kind: 'verb',
          label: 'New event',
          icon: <CalendarAddRegular />,
          onSelect: () => navigate('/events/new'),
        },
        {
          id: 'refresh',
          kind: 'utility',
          label: 'Refresh',
          icon: <ArrowClockwiseRegular />,
          onSelect: () => {
            void eventsQuery.refetch();
          },
          disabled: eventsQuery.isFetching,
        },
      ]}
    >
      <div className={styles.page}>
        <div className={styles.toolbar}>
          <Input
            type="search"
            aria-label="Search events by name, event number, venue or subject"
            placeholder="Search name, event no, venue, subject"
            value={filters.search}
            onChange={(_event, data) => setFilters({ ...filters, search: data.value })}
            contentBefore={<SearchRegular />}
          />
          <DateWindowControl
            value={window}
            onChange={setWindow}
            label="Events date window"
            hint="UTC dates · events outside this window are not shown."
          />
          <Dropdown
            aria-label="Event type filter"
            value={
              filters.eventType === 'all'
                ? 'All types'
                : filters.eventType === 'attended'
                  ? 'Attended'
                  : 'Non-attended'
            }
            selectedOptions={[filters.eventType]}
            onOptionSelect={(_event, data) =>
              setFilters({
                ...filters,
                eventType: (data.optionValue as typeof filters.eventType) ?? 'all',
              })
            }
          >
            <Option value="all">All types</Option>
            <Option value="attended">Attended</Option>
            <Option value="non_attended">Non-attended</Option>
          </Dropdown>
          <Dropdown
            aria-label="Occurrence source filter"
            value={
              filters.occurrenceSource === 'all'
                ? 'All sources'
                : filters.occurrenceSource === 'series'
                  ? 'Series'
                  : filters.occurrenceSource === 'manual'
                    ? 'Manual dates'
                    : 'Member dates'
            }
            selectedOptions={[filters.occurrenceSource]}
            onOptionSelect={(_event, data) =>
              setFilters({
                ...filters,
                occurrenceSource: (data.optionValue as typeof filters.occurrenceSource) ?? 'all',
              })
            }
          >
            <Option value="all">All sources</Option>
            <Option value="series">Series</Option>
            <Option value="manual">Manual dates</Option>
            <Option value="member_date">Member dates</Option>
          </Dropdown>
          <Dropdown
            aria-label="Member-date anchor filter"
            value={
              filters.memberDateField === 'all'
                ? 'All member dates'
                : eventAnchorLabel({ memberDateField: filters.memberDateField })
            }
            selectedOptions={[filters.memberDateField]}
            onOptionSelect={(_event, data) =>
              setFilters({
                ...filters,
                memberDateField: (data.optionValue as typeof filters.memberDateField) ?? 'all',
              })
            }
          >
            <Option value="all">All member dates</Option>
            <Option value="dob">Birthday (dob)</Option>
            <Option value="joined_on">Membership anniversary (joined on)</Option>
            <Option value="wedding_on">Wedding anniversary (wedding on)</Option>
          </Dropdown>
          <Dropdown
            aria-label="Event status filter"
            value={filters.status === 'all' ? 'All statuses' : eventStatusLabel(filters.status)}
            selectedOptions={[filters.status]}
            onOptionSelect={(_event, data) =>
              setFilters({
                ...filters,
                status: (data.optionValue as typeof filters.status) ?? 'all',
              })
            }
          >
            <Option value="all">All statuses</Option>
            <Option value="active">Active</Option>
            <Option value="draft">Draft</Option>
            <Option value="archived">Archived</Option>
          </Dropdown>
          <Switch
            label="Open-ended"
            checked={filters.openEndedOnly}
            onChange={(_event, data) => setFilters({ ...filters, openEndedOnly: data.checked })}
          />
        </div>
        {loadedCount > 0 ? (
          <Text size={200} className={styles.muted}>
            A non-attended event records dates only, so it carries no attendance and no roster; its
            row names the occurrence source and the anchor instead.
          </Text>
        ) : null}

        {eventsQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Events could not be loaded</MessageBarTitle>
              {errorMessage(eventsQuery.error)}
              <Button
                size="small"
                appearance="transparent"
                onClick={() => {
                  void eventsQuery.refetch();
                }}
              >
                Retry
              </Button>
            </MessageBarBody>
          </MessageBar>
        ) : null}

        <section className={styles.panel} aria-label="Events">
          {eventsQuery.isPending ? (
            <div className={styles.state}>
              <Spinner label="Loading events…" />
            </div>
          ) : loadedCount === 0 ? (
            eventsQuery.isError ? null : (
              <div className={styles.empty}>
                <Text className={styles.emptyTitle}>No events in this window</Text>
                <Text size={200} className={styles.muted}>
                  Widen the date window to review held, scheduled or cancelled events.
                </Text>
              </div>
            )
          ) : filtered.length === 0 ? (
            <div className={styles.empty}>
              <Text className={styles.emptyTitle}>No events match these filters</Text>
              <Text size={200} className={styles.muted}>
                Clear the search or widen the filters to see the loaded events again.
              </Text>
            </div>
          ) : (
            <>
              <div className={styles.tableWrap}>
                <Table className={styles.table} size="small" aria-label="Events">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Event</TableHeaderCell>
                      <TableHeaderCell>Audience</TableHeaderCell>
                      <TableHeaderCell>When</TableHeaderCell>
                      <TableHeaderCell>Occurrences in window</TableHeaderCell>
                      <TableHeaderCell>Attendance</TableHeaderCell>
                      <TableHeaderCell>Offerings</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((event) => {
                      const { attendance, offerings } = event.summary;
                      const memberSessions = attendance.memberSessions;
                      const nonAttended = isNonAttended(event);
                      const memberDate = isMemberDate(event);
                      const when = showsWindowFigures(event) ? whenContent(event) : null;
                      return (
                        <TableRow key={event.id}>
                          <TableCell>
                            <div className={styles.identity}>
                              <div className={styles.metaValue}>
                                <Link className={styles.link} to={eventHref(event.id)}>
                                  {event.name}
                                </Link>
                                {nonAttended ? (
                                  <Badge appearance="tint" color="informative" size="small">
                                    Non-attended
                                  </Badge>
                                ) : event.period ? (
                                  <Badge appearance="tint" color="brand" size="small">
                                    Period
                                  </Badge>
                                ) : event.recurrence ? (
                                  <Badge appearance="tint" color="informative" size="small">
                                    Repeats
                                  </Badge>
                                ) : (
                                  <Badge appearance="tint" color="subtle" size="small">
                                    Standalone
                                  </Badge>
                                )}
                                {memberDate ? (
                                  <Badge appearance="tint" color="brand" size="small">
                                    {`Member-date · ${eventAnchorLabel(event)}`}
                                  </Badge>
                                ) : null}
                              </div>
                              <Text size={200} className={styles.muted}>
                                {identityLine(event)}
                              </Text>
                            </div>
                          </TableCell>
                          <TableCell>
                            <Tag
                              appearance="outline"
                              size="small"
                              className={styles.audienceTag}
                              primaryText={{ className: styles.audienceTagText }}
                              title={event.audience.summary}
                            >
                              {event.audience.name}
                            </Tag>
                          </TableCell>
                          <TableCell>
                            {when ? (
                              <div className={styles.when}>
                                <Text size={200}>{when.main}</Text>
                                <Text size={200} className={styles.muted}>
                                  {when.sub}
                                </Text>
                              </div>
                            ) : (
                              <Text size={200} className={styles.muted}>
                                —
                              </Text>
                            )}
                          </TableCell>
                          <TableCell>
                            {showsWindowFigures(event) ? (
                              <Text size={200}>{occurrencesLabel(event)}</Text>
                            ) : (
                              <Text size={200} className={styles.muted}>
                                —
                              </Text>
                            )}
                          </TableCell>
                          <TableCell>
                            {nonAttended ? (
                              <div className={styles.counts}>
                                <Text size={200} className={styles.muted}>
                                  —
                                </Text>
                                <Text size={200} className={styles.muted}>
                                  Not tracked
                                </Text>
                              </div>
                            ) : memberSessions.held === 0 ? (
                              <Text size={200} className={styles.muted}>
                                —
                              </Text>
                            ) : (
                              <div className={styles.counts}>
                                <Text size={200}>
                                  {memberSessions.present}/{memberSessions.expected}
                                  {memberSessions.rate === null
                                    ? ''
                                    : ` · ${percentLabel(memberSessions.rate)}`}
                                </Text>
                                {memberSessions.rate === null ? null : (
                                  <ProgressBar
                                    aria-hidden
                                    value={memberSessions.rate}
                                    thickness="medium"
                                  />
                                )}
                              </div>
                            )}
                          </TableCell>
                          <TableCell>
                            {offerings.attachedCount === 0
                              ? 'None'
                              : `${offerings.attachedCount} attached`}
                          </TableCell>
                          <TableCell>
                            <Badge appearance="tint" color={statusColor(event.status)} size="small">
                              {eventStatusLabel(event.status)}
                            </Badge>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className={styles.listFooter}>
                <Text size={200} className={styles.muted}>
                  {footerLabel(filtered)}
                </Text>
                <Text size={200} className={styles.muted}>
                  {`Showing 1-${filtered.length} of ${loadedCount}`}
                </Text>
                {eventsQuery.hasNextPage ? (
                  <Button
                    appearance="secondary"
                    onClick={() => {
                      void eventsQuery.fetchNextPage();
                    }}
                    disabled={eventsQuery.isFetchingNextPage}
                  >
                    {eventsQuery.isFetchingNextPage ? 'Loading…' : 'Load more'}
                  </Button>
                ) : null}
              </div>
            </>
          )}
        </section>
      </div>
    </PageFrame>
  );
}
