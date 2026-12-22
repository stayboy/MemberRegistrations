import {
  Badge,
  Button,
  Card,
  Divider,
  Link,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import {
  AddRegular,
  ArchiveRegular,
  ArrowClockwiseRegular,
  ArrowLeftRegular,
  CheckmarkCircleRegular,
  DeleteRegular,
  EditRegular,
} from '@fluentui/react-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Fragment, useEffect, useState, type ComponentProps } from 'react';
import {
  Link as RouterLink,
  useLocation,
  useNavigate,
  useParams,
  useSearchParams,
} from 'react-router-dom';
import { isUnauthorized } from '../api/errors';
import {
  archiveEventParent,
  getEventParent,
  removeEventRecurrenceException,
  type EventOccurrenceItem,
  type EventOfferingItem,
  type EventParentStatus,
  type EventRecurrenceException,
  type EventRecurrenceSchedule,
  type EventVenueType,
} from '../api/events';
import {
  getNotificationPlan,
  listNotificationSuppressions,
  type NotificationOpenedPlan,
} from '../api/notification-plans';
import { useSession } from '../auth/SessionProvider';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { DateWindowControl, useDateWindow } from '../components/DateWindowControl';
import { InfoTooltip } from '../components/InfoTooltip';
import { PageFrame } from '../components/PageFrame';
import type { PageAction } from '../components/PageActions';
import {
  PublishDoorDialogs,
  PublishOutcomeBanner,
  usePublishDoor,
  type PublishOutcome,
} from '../components/PublishDoor';
import { SessionHeadcount } from '../components/SessionHeadcount';
import { SessionImportPanel } from '../components/SessionImportPanel';
import { occurrenceFrom, type Occurrence } from '../features/attendance-import/AttendanceWorkspace';
import { captureState, endActionState } from '../format/capture';
import {
  eventStatusLabel,
  ministryLabel,
  sessionCaptureLine,
  sessionSourceLabel,
  sessionStatusLabel,
  venueLabel,
} from '../format/events';
import {
  coverageCaption,
  coverageLabel,
  planNextSend,
  suppressionSummaryLine,
} from '../format/notification-plans';
import { periodProvenanceLine } from '../format/period';
import { offeringKindLabel } from '../format/offerings';
import { cadenceLabel, fromRrule } from '../format/rrule';
import { exceptionKindLabel, exceptionNoteLabel } from '../format/series';
import { writeFailure, type WriteFailure } from '../format/write-errors';

import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { AddExceptionDialog } from './AddExceptionDialog';
import { AddOccurrenceDialog } from './AddOccurrenceDialog';
import { AddScheduleVersionDialog } from './AddScheduleVersionDialog';
import { AttachOfferingDialog } from './AttachOfferingDialog';
import { CancelOccurrenceDialog } from './CancelOccurrenceDialog';
import { DetachOfferingDialog } from './DetachOfferingDialog';
import { EventAttendanceDialog } from './EventAttendanceDialog';
import { SeriesSummaryTiles } from './SeriesSummaryTiles';
import { useEventStyles } from './events-styles';

type BadgeColor = ComponentProps<typeof Badge>['color'];

/** AC-62: a draft cannot cancel a date, and the row says why rather than hiding it. */
export const DRAFT_CANCEL_REASON = 'Publish the event before cancelling a date';

/**
 * The named period's mechanics (owner, 2026-11-26): the card prints the name and
 * the catalogue's definition, and everything about what a period is and what
 * happened to its dates rides the info glyph's tooltip. It states only what the
 * read supports - the dates were resolved at save and are stored, not regenerated
 * - never a week-start rule the read does not carry.
 */
const PERIOD_PROVENANCE_EXPLANATION =
  'This event is scheduled by a named period rather than an rrule. Its rule is stored on the event, so it has no schedule versions, and the dates it generated are ordinary occurrences. The dates were resolved when the event was saved and are stored: they are not regenerated from the rule.';

/** The period glyph's accessible name; its tooltip is {@link PERIOD_PROVENANCE_EXPLANATION}. */
const PERIOD_INFO_LABEL = 'What the named period means';

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Check the API connection and try again.';
}

function venueColor(venueType: EventVenueType): BadgeColor {
  if (venueType === 'hybrid') return 'brand';
  if (venueType === 'virtual') return 'subtle';
  return 'informative';
}

function statusColor(status: EventParentStatus): BadgeColor {
  if (status === 'active') return 'success';
  if (status === 'archived') return 'subtle';
  return 'informative';
}

/**
 * FR-6 (owner, 2026-12-08): the recurrence is **one grid ordered by date**. A
 * schedule row carries its version; an exception row carries the schedule in
 * force on its date, resolved by label selection - the newest stored version
 * whose `effectiveFrom` is on or before the date. The rule is never expanded
 * locally (FR-5). A schedule and an exception on the same date order the
 * schedule first: the version applies from that date, the exception overrides it.
 */
type RecurrenceRow =
  | {
      readonly key: string;
      readonly date: string;
      readonly kind: 'schedule';
      readonly version: EventRecurrenceSchedule;
    }
  | {
      readonly key: string;
      readonly date: string;
      readonly kind: 'cancelled' | 'extra';
      readonly exception: EventRecurrenceException;
    };

function recurrenceRowsOf(
  schedules: readonly EventRecurrenceSchedule[],
  exceptions: readonly EventRecurrenceException[],
): RecurrenceRow[] {
  const rows: RecurrenceRow[] = [
    ...schedules.map((version) => ({
      key: `schedule-${version.effectiveFrom}`,
      date: version.effectiveFrom,
      kind: 'schedule' as const,
      version,
    })),
    ...exceptions.map((exception) => ({
      key: `exception-${exception.date}`,
      date: exception.date,
      kind: exception.kind,
      exception,
    })),
  ];
  return rows.sort((left, right) => {
    const byDate = left.date.localeCompare(right.date);
    if (byDate !== 0) return byDate;
    const leftSchedule = left.kind === 'schedule' ? 0 : 1;
    const rightSchedule = right.kind === 'schedule' ? 0 : 1;
    return leftSchedule - rightSchedule;
  });
}

/** The list's Rule cell vocabulary; an unknown rule prints its stored string. */
function ruleLabel(rrule: string): string {
  const cadence = fromRrule(rrule);
  return cadence ? cadenceLabel(cadence) : rrule;
}

/**
 * The version in force on a date: the newest `effectiveFrom <= date`. The page
 * holds the versions newest-first, so the first match is the resolved one.
 */
function resolvedRule(
  schedules: readonly EventRecurrenceSchedule[],
  date: string,
): EventRecurrenceSchedule | null {
  return schedules.find((version) => version.effectiveFrom <= date) ?? null;
}

