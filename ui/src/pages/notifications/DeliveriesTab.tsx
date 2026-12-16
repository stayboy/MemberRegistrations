import {
  Badge,
  Button,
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
import { ChevronDownRegular, ChevronRightRegular } from '@fluentui/react-icons';
import { useQuery } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import type {
  NotificationDeliveryRow,
  NotificationDeliveryStatus,
} from '../../api/notification-deliveries';
import { listPlanDeliveries } from '../../api/notification-plan-tabs';
import type { NotificationPlanInstance } from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import { RetryDeliveriesDialog } from '../../components/RetryDeliveriesDialog';
import {
  deliveryStatusDetail,
  deliveryStatusWord,
  type RetryScope,
} from '../../format/notification-deliveries';
import {
  assemblePlanDeliveries,
  bulkRetryLabel,
  deliveryGroupFacts,
  perInstanceRetryLabel,
  type PlanDeliveryGroup,
} from '../../format/notification-plan-tabs';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

/** The tab's sequential paging bound: 200 pages of the read's 50 rows. */
const PAGE_GUARD = 200;
const PAGE_SIZE = 50;

const useStyles = makeStyles({
  table: {
    // Fits the plan page's ~830 px main column at 1440; the wrap scrolls only
    // below the floor, so no column is cut at the frame the drawings use.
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
  failed: {
    color: tokens.colorPaletteRedForeground1,
  },
  parentCell: {
    padding: 0,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  parentButton: {
    width: '100%',
    height: 'auto',
    justifyContent: 'flex-start',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    textAlign: 'left',
  },
  parentFacts: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    fontSize: tokens.fontSizeBase200,
  },
  footCell: {
    textAlign: 'right',
    paddingBlock: tokens.spacingVerticalS,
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
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
  },
  footnote: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/**
 * The Deliveries tab (AC-92, state 66): a read-only trace of the plan's
 * deliveries, one branch per instance, each branch's failed rows retryable from
 * the branch's own foot row and one bulk retry over the loaded retryable set.
 * A delivery's own retry and replay live on the Deliveries landing and in the
 * member drawer, never here.
 *
 * The read is cursor-paged; the tab pages to exhaustion before assembling, so a
 * page boundary can never leave a branch half-loaded (a keyset page always ends
 * inside some instance). Branches are kept in first-appearance order, newest
 * first, and the parent row joins the plan read's instance by `instanceId` for
 * the occurrence date and resolved instant the delivery row does not carry.
 */
export function DeliveriesTab({
  eventId,
  eventName,
  instances,
  onRetried,
}: {
  readonly eventId: string;
  readonly eventName: string;
  readonly instances: readonly NotificationPlanInstance[];
  /** Refetch the plan after a retry: the instance failure counts can move. */
  readonly onRetried: () => void | Promise<void>;
}) {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const { baseUrl, session } = useSession();
  const { formatDate, formatInstantTime, formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const [retryTarget, setRetryTarget] = useState<{
    readonly scope: RetryScope;
    readonly contextLabel: string;
  } | null>(null);

  const rowsQuery = useQuery({
    queryKey: ['plan-deliveries', baseUrl, eventId],
    queryFn: async ({ signal }) => {
      const rows: NotificationDeliveryRow[] = [];
      let cursor: string | undefined;
      // A page always ends inside an instance (the read is keyset-ordered, not
      // grouped), so completeness comes from the cursor, not from row order. The
      // guard bounds a runaway log; a cursor still open at the bound is reported
      // in-panel rather than dropped silently.
      for (let page = 0; page < PAGE_GUARD; page += 1) {
        const response = await listPlanDeliveries(
          baseUrl,
          token,
          eventId,
          cursor === undefined ? {} : { cursor },
          signal,
        );
        rows.push(...response.items);
        cursor = response.nextCursor;
        if (cursor === undefined) break;
      }
      return { rows, truncated: cursor !== undefined };
    },
    enabled: Boolean(token) && eventId.length > 0,
  });

  const assembly = useMemo(
    () => assemblePlanDeliveries(rowsQuery.data?.rows ?? [], instances),
    [rowsQuery.data, instances],
  );
  const truncated = rowsQuery.data?.truncated ?? false;

  const openBulk = (): void => {
    setRetryTarget({
      scope: { retryable: assembly.retryable, terminal: assembly.terminal },
      contextLabel: 'this plan',
    });
  };

  const openInstance = (group: PlanDeliveryGroup): void => {
    setRetryTarget({
      scope: { retryable: group.retryable, terminal: group.terminal },
      contextLabel: `${group.kind} on ${group.occurrenceDate ?? 'a revise'}`,
    });
  };

  return (
    <section className={listStyles.panel} aria-label="Deliveries">
      <div className={listStyles.panelHead}>
        <Text className={listStyles.panelTitle}>Deliveries</Text>
        <Text size={200} className={listStyles.muted}>
          {truncated ? `newest ${assembly.rows} rows loaded` : `${assembly.rows} rows`} ·{' '}
          {assembly.groups.length} instance{assembly.groups.length === 1 ? '' : 's'} ·{' '}
          {assembly.retryable.length} retryable
        </Text>
        <Button size="small" disabled={assembly.retryable.length === 0} onClick={openBulk}>
          {bulkRetryLabel(assembly.retryable.length)}
        </Button>
      </div>

      {truncated ? (
        <MessageBar intent="warning">
          <MessageBarBody>
            The tab loads the newest {PAGE_GUARD * PAGE_SIZE} rows ({PAGE_GUARD} pages of{' '}
            {PAGE_SIZE}); older rows are on the{' '}
            <Link to={`/notifications/deliveries?q=${encodeURIComponent(eventName)}`}>
              Deliveries landing
            </Link>
            . The counts above describe the loaded set.
          </MessageBarBody>
        </MessageBar>
      ) : null}

      {rowsQuery.isPending ? (
        <div className={styles.state}>
          <Spinner label="Loading the deliveries…" />
        </div>
      ) : rowsQuery.isError ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>The deliveries could not be loaded</MessageBarTitle>
            {rowsQuery.error instanceof Error
              ? rowsQuery.error.message
              : 'Check the API connection and try again.'}
          </MessageBarBody>
        </MessageBar>
      ) : assembly.groups.length === 0 ? (
        <div className={styles.empty}>
          <Text className={listStyles.emptyTitle}>No delivery yet</Text>
          <Text size={200} className={listStyles.muted}>
            The plan&apos;s instances write their deliveries when they fan out.
          </Text>
        </div>
      ) : (
        <div className={listStyles.tableWrap}>
          <Table className={styles.table} size="small" aria-label="Plan deliveries">
            <colgroup>
              <col style={{ width: '20%' }} />
              <col style={{ width: '9%' }} />
              <col style={{ width: '23%' }} />
              <col style={{ width: '8%' }} />
              <col style={{ width: '17%' }} />
              <col style={{ width: '12%' }} />
              <col style={{ width: '11%' }} />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Member</TableHeaderCell>
                <TableHeaderCell>Channel</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Attempts</TableHeaderCell>
                <TableHeaderCell>Destination</TableHeaderCell>
                <TableHeaderCell>Created</TableHeaderCell>
                <TableHeaderCell>Sent</TableHeaderCell>
              </TableRow>
            </TableHeader>
            {assembly.groups.map((group) => (
              <DeliveryGroupRows
                key={group.instanceId}
                group={group}
                expanded={overrides[group.instanceId] ?? !group.collapsed}
                onToggle={() => {
                  setOverrides((current) => ({
                    ...current,
                    [group.instanceId]: !(current[group.instanceId] ?? !group.collapsed),
                  }));
                }}
                formatDate={formatDate}
                formatInstant={formatInstantTime}
                formatInstantDate={formatInstantDate}
                onRetry={() => {
                  openInstance(group);
                }}
              />
            ))}
          </Table>
        </div>
      )}

      <p className={styles.footnote}>
        A delivery&apos;s own retry and replay live on the{' '}
        <Link to={`/notifications/deliveries?q=${encodeURIComponent(eventName)}`}>
          Deliveries landing
        </Link>
        , filtered to this event, and in the member drawer - never here. Destinations are masked. A
        retry re-checks the members&apos; live blocks, mutes and controls, so a row it cannot fix is
        reported refused, not retried.
      </p>

      <RetryDeliveriesDialog
        open={retryTarget !== null}
        scope={retryTarget?.scope ?? { retryable: [], terminal: [] }}
        contextLabel={retryTarget?.contextLabel ?? 'this plan'}
        onClose={() => {
          setRetryTarget(null);
        }}
        onCompleted={() => {
          setRetryTarget(null);
          void rowsQuery.refetch();
          void onRetried();
        }}
      />
    </section>
  );
}

/** One instance's branch: its parent row, its rows and its foot retry. */
function DeliveryGroupRows({
  group,
  expanded,
  onToggle,
  onRetry,
  formatDate,
  formatInstant,
  formatInstantDate,
}: {
  readonly group: PlanDeliveryGroup;
  readonly expanded: boolean;
  readonly onToggle: () => void;
  readonly onRetry: () => void;
  readonly formatDate: (value: string | null | undefined) => string;
  readonly formatInstant: (value: string | null | undefined) => string;
  readonly formatInstantDate: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();
  const bodyId = `delivery-instance-${group.instanceId}`;
  const failed = group.rows.filter((row) => row.status === 'failed').length;

  return (
    <TableBody id={bodyId}>
      <TableRow>
        <TableCell colSpan={7} className={styles.parentCell}>
          <Button
            appearance="transparent"
            className={styles.parentButton}
            icon={expanded ? <ChevronDownRegular /> : <ChevronRightRegular />}
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={onToggle}
          >
            <span className={styles.parentFacts}>
              <span>{deliveryGroupFacts(group, formatDate, formatInstant)}</span>
              {failed > 0 ? <span className={styles.failed}>· {failed} failed</span> : null}
            </span>
          </Button>
        </TableCell>
      </TableRow>
      {expanded
        ? group.rows.map((row) => (
            <TableRow key={row.id}>
              <TableCell>
                <div className={styles.cellStack}>
                  <span>{row.displayName}</span>
                  <span className={styles.detail}>{row.memberNo}</span>
                </div>
              </TableCell>
              <TableCell>{channelWord(row.channel)}</TableCell>
              <TableCell>
                <div className={styles.cellStack}>
                  <Badge appearance="tint" size="small" color={statusColour(row.status)}>
                    {deliveryStatusWord(row.status)}
                  </Badge>
                  {deliveryStatusDetail(row) ? (
                    <span className={styles.detail}>{deliveryStatusDetail(row)}</span>
                  ) : null}
                </div>
              </TableCell>
              <TableCell>{row.attempts}</TableCell>
              <TableCell>{row.destinationMasked ?? '—'}</TableCell>
              <TableCell>{formatInstantDate(row.createdAt) || '—'}</TableCell>
              <TableCell>{formatInstantDate(row.sentAt) || '—'}</TableCell>
            </TableRow>
          ))
        : null}
      {expanded && failed > 0 ? (
        <TableRow>
          <TableCell colSpan={7} className={styles.footCell}>
            <Button size="small" onClick={onRetry}>
              {perInstanceRetryLabel(failed)}
            </Button>
          </TableCell>
        </TableRow>
      ) : null}
    </TableBody>
  );
}

function channelWord(channel: NotificationDeliveryRow['channel']): string {
  switch (channel) {
    case 'email':
      return 'Email';
    case 'whatsapp':
      return 'WhatsApp';
    case 'sms':
      return 'SMS';
  }
}

function statusColour(
  status: NotificationDeliveryStatus,
): 'success' | 'danger' | 'warning' | 'subtle' | 'informative' {
  switch (status) {
    case 'sent':
      return 'success';
    case 'failed':
      return 'danger';
    case 'skipped':
      return 'subtle';
    case 'sending':
      return 'informative';
    default:
      return 'warning';
  }
}
