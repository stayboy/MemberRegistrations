import {
  Badge,
  Button,
  Checkbox,
  MessageBar,
  MessageBarActions,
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
  ToggleButton,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { ArrowClockwiseRegular, MailRegular } from '@fluentui/react-icons';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { isUnauthorized } from '../../api/errors';
import {
  getNotificationSummary,
  listNotificationDeliveries,
  replayNotificationDelivery,
  sendNotificationFailureDigest,
  type NotificationDeliveryChannel,
  type NotificationDeliveryRow,
  type NotificationDeliveryStatusFilter,
} from '../../api/notification-deliveries';
import { useSession } from '../../auth/SessionProvider';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { DateWindowControl } from '../../components/DateWindowControl';
import { DialogShell } from '../../components/DialogShell';
import { MemberNotificationDrawer } from '../../components/MemberNotificationDrawer';
import { NotificationFilterBar } from '../../components/NotificationFilterBar';
import { PageFrame } from '../../components/PageFrame';
import { RetryDeliveriesDialog } from '../../components/RetryDeliveriesDialog';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import { shiftUtcDate } from '../../format/date-window';
import {
  channelTotal,
  deliveryKindLabel,
  deliveryStatusDetail,
  deliveryStatusFilterOptions,
  deliveryStatusWord,
  deliveriesPanelMeta,
  deliveriesRangeMeta,
  failedTileSubLine,
  isRetryableFailure,
  isReplayableDelivery,
  isTerminalFailure,
  retryGroupLabel,
  summaryTotal,
  DELIVERY_CHANNELS,
} from '../../format/notification-deliveries';
import { channelLabel } from '../../format/notifications';
import { utcToday } from '../../format/member-form';
import { writeFailure } from '../../format/write-errors';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

const useStyles = makeStyles({
  counts: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  tile: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minHeight: '91px',
    padding: tokens.spacingHorizontalM,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderTop: `2px solid ${tokens.colorBrandForeground1}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  tileSent: {
    borderTopColor: tokens.colorBrandForeground1,
    backgroundColor: tokens.colorBrandBackground2,
  },
  tileSkipped: {
    borderTopColor: tokens.colorNeutralForeground3,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  tileFailed: {
    borderTopColor: tokens.colorPaletteRedForeground1,
    backgroundColor: tokens.colorPaletteRedBackground1,
  },
  tileQueued: {
    borderTopColor: tokens.colorPaletteMarigoldBorderActive,
    backgroundColor: tokens.colorPaletteMarigoldBackground1,
  },
  tileLabel: {
    fontSize: tokens.fontSizeBase100,
    color: tokens.colorNeutralForeground2,
  },
  tileValue: {
    fontSize: tokens.fontSizeBase500,
    lineHeight: tokens.lineHeightBase500,
    color: tokens.colorNeutralForeground1,
    fontVariantNumeric: 'tabular-nums',
  },
  tileFailedValue: {
    color: tokens.colorPaletteRedForeground1,
  },
  tileSub: {
    fontSize: tokens.fontSizeBase100,
    lineHeight: tokens.lineHeightBase100,
    color: tokens.colorNeutralForeground3,
  },
  rail: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: tokens.spacingHorizontalM,
  },
  railCard: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingHorizontalM,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  railHead: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  railTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  railCounts: {
    display: 'grid',
    gridTemplateColumns: '1fr 1fr',
    gap: '2px 12px',
    fontSize: tokens.fontSizeBase200,
  },
  railLabel: {
    color: tokens.colorNeutralForeground3,
    marginInlineEnd: '4px',
  },
  table: {
    minWidth: '1120px',
    tableLayout: 'fixed',
  },
  memberButton: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'flex-start',
    height: 'auto',
    padding: 0,
    lineHeight: 'inherit',
    textAlign: 'left',
  },
  memberName: {
    fontWeight: tokens.fontWeightSemibold,
  },
  memberNo: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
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
  wrap: {
    whiteSpace: 'normal',
  },
  mono: {
    fontFamily: tokens.fontFamilyMonospace,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  pager: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    paddingTop: tokens.spacingVerticalS,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  pagerVerbs: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  actionButton: {
    whiteSpace: 'nowrap',
  },
  footnote: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  presetGroup: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
  },
  replayChecks: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  warning: {
    padding: tokens.spacingVerticalS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorPaletteMarigoldBorderActive}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorPaletteMarigoldBackground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'center',
    justifyContent: 'center',
    gap: tokens.spacingVerticalS,
    minHeight: '220px',
    padding: tokens.spacingHorizontalXXL,
    textAlign: 'center',
  },
  emptyTitle: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
  },
});

type Notice = {
  readonly intent: 'success' | 'warning' | 'error';
  readonly title: string;
  readonly message: string;
};

type RangePreset = 'today' | '7' | '30';

const PAGE_SIZE = 50;

function presetRange(preset: RangePreset, today: string): { from: string; to: string } {
  const days = preset === 'today' ? 0 : preset === '7' ? 6 : 29;
  return { from: shiftUtcDate(today, -days) ?? today, to: today };
}

function sameRange(
  preset: RangePreset,
  range: { readonly from: string; readonly to: string },
  today: string,
): boolean {
  const expected = presetRange(preset, today);
  return range.from === expected.from && range.to === expected.to;
}

function skippedVerb(): string {
  return 'Open preferences';
}

/**
 * Notifications → Deliveries (N-12, FR-49; AC-49, AC-53, AC-57). The
 * operations home: the four counts and their per-channel rail over the chosen
 * range, a P-2 bar that filters the grid server-side, nine drawn columns, a
 * cursor-stack pager at fifty, retryable-only selection in the Failed filters,
 * one visible row verb, and the head's range presets plus the confirmed digest.
 *
 * The range defaults to seven UTC days (AGENTS §4) and scopes both the summary
 * and the list, so the grid's meta total is the summary's population. The
 * member cell opens `MemberNotificationDrawer` state-only, leaving the grid's
 * filters, page and scroll intact (FR-51).
 */
export function DeliveriesPage() {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const { baseUrl, session, signOut } = useSession();
  const { formatInstant, formatRange } = useDateTimeFormat();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const token = session?.token ?? '';
  const today = utcToday();

  // A link in from the plan page's Deliveries tab carries the event name as
  // `?q=`; the landing's search is the only event filter it has, so the tab
  // lands pre-filtered. A read-only seed: later typing owns the field.
  const linkedQuery = searchParams.get('q') ?? '';

  const [range, setRange] = useState(() => presetRange('7', today));
  const [channel, setChannel] = useState<'all' | NotificationDeliveryChannel>('all');
  const [searchText, setSearchText] = useState(linkedQuery);
  const [searchQuery, setSearchQuery] = useState(linkedQuery);
  const [status, setStatus] = useState<'any' | NotificationDeliveryStatusFilter>('any');
  const [cursors, setCursors] = useState<(string | undefined)[]>([undefined]);
  const [pageIndex, setPageIndex] = useState(0);
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set());
  const [notice, setNotice] = useState<Notice | null>(null);

  const [digestOpen, setDigestOpen] = useState(false);
  const [digestPending, setDigestPending] = useState(false);
  const [retryOpen, setRetryOpen] = useState(false);
  const [replayRow, setReplayRow] = useState<NotificationDeliveryRow | null>(null);
  const [replayPending, setReplayPending] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [drawer, setDrawer] = useState<{
    readonly memberNo: string;
    readonly displayName: string;
  } | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchText.trim();
      if (next === searchQuery) return;
      setSearchQuery(next);
      setCursors([undefined]);
      setPageIndex(0);
      setSelected(new Set());
    }, 250);
    return () => window.clearTimeout(timer);
  }, [searchText, searchQuery]);

  const summaryQuery = useQuery({
    queryKey: ['notification-summary', baseUrl, range.from, range.to],
    queryFn: ({ signal }) => getNotificationSummary(baseUrl, token, range, signal),
    enabled: Boolean(token),
  });

  const listQuery = useQuery({
    queryKey: [
      'notification-deliveries',
      baseUrl,
      range.from,
      range.to,
      channel,
      status,
      searchQuery,
      cursors[pageIndex],
    ],
    queryFn: ({ signal }) =>
      listNotificationDeliveries(
        baseUrl,
        token,
        {
          from: range.from,
          to: range.to,
          channel: channel === 'all' ? undefined : channel,
          status: status === 'any' ? undefined : status,
          q: searchQuery || undefined,
          cursor: cursors[pageIndex],
        },
        signal,
      ),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (isUnauthorized(summaryQuery.error) || isUnauthorized(listQuery.error)) void signOut();
  }, [summaryQuery.error, listQuery.error, signOut]);

  const summary = summaryQuery.data;
  const rows = useMemo(() => listQuery.data?.items ?? [], [listQuery.data]);
  const retryableRows = useMemo(() => rows.filter(isRetryableFailure), [rows]);
  const terminalRows = useMemo(() => rows.filter(isTerminalFailure), [rows]);
  const retryableSelected = useMemo(
    () => retryableRows.filter((row) => selected.has(row.id)),
    [retryableRows, selected],
  );
  const selectionAvailable = status === 'failed' || status === 'retryable';
  const allRetryableSelected =
    retryableRows.length > 0 && retryableSelected.length === retryableRows.length;
  const someRetryableSelected =
    retryableSelected.length > 0 && retryableSelected.length < retryableRows.length;

  const total = summary ? summaryTotal(summary.overall) : 0;
  const terminalTotal = summary ? summary.overall.failed - summary.retryableFailed : 0;
  const retryVerbCount =
    retryableSelected.length > 0 ? retryableSelected.length : retryableRows.length;

  const channels = summary?.channels ?? [];
  const orderedChannels = DELIVERY_CHANNELS.map((id) =>
    channels.find((candidate) => candidate.channel === id),
  ).filter((counts): counts is NonNullable<typeof counts> => counts !== undefined);
  const channelChipCount = (id: NotificationDeliveryChannel): number => {
    const counts = channels.find((candidate) => candidate.channel === id);
    return counts ? channelTotal(counts) : 0;
  };

  function toggleRow(id: string): void {
    setSelected((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  /** A filter or range change returns to the first page and clears the stack. */
  function resetPages(): void {
    setCursors([undefined]);
    setPageIndex(0);
    setSelected(new Set());
  }

  function toggleAllRetryable(): void {
    setSelected((current) => {
      if (allRetryableSelected) return new Set<string>();
      const next = new Set(current);
      for (const row of retryableRows) next.add(row.id);
      return next;
    });
  }

  function nextPage(): void {
    const cursor = listQuery.data?.nextCursor;
    if (!cursor) return;
    setCursors((current) => {
      const next = current.slice(0, pageIndex + 1);
      next[pageIndex + 1] = cursor;
      return next;
    });
    setPageIndex((current) => current + 1);
    setSelected(new Set());
  }

  function previousPage(): void {
    setPageIndex((current) => Math.max(0, current - 1));
    setSelected(new Set());
  }

  async function sendDigest(): Promise<void> {
    setDigestPending(true);
    setActionError(null);
    try {
      const result = await sendNotificationFailureDigest(baseUrl, token);
      setDigestOpen(false);
      setNotice({
        intent: 'success',
        title: 'Failure report sent',
        message: `${result.recipient} received ${result.failureCount} ${
          result.failureCount === 1 ? 'failure' : 'failures'
        } at ${formatInstant(result.sentAt)}.`,
      });
    } catch (error) {
      setActionError(writeFailure(error, 'The failure report could not be sent').message);
    } finally {
      setDigestPending(false);
    }
  }

  async function replay(): Promise<void> {
    if (!replayRow) return;
    setReplayPending(true);
    setActionError(null);
    try {
      await replayNotificationDelivery(baseUrl, token, replayRow.id);
      setReplayRow(null);
      setNotice({
        intent: 'success',
        title: 'Replay queued',
        message: `A new delivery row will send ${deliveryKindLabel(replayRow.kind)} to ${
          replayRow.displayName
        } on ${replayRow.eventName} through ${channelLabel(replayRow.channel)}. The original stays in the history.`,
      });
      await listQuery.refetch();
    } catch (error) {
      setActionError(writeFailure(error, 'The replay was refused').message);
    } finally {
      setReplayPending(false);
    }
  }

  const preset = (['today', '7', '30'] as const).find((candidate) =>
    sameRange(candidate, range, today),
  );

  return (
    <PageFrame
      sectionId="notifications"
      title="Deliveries"
      submenu="Deliveries"
      description="Every delivery across the email, SMS and WhatsApp channels, with the failures a retry can fix and the ones only a corrected contact or provider can."
      controls={
        <div className={styles.presetGroup} role="group" aria-label="Range presets">
          {(
            [
              ['today', 'Today'],
              ['7', '7 days'],
              ['30', '30 days'],
            ] as const
          ).map(([id, label]) => (
            <ToggleButton
              key={id}
              size="small"
              checked={preset === id}
              appearance={preset === id ? 'primary' : 'outline'}
              onClick={() => {
                setRange(presetRange(id, today));
                resetPages();
              }}
            >
              {label}
            </ToggleButton>
          ))}
        </div>
      }
      actions={[
        {
          id: 'refresh',
          kind: 'utility',
          label: 'Refresh',
          icon: <ArrowClockwiseRegular />,
          onSelect: () => {
            void summaryQuery.refetch();
            void listQuery.refetch();
          },
          disabled: summaryQuery.isFetching || listQuery.isFetching,
        },
        {
          id: 'send-failure-report',
          kind: 'verb',
          label: 'Send failure report',
          icon: <MailRegular />,
          onSelect: () => {
            setActionError(null);
            setDigestOpen(true);
          },
        },
      ]}
    >
      <div className={listStyles.page}>
        <div>
          <Text size={200} className={listStyles.muted}>
            {deliveriesRangeMeta(range.from, range.to, total, formatRange)}
          </Text>
        </div>

        {notice ? (
          <MessageBar intent={notice.intent}>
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

        {summaryQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Deliveries could not be loaded</MessageBarTitle>
              {summaryQuery.error instanceof Error
                ? summaryQuery.error.message
                : 'Check the API connection and try again.'}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => {
                    void summaryQuery.refetch();
                  }}
                >
                  Retry
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        <div className={styles.counts} aria-label="Delivery counts">
          <div className={`${styles.tile} ${styles.tileSent}`}>
            <Text className={styles.tileLabel}>Sent</Text>
            <Text className={styles.tileValue}>
              {summary?.overall.sent.toLocaleString() ?? '—'}
            </Text>
            <Text className={styles.tileSub}>accepted by a provider</Text>
          </div>
          <div className={`${styles.tile} ${styles.tileSkipped}`}>
            <Text className={styles.tileLabel}>Skipped</Text>
            <Text className={styles.tileValue}>
              {summary?.overall.skipped.toLocaleString() ?? '—'}
            </Text>
            <Text className={styles.tileSub}>the member’s choice</Text>
          </div>
          <div className={`${styles.tile} ${styles.tileFailed}`}>
            <Text className={styles.tileLabel}>Failed</Text>
            <Text className={`${styles.tileValue} ${styles.tileFailedValue}`}>
              {summary?.overall.failed.toLocaleString() ?? '—'}
            </Text>
            <Text className={styles.tileSub}>
              {summary ? failedTileSubLine(summary.retryableFailed, terminalTotal) : '—'}
            </Text>
          </div>
          <div className={`${styles.tile} ${styles.tileQueued}`}>
            <Text className={styles.tileLabel}>Queued</Text>
            <Text className={styles.tileValue}>
              {summary?.overall.queued.toLocaleString() ?? '—'}
            </Text>
            <Text className={styles.tileSub}>pending or sending</Text>
          </div>
        </div>

        <div className={styles.rail} aria-label="Delivery counts by channel">
          {orderedChannels.map((counts) => (
            <section key={counts.channel} className={styles.railCard}>
              <div className={styles.railHead}>
                <Text className={styles.railTitle}>{channelLabel(counts.channel)}</Text>
                <Text size={200} className={listStyles.muted}>
                  {channelTotal(counts).toLocaleString()}
                </Text>
              </div>
              <div className={styles.railCounts}>
                <span>
                  <span className={styles.railLabel}>Sent</span>
                  {counts.sent}
                </span>
                <span>
                  <span className={styles.railLabel}>Skipped</span>
                  {counts.skipped}
                </span>
                <span>
                  <span className={styles.railLabel}>Failed</span>
                  {counts.failed}
                </span>
                <span>
                  <span className={styles.railLabel}>Queued</span>
                  {counts.queued}
                </span>
              </div>
            </section>
          ))}
        </div>

        <NotificationFilterBar
          searchValue={searchText}
          onSearchChange={setSearchText}
          searchPlaceholder="Search event or member no."
          searchAriaLabel="Search deliveries by event name or member number"
          filters={[
            { id: 'all', label: 'All', count: total },
            ...(['email', 'sms', 'whatsapp'] as const).map((id) => ({
              id,
              label: channelLabel(id),
              count: channelChipCount(id),
            })),
          ]}
          activeFilter={channel}
          onFilterChange={(id) => {
            setChannel(id as 'all' | NotificationDeliveryChannel);
            resetPages();
          }}
          filterGroupLabel="Filter by channel"
          selectedCountClassName={listStyles.chipCountSelected}
          statusFilter={{
            value: status,
            options: [
              { id: 'any', label: 'Any status' },
              ...deliveryStatusFilterOptions(summary?.retryableFailed ?? 0),
            ],
            onChange: (id) => {
              setStatus(id as 'any' | NotificationDeliveryStatusFilter);
              resetPages();
            },
            ariaLabel: 'Filter by status',
            valueLabel: 'Any status',
          }}
          dateRange={
            <DateWindowControl
              value={range}
              onChange={(next) => {
                setRange(next);
                resetPages();
              }}
              variant="bar"
              label="Delivery date range"
              fromAriaLabel="From date"
              toAriaLabel="To date"
            />
          }
        />

        <section className={listStyles.panel} aria-label="Deliveries">
          <div className={listStyles.panelHead}>
            <Text className={listStyles.panelTitle}>Deliveries</Text>
            <div className={styles.pagerVerbs}>
              <Text size={200} className={listStyles.muted}>
                {deliveriesPanelMeta(
                  rows.length,
                  total,
                  summary?.retryableFailed ?? 0,
                  terminalTotal,
                )}
              </Text>
              <Button
                size="small"
                disabled={retryVerbCount === 0}
                onClick={() => {
                  setActionError(null);
                  setRetryOpen(true);
                }}
              >
                {retryGroupLabel(retryVerbCount)}
              </Button>
            </div>
          </div>

          {listQuery.isPending ? (
            <div className={styles.state}>
              <Spinner label="Loading deliveries…" />
            </div>
          ) : listQuery.isError ? (
            <MessageBar intent="error">
              <MessageBarBody>
                <MessageBarTitle>Deliveries could not be loaded</MessageBarTitle>
                {listQuery.error instanceof Error
                  ? listQuery.error.message
                  : 'Check the API connection and try again.'}
              </MessageBarBody>
              <MessageBarActions
                containerAction={
                  <Button
                    size="small"
                    appearance="transparent"
                    onClick={() => {
                      void listQuery.refetch();
                    }}
                  >
                    Retry
                  </Button>
                }
              />
            </MessageBar>
          ) : rows.length === 0 ? (
            <div className={styles.empty}>
              <Text className={styles.emptyTitle}>
                {searchText.trim() || status !== 'any' || channel !== 'all'
                  ? 'No delivery matches these filters'
                  : 'No deliveries in this range'}
              </Text>
              <Text size={200} className={listStyles.muted}>
                {searchText.trim() || status !== 'any' || channel !== 'all'
                  ? 'Clear a filter or widen the range to see more.'
                  : 'A delivery appears here the moment a plan sends, skips or fails one.'}
              </Text>
            </div>
          ) : (
            <>
              <div className={listStyles.tableWrap}>
                <Table className={styles.table} size="small" aria-label="Deliveries">
                  <colgroup>
                    {selectionAvailable ? <col style={{ width: '3%' }} /> : null}
                    <col style={{ width: '11%' }} />
                    <col style={{ width: selectionAvailable ? '13%' : '12%' }} />
                    <col style={{ width: '7%' }} />
                    <col style={{ width: '7%' }} />
                    <col style={{ width: '10%' }} />
                    <col style={{ width: selectionAvailable ? '5%' : '6%' }} />
                    <col style={{ width: '13%' }} />
                    <col style={{ width: '11%' }} />
                    <col style={{ width: '11%' }} />
                    <col style={{ width: selectionAvailable ? '9%' : '12%' }} />
                  </colgroup>
                  <TableHeader>
                    <TableRow>
                      {selectionAvailable ? (
                        <TableHeaderCell>
                          <Checkbox
                            checked={
                              allRetryableSelected ? true : someRetryableSelected ? 'mixed' : false
                            }
                            disabled={retryableRows.length === 0}
                            aria-label={
                              allRetryableSelected
                                ? `Clear the ${retryableRows.length} retryable rows`
                                : `Select all ${retryableRows.length} retryable rows on this page`
                            }
                            onChange={toggleAllRetryable}
                          />
                        </TableHeaderCell>
                      ) : null}
                      <TableHeaderCell>Member</TableHeaderCell>
                      <TableHeaderCell>Event</TableHeaderCell>
                      <TableHeaderCell>Kind</TableHeaderCell>
                      <TableHeaderCell>Channel</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Attempts</TableHeaderCell>
                      <TableHeaderCell>Destination</TableHeaderCell>
                      <TableHeaderCell>Created</TableHeaderCell>
                      <TableHeaderCell>Sent</TableHeaderCell>
                      <TableHeaderCell>
                        <span className={listStyles.muted}>Action</span>
                      </TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {rows.map((row) => {
                      const retryable = isRetryableFailure(row);
                      const detail = deliveryStatusDetail(row);
                      return (
                        <TableRow key={row.id}>
                          {selectionAvailable ? (
                            <TableCell>
                              {retryable ? (
                                <Checkbox
                                  checked={selected.has(row.id)}
                                  aria-label={`Select the retryable delivery for ${row.displayName}`}
                                  onChange={() => toggleRow(row.id)}
                                />
                              ) : null}
                            </TableCell>
                          ) : null}
                          <TableCell>
                            <Button
                              className={styles.memberButton}
                              appearance="transparent"
                              onClick={() =>
                                setDrawer({
                                  memberNo: row.memberNo,
                                  displayName: row.displayName,
                                })
                              }
                            >
                              <span className={styles.memberName}>{row.displayName}</span>
                              <span className={styles.memberNo}>{row.memberNo}</span>
                            </Button>
                          </TableCell>
                          <TableCell>
                            {/* The Event cell opens the event's plan page: the
                                plan is what the event sends (FR-49, AC-106). */}
                            <Link to={`/events/${encodeURIComponent(row.eventId)}/notifications`}>
                              {row.eventName}
                            </Link>
                          </TableCell>
                          <TableCell>{deliveryKindLabel(row.kind)}</TableCell>
                          <TableCell>{channelLabel(row.channel)}</TableCell>
                          <TableCell>
                            <div className={styles.cellStack}>
                              <Badge
                                appearance="tint"
                                size="small"
                                color={
                                  row.status === 'sent'
                                    ? 'success'
                                    : row.status === 'failed'
                                      ? 'danger'
                                      : row.status === 'skipped'
                                        ? 'subtle'
                                        : 'warning'
                                }
                              >
                                {deliveryStatusWord(row.status)}
                              </Badge>
                              {detail ? <span className={styles.detail}>{detail}</span> : null}
                            </div>
                          </TableCell>
                          <TableCell>{row.attempts}</TableCell>
                          <TableCell className={styles.mono}>
                            {row.destinationMasked ?? '—'}
                          </TableCell>
                          <TableCell className={styles.wrap}>
                            {formatInstant(row.createdAt)}
                          </TableCell>
                          <TableCell className={styles.wrap}>
                            {row.sentAt ? formatInstant(row.sentAt) : '—'}
                          </TableCell>
                          <TableCell>
                            {isReplayableDelivery(row) ? (
                              <Button
                                size="small"
                                className={styles.actionButton}
                                onClick={() => {
                                  setActionError(null);
                                  setReplayRow(row);
                                }}
                              >
                                Replay
                              </Button>
                            ) : retryable ? (
                              <Button
                                size="small"
                                className={styles.actionButton}
                                onClick={() => {
                                  setActionError(null);
                                  setSelected(new Set([row.id]));
                                  setRetryOpen(true);
                                }}
                              >
                                Retry
                              </Button>
                            ) : row.status === 'skipped' ? (
                              <Button
                                size="small"
                                className={styles.actionButton}
                                onClick={() => {
                                  navigate(
                                    `/notifications/mutes-blocks/${encodeURIComponent(row.memberNo)}`,
                                  );
                                }}
                              >
                                {skippedVerb()}
                              </Button>
                            ) : null}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              </div>

              <div className={styles.pager}>
                <Text size={200} className={listStyles.muted}>
                  {`Page ${pageIndex + 1} · ${PAGE_SIZE} per page`}
                </Text>
                <div className={styles.pagerVerbs}>
                  <Button size="small" disabled={pageIndex === 0} onClick={previousPage}>
                    Previous
                  </Button>
                  <Button size="small" disabled={!listQuery.data?.nextCursor} onClick={nextPage}>
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}

          <p className={styles.footnote}>
            <b>Retry</b> re-checks the member’s live blocks and mutes, so it can end skipped rather
            than sent. A terminal failure - provider rejected or channel unconfigured - carries no
            retry. <b>Replay</b> is one delivery at a time; a skipped row offers the lift instead.
            <b> Sent</b> is an em dash until the provider accepts the message. The status select
            offers a derived <b>Retryable failures</b> option - failed rows whose last error is
            transport unavailable - and the terminal failures stay counted beside it.
          </p>
        </section>
      </div>

      <RetryDeliveriesDialog
        open={retryOpen}
        scope={{ retryable: retryableRows, terminal: terminalRows }}
        selectedIds={[...selected]}
        contextLabel={
          status === 'failed'
            ? 'the Failed filter'
            : status === 'retryable'
              ? 'the Retryable failures filter'
              : 'this view'
        }
        onClose={() => setRetryOpen(false)}
        onCompleted={(result) => {
          setRetryOpen(false);
          setSelected(new Set());
          setNotice({
            intent: result.refused > 0 ? 'warning' : 'success',
            title: 'Retry complete',
            message: `${result.retried} ${
              result.retried === 1 ? 'delivery was' : 'deliveries were'
            } retried${result.refused > 0 ? ` · ${result.refused} refused` : ''}. Each retried row records the actor in its own audit.`,
          });
          void listQuery.refetch();
          void summaryQuery.refetch();
        }}
      />

      <DialogShell
        open={replayRow !== null}
        title="Replay this notification?"
        confirmLabel="Replay"
        pending={replayPending}
        pendingLabel="Replaying…"
        closeBlocked={replayPending}
        onConfirm={() => {
          void replay();
        }}
        onCancel={() => {
          setActionError(null);
          setReplayRow(null);
        }}
      >
        {replayRow ? (
          <div className={styles.replayChecks}>
            <Text>
              <b>{replayRow.displayName}</b> · {replayRow.memberNo} · <b>{replayRow.eventName}</b> ·{' '}
              {deliveryKindLabel(replayRow.kind)} · {channelLabel(replayRow.channel)} · originally
              sent {replayRow.sentAt ? formatInstant(replayRow.sentAt) : '—'} to{' '}
              {replayRow.destinationMasked ?? '—'}.
            </Text>
            <Text size={200}>
              The server re-checks the instance, the event, the message, a live contact, the
              member’s mutes and blocks, a live suppression, the cadence and the occurrence before
              it writes the new row. A check that no longer holds refuses the replay and names it.
            </Text>
            <div className={styles.warning}>
              Replay sends a second copy to the same destination and adds a new delivery row; the
              original stays in the history. It is never offered for a list, and a replay that fails
              is retried rather than replayed again.
            </div>
            {actionError ? (
              <MessageBar intent="error">
                <MessageBarBody>{actionError}</MessageBarBody>
              </MessageBar>
            ) : null}
          </div>
        ) : null}
      </DialogShell>

      <ConfirmDialog
        open={digestOpen}
        title="Send the failure report?"
        message="The digest is composed now from the failed deliveries and emailed to its configured recipient. It is audited with your actor and the instant; each send is its own record."
        confirmLabel="Send failure report"
        busy={digestPending}
        onConfirm={() => {
          void sendDigest();
        }}
        onCancel={() => setDigestOpen(false)}
      />

      <MemberNotificationDrawer
        key={`${drawer?.memberNo ?? ''}-${drawer !== null ? 'open' : 'closed'}`}
        open={drawer !== null}
        memberNo={drawer?.memberNo ?? ''}
        displayName={drawer?.displayName ?? ''}
        initialTab="inbox"
        onClose={() => setDrawer(null)}
      />
    </PageFrame>
  );
}