/**
 * Events → event detail (events FR-4/FR-5/FR-6/FR-39, UI FR-42/FR-42e): the
 * parent read with its identity, the server-rendered audience summary, the
 * recurrence's schedule versions and exceptions **in one grid**, the window
 * occurrence table, the **window summary** and the **Active offerings** list.
 * The identity row keeps the count with the names; the list carries the
 * attachments, its **Attach offering** verb
 * and a per-row **Detach**, still with no money and no **View terms** (owner,
 * 2026-12-08 - the list clause reverses the 2026-11-30 retirement, the money rule
 * and the post-MVP per-date detail stand).
 *
 * The body under the identity card is the mock's two columns (drawing v8, owner
 * 2026-12-08): the occurrence table first at the main column's width, then the
 * recurrence and offerings panels side by side in equal columns, with the window
 * summary as a vertical stat list in a 320 px right rail. The rail and the pair
 * both collapse to one column below 1100 px. The drawing's second rail card -
 * Notifications - is AC-52, the Deliveries round's deliverable, and is not drawn
 * here.
 *
 * The page's write verbs follow the parent's state (AC-62): **Edit** and, on a
 * draft, **Publish** and a disabled **Archive**, or **Archive** on an active
 * parent, sit in the one `Actions` menu with `Refresh` as the bare utility to its
 * left. **Publish** is the page's primary action and runs the publish door
 * (FR-98) - an immediate attempt, with the pick and typed-check dialogs only on
 * refusal, and the held or opened outcome banner on this surface. An occurrence's
 * **Cancel** is a row control; **Add schedule version** and **Add exception** are
 * the recurrence grid's panel-head verbs. An archived parent offers no write verb
 * and no **Restore** - archiving is terminal - and the page says it is read-only.
 *
 * The roster figure is the API's transitional `expected` count, labelled Roster
 * and never merged with present or coloured here. The status and next occurrence
 * are the API's; the screen never classifies an event by comparing dates (FR-3).
 *
 * A period-created event carries its provenance as one line at the head of its
 * identity card (spec: named periods; round `detail-grammar`, Q5). The detail
 * has no resolved-dates preview: its dates are stored, and the occurrence table
 * is the record, so a preview resolved from the earliest schedule version would
 * describe a different window from the one on screen (Q1).
 */
