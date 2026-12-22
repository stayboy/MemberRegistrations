import {
  Accordion,
  AccordionItem,
  AccordionHeader,
  AccordionPanel,
  Badge,
  Button,
  Dropdown,
  Input,
  Label,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Option,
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
  Textarea,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { isUnauthorized } from '../../api/errors';
import { getEventParent, type EventParentDetailItem } from '../../api/events';
import { getNotificationDefaults } from '../../api/notification-defaults';
import {
  cancelNotificationPlan,
  getNotificationPlan,
  listNotificationSuppressions,
  reFreezeNotificationPlan,
  reviseNotificationPlan,
  type NotificationPlan,
  type NotificationPlanInstance,
  type NotificationPlanMatchingTemplate,
  type NotificationPlanRevision,
  type NotificationSuppression,
} from '../../api/notification-plans';
import {
  getNotificationTemplate,
  previewNotificationTemplate,
} from '../../api/notification-templates';
import { useSession } from '../../auth/SessionProvider';
import { DialogShell } from '../../components/DialogShell';
import { PageFrame } from '../../components/PageFrame';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import { shiftUtcDate } from '../../format/date-window';
import { isRealCalendarDate } from '../../format/event-form';
import { utcToday } from '../../format/member-form';
import {
  coverageCaption,
  coverageLabel,
  liveInstanceCount,
  planFailedCount,
  planNextSend,
  planStateLabel,
  queuedChangeNotices,
  readyMatchingTemplates,
  rematerialisedInstances,
  schedulesDiffer,
  servedChannels,
  silentDates,
  slotKindWord,
  smsGuardRequired,
  smsGuardSatisfied,
  suppressionSummaryLine,
  type RematerialisedInstance,
  type SilentDate,
} from '../../format/notification-plans';
import { writeFailure } from '../../format/write-errors';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { EventStrip } from './EventStrip';
import { InstancesPanel } from './InstancesPanel';
import { SendControlsPanel } from './SendControlsPanel';
import { DeliveriesTab } from './DeliveriesTab';
import { ChangeNoticesTab } from './ChangeNoticesTab';
import { ComposeNoticeDialog } from './ComposeNoticeDialog';
import { PosterDesignsTab } from './PosterDesignsTab';

const useStyles = makeStyles({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
  },
  head: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 3fr) minmax(280px, 1fr)',
    gap: tokens.spacingHorizontalL,
    alignItems: 'start',
  },
  main: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    minWidth: 0,
  },
  rail: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    minWidth: 0,
  },
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingHorizontalM,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  cardHead: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  // AC-104's disclosure: one date per group, content left and the date's one
  // verb right-aligned in the Instances rows' trailing column.
  silentGroup: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    paddingBlock: tokens.spacingVerticalS,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    ':first-child': {
      paddingTop: 0,
      borderTop: 0,
    },
  },
  silentHead: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr) auto',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  silentIdentity: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  silentNote: {
    margin: `${tokens.spacingVerticalXS} 0 0`,
  },
  cardTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  facts: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    gap: '2px 12px',
    fontSize: tokens.fontSizeBase200,
  },
  factLabel: {
    color: tokens.colorNeutralForeground3,
  },
  chips: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  table: {
    // Fits the plan page's ~830 px main column at 1440; the wrap scrolls only
    // below the floor, so the Reason column is never cut at the drawn frame.
    width: '100%',
    minWidth: '720px',
    tableLayout: 'fixed',
  },
  cellStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
  },
  detail: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    lineHeight: tokens.lineHeightBase100,
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
  },
  warning: {
    padding: tokens.spacingVerticalS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorPaletteMarigoldBorderActive}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorPaletteMarigoldBackground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
    fontSize: tokens.fontSizeBase200,
  },
  factsGrid: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr) auto minmax(0, 1fr)',
    gap: '4px 12px',
    fontSize: tokens.fontSizeBase200,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingVerticalS,
    minHeight: '180px',
    padding: tokens.spacingVerticalXXL,
    textAlign: 'center',
  },
  footnote: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/** The plan page's five tabs (N-12; FR-92; AC-92's U4a amendment). */
type PlanTab = 'instances' | 'deliveries' | 'change-notices' | 'poster-designs' | 'revisions';

/**
 * The event's plan page (N-12, FR-49, FR-92, AC-52, AC-92).
 *
 * One shell over three states: **Not revised**, **In force** and **Cancelled**.
 * The page is a status surface - it authors nothing. Revise, Re-freeze and
 * Cancel are its verbs; the Send controls panel (FR-90) is its one editable
 * surface, a control not a document. The event details sit in a full-width strip
 * between the plan line and the five tabs (the U4a amendment), the rail carries
 * Send controls first and the Plan panel beneath it, and the Instances tab
 * groups its rows one group per occurrence date.
 *
 * The nothing-in-force states carry FR-99's derived **coverage** (Covered /
 * Waiting / Uncovered / Held) with exactly one of FR-80's five captions, and a
 * cancelled plan reads its own state instead of a coverage word.
 *
 * The plan page is an **Events** route: the event is the breadcrumb and there
 * is no Notifications sub-nav here.
 */
