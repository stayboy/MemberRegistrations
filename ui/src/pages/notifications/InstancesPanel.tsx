import {
  Badge,
  Button,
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
import { useState } from 'react';
import type { NotificationPlanInstance } from '../../api/notification-plans';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import {
  groupPlanInstances,
  instanceCancellationText,
  instanceStatusWord,
  slotKindWord,
  weekdayShort,
  type InstanceGroup,
} from '../../format/notification-plans';

const useStyles = makeStyles({
  table: {
    // The plan page's main column is ~830 px at the 1440 frame; a wider floor
    // would hide the last column behind the wrap's scrollbar (the signed
    // drawings show every column). The floor only keeps the columns usable
    // below ~720 px, where the wrap scrolls instead of crushing them.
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
  groupCell: {
    padding: 0,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  groupButton: {
    width: '100%',
    height: 'auto',
    justifyContent: 'flex-start',
    padding: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalM}`,
    textAlign: 'left',
  },
  groupFacts: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    fontSize: tokens.fontSizeBase200,
  },
  groupDate: {
    fontWeight: tokens.fontWeightSemibold,
  },
  failed: {
    color: tokens.colorPaletteRedForeground1,
  },
  divider: {
    textAlign: 'right',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke1}`,
  },
});

/**
 * The Instances tab (AC-92, the U4a amendment): one Fluent table with one group
 * per occurrence date, plus the undated `At revise` group pinned first. Each
 * group header is a full-width button carrying the date, its count, the status
 * summary, the next send and any failure total; a UTC-today divider divides the
 * past groups from the upcoming ones. A group collapses when every row is
 * terminal and none failed - derived, never persisted - and a cancelled group
 * states its one reason in the header instead of repeating it per row.
 *
 * The rows are the plan read's own instances across revisions: a re-freeze
 * moves no instance, so filtering to the in-force revision would hide sends that
 * are still scheduled. A `change` row groups under its date with its kind named.
 */
export function InstancesPanel({
  instances,
  today,
  formatDate,
  formatInstantDate,
}: {
  readonly instances: readonly NotificationPlanInstance[];
  readonly today: string;
  readonly formatDate: (value: string | null | undefined) => string;
  readonly formatInstantDate: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const [overrides, setOverrides] = useState<Record<string, boolean>>({});
  const grouping = groupPlanInstances(instances, today);

  return (
    <section className={listStyles.panel} aria-label="Instances">
      <div className={listStyles.panelHead}>
        <Text className={listStyles.panelTitle}>Instances</Text>
        <Text size={200} className={listStyles.muted}>
          {grouping.queueCount} in the queue · {grouping.occurrenceCount} occurrence
          {grouping.occurrenceCount === 1 ? '' : 's'} · {grouping.rowCount} rows, cancelled kept
        </Text>
        <Text size={200} className={listStyles.muted}>
          Horizon 90 days · 366 instances per plan
        </Text>
      </div>
      {instances.length === 0 ? (
        <div className={styles.empty}>
          <Text className={listStyles.emptyTitle}>No instance yet</Text>
          <Text size={200} className={listStyles.muted}>
            The revision materialises its instances against the event&apos;s dates.
          </Text>
        </div>
      ) : (
        <div className={listStyles.tableWrap}>
          <Table className={styles.table} size="small" aria-label="Plan instances">
            <colgroup>
              <col style={{ width: '14%' }} />
              <col style={{ width: '18%' }} />
              <col style={{ width: '15%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '13%' }} />
              <col style={{ width: '13%' }} />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Kind</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Resolved</TableHeaderCell>
                <TableHeaderCell>Recipients</TableHeaderCell>
                <TableHeaderCell>Sent</TableHeaderCell>
                <TableHeaderCell>Skipped</TableHeaderCell>
                <TableHeaderCell>Failed</TableHeaderCell>
              </TableRow>
            </TableHeader>
            {grouping.entries.map((entry) =>
              entry.type === 'divider' ? (
                <TableBody key="divider">
                  <TableRow>
                    <TableCell colSpan={7} className={styles.divider}>
                      Today · {formatDate(today)}
                    </TableCell>
                  </TableRow>
                </TableBody>
              ) : (
                <InstanceGroupBody
                  key={entry.group.key}
                  group={entry.group}
                  expanded={overrides[entry.group.key] ?? !entry.group.collapsed}
                  onToggle={() => {
                    setOverrides((current) => ({
                      ...current,
                      [entry.group.key]: !(current[entry.group.key] ?? !entry.group.collapsed),
                    }));
                  }}
                  formatDate={formatDate}
                  formatInstantDate={formatInstantDate}
                />
              ),
            )}
          </Table>
        </div>
      )}
    </section>
  );
}

/** One group: its header row and, while expanded, its instance rows. */
function InstanceGroupBody({
  group,
  expanded,
  onToggle,
  formatDate,
  formatInstantDate,
}: {
  readonly group: InstanceGroup;
  readonly expanded: boolean;
  readonly onToggle: () => void;
  readonly formatDate: (value: string | null | undefined) => string;
  readonly formatInstantDate: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();
  const bodyId = `instance-group-${group.key}`;
  // A kind repeated inside a group is told apart by its revision (`r3`), and
  // only then: a single announce row needs no suffix.
  const kindCounts = new Map<string, number>();
  for (const instance of group.instances) {
    kindCounts.set(instance.kind, (kindCounts.get(instance.kind) ?? 0) + 1);
  }
  const dateLabel = group.date
    ? `${weekdayShort(group.date)} ${formatDate(group.date)}${
        group.venue ? ` · ${group.venue}` : ''
      }${
        group.memberName
          ? ` · ${group.memberName}${group.memberNo ? ` (${group.memberNo})` : ''}`
          : group.memberNo
            ? ` · ${group.memberNo}`
            : ''
      }`
    : `At revise · ${formatInstantDate(group.firstSendAt)}`;

  return (
    <TableBody id={bodyId}>
      <TableRow>
        <TableCell colSpan={7} className={styles.groupCell}>
          <Button
            appearance="transparent"
            className={styles.groupButton}
            icon={expanded ? <ChevronDownRegular /> : <ChevronRightRegular />}
            aria-expanded={expanded}
            aria-controls={bodyId}
            onClick={onToggle}
          >
            <span className={styles.groupFacts}>
              <span className={styles.groupDate}>{dateLabel}</span>
              <span>
                · {group.instances.length} instance{group.instances.length === 1 ? '' : 's'}
              </span>
              {group.uniformStatus ? (
                <Badge appearance="tint" size="small" color={statusColour(group.uniformStatus)}>
                  {instanceStatusWord(group.uniformStatus)}
                </Badge>
              ) : (
                group.statuses.map((status) => (
                  <Badge
                    key={status.status}
                    appearance="outline"
                    size="small"
                    color={statusColour(status.status)}
                  >
                    {status.label} {status.count}
                  </Badge>
                ))
              )}
              {group.failedCount > 0 ? (
                <span className={styles.failed}>· {group.failedCount} failed</span>
              ) : null}
              {group.nextSendAt ? (
                <span>· next send {formatInstantDate(group.nextSendAt)}</span>
              ) : null}
              {group.cancellation?.reason ? <span>· {group.cancellation.reason}</span> : null}
            </span>
          </Button>
        </TableCell>
      </TableRow>
      {expanded
        ? group.instances.map((instance) => {
            const cancellation = instanceCancellationText(instance);
            // Per-row reasons only in the group's per-row mode: a uniform group
            // (occurrence-cancelled, or plan-cancelled with its reason on the
            // page's own Cancelled line) states no reason on its rows.
            const showReason = cancellation.reason !== null && group.perRowReasons;
            return (
              <TableRow key={instance.id}>
                <TableCell>
                  {slotKindWord(instance.kind)}
                  {(kindCounts.get(instance.kind) ?? 0) > 1 ? ` · r${instance.revision}` : ''}
                </TableCell>
                <TableCell>
                  <div className={styles.cellStack}>
                    <Badge appearance="tint" size="small" color={statusColour(instance.status)}>
                      {instanceStatusWord(instance.status)}
                    </Badge>
                    {cancellation.code ? (
                      <span className={styles.detail}>cancelled - {cancellation.code}</span>
                    ) : null}
                    {showReason ? (
                      <span className={styles.detail}>{cancellation.reason}</span>
                    ) : null}
                  </div>
                </TableCell>
                <TableCell>{formatInstantDate(instance.sendAt) || '—'}</TableCell>
                <TableCell>{instance.recipientCount}</TableCell>
                <TableCell>{instance.sentCount}</TableCell>
                <TableCell>{instance.skippedCount}</TableCell>
                <TableCell>{instance.failedCount}</TableCell>
              </TableRow>
            );
          })
        : null}
    </TableBody>
  );
}

function statusColour(
  status: NotificationPlanInstance['status'],
): 'success' | 'danger' | 'warning' | 'subtle' | 'informative' {
  switch (status) {
    case 'sent':
      return 'success';
    case 'failed':
      return 'danger';
    case 'cancelled':
      return 'subtle';
    case 'fanning_out':
      return 'informative';
    default:
      return 'warning';
  }
}
