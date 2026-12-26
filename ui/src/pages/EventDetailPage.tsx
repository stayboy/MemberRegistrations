import {
  Badge,
  Button,
  Card,
  Link,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Tab,
  TabList,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  ToggleButton,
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
  type EventParentDetailItem,
  type EventParentStatus,
  type EventRecurrenceException,
  type EventRecurrenceSchedule,
  type EventVenueType,
} from '../api/events';
import { listOccurrenceMedia, listSubActivities } from '../api/occurrence-media';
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
import { RowActionsMenu, type RowAction } from '../components/RowActionsMenu';
import { SessionHeadcount } from '../components/SessionHeadcount';
import { SessionImportPanel } from '../components/SessionImportPanel';
import { TermsDialog } from '../components/TermsDialog';
import { occurrenceFrom, type Occurrence } from '../features/attendance-import/AttendanceWorkspace';
import { captureClock, captureState, dateInZone, endActionState } from '../format/capture';
import { shiftUtcDate } from '../format/date-window';
import {
  eventStatusLabel,
  ministryLabel,
  sessionCaptureLine,
  sessionSourceLabel,
  sessionStatusLabel,
  venueLabel,
} from '../format/events';
import { utcToday } from '../format/member-form';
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
import { MarkOpenedDialog } from './MarkOpenedDialog';
import { OccurrenceMediaPanel } from './OccurrenceMediaPanel';
import { useOccurrenceOpenState } from './OccurrenceOpenState';
import { ScheduledOpenDialog } from './ScheduledOpenDialog';
import { SeriesSummaryTiles } from './SeriesSummaryTiles';
import { SubActivitiesPanel } from './SubActivitiesPanel';
import { VoidOpeningDialog } from './VoidOpeningDialog';
import { useEventStyles } from './events-styles';

type BadgeColor = ComponentProps<typeof Badge>['color'];
type DetailTab = 'occurrences' | 'sub' | 'media' | 'offerings' | 'recurrence';
type PresetDays = 30 | 60 | 90;

/** AC-62: a draft cannot cancel a date, and the row says why rather than hiding it. */
export const DRAFT_CANCEL_REASON = 'Publish the event before cancelling a date';

const PERIOD_PROVENANCE_EXPLANATION =
  'This event is scheduled by a named period rather than an rrule. Its rule is stored on the event, so it has no schedule versions, and the dates it generated are ordinary occurrences. The dates were resolved when the event was saved and are stored: they are not regenerated from the rule.';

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

function ruleLabel(rrule: string): string {
  const cadence = fromRrule(rrule);
  return cadence ? cadenceLabel(cadence) : rrule;
}

function resolvedRule(
  schedules: readonly EventRecurrenceSchedule[],
  date: string,
): EventRecurrenceSchedule | null {
  return schedules.find((version) => version.effectiveFrom <= date) ?? null;
}

const useOccurrenceRowStyles = makeStyles({
  statusCell: {
    whiteSpace: 'nowrap',
  },
});