export function EventPlanPage() {
  const styles = useStyles();
  // The route is `/events/:id/notifications`: the event id is the route param.
  const { id = '' } = useParams();
  const eventId = id;
  const { baseUrl, session, signOut } = useSession();
  const { formatDate, formatInstant, formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';
  const today = utcToday();

  const [tab, setTab] = useState<PlanTab>('instances');
  const [reviseOpen, setReviseOpen] = useState(false);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [pickedTemplateId, setPickedTemplateId] = useState<string | null>(null);
  const [acknowledgementNote, setAcknowledgementNote] = useState('');
  const [needsAcknowledgement, setNeedsAcknowledgement] = useState(false);
  // Forced by a `422 acknowledgement_required` on a submit that carried no
  // acknowledgement: the SMS guard refused it, so the typed count appears even
  // when this client's own preview said the reach was under the threshold.
  const [smsGuardRefused, setSmsGuardRefused] = useState(false);
  const [smsTyped, setSmsTyped] = useState('');
  const [cancelReason, setCancelReason] = useState('');
  const [cancelReasonError, setCancelReasonError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  // The composer's date: the general door's pick, AC-104's per-date verb, or a
  // `?compose=` handoff read once on mount (FR-8a's `?import=` one-shot). The
  // handoff is transport, not state: a malformed or past date is refused with a
  // line and the parameter is dropped from the URL below. `composeNonce`
  // remounts the dialog for the same date after the Why step's cancel door,
  // restoring its saved entry.
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedCompose = searchParams.get('compose');
  const [composeDate, setComposeDate] = useState<string | null>(() =>
    requestedCompose !== null &&
    isRealCalendarDate(requestedCompose) &&
    requestedCompose >= utcToday()
      ? requestedCompose
      : null,
  );
  const [composeNonce, setComposeNonce] = useState(0);
  const [composeRefusal, setComposeRefusal] = useState<string | null>(() =>
    requestedCompose !== null &&
    !(isRealCalendarDate(requestedCompose) && requestedCompose >= utcToday())
      ? 'That date has passed. A notice can only be composed for a date from today onwards.'
      : null,
  );
  const queryClient = useQueryClient();

  useEffect(() => {
    if (searchParams.get('compose') === null) return;
    const next = new URLSearchParams(searchParams);
    next.delete('compose');
    setSearchParams(next, { replace: true });
  }, [searchParams, setSearchParams]);

  const planQuery = useQuery({
    queryKey: ['notification-plan', baseUrl, eventId],
    queryFn: ({ signal }) => getNotificationPlan(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const plan = planQuery.data;

  // A revoked session signs the officer out rather than leaving a broken page.
  useEffect(() => {
    if (isUnauthorized(planQuery.error)) void signOut();
  }, [planQuery.error, signOut]);

  // The event panel's window: the next instance, plus or minus 90 days (Q5).
  const anchor =
    plan?.instances.find((instance) => instance.status === 'scheduled')?.occurrenceDate ?? today;
  const from = shiftUtcDate(anchor, -90) ?? anchor;
  const to = shiftUtcDate(anchor, 90) ?? anchor;

  const eventQuery = useQuery({
    queryKey: ['event-parent', baseUrl, eventId, from, to],
    queryFn: ({ signal }) => getEventParent(baseUrl, token, eventId, { from, to, signal }),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const suppressionsQuery = useQuery({
    queryKey: ['notification-suppressions', baseUrl, eventId],
    queryFn: ({ signal }) => listNotificationSuppressions(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const templateQuery = useQuery({
    queryKey: ['notification-template', baseUrl, plan?.template?.id],
    queryFn: ({ signal }) => getNotificationTemplate(baseUrl, token, plan!.template!.id, signal),
    enabled: Boolean(token) && Boolean(plan?.template?.id),
  });

  const defaultsQuery = useQuery({
    queryKey: ['notification-defaults', baseUrl],
    queryFn: ({ signal }) => getNotificationDefaults(baseUrl, token, signal),
    enabled: Boolean(token),
  });

  const ready = useMemo(
    () => readyMatchingTemplates(plan?.matchingTemplates ?? []),
    [plan?.matchingTemplates],
  );

  // What a Revise would freeze: the picked ready match when nothing is in
  // force, and the template's newer ready revision while one is (FR-17).
  const reviseTarget = useMemo((): { templateId: string; revision: number } | null => {
    if (!plan) return null;
    if (plan.status === 'in_force') {
      if (!plan.template || !plan.newerReadyRevision) return null;
      return { templateId: plan.template.id, revision: plan.newerReadyRevision };
    }
    const picked = ready.find((template) => template.id === pickedTemplateId) ?? ready[0];
    if (!picked || !picked.readyRevision) return null;
    return { templateId: picked.id, revision: picked.readyRevision };
  }, [plan, pickedTemplateId, ready]);

  const previewQuery = useQuery({
    queryKey: [
      'notification-plan-preview',
      baseUrl,
      reviseTarget?.templateId,
      reviseTarget?.revision,
      eventId,
    ],
    queryFn: ({ signal }) =>
      previewNotificationTemplate(baseUrl, token, reviseTarget!.templateId, {
        sampleEventId: eventId,
        revision: reviseTarget!.revision,
        signal,
      }),
    enabled: Boolean(token) && Boolean(reviseTarget),
  });

  const preview = previewQuery.data;
  const projectedSends = preview?.projectedMemberDateSends ?? 0;
  const memberDateWarning =
    preview && projectedSends > 0
      ? preview.memberDateSendWarning === true
        ? `Projected sends: ${projectedSends} a year · Above the ${preview.memberDateSendWarningThreshold ?? 300}-send warning threshold. No hard cap: nothing is refused on this screen.`
        : `Projected sends: ${projectedSends} a year`
      : null;
  const memberDateWarningIntent = preview?.memberDateSendWarning === true ? 'warning' : 'info';
  const instanceCount = useMemo(
    () => (preview?.slots ?? []).reduce((total, slot) => total + (slot.occurrenceCount ?? 0), 0),
    [preview?.slots],
  );

  // The Send controls' counts are the **frozen** revision's per-channel reach
  // against this event's audience (FR-78's read), not the newer ready
  // revision's a Revise would freeze. When nothing is in force the revise
  // target's own preview is the answer, so only an in-force plan reads again.
  const frozenCountsQuery = useQuery({
    queryKey: [
      'notification-frozen-preview',
      baseUrl,
      plan?.template?.id,
      plan?.template?.revision,
      eventId,
    ],
    queryFn: ({ signal }) =>
      previewNotificationTemplate(baseUrl, token, plan!.template!.id, {
        sampleEventId: eventId,
        revision: plan!.template!.revision,
        signal,
      }),
    enabled: Boolean(token) && Boolean(plan?.template),
  });

  const sendCounts = plan?.template
    ? (frozenCountsQuery.data?.counts ?? undefined)
    : preview?.counts;

  // FR-17's schedule test: the newer ready revision is a Revise only when its
  // schedule differs from the plan's own slots; an identical schedule stays a
  // Re-freeze.
  const newerRevision =
    plan?.template && plan.newerReadyRevision
      ? (templateQuery.data?.detail.revisions.find(
          (revision) => revision.revision === plan.newerReadyRevision,
        ) ?? null)
      : null;

  const scheduleChanged =
    plan && newerRevision ? schedulesDiffer(plan.slots, newerRevision.schedule) : false;

  // The frozen revision, for the cancel confirmation's channel words (AC-92).
  // A revision in force keeps its template, so the frozen pair names it - never
  // the head, which may have moved since.
  const frozenRevision =
    plan?.template && templateQuery.data
      ? (templateQuery.data.detail.revisions.find(
          (revision) => revision.revision === plan.template!.revision,
        ) ?? null)
      : null;

  const inForce = plan?.status === 'in_force';
  const cancelled = plan?.status === 'cancelled';
  const eventStatus = eventQuery.data?.status ?? null;
  // A revision is made in force only on a published (active) event, so a draft
  // event is the reason the verb is blocked (AC-52, AC-92).
  const reviseBlocked = !inForce && eventStatus !== null && eventStatus !== 'active';
  // AC-104: the notice verb appears only while a revision is in force and the
  // event is active, on the door and on each cancelled date's row alike.
  const canCompose = inForce && eventStatus === 'active';
  const silent = useMemo(() => (plan ? silentDates(plan.instances, today) : []), [plan, today]);

  // The Instances tab is the plan's **queue**, across revisions: a re-freeze
  // writes a new revision and moves no instance (FR-82), so filtering by the
  // in-force revision would read "No instance yet" while sends are scheduled.
  // A cancelled row stays and reads its code and reason (AC-92, AC-104).
  const queueInstances = useMemo(() => plan?.instances ?? [], [plan]);
  const nextSend = useMemo(() => planNextSend(plan?.instances ?? []), [plan]);
  const failedCount = useMemo(() => planFailedCount(plan?.instances ?? []), [plan]);

  async function revise(): Promise<void> {
    if (!plan || !reviseTarget) return;
    setBusy(true);
    setActionError(null);
    // N-3's guard is one rule (format/notification-plans.ts), and the server's
    // rule is one field: above the threshold it refuses a revise that carries no
    // `acknowledgement` (`422 acknowledgement_required`). So the typed count is
    // sent as the acknowledgement on the FIRST submit - there is no `confirmed`
    // field on this wire. An FR-46 note, when the officer typed one, takes
    // precedence: it is the same field and the server accepts either.
    const threshold = defaultsQuery.data?.smsConfirmThreshold;
    const guardRequired =
      threshold !== undefined && smsGuardRequired(preview?.counts.sms ?? 0, threshold);
    const note = acknowledgementNote.trim();
    const typedCount = smsTyped.trim();
    // A refusal this client did not predict (`smsGuardRefused`) makes the typed
    // count the acknowledgement on the retry: the server has already said the
    // reach is above the threshold, so the preview's own answer no longer rules.
    const acknowledgement = note
      ? { note }
      : typedCount && (guardRequired || smsGuardRefused)
        ? { note: typedCount }
        : null;
    try {
      const result = await reviseNotificationPlan(baseUrl, token, eventId, {
        templateId: reviseTarget.templateId,
        ...(acknowledgement ? { acknowledgement } : {}),
      });
      setReviseOpen(false);
      setNeedsAcknowledgement(false);
      setAcknowledgementNote('');
      setSmsTyped('');
      setSmsGuardRefused(false);
      setNotice({
        title: 'Revision in force',
        message: `Revision ${result.revision} is in force.`,
      });
      await planQuery.refetch();
    } catch (error) {
      const failure = writeFailure(error, 'The revision was refused');
      if (failure.code === 'acknowledgement_required') {
        // Two acts share one code. A submit that carried **no** acknowledgement
        // was refused by the SMS spend guard, whose answer is the typed count;
        // one that carried an acknowledgement is FR-46's starts deferral, whose
        // answer is the note naming the instant.
        if (acknowledgement) {
          setNeedsAcknowledgement(true);
          setActionError(
            'The send policy would defer a starts slot. Acknowledge the instant below and try again.',
          );
        } else {
          setSmsGuardRefused(true);
          setActionError(
            'This revision reaches more SMS messages than the church confirms. Type the SMS count below and revise again.',
          );
        }
      } else {
        setActionError(`${failure.title}. ${failure.message}`);
      }
    } finally {
      setBusy(false);
    }
  }

  async function reFreeze(): Promise<void> {
    setBusy(true);
    setActionError(null);
    try {
      const result = await reFreezeNotificationPlan(baseUrl, token, eventId);
      setNotice({
        title: 'Revision re-frozen',
        message: `Revision ${result.revision} now freezes template r${result.template?.revision ?? '?'}. No instance moved.`,
      });
      await planQuery.refetch();
    } catch (error) {
      const failure = writeFailure(error, 'The re-freeze was refused');
      setActionError(`${failure.title}. ${failure.message}`);
    } finally {
      setBusy(false);
    }
  }

  async function cancel(): Promise<void> {
    const reason = cancelReason.trim();
    if (reason.length === 0) {
      // The API owns the rule too (`422 reason_required`), but the blank field
      // never reaches it (AC-64).
      setCancelReasonError('A cancellation reason is required.');
      return;
    }
    setBusy(true);
    setActionError(null);
    try {
      const result = await cancelNotificationPlan(baseUrl, token, eventId, reason);
      setCancelOpen(false);
      setCancelReason('');
      setCancelReasonError(null);
      const notices = result.cancelledNotices;
      setNotice({
        title: 'Plan cancelled',
        message:
          notices.length === 0
            ? `${result.cancelledInstances} future instances stopped. Members were not told.`
            : `${result.cancelledInstances} future instances stopped. Members were not told. ${
                notices.length
              } queued change notice${notices.length === 1 ? '' : 's'} cancelled: ${notices
                // A notice that names no date is named by its title alone: the
                // wire sends `''` for an event-anchored notice, and an empty
                // date is no date (never "undefined" or a dash).
                .map((notice) =>
                  notice.date?.trim() ? `${notice.title} (${notice.date})` : notice.title,
                )
                .join(', ')}.`,
      });
      await planQuery.refetch();
    } catch (error) {
      const failure = writeFailure(error, 'The cancel was refused');
      setActionError(`${failure.title}. ${failure.message}`);
    } finally {
      setBusy(false);
    }
  }

  /**
   * Open the composer for one date. A fresh nonce remounts the dialog, so an
   * open after Why's cancel door reads the saved session entry and comes back
   * on the step and the sentence the officer left.
   */
  function openComposer(date: string): void {
    setComposeRefusal(null);
    setComposeNonce((nonce) => nonce + 1);
    setComposeDate(date);
  }

  /**
   * The composer's Why step cancelled the date: the composer has already saved
   * its entry and closed. Re-read the plan (the date now carries its cancelled
   * instance) and re-mount for the same date (FR-83, Q4).
   */
  async function reopenComposerAfterCancel(date: string): Promise<void> {
    setComposeDate(null);
    await planQuery.refetch();
    openComposer(date);
  }

  /** The notice was sent: the list is stale and the composer has closed. */
  function noteNoticeSent(): void {
    void planQuery.refetch();
    void queryClient.invalidateQueries({
      queryKey: ['plan-change-notices', baseUrl, eventId],
    });
    setNotice({
      title: 'Change notice sent',
      message: 'It is listed on the Change notices tab.',
    });
  }

  if (planQuery.isPending) {
    return (
      <PageFrame sectionId="events" title="Notifications plan" submenu="Notifications plan">
        <div className={styles.state}>
          <Spinner label="Loading the plan…" />
        </div>
      </PageFrame>
    );
  }

  if (planQuery.isError || !plan) {
    return (
      <PageFrame sectionId="events" title="Notifications plan" submenu="Notifications plan">
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>The plan could not be loaded</MessageBarTitle>
            {planQuery.error instanceof Error
              ? planQuery.error.message
              : 'Check the API connection and try again.'}
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              <Button
                size="small"
                appearance="transparent"
                onClick={() => {
                  void planQuery.refetch();
                }}
              >
                Retry
              </Button>
            }
          />
        </MessageBar>
      </PageFrame>
    );
  }

  const eventName = eventQuery.data?.name ?? 'Event';
  const caption = coverageCaption(plan);
  const headVerb = inForce
    ? {
        id: 'cancel-plan',
        kind: 'verb' as const,
        label: 'Cancel plan',
        onSelect: () => {
          setActionError(null);
          setCancelOpen(true);
        },
      }
    : {
        id: 'revise',
        kind: 'verb' as const,
        label: 'Revise',
        primary: true,
        disabled: reviseBlocked,
        onSelect: () => {
          setActionError(null);
          setReviseOpen(true);
        },
      };

  return (
    <PageFrame
      sectionId="events"
      title="Notifications plan"
      submenu={eventName}
      description={planDescription(eventQuery.data, plan)}
      actions={[headVerb]}
    >
      <div className={styles.page}>
        {memberDateWarning ? (
          <MessageBar intent={memberDateWarningIntent}>{memberDateWarning}</MessageBar>
        ) : null}
        <div className={styles.head}>
          <div className={styles.chips}>
            <Badge
              appearance="tint"
              size="small"
              color={inForce ? 'success' : cancelled ? 'subtle' : 'informative'}
            >
              {planStateLabel(plan.status)}
            </Badge>
            {plan.coverage ? (
              <Badge
                appearance="outline"
                size="small"
                color={plan.coverage === 'covered' ? 'success' : 'warning'}
              >
                {coverageLabel(plan.coverage)}
              </Badge>
            ) : null}
            <Text size={200} className={styles.detail}>
              {planSummaryLine(plan, formatInstant)}
            </Text>
          </div>

          {/* FR-99: the derived coverage, with exactly one of FR-80's five
              captions. A cancelled plan reads its own state and no caption. */}
          {caption ? (
            <Text size={200} data-testid="plan-coverage-caption">
              {caption}
            </Text>
          ) : null}

          {/* FR-49: the event owns the plan and the template owns the words -
              on the loaded page, not only when the event read failed. */}
          <Text size={200} className={styles.detail}>
            The event owns the plan; the template owns the words.
          </Text>

          {/* The plan line: the frozen template, the plan revision and the next
              send (N-12, AC-92). */}
          {plan.template ? (
            <Text size={200}>
              frozen{' '}
              <Link to={`/notifications/templates/${encodeURIComponent(plan.template.id)}`}>
                {plan.template.name} · r{plan.template.revision}
              </Link>{' '}
              · plan revision r{plan.revision}
              {nextSend ? ` · next send ${formatInstantDate(nextSend.sendAt)}` : ' · no next send'}
            </Text>
          ) : (
            // AC-52: a draft event names its status as the reason nothing is in
            // force; a revision is made in force only on an active event.
            <Text size={200} className={styles.detail}>
              {reviseBlocked
                ? `The event is ${eventStatus}, so a revision cannot be made in force: publishing it opens the plan.`
                : 'No revision is in force yet.'}
            </Text>
          )}

          {cancelled ? (
            <>
              <Text>
                <b>Cancelled</b> by {cancelledBy(plan)} · {formatInstant(cancelledAt(plan))}.
                Members were not told.
              </Text>
              <Text>Reason: {cancelledReason(plan)}</Text>
            </>
          ) : null}
        </div>

        {notice ? (
          <MessageBar intent="success">
            <MessageBarBody>
              <MessageBarTitle>{notice.title}</MessageBarTitle>
              {notice.message}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button size="small" appearance="transparent" onClick={() => setNotice(null)}>
                  Dismiss
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {composeRefusal ? (
          <MessageBar intent="warning">
            <MessageBarBody>
              <MessageBarTitle>No notice can be composed</MessageBarTitle>
              {composeRefusal}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => setComposeRefusal(null)}
                >
                  Dismiss
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {actionError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The action did not complete</MessageBarTitle>
              {actionError}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button size="small" appearance="transparent" onClick={() => setActionError(null)}>
                  Dismiss
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {/* AC-92 (U4a amendment): the event details the rail carried, full width
            between the plan line and the tabs. */}
        <EventStrip
          event={eventQuery.data}
          loading={eventQuery.isPending}
          audienceCount={sendCounts?.audience}
          formatDate={formatDate}
        />

        <div className={styles.layout}>
          {/* The shell's `<main id="main-content">` is the page's only main
              landmark, so the column is a plain div (no nested landmark). */}
          <div className={styles.main}>
            {inForce || cancelled ? (
              <>
                <TabList
                  selectedValue={tab}
                  onTabSelect={(_, data) => setTab(data.value as PlanTab)}
                >
                  <Tab value="instances">Instances</Tab>
                  <Tab value="deliveries">Deliveries</Tab>
                  <Tab value="change-notices">Change notices</Tab>
                  <Tab value="poster-designs">Poster designs</Tab>
                  <Tab value="revisions">Revisions</Tab>
                </TabList>
                {tab === 'instances' ? (
                  <InstancesPanel
                    instances={queueInstances}
                    today={today}
                    formatDate={formatDate}
                    formatInstantDate={formatInstantDate}
                  />
                ) : tab === 'deliveries' ? (
                  <DeliveriesTab
                    eventId={eventId}
                    eventName={eventName}
                    instances={queueInstances}
                    onRetried={async () => {
                      await planQuery.refetch();
                    }}
                  />
                ) : tab === 'change-notices' ? (
                  <ChangeNoticesTab
                    eventId={eventId}
                    door={{
                      occurrences: eventQuery.data?.occurrences ?? [],
                      instances: queueInstances,
                      today,
                      canCompose,
                      onCompose: openComposer,
                    }}
                  />
                ) : tab === 'poster-designs' ? (
                  <PosterDesignsTab
                    eventId={eventId}
                    plan={plan}
                    onChanged={async () => {
                      await planQuery.refetch();
                    }}
                  />
                ) : (
                  <RevisionsPanel revisions={plan.revisions} formatInstant={formatInstant} />
                )}
              </>
            ) : null}

            {!inForce ? (
              <MatchingTemplatesPanel templates={plan.matchingTemplates} counts={preview?.counts} />
            ) : null}

            <p className={styles.footnote}>
              This page authors one thing: the posters. The Applies to, the slots and the content
              live on the template; the plan&apos;s own design set is its exception (FR-22).
            </p>
          </div>

          <aside className={styles.rail}>
            <SendControlsPanel
              eventId={eventId}
              suppressions={suppressionsQuery.data?.suppressions ?? []}
              slots={plan.slots}
              counts={sendCounts}
              onChanged={async () => {
                await Promise.all([planQuery.refetch(), suppressionsQuery.refetch()]);
              }}
            />
            <PlanRailPanel
              plan={plan}
              suppressions={suppressionsQuery.data?.suppressions ?? []}
              newerRevision={newerRevision?.revision ?? null}
              scheduleChanged={scheduleChanged}
              nextSend={nextSend}
              failedCount={failedCount}
              busy={busy}
              onRevise={() => {
                setActionError(null);
                setReviseOpen(true);
              }}
              onReFreeze={() => {
                void reFreeze();
              }}
            />
            {silent.length > 0 ? (
              <SilentDatePanel
                dates={silent}
                instances={plan.instances}
                canCompose={canCompose}
                onCompose={openComposer}
                formatDate={formatDate}
              />
            ) : null}
            {!inForce ? (
              <HistoryPanel revisions={plan.revisions} formatInstant={formatInstant} />
            ) : null}
          </aside>
        </div>
      </div>

      <ReviseDialog
        open={reviseOpen}
        eventName={eventName}
        readyTemplates={ready}
        pickedTemplateId={reviseTarget?.templateId ?? null}
        onPickTemplate={(templateId) => {
          setPickedTemplateId(templateId);
        }}
        inForce={inForce}
        frozenTemplate={plan.template}
        counts={preview?.counts}
        instanceCount={instanceCount}
        slotCount={preview?.slots.length ?? 0}
        rematerialised={rematerialisedInstances(preview)}
        smsThreshold={defaultsQuery.data?.smsConfirmThreshold}
        guardRefused={smsGuardRefused}
        smsTyped={smsTyped}
        onSmsTypedChange={setSmsTyped}
        needsAcknowledgement={needsAcknowledgement}
        acknowledgementNote={acknowledgementNote}
        onAcknowledgementChange={setAcknowledgementNote}
        pending={busy}
        onConfirm={() => {
          void revise();
        }}
        onCancel={() => {
          setReviseOpen(false);
          setNeedsAcknowledgement(false);
          setAcknowledgementNote('');
          setSmsTyped('');
          setSmsGuardRefused(false);
        }}
      />

      <CancelDialog
        open={cancelOpen}
        plan={plan}
        reason={cancelReason}
        reasonError={cancelReasonError}
        channels={servedChannels(
          frozenRevision?.content.kinds,
          frozenRevision?.content.slotOverrides,
          suppressionsQuery.data?.suppressions ?? [],
        )}
        onReasonChange={(value) => {
          setCancelReason(value);
          setCancelReasonError(null);
        }}
        pending={busy}
        onConfirm={() => {
          void cancel();
        }}
        onCancel={() => {
          setCancelOpen(false);
          setCancelReason('');
          setCancelReasonError(null);
        }}
      />

      {/* FR-83: the composer is a dialog over the plan page. Mounted per open,
          keyed by date and nonce, so a door always reads the saved entry. */}
      {composeDate && eventQuery.data ? (
        <ComposeNoticeDialog
          key={`${composeDate}:${composeNonce}`}
          open
          event={eventQuery.data}
          plan={plan}
          occurrenceDate={composeDate}
          onClose={() => setComposeDate(null)}
          onDateCancelled={() => {
            const date = composeDate;
            if (date) void reopenComposerAfterCancel(date);
          }}
          onNoticeSent={noteNoticeSent}
        />
      ) : null}
    </PageFrame>
  );
}

function planSummaryLine(
  plan: NotificationPlan,
  formatInstant: (value: string | null | undefined) => string,
): string {
  // AC-92/AC-104: a cancelled instance is counted nowhere on the page - the
  // summary counts the queue's live rows.
  const instances = liveInstanceCount(plan.instances);
  const inForce = plan.revisions.find((revision) => revision.status === 'in_force');
  if (!inForce) return `${instances} instances · no revision in force`;
  return `${instances} instances · in force since ${formatInstant(inForce.madeInForceAt) || '—'}`;
}

function planDescription(event: EventParentDetailItem | undefined, plan: NotificationPlan): string {
  if (!event) return 'The event owns the plan; the template owns the words.';
  const cycle = event.period?.name ?? (event.occurrences.length > 1 ? 'recurring' : 'one date');
  const venue = event.venueName ?? event.venueType;
  const state = plan.status === 'in_force' ? '' : ' · nothing in force';
  return `${event.name} · ${cycle} · ${venue}${state}`;
}

function cancelledBy(plan: NotificationPlan): string {
  const revision = [...plan.revisions].reverse().find((row) => row.status === 'cancelled');
  return revision?.cancelledBy ?? 'an officer';
}

function cancelledAt(plan: NotificationPlan): string | null {
  const revision = [...plan.revisions].reverse().find((row) => row.status === 'cancelled');
  return revision?.cancelledAt ?? null;
}

function cancelledReason(plan: NotificationPlan): string {
  const revision = [...plan.revisions].reverse().find((row) => row.status === 'cancelled');
  return revision?.cancelReason?.trim() || 'No reason recorded';
}

/**
 * The matching templates and the counts a Revise would freeze (FR-79, FR-80).
 * The caption itself is the page's coverage line - one caption from the closed
 * vocabulary, derived from the read's coverage.
 */
function MatchingTemplatesPanel({
  templates,
  counts,
}: {
  readonly templates: readonly NotificationPlanMatchingTemplate[];
  readonly counts:
    { audience: number; email: number; whatsapp: number; sms: number; ussd: number } | undefined;
}) {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();

  return (
    <section className={listStyles.panel} aria-label="Matching templates">
      <div className={listStyles.panelHead}>
        <Text className={listStyles.panelTitle}>Matching templates</Text>
        <Text size={200} className={listStyles.muted}>
          {templates.length} select this event · {readyMatchingTemplates(templates).length} ready
        </Text>
      </div>
      {counts ? (
        <Text size={200}>
          Per-channel counts · this event&apos;s own audience {counts.audience} · Email{' '}
          {counts.email} · WhatsApp {counts.whatsapp} · SMS {counts.sms} · Inbox {counts.ussd}
        </Text>
      ) : null}
      <div className={styles.cellStack}>
        {templates.map((template) => (
          <div key={template.id} className={styles.chips}>
            <Text weight="semibold">
              {template.name} · r{template.readyRevision ?? '—'}
            </Text>
            {template.archived ? (
              <Badge appearance="outline" size="small">
                archived
              </Badge>
            ) : template.readyRevision ? (
              <Badge appearance="tint" size="small" color="success">
                ready
              </Badge>
            ) : (
              <Badge appearance="outline" size="small">
                draft
              </Badge>
            )}
            <span className={styles.detail}>
              {template.archived
                ? 'not offered'
                : template.readyRevision
                  ? 'offered at revise'
                  : 'not offered'}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}

/**
 * The Revisions tab: the superseded and cancelled revisions (AC-92).
 */
function RevisionsPanel({
  revisions,
  formatInstant,
}: {
  readonly revisions: readonly NotificationPlanRevision[];
  readonly formatInstant: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();

  return (
    <section className={listStyles.panel} aria-label="Revisions">
      <div className={listStyles.panelHead}>
        <Text className={listStyles.panelTitle}>Revisions</Text>
        <Text size={200} className={listStyles.muted}>
          {revisions.length} in the history · nothing deleted
        </Text>
      </div>
      <div className={listStyles.tableWrap}>
        <Table className={styles.table} size="small" aria-label="Plan revisions">
          <colgroup>
            <col style={{ width: '10%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '17%' }} />
            <col style={{ width: '15%' }} />
            <col style={{ width: '12%' }} />
            <col style={{ width: '13%' }} />
            <col style={{ width: '20%' }} />
          </colgroup>
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Revision</TableHeaderCell>
              <TableHeaderCell>Template</TableHeaderCell>
              <TableHeaderCell>Status</TableHeaderCell>
              <TableHeaderCell>In force since</TableHeaderCell>
              <TableHeaderCell>Cancelled</TableHeaderCell>
              <TableHeaderCell>By</TableHeaderCell>
              <TableHeaderCell>Reason</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {revisions.map((revision) => (
              <TableRow key={revision.revision}>
                <TableCell>r{revision.revision}</TableCell>
                <TableCell>
                  template r{revision.templateRevision} · {revision.templateId.slice(0, 8)}
                </TableCell>
                <TableCell>
                  <Badge
                    appearance="tint"
                    size="small"
                    color={
                      revision.status === 'in_force'
                        ? 'success'
                        : revision.status === 'cancelled'
                          ? 'subtle'
                          : 'informative'
                    }
                  >
                    {revision.status === 'in_force'
                      ? 'In force'
                      : revision.status === 'cancelled'
                        ? 'Cancelled'
                        : 'Superseded'}
                  </Badge>
                </TableCell>
                <TableCell>{formatInstant(revision.madeInForceAt) || '—'}</TableCell>
                <TableCell>{formatInstant(revision.cancelledAt) || '—'}</TableCell>
                <TableCell>{revision.cancelledBy ?? '—'}</TableCell>
                <TableCell>{revision.cancelReason ?? '—'}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </section>
  );
}

/** The rail's plan panel: the sending revision and the newer-ready line (AC-92). */
function PlanRailPanel({
  plan,
  suppressions,
  newerRevision,
  scheduleChanged,
  nextSend,
  failedCount,
  busy,
  onRevise,
  onReFreeze,
}: {
  readonly plan: NotificationPlan;
  readonly suppressions: readonly NotificationSuppression[];
  readonly newerRevision: number | null;
  readonly scheduleChanged: boolean;
  /** The plan's next send, from its earliest scheduled instance (AC-92). */
  readonly nextSend: NotificationPlanInstance | null;
  /** The plan's failure total; the panel names it only when it is above zero. */
  readonly failedCount: number;
  readonly busy: boolean;
  readonly onRevise: () => void;
  readonly onReFreeze: () => void;
}) {
  const styles = useStyles();
  const { formatInstant, formatInstantDate } = useDateTimeFormat();
  const inForce = plan.revisions.find((revision) => revision.status === 'in_force');
  const cancelled = [...plan.revisions]
    .reverse()
    .find((revision) => revision.status === 'cancelled');

  return (
    <section className={styles.card} aria-label="Plan">
      <div className={styles.cardHead}>
        <Text className={styles.cardTitle}>Plan</Text>
        <Text size={200} className={styles.detail}>
          {inForce
            ? 'the sending revision'
            : cancelled
              ? 'the cancelled revision'
              : 'nothing in force'}
        </Text>
      </div>
      {inForce ? (
        <div className={styles.facts}>
          <span className={styles.factLabel}>In force since</span>
          <span>{formatInstant(inForce.madeInForceAt) || '—'}</span>
          <span className={styles.factLabel}>Frozen</span>
          <span>
            {plan.template ? (
              <Link to={`/notifications/templates/${encodeURIComponent(plan.template.id)}`}>
                {plan.template.name} · r{plan.template.revision}
              </Link>
            ) : (
              '—'
            )}{' '}
            · plan revision r{plan.revision}
          </span>
          <span className={styles.factLabel}>Next send</span>
          <span>{nextSend ? formatInstantDate(nextSend.sendAt) : '—'}</span>
          {failedCount > 0 ? (
            <>
              <span className={styles.factLabel}>Failed</span>
              <span>{failedCount}</span>
            </>
          ) : null}
          <span className={styles.factLabel}>Acknowledgement</span>
          <span>{plan.acknowledgement?.note ?? '—'}</span>
        </div>
      ) : cancelled ? (
        <div className={styles.facts}>
          <span className={styles.factLabel}>Cancelled</span>
          <span>{formatInstant(cancelled.cancelledAt) || '—'}</span>
          <span className={styles.factLabel}>Frozen</span>
          <span>
            {plan.template ? (
              <Link to={`/notifications/templates/${encodeURIComponent(plan.template.id)}`}>
                {plan.template.name} · r{plan.template.revision}
              </Link>
            ) : (
              '—'
            )}{' '}
            · plan revision r{plan.revision}
          </span>
          <span className={styles.factLabel}>Reason</span>
          <span>{cancelled.cancelReason ?? 'No reason recorded'}</span>
        </div>
      ) : (
        <Text size={200}>
          No revision is in force. Revise materialises the first revision and freezes the ready
          template.
        </Text>
      )}
      {suppressionSummaryLine(suppressions) ? (
        <Text size={200}>{suppressionSummaryLine(suppressions)}</Text>
      ) : null}
      {/* P3-11: the newer-ready line is a **plan in force** surface only - a
          cancelled plan answers 409 on a re-freeze, so it offers neither. */}
      {inForce && newerRevision ? (
        <Text size={200}>
          The frozen template has a newer ready revision - r{newerRevision}.{' '}
          {scheduleChanged ? (
            <>
              It changes the plan&apos;s schedule, so <b>Revise</b> adopts it in place of Re-freeze.
            </>
          ) : (
            <>
              It has identical slots, so <b>Re-freeze</b> adopts it and moves no instance.
            </>
          )}
        </Text>
      ) : null}
      {inForce && newerRevision ? (
        scheduleChanged ? (
          <Button size="small" disabled={busy} onClick={onRevise}>
            Revise
          </Button>
        ) : (
          <Button size="small" disabled={busy} onClick={onReFreeze}>
            Re-freeze
          </Button>
        )
      ) : null}
    </section>
  );
}

/**
 * AC-104's cancelled-dates disclosure: the dates no notice has named. The line
 * is a disclosure, never a verb; **each date row** carries its one
 * `Send a Change Notice`, while the date's stopped-kind rows are read-only text.
 * The verb is drawn only while a revision is in force and the event is active;
 * otherwise the date is listed with no verb.
 */
function SilentDatePanel({
  dates,
  instances,
  canCompose,
  onCompose,
  formatDate,
}: {
  readonly dates: readonly SilentDate[];
  readonly instances: readonly NotificationPlanInstance[];
  readonly canCompose: boolean;
  readonly onCompose: (date: string) => void;
  readonly formatDate: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();
  return (
    <section className={styles.card} aria-label="Cancelled dates">
      <Accordion collapsible defaultOpenItems="cancelled-dates">
        <AccordionItem value="cancelled-dates">
          <AccordionHeader expandIconPosition="end">
            <b>
              {dates.length} cancelled date{dates.length === 1 ? '' : 's'}
            </b>{' '}
            · no notice sent
          </AccordionHeader>
          <AccordionPanel>
            {dates.map((entry) => {
              const stopped = instances.filter(
                (instance) =>
                  instance.occurrenceDate === entry.date && instance.status === 'cancelled',
              );
              const hasScheduled = instances.some(
                (instance) =>
                  instance.occurrenceDate === entry.date && instance.status === 'scheduled',
              );
              return (
                <div key={entry.date} className={styles.silentGroup}>
                  <div className={styles.silentHead}>
                    <div className={styles.silentIdentity}>
                      <Text weight="semibold">{formatDate(entry.date)}</Text>
                      <span className={styles.detail}>
                        cancelled · {entry.reason ?? 'occurrence cancelled'}
                      </span>
                    </div>
                    {canCompose ? (
                      <Button size="small" onClick={() => onCompose(entry.date)}>
                        Send a Change Notice
                      </Button>
                    ) : null}
                  </div>
                  {!hasScheduled ? (
                    <span className={styles.detail}>No scheduled notifications left.</span>
                  ) : null}
                  {stopped.map((instance) => (
                    <span key={instance.id} className={styles.detail}>
                      {slotKindWord(instance.kind)} · cancelled
                    </span>
                  ))}
                </div>
              );
            })}
            <p className={`${styles.detail} ${styles.silentNote}`}>
              A cancelled date keeps its rows and still takes a notice: that is how the members who
              were told are told again. The date is one day; the notice is one notice.
            </p>
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </section>
  );
}

/** The nothing-in-force states' history disclosure (AC-92). */
function HistoryPanel({
  revisions,
  formatInstant,
}: {
  readonly revisions: readonly NotificationPlanRevision[];
  readonly formatInstant: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();
  return (
    <section className={styles.card} aria-label="History">
      <Accordion collapsible defaultValue="history">
        <AccordionItem value="history">
          <AccordionHeader>
            History ·{' '}
            {revisions.length === 0 ? 'no revisions yet' : `${revisions.length} in the history`} ·
            nothing deleted
          </AccordionHeader>
          <AccordionPanel>
            {revisions.length === 0 ? (
              <Text size={200} className={styles.detail}>
                Nothing yet.
              </Text>
            ) : (
              revisions.map((revision) => (
                <div key={revision.revision} className={styles.cellStack}>
                  <Text size={200}>
                    <b>r{revision.revision}</b> · template r{revision.templateRevision} ·{' '}
                    {revision.status}
                  </Text>
                  <span className={styles.detail}>
                    in force since {formatInstant(revision.madeInForceAt) || '—'}
                    {revision.cancelledAt
                      ? ` · cancelled ${formatInstant(revision.cancelledAt)}`
                      : ''}
                    {revision.cancelledBy ? ` · ${revision.cancelledBy}` : ''}
                  </span>
                  {revision.cancelReason ? (
                    <span className={styles.detail}>reason: {revision.cancelReason}</span>
                  ) : null}
                </div>
              ))
            )}
          </AccordionPanel>
        </AccordionItem>
      </Accordion>
    </section>
  );
}

/**
 * The Revise confirmation (44c): the template and the counts restated, a
 * ready-match picker when several are ready, N-3's typed SMS count above the
 * threshold and FR-46's acknowledgement step when the revise is refused.
 */
function ReviseDialog({
  open,
  eventName,
  readyTemplates,
  pickedTemplateId,
  onPickTemplate,
  inForce,
  frozenTemplate,
  counts,
  instanceCount,
  slotCount,
  rematerialised,
  smsThreshold,
  guardRefused,
  smsTyped,
  onSmsTypedChange,
  needsAcknowledgement,
  acknowledgementNote,
  onAcknowledgementChange,
  pending,
  onConfirm,
  onCancel,
}: {
  readonly open: boolean;
  readonly eventName: string;
  readonly readyTemplates: readonly NotificationPlanMatchingTemplate[];
  readonly pickedTemplateId: string | null;
  readonly onPickTemplate: (templateId: string) => void;
  /** True while a revision is in force: the picker is closed (FR-17). */
  readonly inForce: boolean;
  /** The frozen template, named while a revision is in force. */
  readonly frozenTemplate: { readonly name: string; readonly revision: number } | null;
  readonly counts:
    { audience: number; email: number; whatsapp: number; sms: number; ussd: number } | undefined;
  readonly instanceCount: number;
  readonly slotCount: number;
  /** The future instances the revision rematerialises (AC-92, in force only). */
  readonly rematerialised: readonly RematerialisedInstance[];
  /** N-3's threshold; `undefined` while the defaults read has not landed. */
  readonly smsThreshold: number | undefined;
  /** A `422 acknowledgement_required` on an unacknowledged submit forces the field. */
  readonly guardRefused: boolean;
  readonly smsTyped: string;
  readonly onSmsTypedChange: (value: string) => void;
  readonly needsAcknowledgement: boolean;
  readonly acknowledgementNote: string;
  readonly onAcknowledgementChange: (value: string) => void;
  readonly pending: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}) {
  const styles = useStyles();
  const { formatInstantDate } = useDateTimeFormat();
  const smsCount = counts?.sms ?? 0;
  // N-3's guard reads the church's threshold, so it is **unsatisfied while that
  // read is pending**: 0 is never assumed (a threshold of 0 means the server
  // confirms every SMS reach, so a fallback would silently skip the guard).
  const guardReady = smsThreshold !== undefined;
  const needsSmsConfirmation = guardReady && smsGuardRequired(smsCount, smsThreshold);
  // A refused guard the client did not predict needs the typed count **before**
  // the retry, even though this client's own threshold says none is due; every
  // other path keeps the one guard rule.
  const smsConfirmed =
    guardReady &&
    smsGuardSatisfied(smsCount, smsThreshold, smsTyped) &&
    (!guardRefused || smsTyped.trim().length > 0);

  return (
    <DialogShell
      open={open}
      title={`Revise · ${eventName}`}
      confirmLabel={`Revise · ${instanceCount} instances in force`}
      confirmDisabled={!smsConfirmed || (needsAcknowledgement && !acknowledgementNote.trim())}
      pending={pending}
      pendingLabel="Revising…"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <div className={styles.cellStack}>
        <Text size={200}>
          A revision copies the ready revision&apos;s slots against this event&apos;s occurrences
          and freezes the pair. Recipients are this event&apos;s own audience at each
          instance&apos;s date - the template contributes no audience.{' '}
          {inForce
            ? 'Sent history is untouched; the revision replaces the future instances.'
            : 'Publishing opened no plan - no ready template matched then. Revise makes the first revision in force, and its announce sends at the revise instant.'}
        </Text>
        {inForce ? (
          <div className={styles.field}>
            <Label>Template · the frozen one</Label>
            <Text>
              {frozenTemplate
                ? `${frozenTemplate.name} · r${frozenTemplate.revision}`
                : 'The frozen template'}
            </Text>
            <span className={styles.hint}>
              A revision in force keeps its template; a different one needs Cancel first.
            </span>
          </div>
        ) : readyTemplates.length > 1 ? (
          <div className={styles.field}>
            <Label>Template · {readyTemplates.length} ready matches</Label>
            <Dropdown
              aria-label="Template"
              value={
                readyTemplates.find((template) => template.id === pickedTemplateId)?.name ??
                readyTemplates[0]!.name
              }
              selectedOptions={[pickedTemplateId ?? readyTemplates[0]!.id]}
              onOptionSelect={(_, data) => {
                if (data.optionValue) onPickTemplate(data.optionValue);
              }}
            >
              {readyTemplates.map((template) => (
                <Option
                  key={template.id}
                  value={template.id}
                  text={`${template.name} · r${template.readyRevision} · ready`}
                >
                  {template.name} · r{template.readyRevision} · ready
                </Option>
              ))}
            </Dropdown>
            <span className={styles.hint}>
              Two matches without a pick answer 422 template_ambiguous; a name that does not select
              this event answers 422 no_matching_template.
            </span>
          </div>
        ) : null}
        {counts ? (
          <div className={styles.factsGrid}>
            <span className={styles.factLabel}>Recipients</span>
            <span>this event&apos;s audience · {counts.audience}</span>
            <span className={styles.factLabel}>Channels</span>
            <span>
              Email {counts.email} · WhatsApp {counts.whatsapp} · SMS {counts.sms} · Inbox{' '}
              {counts.ussd}
            </span>
            <span className={styles.factLabel}>Slots</span>
            <span>{slotCount} of 20, copied from the ready revision</span>
            <span className={styles.factLabel}>Instances</span>
            <span>{instanceCount} in the horizon</span>
          </div>
        ) : null}
        {/* AC-92: a Revise while in force adds the future instances it
            rematerialises - the preview read's own slots, date and kind. */}
        {inForce && rematerialised.length > 0 ? (
          <div className={styles.field}>
            <Label>Rematerialised instances</Label>
            <ul className={styles.cellStack}>
              {rematerialised.map((entry) => (
                <li key={entry.slotId}>
                  <Text size={200}>
                    {formatInstantDate(entry.sendAt) || entry.sendAt}
                    {entry.kind ? ` ${slotKindWord(entry.kind)}` : ''}
                    {entry.more > 0
                      ? ` · +${entry.more} more date${entry.more === 1 ? '' : 's'}`
                      : ''}
                  </Text>
                </li>
              ))}
            </ul>
            <span className={styles.hint}>Sent history is untouched.</span>
          </div>
        ) : null}
        {needsSmsConfirmation || guardRefused ? (
          <div className={styles.field}>
            <Label>Type the SMS count to confirm</Label>
            <Input
              aria-label="SMS count"
              value={smsTyped}
              onChange={(_, data) => {
                onSmsTypedChange(data.value);
              }}
            />
            <span className={styles.hint}>
              {smsCount} SMS messages would go out
              {needsSmsConfirmation ? `, above the ${smsThreshold} the church set` : ''}.
            </span>
          </div>
        ) : null}
        {needsAcknowledgement ? (
          <div className={styles.field}>
            <Label>Acknowledgement</Label>
            <Textarea
              aria-label="Acknowledgement note"
              value={acknowledgementNote}
              onChange={(_, data) => {
                onAcknowledgementChange(data.value);
              }}
            />
            <span className={styles.hint}>
              The send policy would defer a starts slot. Say the instant you meant, and the revise
              carries it on the revision.
            </span>
          </div>
        ) : null}
        {/* While the defaults read has not landed the guard cannot be checked,
            so the officer is told why the verb waits rather than a guessed
            threshold (0 is never assumed). */}
        {!guardReady ? (
          <Text size={200} className={styles.hint}>
            The church&apos;s SMS threshold is needed to confirm the SMS count; the revision waits
            until it loads.
          </Text>
        ) : null}
      </div>
    </DialogShell>
  );
}

/**
 * The Cancel confirmation (55): the officer is told the members are not told,
 * what stops, and why the reason is required.
 */
function CancelDialog({
  open,
  plan,
  reason,
  reasonError,
  channels,
  onReasonChange,
  pending,
  onConfirm,
  onCancel,
}: {
  readonly open: boolean;
  readonly plan: NotificationPlan;
  readonly reason: string;
  readonly reasonError: string | null;
  /** The channels the plan serves, the suppressed ones left out (AC-92). */
  readonly channels: readonly string[];
  readonly onReasonChange: (value: string) => void;
  readonly pending: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}) {
  const styles = useStyles();
  const { formatInstant, formatInstantDate } = useDateTimeFormat();
  const future = plan.instances.filter((instance) => instance.status === 'scheduled');
  const recipients = future.reduce((total, instance) => total + instance.recipientCount, 0);
  const notices = queuedChangeNotices(plan.instances);
  const inForce = plan.revisions.find((revision) => revision.status === 'in_force');

  return (
    <DialogShell
      open={open}
      title="Cancel this plan?"
      confirmLabel="Cancel plan"
      cancelLabel="Keep plan"
      pending={pending}
      closeBlocked={pending}
      contentClassName={styles.cellStack}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <Text size={200}>
        {plan.template ? `${plan.template.name} · r${plan.template.revision}` : 'The plan'}
        {inForce?.madeInForceAt ? `, in force since ${formatInstant(inForce.madeInForceAt)}` : ''}
        {inForce ? `, plan revision r${inForce.revision}` : ''}.
      </Text>
      <div className={styles.warning}>
        <b>Members will not be told.</b> {future.length} future instance
        {future.length === 1 ? '' : 's'} stop and {recipients} recipient
        {recipients === 1 ? '' : 's'} will not be written to
        {future.length > 0
          ? ` - ${future
              .map(
                (instance) =>
                  `${formatInstantDate(instance.sendAt)} ${slotKindWord(instance.kind)}`,
              )
              .join(', ')}`
          : ''}
        . {channels.length > 0 ? `The plan serves ${channels.join(' and ')}.` : ''}{' '}
        {notices.length === 0
          ? 'No queued change notice is waiting.'
          : `${notices.length} queued change notice${
              notices.length === 1 ? '' : 's'
            } for ${notices.map((notice) => notice.date ?? 'an unnamed date').join(', ')}.`}
      </div>
      <div className={styles.field}>
        <Label>Reason *</Label>
        <Textarea
          aria-label="Cancellation reason"
          value={reason}
          onChange={(_, data) => {
            onReasonChange(data.value);
          }}
          aria-invalid={reasonError !== null}
        />
        {reasonError ? <span className={styles.error}>{reasonError}</span> : null}
        <span className={styles.hint}>
          Required: it is recorded on the revision&apos;s cancel stamp and shown in History. It is
          never sent to members.
        </span>
      </div>
    </DialogShell>
  );
}
