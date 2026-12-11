import { MessageBar, MessageBarBody, Text, makeStyles, tokens } from '@fluentui/react-components';
import { useState } from 'react';
import {
  retryNotificationDeliveries,
  type NotificationBulkRetryResult,
  type NotificationBulkRetryRow,
  type NotificationDeliveryRow,
} from '../api/notification-deliveries';
import { useSession } from '../auth/SessionProvider';
import { writeFailure } from '../format/write-errors';
import {
  batchIds,
  batchStatement,
  deliveryChannelsOf,
  retryGroupLabel,
  type RetryScope,
} from '../format/notification-deliveries';
import { channelLabel } from '../format/notifications';
import { DialogShell } from './DialogShell';

const useStyles = makeStyles({
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  warning: {
    padding: tokens.spacingVerticalS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorPaletteMarigoldBorderActive}`,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorPaletteMarigoldBackground1,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  note: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    margin: 0,
  },
});

/** One call retries at most this many ids (FR-53, AC-57). */
export const RETRY_BATCH_CAP = 100;

export interface RetryDeliveriesDialogProps {
  readonly open: boolean;
  /** The rows in view: the retryable default and the terminal rows it excludes. */
  readonly scope: RetryScope;
  /** The officer's selection; empty means every retryable row in view. */
  readonly selectedIds?: readonly string[];
  /** What the scope is, for the dialog's first sentence: `this view`, an event name. */
  readonly contextLabel?: string;
  readonly onClose: () => void;
  readonly onCompleted: (result: NotificationBulkRetryResult) => void;
}

function channelBreakdown(rows: readonly NotificationDeliveryRow[]): string {
  return deliveryChannelsOf(rows)
    .map((channel) => {
      const count = rows.filter((row) => row.channel === channel).length;
      return `${channelLabel(channel)} ${count}`;
    })
    .join(' · ');
}

function terminalBreakdown(rows: readonly NotificationDeliveryRow[]): string {
  const rejected = rows.filter((row) => row.lastErrorCode === 'provider_rejected').length;
  const unconfigured = rows.filter((row) => row.lastErrorCode === 'channel_unconfigured').length;
  const other = rows.length - rejected - unconfigured;
  const parts = [
    rejected > 0 ? `${rejected} provider rejected` : null,
    unconfigured > 0 ? `${unconfigured} channel unconfigured` : null,
    other > 0 ? `${other} terminal` : null,
  ].filter((part): part is string => part !== null);
  return parts.join(' · ');
}

/**
 * The shared retry confirmation (round `notifications-deliveries-drawer`, Q14;
 * FR-53, AC-57). The Deliveries page and a member delivery group both open it:
 * it names the count, the channels and the terminal failures it excludes, states
 * the 100-cap batches **before the first call**, then runs the sequential
 * audited calls with the explicit ids the client saw - never a filter.
 *
 * A group passes its own event rows; the page passes the view's retryable rows
 * and the terminal rows beside them. A selection the officer cleared falls back
 * to every retryable row in the scope, which is FR-53's own default.
 */
export function RetryDeliveriesDialog({
  open,
  scope,
  selectedIds,
  contextLabel = 'this view',
  onClose,
  onCompleted,
}: RetryDeliveriesDialogProps) {
  const styles = useStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const selected = new Set(selectedIds ?? []);
  const hasSelection = selected.size > 0;
  const chosen = hasSelection
    ? scope.retryable.filter((row) => selected.has(row.id))
    : scope.retryable;
  const ids = chosen.map((row) => row.id);
  const channels = channelBreakdown(chosen);
  const terminal = terminalBreakdown(scope.terminal);
  const batches = batchIds(ids, RETRY_BATCH_CAP);
  const noun = chosen.length === 1 ? 'delivery' : 'deliveries';

  async function run(): Promise<void> {
    if (ids.length === 0) return;
    setPending(true);
    setError(null);
    const results: NotificationBulkRetryRow[] = [];
    let retried = 0;
    let refused = 0;
    try {
      for (const batch of batches) {
        const result = await retryNotificationDeliveries(baseUrl, token, batch);
        retried += result.retried;
        refused += result.refused;
        results.push(...result.results);
      }
      onCompleted({ retried, refused, results });
    } catch (failure) {
      setError(writeFailure(failure, 'The retry did not complete').message);
    } finally {
      setPending(false);
    }
  }

  return (
    <DialogShell
      open={open}
      title={
        chosen.length === 0
          ? 'Retry the retryable failures?'
          : hasSelection
            ? `Retry ${chosen.length} selected ${noun}?`
            : `Retry ${chosen.length} retryable ${noun}?`
      }
      contentClassName={styles.content}
      confirmLabel={
        chosen.length === 0
          ? 'Retry'
          : hasSelection
            ? `Retry ${chosen.length} selected`
            : `Retry ${chosen.length} ${noun}`
      }
      pending={pending}
      pendingLabel="Retrying…"
      closeBlocked={pending}
      confirmDisabled={chosen.length === 0}
      onConfirm={() => {
        void run();
      }}
      onCancel={() => {
        setError(null);
        onClose();
      }}
    >
      <Text>
        {chosen.length === 0
          ? `There are no retryable failures in ${contextLabel}.`
          : `The ${chosen.length} retryable ${
              chosen.length === 1 ? 'delivery' : 'deliveries'
            } in ${contextLabel}${channels ? `, across ${channels}` : ''}.`}
      </Text>
      {scope.terminal.length > 0 ? (
        <Text size={200}>
          The other {scope.terminal.length}{' '}
          {scope.terminal.length === 1 ? 'failure is' : 'failures are'} terminal
          {terminal ? ` - ${terminal}` : ''} - and never enter the request. A corrected contact or a
          configured provider is what they need.
        </Text>
      ) : null}
      <div className={styles.warning}>
        Retry re-sends a message that never arrived; it does not duplicate a delivered one, which is
        why it can run over a selection while replay cannot. The request names the{' '}
        <b>{ids.length} delivery ids</b> the selection saw - never a filter - and a row that changed
        status since this view loaded is reported refused, not retried (FR-53).
      </div>
      {batches.length > 1 ? (
        <Text size={200}>
          {batchStatement(ids.length, RETRY_BATCH_CAP)}. Each call is audited separately.
        </Text>
      ) : (
        <Text size={200} className={styles.note}>
          {retryGroupLabel(ids.length)} - one call, one audited request for the ids shown.
        </Text>
      )}
      {error ? (
        <MessageBar intent="error">
          <MessageBarBody>{error}</MessageBarBody>
        </MessageBar>
      ) : null}
    </DialogShell>
  );
}