/** One occurrence row: date navigation, status and opened marker, compact headcount, trailing kebab. */
function OccurrenceRow({
  event,
  occurrence,
  todayEvent,
  archived,
  draft,
  nonAttended,
  onView,
  onCancel,
  onMarkOpened,
  onScheduledOpen,
  onVoid,
  onChoosePane,
  onImport,
}: {
  readonly event: EventParentDetailItem;
  readonly occurrence: EventOccurrenceItem;
  readonly todayEvent: string;
  readonly archived: boolean;
  readonly draft: boolean;
  readonly nonAttended: boolean;
  readonly onView: (occurrence: EventOccurrenceItem) => void;
  readonly onCancel: (occurrence: EventOccurrenceItem) => void;
  readonly onMarkOpened: (occurrence: EventOccurrenceItem) => void;
  readonly onScheduledOpen: (occurrence: EventOccurrenceItem) => void;
  readonly onVoid: (occurrence: EventOccurrenceItem) => void;
  readonly onChoosePane: (pane: 'sub' | 'media', occurrence: EventOccurrenceItem) => void;
  readonly onImport?: () => void;
}) {
  const styles = useEventStyles();
  const rowStyles = useOccurrenceRowStyles();
  const format = useDateTimeFormat();
  const openQuery = useOccurrenceOpenState(event.id, occurrence.id);
  const openState = openQuery.data;
  const opened = openState?.opened ?? null;
  const scheduledFor = openState?.scheduledFor ?? null;
  const voided = openState?.voided ?? null;

  const cancelled = occurrence.status === 'cancelled';
  const readOnly = archived || cancelled;
  const dateLabel = format.formatDate(occurrence.date);
  const isToday = occurrence.date === todayEvent;
  const isFuture = occurrence.date > todayEvent;

  const items: RowAction[] = [];
  if (readOnly) {
    items.push({
      id: 'sub',
      label: 'Sub-activities',
      onSelect: () => onChoosePane('sub', occurrence),
    });
    items.push({
      id: 'media',
      label: 'Media',
      onSelect: () => onChoosePane('media', occurrence),
    });
  } else if (draft) {
    items.push({
      id: 'sub',
      label: 'Sub-activities',
      onSelect: () => onChoosePane('sub', occurrence),
    });
    items.push({
      id: 'media',
      label: 'Media',
      onSelect: () => onChoosePane('media', occurrence),
    });
    items.push({
      id: 'cancel',
      label: 'Cancel',
      destructive: true,
      disabled: true,
      onSelect: () => undefined,
    });
  } else {
    if (opened) {
      items.push({
        id: 'void',
        label: 'Void opening',
        onSelect: () => onVoid(occurrence),
      });
    } else if (isToday) {
      items.push({
        id: 'mark-opened',
        label: 'Mark opened',
        onSelect: () => onMarkOpened(occurrence),
      });
    } else if (isFuture) {
      items.push({
        id: 'scheduled-open',
        label: 'Scheduled open',
        onSelect: () => onScheduledOpen(occurrence),
      });
    }
    items.push({
      id: 'sub',
      label: 'Sub-activities',
      onSelect: () => onChoosePane('sub', occurrence),
    });
    items.push({
      id: 'media',
      label: 'Media',
      onSelect: () => onChoosePane('media', occurrence),
    });
    items.push({
      id: 'cancel',
      label: 'Cancel',
      destructive: true,
      onSelect: () => onCancel(occurrence),
    });
  }

  const marker = opened
    ? `Opened · ${captureClock(opened.openedAt, event.timezone)}`
    : !opened && scheduledFor
      ? `Opens · ${captureClock(scheduledFor, event.timezone)}`
      : voided && !opened
        ? 'Opening cleared'
        : null;

  const statusText =
    nonAttended && occurrence.status === 'held' ? 'Past' : sessionStatusLabel(occurrence.status);

  return (
    <TableRow>
      <TableCell>
        <Link
          as="a"
          href={`#/events/${encodeURIComponent(event.id)}/occurrences/${occurrence.date}`}
          aria-label={`View attendance rows for ${dateLabel}`}
          className={styles.dateLink}
          onClick={(clickEvent) => {
            clickEvent.preventDefault();
            onView(occurrence);
          }}
        >
          {dateLabel}
        </Link>
      </TableCell>
      <TableCell className={rowStyles.statusCell}>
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
            className={styles.statusPill}
          >
            {statusText}
          </Badge>
          {marker ? (
            <Text size={200} className={styles.muted}>
              {marker}
            </Text>
          ) : null}
          {cancelled ? (
            <Text size={200} className={styles.muted}>
              {occurrence.note ? `Reason: ${occurrence.note}` : 'No reason recorded'}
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
          compact
          eventId={event.id}
          sessionDate={occurrence.date}
          disabled={cancelled || Boolean(occurrence.capture?.ended)}
          onImport={onImport}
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
          <Text size={200}>{`${occurrence.present} present`}</Text>
          <Text size={200}>{`Roster ${occurrence.expected}`}</Text>
        </div>
      </TableCell>
      <TableCell>{occurrence.importedRows}</TableCell>
      <TableCell>{sessionSourceLabel(occurrence.source)}</TableCell>
      <TableCell>
        <div className={styles.rowMenuCell}>
          <RowActionsMenu label={`More actions for ${dateLabel}`} items={items} />
          {draft && !readOnly ? (
            <Text className={styles.rowNote}>{DRAFT_CANCEL_REASON}</Text>
          ) : null}
        </div>
      </TableCell>
    </TableRow>
  );
}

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
  const [tab, setTab] = useState<DetailTab>('occurrences');
  const [selectedOccurrenceId, setSelectedOccurrenceId] = useState<string | null>(null);
  const [markOpenedTarget, setMarkOpenedTarget] = useState<EventOccurrenceItem | null>(null);
  const [scheduledOpenTarget, setScheduledOpenTarget] = useState<EventOccurrenceItem | null>(null);
  const [voidOpeningTarget, setVoidOpeningTarget] = useState<EventOccurrenceItem | null>(null);
  const [termsTarget, setTermsTarget] = useState<EventOfferingItem | null>(null);

  const todayUtc = utcToday();
  const hasWindowParams = searchParams.has('from') || searchParams.has('to');
  const presetWindow = (days: number) => ({
    from: todayUtc,
    to: shiftUtcDate(todayUtc, days) ?? todayUtc,
  });
  const displayedWindow = hasWindowParams ? window : presetWindow(90);
  const [presetDays, setPresetDays] = useState<PresetDays | null>(() => {
    if (!hasWindowParams) return 90;
    const matches = ([30, 60, 90] as const).find((days) => {
      const expected = presetWindow(days);
      return window.from === expected.from && window.to === expected.to;
    });
    return matches ?? null;
  });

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

  const [archiveOpen, setArchiveOpen] = useState(false);
  const [actionFailure, setActionFailure] = useState<WriteFailure | null>(null);
  const [cancelTarget, setCancelTarget] = useState<EventOccurrenceItem | null>(null);
  const [addOccurrenceOpen, setAddOccurrenceOpen] = useState(false);
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [exceptionOpen, setExceptionOpen] = useState(false);
  const [recurrenceFailure, setRecurrenceFailure] = useState<WriteFailure | null>(null);
  const [removingException, setRemovingException] = useState<EventRecurrenceException | null>(null);
  const [attachOpen, setAttachOpen] = useState(false);
  const [detachTarget, setDetachTarget] = useState<EventOfferingItem | null>(null);
  const [offeringsFailure, setOfferingsFailure] = useState<WriteFailure | null>(null);

  const eventQuery = useQuery({
    queryKey: ['events', baseUrl, 'detail', id, displayedWindow.from, displayedWindow.to],
    queryFn: ({ signal }) =>
      getEventParent(baseUrl, token, id, {
        from: displayedWindow.from,
        to: displayedWindow.to,
        signal,
      }),
    enabled: Boolean(token) && id.length > 0 && displayedWindow.from <= displayedWindow.to,
    placeholderData: (previous) => previous,
  });

  const door = usePublishDoor({ eventId: id, initialOutcome: arrival });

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
  const todayEvent = event ? dateInZone(new Date(), event.timezone) : '';
  const actionBusy = door.busy || archiveMutation.isPending;

  const defaultOccurrence =
    occurrences.find(
      (candidate) => candidate.date === todayEvent && candidate.status !== 'cancelled',
    ) ??
    occurrences.find((candidate) => candidate.status !== 'cancelled') ??
    occurrences[0] ??
    null;
  const selectedOccurrence =
    occurrences.find((candidate) => candidate.id === selectedOccurrenceId) ?? defaultOccurrence;
  const panelsEnabled = Boolean(event) && !memberDate && selectedOccurrence !== null;
  const panelsReadOnly = archived || selectedOccurrence?.status === 'cancelled' || false;
  const eventVenue = event
    ? selectedOccurrence?.venue || event.venueName || venueLabel(event.venueType)
    : '';

  const subActivitiesQuery = useQuery({
    queryKey: ['occurrence-sub-activities', baseUrl, event?.id, selectedOccurrence?.id],
    queryFn: ({ signal }) =>
      listSubActivities(baseUrl, token, event!.id, selectedOccurrence!.id, signal),
    enabled: Boolean(token) && panelsEnabled,
    retry: false,
  });
  const mediaQuery = useQuery({
    queryKey: ['occurrence-media', baseUrl, event?.id, selectedOccurrence?.id],
    queryFn: ({ signal }) =>
      listOccurrenceMedia(baseUrl, token, event!.id, selectedOccurrence!.id, signal),
    enabled: Boolean(token) && panelsEnabled,
    retry: false,
  });
  const subActivities = subActivitiesQuery.data?.items ?? [];
  const mediaItems = mediaQuery.data?.items ?? [];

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

  function invalidateOccurrencePanels(): void {
    void queryClient.invalidateQueries({ queryKey: ['occurrence-sub-activities', baseUrl] });
    void queryClient.invalidateQueries({ queryKey: ['occurrence-media', baseUrl] });
    invalidateEvent();
  }

  function invalidateOfferings(): void {
    invalidateEvent();
    void queryClient.invalidateQueries({ queryKey: ['offerings', baseUrl] });
  }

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

  function invalidateAfterCapture(): void {
    for (const root of ['events', 'series', 'imports', 'member', 'members']) {
      void queryClient.invalidateQueries({ queryKey: [root, baseUrl] });
    }
  }

  function choosePane(pane: 'sub' | 'media', occurrence: EventOccurrenceItem): void {
    setSelectedOccurrenceId(occurrence.id);
    setTab(pane);
  }

  const subCount = subActivities.length;
  const mediaCount = mediaItems.length;
  const recurrenceCount = event?.period
    ? 1
    : event?.recurrence
      ? schedules.length + exceptions.length
      : 0;

  return (
    <PageFrame
      sectionId="events"
      title={event?.name ?? 'Event'}
      submenu={event?.name ?? 'Event detail'}
      description={event?.description ?? undefined}
      provenance={
        provenanceLine ? <Text data-testid="event-provenance">{provenanceLine}</Text> : undefined
      }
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
      titleAddon={
        event
          ? {
              trailing: (
                <>
                  <Badge appearance="tint" color={statusColor(event.status)} size="medium">
                    {eventStatusLabel(event.status)}
                  </Badge>
                  {nonAttended ? (
                    <Badge appearance="tint" color="informative" size="medium">
                      Non-attended
                    </Badge>
                  ) : null}
                  {memberDate ? (
                    <Badge appearance="tint" color="brand" size="medium">
                      Member dates
                    </Badge>
                  ) : null}
                </>
              ),
            }
          : undefined
      }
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

        <PublishOutcomeBanner door={door} />

        {eventQuery.isPending ? (
          <div className={styles.state}>
            <Spinner label="Loading the event…" />
          </div>
        ) : eventQuery.isError || !event ? null : (
          <>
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
                    <Badge
                      appearance="tint"
                      color={statusColor(event.status)}
                      size="small"
                      className={styles.statusPill}
                    >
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

            {selectedOccurrence?.status === 'cancelled' ? (
              <MessageBar intent="warning">
                <MessageBarBody>
                  <MessageBarTitle>
                    This occurrence is cancelled, so its sub-activities and media are read-only
                  </MessageBarTitle>
                  {selectedOccurrence.note ? `Reason: ${selectedOccurrence.note}. ` : ''}
                  Nothing here is deleted, and nothing is surfaced to members. An archived event
                  reads the same way.
                </MessageBarBody>
              </MessageBar>
            ) : null}

            <div className={styles.detailBody}>
              <div className={styles.detailColumn}>
                <section className={styles.panel} aria-label="Event detail">
                  <TabList
                    selectedValue={tab}
                    onTabSelect={(_, data) => setTab(data.value as DetailTab)}
                    aria-label="Event detail"
                    style={{
                      paddingInline: tokens.spacingHorizontalM,
                      paddingTop: tokens.spacingVerticalS,
                    }}
                  >
                    <Tab value="occurrences" id="tab-occurrences">
                      Occurrences <span className={styles.muted}>{occurrences.length}</span>
                    </Tab>
                    {!memberDate ? (
                      <Tab value="sub" id="tab-sub">
                        Sub-activities <span className={styles.muted}>{subCount}</span>
                      </Tab>
                    ) : null}
                    {!memberDate ? (
                      <Tab value="media" id="tab-media">
                        Media <span className={styles.muted}>{mediaCount}</span>
                      </Tab>
                    ) : null}
                    {!archived ? (
                      <Tab value="offerings" id="tab-offerings">
                        Offerings <span className={styles.muted}>{event.offerings.length}</span>
                      </Tab>
                    ) : null}
                    <Tab value="recurrence" id="tab-recurrence">
                      Recurrence <span className={styles.muted}>{recurrenceCount}</span>
                    </Tab>
                  </TabList>

                  {tab === 'occurrences' ? (
                    <div role="tabpanel" id="pane-occurrences" aria-labelledby="tab-occurrences">
                      <div
                        className={styles.gridFilter}
                        role="group"
                        aria-label="Occurrence window"
                      >
                        <div className={styles.filterSeg} role="group" aria-label="Preset window">
                          {([30, 60, 90] as const).map((days) => (
                            <ToggleButton
                              key={days}
                              size="small"
                              checked={presetDays === days}
                              onClick={() => {
                                setPresetDays(days);
                                setWindow(presetWindow(days));
                              }}
                            >
                              {`Next ${days}`}
                            </ToggleButton>
                          ))}
                        </div>
                        <DateWindowControl
                          value={displayedWindow}
                          onChange={(next) => {
                            setWindow(next);
                            setPresetDays(null);
                          }}
                          variant="bar"
                          showLabels
                          label="Occurrence window"
                          fromAriaLabel="From date"
                          toAriaLabel="To date"
                        />
                        <Text className={styles.filterHint}>
                          {`UTC dates · today is ${formatDate(todayUtc)} · ${event.timezone}`}
                        </Text>
                      </div>

                      {nonAttended && manualNonAttended && !memberDate ? (
                        <section className={styles.panel} aria-label="Ceremonies">
                          <div className={styles.sectionHeader}>
                            <h2 className={styles.panelTitle}>Ceremonies</h2>
                            <Text size={200} className={styles.muted}>
                              {occurrences.length} occurrence
                              {occurrences.length === 1 ? '' : 's'}
                            </Text>
                            {!archived ? (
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
                          <Text as="p" size={200} className={styles.muted}>
                            One standing event carries every ceremony, so the officer adds a dated
                            occurrence instead of creating a new event each time. An occurrence is
                            identified by its date and venue: two ceremonies on one day at different
                            venues coexist. The subject is free text; a linked member receives the
                            profile history entry (life-event date and ceremony date are recorded
                            separately).
                          </Text>
                          {occurrences.length === 0 ? (
                            <div className={styles.empty}>
                              <Text className={styles.emptyTitle}>
                                No occurrences in this window
                              </Text>
                              <Text size={200} className={styles.muted}>
                                Add a dated ceremony occurrence, or widen the window.
                              </Text>
                            </div>
                          ) : (
                            <div className={styles.tableWrap}>
                              <Table
                                className={styles.sessionTable}
                                size="small"
                                aria-label="Ceremonies"
                              >
                                <TableHeader>
                                  <TableRow>
                                    <TableHeaderCell>Date</TableHeaderCell>
                                    <TableHeaderCell>Venue</TableHeaderCell>
                                    <TableHeaderCell>Subject</TableHeaderCell>
                                    <TableHeaderCell>Linked member</TableHeaderCell>
                                    <TableHeaderCell>Status</TableHeaderCell>
                                    <TableHeaderCell aria-label="Action" />
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {occurrences.map((occurrence) => (
                                    <TableRow key={occurrence.id}>
                                      <TableCell>
                                        <Link
                                          as="a"
                                          href={`#/events/${encodeURIComponent(event.id)}/occurrences/${occurrence.date}`}
                                          aria-label={`View attendance rows for ${formatDate(occurrence.date)}`}
                                          className={styles.dateLink}
                                          onClick={(clickEvent) => {
                                            clickEvent.preventDefault();
                                            setSelected(occurrence);
                                          }}
                                        >
                                          {formatDate(occurrence.date)}
                                        </Link>
                                      </TableCell>
                                      <TableCell>{occurrence.venue || '—'}</TableCell>
                                      <TableCell>{occurrence.subject || '—'}</TableCell>
                                      <TableCell>
                                        {occurrence.subjects && occurrence.subjects.length > 0
                                          ? occurrence.subjects
                                              .map(
                                                (subject) =>
                                                  `${subject.memberNo} · ${subject.name}`,
                                              )
                                              .join(', ')
                                          : '—'}
                                      </TableCell>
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
                                            className={styles.statusPill}
                                          >
                                            {occurrence.status === 'held'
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
                                        </div>
                                      </TableCell>
                                      <TableCell>
                                        {archived || occurrence.status === 'cancelled' ? null : (
                                          <div className={styles.rowMenuCell}>
                                            <RowActionsMenu
                                              label={`More actions for ${formatDate(occurrence.date)}`}
                                              items={[
                                                {
                                                  id: 'sub',
                                                  label: 'Sub-activities',
                                                  onSelect: () => choosePane('sub', occurrence),
                                                },
                                                {
                                                  id: 'media',
                                                  label: 'Media',
                                                  onSelect: () => choosePane('media', occurrence),
                                                },
                                                {
                                                  id: 'cancel',
                                                  label: 'Cancel',
                                                  destructive: true,
                                                  disabled: draft,
                                                  onSelect: () => setCancelTarget(occurrence),
                                                },
                                              ]}
                                            />
                                            {draft ? (
                                              <Text className={styles.rowNote}>
                                                {DRAFT_CANCEL_REASON}
                                              </Text>
                                            ) : null}
                                          </div>
                                        )}
                                      </TableCell>
                                    </TableRow>
                                  ))}
                                </TableBody>
                              </Table>
                            </div>
                          )}
                        </section>
                      ) : memberDate ? (
                        <section className={styles.panel} aria-label="Member occurrences">
                          <div className={styles.sectionHeader}>
                            <h2 className={styles.panelTitle}>Members due</h2>
                            <Text size={200} className={styles.muted}>
                              {occurrences.length} occurrence
                              {occurrences.length === 1 ? '' : 's'} in this window
                            </Text>
                          </div>
                          <Text as="p" size={200} className={styles.muted}>
                            One occurrence per member per year, generated from the member&apos;s
                            anchored date. No roster or attendance is created; each occurrence
                            targets that member alone, and a guardian receives it for a minor.
                          </Text>
                          {occurrences.length === 0 ? (
                            <div className={styles.empty}>
                              <Text className={styles.emptyTitle}>
                                No occurrences in this window
                              </Text>
                              <Text size={200} className={styles.muted}>
                                Occurrences are generated daily across the next 90 days from each
                                eligible member&apos;s date.
                              </Text>
                            </div>
                          ) : (
                            <div className={styles.tableWrap}>
                              <Table
                                className={styles.sessionTable}
                                size="small"
                                aria-label="Member occurrences"
                              >
                                <TableHeader>
                                  <TableRow>
                                    <TableHeaderCell>Date</TableHeaderCell>
                                    <TableHeaderCell>Member</TableHeaderCell>
                                    <TableHeaderCell>Venue</TableHeaderCell>
                                    <TableHeaderCell>Subject</TableHeaderCell>
                                    <TableHeaderCell>Status</TableHeaderCell>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  {occurrences.map((occurrence) => (
                                    <TableRow key={occurrence.id}>
                                      <TableCell>{formatDate(occurrence.date)}</TableCell>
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
                                      <TableCell>{occurrence.venue || '—'}</TableCell>
                                      <TableCell>{occurrence.subject || '—'}</TableCell>
                                      <TableCell className={styles.statusCell}>
                                        <div className={styles.statusStack}>
                                          <Badge
                                            appearance="tint"
                                            color={
                                              occurrence.status === 'cancelled'
                                                ? 'danger'
                                                : 'informative'
                                            }
                                            size="small"
                                            className={styles.statusPill}
                                          >
                                            {sessionStatusLabel(occurrence.status)}
                                          </Badge>
                                          {occurrence.status === 'cancelled' ? (
                                            <Text size={200} className={styles.muted}>
                                              {occurrence.note
                                                ? `Reason: ${occurrence.note}`
                                                : 'No reason recorded'}
                                            </Text>
                                          ) : (
                                            <Text size={200} className={styles.muted}>
                                              Targets this member alone
                                            </Text>
                                          )}
                                        </div>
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
                              {occurrences.length} occurrence
                              {occurrences.length === 1 ? '' : 's'} in this window
                            </Text>
                          </div>
                          {occurrences.length === 0 ? (
                            <div className={styles.empty}>
                              <Text className={styles.emptyTitle}>
                                No occurrences in this window
                              </Text>
                              <Text size={200} className={styles.muted}>
                                Widen the window; the API generates the dates and the screen never
                                expands the RRULE.
                              </Text>
                            </div>
                          ) : (
                            <>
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
                                      <TableHeaderCell>Imported</TableHeaderCell>
                                      <TableHeaderCell>Source</TableHeaderCell>
                                      <TableHeaderCell aria-label="Action" />
                                    </TableRow>
                                  </TableHeader>
                                  <TableBody>
                                    {occurrences.map((occurrence) => (
                                      <OccurrenceRow
                                        key={occurrence.id}
                                        event={event}
                                        occurrence={occurrence}
                                        todayEvent={todayEvent}
                                        archived={archived}
                                        draft={draft}
                                        nonAttended={nonAttended}
                                        onView={setSelected}
                                        onCancel={setCancelTarget}
                                        onMarkOpened={setMarkOpenedTarget}
                                        onScheduledOpen={setScheduledOpenTarget}
                                        onVoid={setVoidOpeningTarget}
                                        onChoosePane={choosePane}
                                        onImport={
                                          event.tracksMembers
                                            ? () => setImportFor(occurrenceFrom(event, occurrence))
                                            : undefined
                                        }
                                      />
                                    ))}
                                  </TableBody>
                                </Table>
                              </div>
                              <Text as="p" size={200} className={styles.tableNote}>
                                <b>Mark opened</b> is offered on today&apos;s occurrence only,{' '}
                                <b>Scheduled open</b> takes a future instant you set, and the{' '}
                                <b>Opened</b> marker is an officer&apos;s append-only fact — live
                                stays clock-derived and <b>End of session</b> is still the only
                                close. Every row&apos;s verbs are in its trailing menu; the date
                                opens the attendance rows.
                              </Text>
                            </>
                          )}
                        </section>
                      )}
                    </div>
                  ) : null}

                  {tab === 'sub' && !memberDate ? (
                    <div role="tabpanel" id="pane-sub" aria-labelledby="tab-sub">
                      <SubActivitiesPanel
                        eventId={event.id}
                        occurrence={selectedOccurrence}
                        eventName={event.name}
                        venue={eventVenue}
                        readOnly={panelsReadOnly}
                        items={subActivities}
                        loading={subActivitiesQuery.isPending}
                        error={subActivitiesQuery.error}
                        onRetry={() => void subActivitiesQuery.refetch()}
                      />
                    </div>
                  ) : null}

                  {tab === 'media' && !memberDate ? (
                    <div role="tabpanel" id="pane-media" aria-labelledby="tab-media">
                      <OccurrenceMediaPanel
                        eventId={event.id}
                        occurrence={selectedOccurrence}
                        eventName={event.name}
                        venue={eventVenue}
                        timezone={event.timezone}
                        eventEndTime={event.endTime ?? null}
                        readOnly={panelsReadOnly}
                        items={mediaItems}
                        loading={mediaQuery.isPending}
                        error={mediaQuery.error}
                        onRetry={() => void mediaQuery.refetch()}
                        subActivities={subActivities}
                        frozenTemplateLabel={
                          planQuery.data?.template
                            ? `${planQuery.data.template.name} · r${planQuery.data.template.revision} frozen`
                            : null
                        }
                      />
                    </div>
                  ) : null}

                  {tab === 'offerings' && !archived ? (
                    <div role="tabpanel" id="pane-offerings" aria-labelledby="tab-offerings">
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
                                    <div
                                      className={`${styles.offeringLastCell} ${styles.rowActions}`}
                                    >
                                      <Button
                                        size="small"
                                        appearance="transparent"
                                        aria-label={`View terms for ${offering.name}`}
                                        onClick={() => setTermsTarget(offering)}
                                      >
                                        View terms
                                      </Button>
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
                    </div>
                  ) : null}

                  {tab === 'recurrence' ? (
                    <div role="tabpanel" id="pane-recurrence" aria-labelledby="tab-recurrence">
                      <section className={styles.panel} aria-label="Recurrence">
                        <div className={styles.sectionHeader}>
                          <h2 className={styles.panelTitle}>
                            {event.period ? 'Named period' : 'Recurrence'}
                          </h2>
                          <Text size={200} className={styles.muted}>
                            {event.period
                              ? 'the rule is stored on the event, not as a schedule version'
                              : event.recurrence
                                ? `${schedules.length} schedule version${schedules.length === 1 ? '' : 's'} · ${exceptions.length} exception${exceptions.length === 1 ? '' : 's'}`
                                : 'Standalone event'}
                          </Text>
                          {event.period ? (
                            <Text size={200} className={styles.muted}>
                              the dates it generated are ordinary occurrences
                            </Text>
                          ) : null}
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

                        {event.period ? (
                          <div
                            className={styles.periodBlock}
                            style={{
                              padding: tokens.spacingVerticalM,
                              paddingInline: tokens.spacingHorizontalL,
                            }}
                          >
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
                            <div className={styles.tableWrap}>
                              <Table
                                className={styles.recurrenceTable}
                                size="small"
                                aria-label="Period rule"
                              >
                                <TableHeader>
                                  <TableRow>
                                    <TableHeaderCell>Period</TableHeaderCell>
                                    <TableHeaderCell>Frequency</TableHeaderCell>
                                    <TableHeaderCell>Day inside the period</TableHeaderCell>
                                  </TableRow>
                                </TableHeader>
                                <TableBody>
                                  <TableRow>
                                    <TableCell>{event.period.name}</TableCell>
                                    <TableCell>
                                      {event.period.frequency === 'monthly' ? 'Monthly' : 'One-off'}
                                    </TableCell>
                                    <TableCell>
                                      {event.period.days.length > 0
                                        ? event.period.days.join(', ')
                                        : event.period.dates === 'week'
                                          ? 'Whole period'
                                          : '—'}
                                    </TableCell>
                                  </TableRow>
                                </TableBody>
                              </Table>
                            </div>
                          </div>
                        ) : !event.recurrence ? (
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
                                            className={styles.statusPill}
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
                    </div>
                  ) : null}
                </section>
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
                    variant="cards"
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
                <PlanStatusCard eventId={event.id} eventStatus={event.status} />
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
            invalidateEvent();
          }}
        />
      ) : null}

      {event && markOpenedTarget ? (
        <MarkOpenedDialog
          event={event}
          occurrence={markOpenedTarget}
          plan={planQuery.data}
          onClose={() => setMarkOpenedTarget(null)}
          onOpened={() => {
            invalidateOccurrencePanels();
          }}
        />
      ) : null}

      {event && scheduledOpenTarget ? (
        <ScheduledOpenDialog
          event={event}
          occurrence={scheduledOpenTarget}
          onClose={() => setScheduledOpenTarget(null)}
          onChanged={() => invalidateOccurrencePanels()}
        />
      ) : null}

      {event && voidOpeningTarget ? (
        <VoidOpeningDialog
          event={event}
          occurrence={voidOpeningTarget}
          onClose={() => setVoidOpeningTarget(null)}
          onVoided={() => invalidateOccurrencePanels()}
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

      {termsTarget ? (
        <TermsDialog offering={termsTarget} onClose={() => setTermsTarget(null)} />
      ) : null}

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