export function EventDetailPage() {
  const styles = useEventStyles();
  const navigate = useNavigate();
  const location = useLocation();
  const { id = '' } = useParams<{ id: string }>();
  const { baseUrl, session, signOut } = useSession();
  const { formatDate, formatTime, formatRange } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [window, setWindow] = useDateWindow();
  const [selected, setSelected] = useState<EventOccurrenceItem | null>(null);
  const [importFor, setImportFor] = useState<Occurrence | null>(null);
  const queryClient = useQueryClient();
  const [searchParams, setSearchParams] = useSearchParams();

  // A publish the create door ran hands its summary here in router state (AC-56):
  // the detail shows the same opened (or held) banner on arrival and drops the
  // state, so a refresh does not announce a second publish.
  const handed = (location.state ?? null) as {
    readonly openedPlan?: NotificationOpenedPlan;
    readonly held?: boolean;
  } | null;
  const [arrival] = useState<PublishOutcome | null>(() =>
    handed?.openedPlan
      ? { kind: 'opened', plan: handed.openedPlan }
      : handed?.held
        ? { kind: 'held' }
        : null,
  );

  // FR-42e: the page's own confirm targets and the acting surface's failures.
  const [archiveOpen, setArchiveOpen] = useState(false);
  const [actionFailure, setActionFailure] = useState<WriteFailure | null>(null);
  const [cancelTarget, setCancelTarget] = useState<EventOccurrenceItem | null>(null);
  const [addOccurrenceOpen, setAddOccurrenceOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [exceptionOpen, setExceptionOpen] = useState(false);
  const [recurrenceFailure, setRecurrenceFailure] = useState<WriteFailure | null>(null);
  const [removingException, setRemovingException] = useState<EventRecurrenceException | null>(null);
  // FR-39: the Active offerings list's own surfaces - the picker, the detach
  // confirmation and the refusal banner on the panel the operator acted on.
  const [attachOpen, setAttachOpen] = useState(false);
  const [detachTarget, setDetachTarget] = useState<EventOfferingItem | null>(null);
  const [offeringsFailure, setOfferingsFailure] = useState<WriteFailure | null>(null);

  const eventQuery = useQuery({
    queryKey: ['events', baseUrl, 'detail', id, window.from, window.to],
    queryFn: ({ signal }) =>
      getEventParent(baseUrl, token, id, {
        from: window.from,
        to: window.to,
        signal,
      }),
    enabled: Boolean(token) && id.length > 0 && window.from <= window.to,
  });

  // The single event read carries the period's **definition** and its `dates`
  // shape, so this page reads no catalogue: one request, and no second source
  // that could disagree with it (owner, 2026-11-27). The form still fetches the
  // catalogue, because it needs the whole list to choose from.
  // The publish door (FR-98): the immediate attempt, the pick and typed-check
  // dialogs on refusal, and the held/opened outcome banner on this surface.
  const door = usePublishDoor({ eventId: id, initialOutcome: arrival });

  // AC-62's cancel-success handoff needs the plan's state. This is the same key
  // and function the Notifications card below uses, so it shares that read
  // rather than issuing a second request.
  const planQuery = useQuery({
    queryKey: ['notification-plan', baseUrl, id],
    queryFn: ({ signal }) => getNotificationPlan(baseUrl, token, id, signal),
    enabled: Boolean(token) && id.length > 0,
  });
  const planInForce = planQuery.data?.status === 'in_force';

  const archiveMutation = useMutation({
    mutationFn: () => archiveEventParent(baseUrl, token, id),
  });
  const removeExceptionMutation = useMutation({
    mutationFn: (date: string) => removeEventRecurrenceException(baseUrl, token, id, date),
  });

  useEffect(() => {
    if (isUnauthorized(eventQuery.error)) void signOut();
  }, [eventQuery.error, signOut]);

  // The handed-over banner has shown; drop the state so a refresh or a back
  // navigation does not announce the same publish again.
  useEffect(() => {
    if (!handed) return;
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
  }, [handed, location.pathname, location.search, navigate]);

  const event = eventQuery.data;
  const occurrences = event?.occurrences ?? [];
  const schedules = [...(event?.recurrence?.schedules ?? [])].sort((left, right) =>
    right.effectiveFrom.localeCompare(left.effectiveFrom),
  );
  const exceptions = event?.recurrence?.exceptions ?? [];
  const recurrenceRows = recurrenceRowsOf(schedules, exceptions);
  const archived = event?.status === 'archived';
  const draft = event?.status === 'draft';
  const nonAttended = event !== undefined && (event.eventType ?? 'attended') === 'non_attended';
  const memberDate = event !== undefined && event.occurrenceSource === 'member_date';
  const manualNonAttended =
    event !== undefined && nonAttended && event.occurrenceSource === 'manual';
  const actionBusy = door.busy || archiveMutation.isPending;

  // The pair is two equal columns only while both panels are drawn. A period event
  // has no recurrence and an archived event has no offerings list, so one survivor
  // takes the column on its own rather than sitting in half of it.
  const showsRecurrence =
    event !== undefined && !event.period && !(nonAttended && event.occurrenceSource !== 'series');
  const showsOfferings = !archived;
  const pairClass = showsRecurrence && showsOfferings ? styles.detailPair : styles.detailSingle;

  // The rule in words, for the block's tooltip: the event's own span (the API
  // derives it from the occurrences it holds, never from this page's window) and
  // the read's own shape, so the grammar is the form's own.
  const provenanceLine = event?.period
    ? periodProvenanceLine(
        event.period,
        formatRange(event.startDate, event.endDate ?? event.startDate),
        event.period.dates,
      )
    : null;

  function invalidateEvent(): void {
    void queryClient.invalidateQueries({ queryKey: ['events', baseUrl] });
  }

  /** The picker's catalogue is filtered by the event's attachments, so it moves with them. */
  function invalidateOfferings(): void {
    invalidateEvent();
    void queryClient.invalidateQueries({ queryKey: ['offerings', baseUrl] });
  }

  /** FR-42g/AC-64: a refusal is a banner on the surface the operator acted on. */
  function reportFailure(
    error: unknown,
    fallbackTitle: string,
    set: (failure: WriteFailure) => void,
  ): void {
    if (isUnauthorized(error)) {
      void signOut();
      return;
    }
    set(writeFailure(error, fallbackTitle));
  }

  function publish(): void {
    if (actionBusy || !event) return;
    setActionFailure(null);
    // FR-98: the immediate attempt. Publish invalidates the event reads; the
    // door itself re-reads the plan when the publish held.
    door.publish(event.id, {
      eventName: event.name,
      onOpened: invalidateEvent,
      onHeld: invalidateEvent,
    });
  }

  function archive(): void {
    if (archiveMutation.isPending) return;
    setActionFailure(null);
    archiveMutation.mutate(undefined, {
      onSuccess: () => {
        setArchiveOpen(false);
        invalidateEvent();
      },
      onError: (error: unknown) => {
        setArchiveOpen(false);
        reportFailure(error, 'The event was not archived', setActionFailure);
      },
    });
  }

  function removeException(): void {
    if (!removingException || removeExceptionMutation.isPending) return;
    const date = removingException.date;
    setRecurrenceFailure(null);
    removeExceptionMutation.mutate(date, {
      onSuccess: () => {
        setRemovingException(null);
        invalidateEvent();
      },
      onError: (error: unknown) => {
        setRemovingException(null);
        reportFailure(error, 'The exception was not removed', setRecurrenceFailure);
      },
    });
  }

  // FR-42e/AC-62: the verbs follow the parent's state. An archived parent offers
  // none, a draft offers Publish as primary with Archive unavailable, and an
  // active parent offers Archive. `Refresh` is the bare utility and never an item.
  const actions: PageAction[] = [];
  if (event && !archived) {
    actions.push({
      id: 'edit',
      kind: 'verb',
      label: 'Edit',
      icon: <EditRegular />,
      disabled: actionBusy,
      onSelect: () => navigate(`/events/${encodeURIComponent(event.id)}/edit`),
    });
    if (draft) {
      actions.push({
        id: 'publish',
        kind: 'verb',
        label: 'Publish',
        icon: <CheckmarkCircleRegular />,
        primary: true,
        disabled: actionBusy,
        onSelect: publish,
      });
    }
    actions.push({
      id: 'archive',
      kind: 'verb',
      label: 'Archive',
      icon: <ArchiveRegular />,
      destructive: true,
      disabled: draft || actionBusy,
      onSelect: () => {
        setActionFailure(null);
        setArchiveOpen(true);
      },
    });
  }
  actions.push({
    id: 'refresh',
    kind: 'utility',
    label: 'Refresh',
    icon: <ArrowClockwiseRegular />,
    onSelect: () => {
      void eventQuery.refetch();
    },
    disabled: eventQuery.isFetching,
  });

  // FR-8a: a retired route forwards here with `import=<date>`. The date is a
  // calendar date matched to the occurrence the parent read returned for the
  // window; no derived occurrence is invented when nothing matches, so closing
  // the panel and dropping the parameter are the same act.
  const linkedDate = searchParams.get('import');
  const linkedOccurrence = linkedDate
    ? occurrences.find((candidate) => candidate.date === linkedDate)
    : undefined;
  const panelOccurrence: Occurrence | null =
    importFor ?? (event && linkedOccurrence ? occurrenceFrom(event, linkedOccurrence) : null);

  function clearImportParam(): void {
    if (!linkedDate) return;
    const next = new URLSearchParams(searchParams);
    next.delete('import');
    setSearchParams(next, { replace: true });
  }

  /**
   * FR-8/AC-7: a successful batch invalidates the events, series and imports queries, and the member
   * reads whose attendance lines it changed - the same set the retired page invalidated. A close
   * shares it, because an end-only batch moves the occurrence row's capture state too.
   */
  function invalidateAfterCapture(): void {
    for (const root of ['events', 'series', 'imports', 'member', 'members']) {
      void queryClient.invalidateQueries({ queryKey: [root, baseUrl] });
    }
  }

  return (
    <PageFrame
      sectionId="events"
      title={event?.name ?? 'Event'}
      submenu={event?.name ?? 'Event detail'}
      description="Occurrences, attendance and offerings for one event, as the API derives them for the chosen window."
      controls={
        <Button
          icon={<ArrowLeftRegular />}
          appearance="secondary"
          onClick={() => navigate('/events')}
        >
          Back to events
        </Button>
      }
      actions={actions}
    >
      <div className={styles.page}>
        {eventQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The event could not be loaded</MessageBarTitle>
              {errorMessage(eventQuery.error)}
              <Button
                size="small"
                appearance="transparent"
                onClick={() => {
                  void eventQuery.refetch();
                }}
              >
                Retry
              </Button>
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {actionFailure ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>{actionFailure.title}</MessageBarTitle>
              {actionFailure.message}
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {/* FR-98/AC-56: the publish door's outcome - the refusal under its own
            title with its repair pointer, the held warning, or the opened facts. */}
        <PublishOutcomeBanner door={door} />

        {eventQuery.isPending ? (
          <div className={styles.state}>
            <Spinner label="Loading the event…" />
          </div>
        ) : eventQuery.isError || !event ? null : (
          <>
            <div className={styles.toolbar}>
              {nonAttended ? (
                <div className={styles.metaValue}>
                  <Badge appearance="tint" color="informative" size="small">
                    Non-attended
                  </Badge>
                  {memberDate ? (
                    <Badge appearance="tint" color="brand" size="small">
                      Member dates
                    </Badge>
                  ) : null}
                  <Text size={200} className={styles.muted}>
                    {memberDate
                      ? `Member dates · ${event.memberDateField ?? ''} · one live event, church-wide`
                      : manualNonAttended
                        ? 'Non-attended · manual ceremony dates · date and venue key each occurrence'
                        : 'Non-attended · series occurrences · notices only, no attendance'}
                  </Text>
                </div>
              ) : null}
              <DateWindowControl
                value={window}
                onChange={setWindow}
                label="Event window"
                hint="UTC dates · the API owns today and the 90-day next occurrence."
              />
            </div>

            <Card className={styles.meta} data-testid="event-identity">
              <div className={styles.metaRows}>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Event number</Text>
                  <Text className={styles.metaValue}>{event.eventNo || 'No number yet'}</Text>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Audience</Text>
                  <Text className={styles.metaValue}>{event.audience.summary}</Text>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Ministry</Text>
                  <Text className={styles.metaValue}>{ministryLabel(event.ministry)}</Text>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Timezone</Text>
                  <Text className={styles.metaValue}>{event.timezone}</Text>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Venue</Text>
                  <div className={styles.metaValue}>
                    <Badge appearance="tint" color={venueColor(event.venueType)} size="small">
                      {venueLabel(event.venueType)}
                    </Badge>
                    {event.venueName ? (
                      <Text size={200} className={styles.muted}>
                        {event.venueName}
                      </Text>
                    ) : null}
                  </div>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Status</Text>
                  <div className={styles.metaValue}>
                    <Badge appearance="tint" color={statusColor(event.status)} size="small">
                      {eventStatusLabel(event.status)}
                    </Badge>
                  </div>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Dates</Text>
                  <Text className={styles.metaValue}>
                    {event.endDate
                      ? formatRange(event.startDate, event.endDate)
                      : `${formatDate(event.startDate)} · ongoing`}
                  </Text>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Times</Text>
                  <Text className={styles.metaValue}>
                    {formatTime(event.startTime)}
                    {event.endTime ? `–${formatTime(event.endTime)}` : ''} · {event.timezone}
                  </Text>
                </div>
                <div className={styles.metaRow}>
                  <Text className={styles.metaLabel}>Offerings</Text>
                  {/*
                    Owner, 2026-11-26 (drawing v16): the count, then the names in
                    brackets as anchors, middle-dot separated, inline in the meta
                    value - `2 (Sunday offering · Building fund)`. Names only: an
                    offering is not tied to a currency. The identity row carries the
                    count, and the rail's Offerings fact repeats it as a window fact
                    from the same attachments, so the two cannot disagree: the
                    **Active offerings** list below carries the rows and the two
                    verbs (Attach offering and per-row Detach), and the full offering
                    detail is post-MVP, so the anchors
                    have **no destination yet**: Fluent `Link` with `as="a"` and no
                    `href` is blue and hover-underlined but inert - never a button,
                    and never an invented route.
                  */}
                  <Text data-testid="event-offerings">
                    {event.offerings.length === 0 ? (
                      'None'
                    ) : (
                      <>
                        {`${event.offerings.length} (`}
                        {event.offerings.map((offering, index) => (
                          <Fragment key={offering.offeringId}>
                            {index > 0 ? ' · ' : null}
                            <Link as="a">{offering.name}</Link>
                          </Fragment>
                        ))}
                        {')'}
                      </>
                    )}
                  </Text>
                </div>
              </div>
              {/*
                The named period's block sits at the foot of the identity card,
                inside it (owner, 2026-11-26; drawing v16): the label, the period's
                **name** in semibold with the mechanics on its info glyph, and the
                catalogue's own **definition** as the visible sentence beneath - no
                invented prose. Both facts come from this read's `period`
                (owner, 2026-11-27): a blank definition prints nothing, so the page
                never invents one.
              */}
              {event.period ? (
                <>
                  <Divider />
                  <div className={styles.periodBlock}>
                    <Text className={styles.metaLabel}>Named period</Text>
                    <span className={styles.periodNameRow}>
                      <Text
                        weight="semibold"
                        className={styles.periodName}
                        data-testid="event-period-provenance"
                      >
                        {event.period.name}
                      </Text>
                      <InfoTooltip
                        name={PERIOD_INFO_LABEL}
                        explanation={`${provenanceLine ?? event.period.name}. ${PERIOD_PROVENANCE_EXPLANATION}`}
                      />
                    </span>
                    {event.period.definition ? (
                      <Text
                        className={styles.periodDefinition}
                        data-testid="event-period-definition"
                      >
                        {event.period.definition}
                      </Text>
                    ) : null}
                  </div>
                </>
              ) : null}
              {event.description ? (
                <>
                  <Divider />
                  <Text className={styles.metaLabel}>Description</Text>
                  <p className={styles.description}>{event.description}</p>
                </>
              ) : null}
            </Card>

            {archived ? (
              <MessageBar intent="warning">
                <MessageBarBody>
                  <MessageBarTitle>This event is archived</MessageBarTitle>
                  It is read-only: occurrences, schedule versions and exceptions cannot be changed.
                  Archiving is terminal by contract, so there is no Restore.
                </MessageBarBody>
              </MessageBar>
            ) : null}

            {/*
              The body is two columns, as the mock's draft detail is (drawing v8): the
              books - the occurrence table and the recurrence/offerings pair - in the main
              column, and the indirect facts - the window summary - in a 320 px rail with a
              24 px gutter. Below 1100 px the rail drops under the column and the pair stacks
              (the styles own both breakpoints).
            */}
            <div className={styles.detailBody}>
              <div className={styles.detailColumn}>
                {/* AC-52: the notifications card - a read-only summary whose only
                    control is the link to the plan page. */}
                <PlanStatusCard eventId={event.id} eventStatus={event.status} />
                {nonAttended ? (
                  <section
                    className={styles.panel}
                    aria-label={memberDate ? 'Member occurrences' : 'Ceremonies'}
                  >
                    <div className={styles.sectionHeader}>
                      <h2 className={styles.panelTitle}>
                        {memberDate
                          ? 'Members due'
                          : manualNonAttended
                            ? 'Ceremonies'
                            : 'Occurrences'}
                      </h2>
                      <Text size={200} className={styles.muted}>
                        {occurrences.length} occurrence{occurrences.length === 1 ? '' : 's'}
                        {memberDate ? ' in this window' : ''}
                      </Text>
                      {manualNonAttended && !archived ? (
                        <div className={styles.panelVerbs}>
                          <Button
                            icon={<AddRegular />}
                            appearance="secondary"
                            onClick={() => setAddOccurrenceOpen(true)}
                          >
                            Add occurrence
                          </Button>
                        </div>
                      ) : null}
                    </div>
                    {memberDate ? (
                      <Text as="p" size={200} className={styles.muted}>
                        One occurrence per member per year, generated from the member&apos;s
                        anchored date. No roster or attendance is created; each occurrence targets
                        that member alone, and a guardian receives it for a minor.
                      </Text>
                    ) : manualNonAttended ? (
                      <Text as="p" size={200} className={styles.muted}>
                        One standing event carries every ceremony, so the officer adds a dated
                        occurrence instead of creating a new event each time. An occurrence is
                        identified by its date and venue: two ceremonies on one day at different
                        venues coexist. The subject is free text; a linked member receives the
                        profile history entry (life-event date and ceremony date are recorded
                        separately).
                      </Text>
                    ) : null}
                    {occurrences.length === 0 ? (
                      <div className={styles.empty}>
                        <Text className={styles.emptyTitle}>No occurrences in this window</Text>
                        <Text size={200} className={styles.muted}>
                          {memberDate
                            ? 'Occurrences are generated daily across the next 90 days from each eligible member’s date.'
                            : manualNonAttended
                              ? 'Add a dated ceremony occurrence, or widen the window.'
                              : 'Widen the window; the API generates the dates and the screen never expands the RRULE.'}
                        </Text>
                      </div>
                    ) : (
                      <div className={styles.tableWrap}>
                        <Table
                          className={styles.sessionTable}
                          size="small"
                          aria-label={memberDate ? 'Member occurrences' : 'Ceremonies'}
                        >
                          <TableHeader>
                            <TableRow>
                              <TableHeaderCell>Date</TableHeaderCell>
                              {memberDate ? <TableHeaderCell>Member</TableHeaderCell> : null}
                              <TableHeaderCell>Venue</TableHeaderCell>
                              <TableHeaderCell>Subject</TableHeaderCell>
                              {memberDate ? null : <TableHeaderCell>Linked member</TableHeaderCell>}
                              <TableHeaderCell>Status</TableHeaderCell>
                              <TableHeaderCell aria-label="Action" />
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {occurrences.map((occurrence) => (
                              <TableRow key={occurrence.id}>
                                <TableCell>{formatDate(occurrence.date)}</TableCell>
                                {memberDate ? (
                                  <TableCell>
                                    <div className={styles.statusStack}>
                                      <Text weight="semibold">
                                        {occurrence.memberName ||
                                          occurrence.subjects?.[0]?.name ||
                                          occurrence.memberNo ||
                                          'Member'}
                                      </Text>
                                      {occurrence.memberNo ? (
                                        <Text size={200} className={styles.muted}>
                                          {occurrence.memberNo}
                                        </Text>
                                      ) : null}
                                    </div>
                                  </TableCell>
                                ) : null}
                                <TableCell>{occurrence.venue || '—'}</TableCell>
                                <TableCell>{occurrence.subject || '—'}</TableCell>
                                {memberDate ? null : (
                                  <TableCell>
                                    {occurrence.subjects && occurrence.subjects.length > 0
                                      ? occurrence.subjects
                                          .map((subject) => `${subject.memberNo} · ${subject.name}`)
                                          .join(', ')
                                      : '—'}
                                  </TableCell>
                                )}
                                <TableCell className={styles.statusCell}>
                                  <div className={styles.statusStack}>
                                    <Badge
                                      appearance="tint"
                                      color={
                                        occurrence.status === 'held'
                                          ? 'subtle'
                                          : occurrence.status === 'cancelled'
                                            ? 'danger'
                                            : 'informative'
                                      }
                                      size="small"
                                    >
                                      {nonAttended && occurrence.status === 'held'
                                        ? 'Past'
                                        : sessionStatusLabel(occurrence.status)}
                                    </Badge>
                                    {occurrence.status === 'cancelled' ? (
                                      <Text size={200} className={styles.muted}>
                                        {occurrence.note
                                          ? `Reason: ${occurrence.note}`
                                          : 'No reason recorded'}
                                      </Text>
                                    ) : null}
                                    {memberDate && occurrence.status !== 'cancelled' ? (
                                      <Text size={200} className={styles.muted}>
                                        Targets this member alone
                                      </Text>
                                    ) : null}
                                  </div>
                                </TableCell>
                                <TableCell>
                                  {archived || occurrence.status === 'cancelled' ? null : (
                                    <Button
                                      size="small"
                                      appearance="transparent"
                                      disabled={draft}
                                      aria-label={`Cancel ${formatDate(occurrence.date)}${occurrence.venue ? ` at ${occurrence.venue}` : ''}`}
                                      onClick={() => setCancelTarget(occurrence)}
                                    >
                                      Cancel
                                    </Button>
                                  )}
                                </TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </section>
                ) : (
                  <section className={styles.panel} aria-label="Event occurrences">
                    <div className={styles.sectionHeader}>
                      <h2 className={styles.panelTitle}>Event occurrences</h2>
                      <Text size={200} className={styles.muted}>
                        {occurrences.length} occurrence{occurrences.length === 1 ? '' : 's'} in this
                        window
                      </Text>
                    </div>
                    {occurrences.length === 0 ? (
                      <div className={styles.empty}>
                        <Text className={styles.emptyTitle}>No occurrences in this window</Text>
                        <Text size={200} className={styles.muted}>
                          Widen the window; the API generates the dates and the screen never expands
                          the RRULE.
                        </Text>
                      </div>
                    ) : (
                      <div className={styles.tableWrap}>
                        <Table
                          className={styles.sessionTable}
                          size="small"
                          aria-label="Event occurrences"
                        >
                          <TableHeader>
                            <TableRow>
                              <TableHeaderCell>Date</TableHeaderCell>
                              <TableHeaderCell>Status</TableHeaderCell>
                              <TableHeaderCell>Capture</TableHeaderCell>
                              <TableHeaderCell>Headcount</TableHeaderCell>
                              <TableHeaderCell>Present / Roster</TableHeaderCell>
                              <TableHeaderCell>Imported rows</TableHeaderCell>
                              <TableHeaderCell>Source</TableHeaderCell>
                              <TableHeaderCell aria-label="Action" />
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {occurrences.map((occurrence) => {
                              const cancelReasonId = `cancel-reason-${occurrence.id}`;
                              return (
                                <TableRow key={occurrence.id}>
                                  <TableCell>{formatDate(occurrence.date)}</TableCell>
                                  <TableCell className={styles.statusCell}>
                                    <div className={styles.statusStack}>
                                      <Badge
                                        appearance="tint"
                                        color={
                                          occurrence.status === 'held'
                                            ? 'success'
                                            : occurrence.status === 'cancelled'
                                              ? 'danger'
                                              : 'informative'
                                        }
                                        size="small"
                                      >
                                        {sessionStatusLabel(occurrence.status)}
                                      </Badge>
                                      {occurrence.status === 'cancelled' ? (
                                        <Text size={200} className={styles.muted}>
                                          {occurrence.note
                                            ? `Reason: ${occurrence.note}`
                                            : 'No reason recorded'}
                                        </Text>
                                      ) : null}
                                    </div>
                                  </TableCell>
                                  <TableCell>
                                    <Text size={200} className={styles.muted}>
                                      {sessionCaptureLine(
                                        {
                                          date: occurrence.date,
                                          startTime: occurrence.startTime,
                                          endTime: occurrence.endTime,
                                          timezone: event.timezone,
                                          status: occurrence.status,
                                          capture: occurrence.capture,
                                        },
                                        new Date(),
                                      )}
                                    </Text>
                                  </TableCell>
                                  <TableCell>
                                    <SessionHeadcount
                                      eventId={event.id}
                                      sessionDate={occurrence.date}
                                      disabled={
                                        occurrence.status === 'cancelled' ||
                                        Boolean(occurrence.capture?.ended)
                                      }
                                      onImport={
                                        event.tracksMembers
                                          ? () => setImportFor(occurrenceFrom(event, occurrence))
                                          : undefined
                                      }
                                      endAction={
                                        event.tracksMembers
                                          ? endActionState(
                                              captureState(
                                                {
                                                  date: occurrence.date,
                                                  startTime: occurrence.startTime,
                                                  endTime: occurrence.endTime,
                                                  timezone: event.timezone,
                                                  status: occurrence.status,
                                                  capture: occurrence.capture,
                                                },
                                                new Date(),
                                              ),
                                            )
                                          : 'hidden'
                                      }
                                    />
                                  </TableCell>
                                  <TableCell>
                                    <div className={styles.counts}>
                                      <Text size={200}>{occurrence.present} present</Text>
                                      <Text size={200}>Roster {occurrence.expected}</Text>
                                    </div>
                                  </TableCell>
                                  <TableCell>{occurrence.importedRows}</TableCell>
                                  <TableCell>{sessionSourceLabel(occurrence.source)}</TableCell>
                                  <TableCell>
                                    <div className={styles.rowActions}>
                                      <Button
                                        size="small"
                                        appearance="transparent"
                                        aria-label={`View rows for ${formatDate(occurrence.date)}`}
                                        onClick={() => setSelected(occurrence)}
                                      >
                                        View rows
                                      </Button>
                                      {archived || occurrence.status === 'cancelled' ? null : (
                                        <Button
                                          size="small"
                                          appearance="transparent"
                                          disabled={draft}
                                          aria-label={`Cancel ${formatDate(occurrence.date)}`}
                                          aria-describedby={draft ? cancelReasonId : undefined}
                                          onClick={() => {
                                            setCancelTarget(occurrence);
                                          }}
                                        >
                                          Cancel
                                        </Button>
                                      )}
                                      {draft ? (
                                        <Text
                                          id={cancelReasonId}
                                          size={200}
                                          className={styles.muted}
                                        >
                                          {DRAFT_CANCEL_REASON}
                                        </Text>
                                      ) : null}
                                    </div>
                                  </TableCell>
                                </TableRow>
                              );
                            })}
                          </TableBody>
                        </Table>
                      </div>
                    )}
                  </section>
                )}

                {showsRecurrence || showsOfferings ? (
                  <div className={pairClass}>
                    {/*
                      A period event has no schedule versions and no exceptions, so it
                      has no recurrence panel: the block at the foot of the identity
                      card carries the name, the catalogue's definition and the
                      mechanics on its tooltip.
                    */}
                    {showsRecurrence ? (
                      <section className={styles.panel} aria-label="Recurrence">
                        <div className={styles.sectionHeader}>
                          <h2 className={styles.panelTitle}>Recurrence</h2>
                          <Text size={200} className={styles.muted}>
                            {event.recurrence
                              ? `${schedules.length} schedule version${schedules.length === 1 ? '' : 's'} · ${exceptions.length} exception${exceptions.length === 1 ? '' : 's'}`
                              : 'Standalone event'}
                          </Text>
                          {event.recurrence && !archived ? (
                            <div className={styles.panelVerbs}>
                              <Button
                                icon={<AddRegular />}
                                appearance="secondary"
                                onClick={() => {
                                  setRecurrenceFailure(null);
                                  setScheduleOpen(true);
                                }}
                              >
                                Add schedule version
                              </Button>
                              <Button
                                icon={<AddRegular />}
                                appearance="secondary"
                                onClick={() => {
                                  setRecurrenceFailure(null);
                                  setExceptionOpen(true);
                                }}
                              >
                                Add exception
                              </Button>
                            </div>
                          ) : null}
                        </div>

                        {!event.recurrence ? (
                          <div className={styles.empty}>
                            <Text className={styles.emptyTitle}>No recurrence</Text>
                            <Text size={200} className={styles.muted}>
                              This event is standalone: its dated occurrences stand on their own,
                              with no schedule versions or exceptions.
                            </Text>
                          </div>
                        ) : (
                          <>
                            {recurrenceFailure ? (
                              <div className={styles.panelBanner}>
                                <MessageBar intent="error">
                                  <MessageBarBody>
                                    <MessageBarTitle>{recurrenceFailure.title}</MessageBarTitle>
                                    {recurrenceFailure.message}
                                  </MessageBarBody>
                                </MessageBar>
                              </div>
                            ) : null}

                            <div className={styles.tableWrap}>
                              <Table
                                className={styles.recurrenceTable}
                                size="small"
                                aria-label="Recurrence"
                              >
                                <TableHeader>
                                  <TableRow>
                                    <TableHeaderCell>Date</TableHeaderCell>
                                    <TableHeaderCell>Rule</TableHeaderCell>
                                    <TableHeaderCell>Ends on</TableHeaderCell>
                                    <TableHeaderCell>Kind</TableHeaderCell>
                                    <TableHeaderCell aria-label="Action" />
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {recurrenceRows.map((row) => {
                                    if (row.kind === 'schedule') {
                                      const cadence = fromRrule(row.version.rrule);
                                      return (
                                        <TableRow key={row.key}>
                                          <TableCell>{formatDate(row.date)}</TableCell>
                                          <TableCell>
                                            <div className={styles.ruleStack}>
                                              <Text>
                                                {cadence
                                                  ? cadenceLabel(cadence)
                                                  : row.version.rrule}
                                              </Text>
                                              {cadence ? null : (
                                                <Text size={200} className={styles.muted}>
                                                  Outside the recurrence vocabulary · cannot be
                                                  edited here
                                                </Text>
                                              )}
                                            </div>
                                          </TableCell>
                                          <TableCell>
                                            {row.version.endsOn
                                              ? formatDate(row.version.endsOn)
                                              : 'No end date'}
                                          </TableCell>
                                          <TableCell>
                                            <Badge appearance="tint" color="subtle" size="small">
                                              Schedule
                                            </Badge>
                                          </TableCell>
                                          <TableCell />
                                        </TableRow>
                                      );
                                    }

                                    const inForce = resolvedRule(schedules, row.date);
                                    return (
                                      <TableRow key={row.key}>
                                        <TableCell>{formatDate(row.date)}</TableCell>
                                        <TableCell>
                                          <div className={styles.ruleStack}>
                                            <Text>{inForce ? ruleLabel(inForce.rrule) : '—'}</Text>
                                            <Text size={200} className={styles.muted}>
                                              {exceptionNoteLabel(row.kind, row.exception.note)}
                                            </Text>
                                          </div>
                                        </TableCell>
                                        <TableCell>—</TableCell>
                                        <TableCell>
                                          <Badge
                                            appearance="tint"
                                            color={
                                              row.kind === 'cancelled' ? 'danger' : 'informative'
                                            }
                                            size="small"
                                          >
                                            {exceptionKindLabel(row.kind)}
                                          </Badge>
                                        </TableCell>
                                        <TableCell>
                                          {archived ? null : (
                                            <Button
                                              size="small"
                                              appearance="transparent"
                                              icon={<DeleteRegular />}
                                              aria-label={`Remove exception on ${formatDate(row.date)}`}
                                              onClick={() => {
                                                setRecurrenceFailure(null);
                                                setRemovingException(row.exception);
                                              }}
                                            >
                                              Remove
                                            </Button>
                                          )}
                                        </TableCell>
                                      </TableRow>
                                    );
                                  })}
                                </TableBody>
                              </Table>
                            </div>

                            {exceptions.length === 0 ? (
                              <div className={styles.recurrenceFootnote}>
                                <Text size={200} className={styles.muted}>
                                  The schedule&apos;s generated dates stand as they are.
                                </Text>
                              </div>
                            ) : null}
                          </>
                        )}
                      </section>
                    ) : null}

                    {/*
                      FR-39 (owner, 2026-12-08): the **Active offerings** list - a
                      semantic list, never a table, with no money and no **View terms**.
                      An archived event shows neither the list nor the verb: its status
                      is on the read, and the identity line keeps the count. Every other
                      refusal is the server's `409 event_not_active` in this panel's
                      MessageBar, never a client-side guess (FR-3).
                    */}
                    {archived ? null : (
                      <section className={styles.panel} aria-label="Active offerings">
                        <div className={styles.sectionHeader}>
                          <h2 className={styles.panelTitle}>Active offerings</h2>
                          <Text size={200} className={styles.muted}>
                            Every offering attached · current terms
                          </Text>
                          {memberDate ? null : (
                            <div className={styles.panelVerbs}>
                              <Button
                                icon={<AddRegular />}
                                appearance="secondary"
                                onClick={() => {
                                  setOfferingsFailure(null);
                                  setAttachOpen(true);
                                }}
                              >
                                Attach offering
                              </Button>
                            </div>
                          )}
                        </div>

                        {offeringsFailure ? (
                          <div className={styles.panelBanner}>
                            <MessageBar intent="error">
                              <MessageBarBody>
                                <MessageBarTitle>{offeringsFailure.title}</MessageBarTitle>
                                {offeringsFailure.message}
                              </MessageBarBody>
                            </MessageBar>
                          </div>
                        ) : null}

                        {memberDate ? (
                          <Text as="p" size={200} className={styles.muted}>
                            Event-level offerings are refused on member-date events (409): a rolling
                            anniversary set has no effective end. A gift or pledge is recorded
                            against the member, never against this event.
                          </Text>
                        ) : event.offerings.length === 0 ? (
                          <div className={styles.empty}>
                            <Text className={styles.emptyTitle}>No offerings attached</Text>
                            <Text size={200} className={styles.muted}>
                              Attach an offering to this event before recording giving.
                            </Text>
                          </div>
                        ) : (
                          <div className={styles.tableWrap}>
                            <div
                              className={`${styles.offeringGrid} ${styles.offeringHeader}`}
                              aria-hidden="true"
                            >
                              <Text size={200}>Offering</Text>
                              <Text size={200}>Kind</Text>
                              <Text size={200}>Currency</Text>
                              <Text size={200}>Available until</Text>
                              <Text size={200}>Terms</Text>
                              <Text size={200} />
                            </div>
                            <ul className={styles.offeringList} aria-label="Attached offerings">
                              {event.offerings.map((offering) => (
                                <li key={offering.offeringId} className={styles.offeringRow}>
                                  <div className={styles.offeringGrid}>
                                    <div className={styles.offeringName}>
                                      <span className={styles.visuallyHidden}>Offering: </span>
                                      <Text weight="semibold">{offering.name}</Text>
                                      {offering.expired ? (
                                        <Badge appearance="tint" color="warning" size="small">
                                          Expired
                                        </Badge>
                                      ) : null}
                                    </div>
                                    <Text>
                                      <span className={styles.visuallyHidden}>Kind: </span>
                                      {offeringKindLabel(offering.terms.kind)}
                                    </Text>
                                    <Text>
                                      <span className={styles.visuallyHidden}>Currency: </span>
                                      {offering.terms.currency}
                                    </Text>
                                    <Text>
                                      <span className={styles.visuallyHidden}>
                                        Available until:{' '}
                                      </span>
                                      {offering.availableUntil
                                        ? formatDate(offering.availableUntil)
                                        : '—'}
                                    </Text>
                                    <Text>
                                      <span className={styles.visuallyHidden}>Terms: </span>
                                      {offering.terms.version}
                                    </Text>
                                    <div className={styles.offeringLastCell}>
                                      <Button
                                        size="small"
                                        appearance="transparent"
                                        aria-label={`Detach ${offering.name}`}
                                        onClick={() => {
                                          setOfferingsFailure(null);
                                          setDetachTarget(offering);
                                        }}
                                      >
                                        Detach
                                      </Button>
                                    </div>
                                  </div>
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </section>
                    )}
                  </div>
                ) : null}
              </div>

              <aside className={styles.detailRail} aria-label="Event facts">
                {nonAttended ? (
                  <section className={styles.panel} aria-label="Event summary">
                    <div className={styles.metaRows}>
                      <div className={styles.metaRow}>
                        <Text className={styles.metaLabel}>
                          {memberDate
                            ? 'Occurrences'
                            : manualNonAttended
                              ? 'Ceremonies'
                              : 'Occurrences'}
                        </Text>
                        <Text className={styles.metaValue}>{occurrences.length}</Text>
                      </div>
                      <div className={styles.metaRow}>
                        <Text className={styles.metaLabel}>Next</Text>
                        <Text className={styles.metaValue}>
                          {event.summary.nextOccurrence
                            ? formatDate(event.summary.nextOccurrence)
                            : 'No future occurrence'}
                        </Text>
                      </div>
                      <div className={styles.metaRow}>
                        <Text className={styles.metaLabel}>Offerings</Text>
                        <div className={styles.metaValue}>
                          <Text>{memberDate ? '—' : `${event.offerings.length}`}</Text>
                          {memberDate ? (
                            <Text size={200} className={styles.muted}>
                              Refused on member dates
                            </Text>
                          ) : null}
                        </div>
                      </div>
                      <div className={styles.metaRow}>
                        <Text className={styles.metaLabel}>Attendance</Text>
                        <div className={styles.metaValue}>
                          <Text>—</Text>
                          <Text size={200} className={styles.muted}>
                            Not tracked
                          </Text>
                        </div>
                      </div>
                    </div>
                  </section>
                ) : (
                  <SeriesSummaryTiles
                    summary={event.summary}
                    occurrenceCount={occurrences.length}
                    offeringCount={event.offerings.length}
                    formatDate={formatDate}
                    label="Event summary"
                    expectedLabel="Roster"
                    // FR-6e (owner 2026-12-01): a period event's first two facts are Dates
                    // and Roster. The register comes from the occurrence list's first date -
                    // the dates share one register - so the fact never counts anything itself.
                    period={
                      event.period
                        ? {
                            from: event.startDate,
                            to: event.endDate ?? event.startDate,
                            firstDate: occurrences[0]?.date ?? event.startDate,
                            audienceName: event.audience.name,
                            registers: occurrences.map((occurrence) => occurrence.expected),
                          }
                        : undefined
                    }
                  />
                )}
              </aside>
            </div>
          </>
        )}
      </div>

      <EventAttendanceDialog
        open={selected !== null}
        eventId={event?.id ?? id}
        session={selected}
        onClose={() => setSelected(null)}
      />

      {/*
        Mounted from the first render and closed until an occurrence is named: a Fluent surface that
        mounts already open, with nothing focusable yet, loses its accessibility tree (the panel's own
        comment has the trace). Closing it is the same act as Escape: the parameter is cleared.
      */}
      <SessionImportPanel
        open={panelOccurrence !== null}
        occurrence={panelOccurrence}
        onClose={() => {
          setImportFor(null);
          clearImportParam();
        }}
        onImported={() => {
          setImportFor(null);
          invalidateAfterCapture();
          clearImportParam();
        }}
        onSessionEnded={() => {
          // The panel stays open on the close, so the parameter still describes what is on screen.
          invalidateAfterCapture();
        }}
      />

      {cancelTarget ? (
        <CancelOccurrenceDialog
          eventId={event?.id ?? id}
          date={cancelTarget.date}
          occurrenceId={nonAttended ? cancelTarget.id : undefined}
          dateLabel={formatDate(cancelTarget.date)}
          planInForce={planInForce}
          onClose={() => setCancelTarget(null)}
          onCancelled={() => {
            // AC-62: the dialog stays mounted so its success state is seen; the
            // event read moves, the target does not.
            invalidateEvent();
          }}
        />
      ) : null}

      {event && addOccurrenceOpen ? (
        <AddOccurrenceDialog
          eventId={event.id}
          eventName={event.name}
          eventTypeLabel="Non-attended"
          sourceLabel={
            event.occurrenceSource === 'manual'
              ? 'Manual dates'
              : event.occurrenceSource === 'member_date'
                ? 'Member dates'
                : 'Series'
          }
          onClose={() => setAddOccurrenceOpen(false)}
          onAdded={invalidateEvent}
        />
      ) : null}

      {event && event.recurrence && scheduleOpen ? (
        <AddScheduleVersionDialog
          eventId={event.id}
          onClose={() => setScheduleOpen(false)}
          onSaved={invalidateEvent}
        />
      ) : null}

      {event && event.recurrence && exceptionOpen ? (
        <AddExceptionDialog
          eventId={event.id}
          onClose={() => setExceptionOpen(false)}
          onSaved={invalidateEvent}
        />
      ) : null}

      {event && attachOpen ? (
        <AttachOfferingDialog
          eventId={event.id}
          attachedOfferingIds={event.offerings.map((offering) => offering.offeringId)}
          onClose={() => setAttachOpen(false)}
          onAttached={() => {
            setAttachOpen(false);
            setOfferingsFailure(null);
            invalidateOfferings();
          }}
          onRefused={(failure) => {
            setAttachOpen(false);
            setOfferingsFailure(failure);
            invalidateOfferings();
          }}
        />
      ) : null}

      {event && detachTarget ? (
        <DetachOfferingDialog
          eventId={event.id}
          offering={detachTarget}
          onClose={() => setDetachTarget(null)}
          onDetached={() => {
            setDetachTarget(null);
            setOfferingsFailure(null);
            invalidateOfferings();
          }}
          onRefused={(failure) => {
            setDetachTarget(null);
            setOfferingsFailure(failure);
            invalidateOfferings();
          }}
        />
      ) : null}

      {/* FR-98/AC-56: the two refusal dialogs the publish door owns. */}
      <PublishDoorDialogs door={door} />

      <ConfirmDialog
        open={archiveOpen}
        title="Archive this event?"
        message="The event leaves the active list and becomes read-only. Its occurrences and history are kept. Nothing is deleted, and archiving is terminal: there is no restore."
        confirmLabel="Archive event"
        busy={archiveMutation.isPending}
        onConfirm={archive}
        onCancel={() => {
          if (!archiveMutation.isPending) setArchiveOpen(false);
        }}
      />

      <ConfirmDialog
        open={removingException !== null}
        title="Remove exception"
        message={
          removingException
            ? `Remove the ${exceptionKindLabel(
                removingException.kind,
              ).toLowerCase()} exception on ${formatDate(
                removingException.date,
              )}? The occurrence list changes; the schedule versions are untouched.${
                removingException.kind === 'cancelled'
                  ? ' Removing a cancelled exception returns the date to the schedule and does not resurrect its notifications.'
                  : ''
              }`
            : ''
        }
        confirmLabel="Remove exception"
        busy={removeExceptionMutation.isPending}
        onConfirm={removeException}
        onCancel={() => {
          if (!removeExceptionMutation.isPending) setRemovingException(null);
        }}
      />
    </PageFrame>
  );
}

/**
 * The event detail's notifications card (AC-52, FR-49, FR-99).
 *
 * A read-only summary: the plan's status, the frozen template and the next
 * send, one line naming any live suppression, the **derived coverage state**
 * (Covered / Waiting / Uncovered / Held, each with FR-80's caption where one
 * applies) and a link to the plan page - which is the card's **only** control.
 * The card authors nothing: the template owns the words.
 *
 * A cancelled plan reads **Cancelled**, never a coverage word: a cancel is the
 * officer's own answer, not an absence of coverage (FR-99). A draft event names
 * its status as the reason nothing is in force, because a revision is made in
 * force only on an active event.
 *
 * A failed read - of the plan **or** of the suppressions - reads **Plan
 * unavailable**, never "no plan": the register does not know, and saying
 * otherwise would be a lie.
 *
 * It is a **page-local** component and has one call site: this page's main
 * column (AGENTS.md §15 - a single call site stays inline).
 */
const usePlanCardStyles = makeStyles({
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingHorizontalL,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  head: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  title: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
});

export function PlanStatusCard({
  eventId,
  eventStatus,
}: {
  readonly eventId: string;
  /** The event's own status, so the card can name why nothing is in force. */
  readonly eventStatus: string;
}) {
  const styles = usePlanCardStyles();
  const { baseUrl, session } = useSession();
  const { formatInstant, formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';

  const planQuery = useQuery({
    queryKey: ['notification-plan', baseUrl, eventId],
    queryFn: ({ signal }) => getNotificationPlan(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const suppressionsQuery = useQuery({
    queryKey: ['notification-suppressions', baseUrl, eventId],
    queryFn: ({ signal }) => listNotificationSuppressions(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const plan = planQuery.data;
  const unavailable = planQuery.isError || suppressionsQuery.isError;
  const inForce = plan?.revisions.find((revision) => revision.status === 'in_force') ?? null;
  const cancelledRevision = [...(plan?.revisions ?? [])]
    .reverse()
    .find((revision) => revision.status === 'cancelled');
  const nextSend = planNextSend(plan?.instances ?? []);
  const suppressionLine = suppressionSummaryLine(suppressionsQuery.data?.suppressions ?? []);
  const caption = plan ? coverageCaption(plan) : null;

  return (
    <section className={styles.card} aria-label="Notifications" data-testid="plan-status-card">
      <div className={styles.head}>
        <Text className={styles.title}>Notifications</Text>
        <Text size={200} className={styles.muted} data-testid="plan-status-card-state">
          {/* AC-52: a failed read never reads as no plan. */}
          {unavailable
            ? 'Plan unavailable'
            : planQuery.isPending
              ? 'loading…'
              : plan?.status === 'in_force'
                ? `active · plan r${plan.revision}`
                : plan?.status === 'cancelled'
                  ? `cancelled · plan r${plan.revision}`
                  : 'not revised'}
        </Text>
      </div>

      {unavailable ? (
        <>
          <Text>
            <b>Plan unavailable</b>
          </Text>
          <Text size={200} className={styles.muted}>
            The plan could not be read, so this page cannot say whether the event notifies anyone.
          </Text>
        </>
      ) : planQuery.isPending ? (
        <Spinner size="tiny" label="Reading the plan…" />
      ) : plan?.status === 'in_force' ? (
        <>
          <div className={styles.row}>
            <Badge appearance="tint" size="small" color="success">
              In force
            </Badge>
            {plan.coverage === 'covered' ? (
              <Badge appearance="outline" size="small" color="success">
                {coverageLabel('covered')}
              </Badge>
            ) : null}
            <Text size={200}>
              since {formatInstant(inForce?.madeInForceAt) || '—'}
              {nextSend ? ` · next send ${formatInstantDate(nextSend.sendAt)}` : ''}
            </Text>
          </div>
          <div className={styles.row}>
            <Text size={200}>
              {plan.template
                ? `${plan.template.name} · r${plan.template.revision} frozen`
                : 'frozen'}
            </Text>
            {suppressionLine ? <Text size={200}>{suppressionLine}</Text> : null}
          </div>
          <Text size={200} className={styles.muted}>
            The event owns the plan; the template owns the words. Changing the plan makes a new
            revision, and this card names the one in force.
          </Text>
        </>
      ) : plan?.status === 'cancelled' ? (
        <>
          <div className={styles.row}>
            <Badge appearance="tint" size="small">
              Cancelled
            </Badge>
            <Text size={200}>since {formatInstant(cancelledRevision?.cancelledAt) || '—'}</Text>
          </div>
          <Text size={200} className={styles.muted}>
            {cancelledRevision?.cancelReason ?? 'No reason recorded'}. Members were not told.
          </Text>
        </>
      ) : (
        <>
          <Text>
            <b>Not notified yet</b>
          </Text>
          <div className={styles.row}>
            {plan?.coverage ? (
              <Badge appearance="outline" size="small">
                {coverageLabel(plan.coverage)}
              </Badge>
            ) : null}
            {caption ? <Text size={200}>{caption}</Text> : null}
          </div>
          <Text size={200} className={styles.muted}>
            {eventStatus === 'draft'
              ? 'The event is draft, so a revision cannot be made in force: publishing it opens the plan.'
              : `The event is ${eventStatus}, so no revision is in force and nobody is notified.`}
          </Text>
        </>
      )}

      <RouterLink to={`/events/${encodeURIComponent(eventId)}/notifications`}>Open plan</RouterLink>
    </section>
  );
}
