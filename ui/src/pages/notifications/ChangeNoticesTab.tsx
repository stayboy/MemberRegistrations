import {
  Badge,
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
import { useQuery } from '@tanstack/react-query';
import {
  listPlanChangeNotices,
  type NotificationChangeNoticeRow,
} from '../../api/notification-plan-tabs';
import { useSession } from '../../auth/SessionProvider';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import {
  noticeCountsLine,
  noticeStatusWord,
  noticeTimingWord,
} from '../../format/notification-plan-tabs';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

const useStyles = makeStyles({
  table: {
    // Fits the plan page's ~830 px main column at 1440; the wrap scrolls only
    // below the floor, so the Sent column is never cut at the drawn frame.
    width: '100%',
    minWidth: '720px',
    tableLayout: 'fixed',
  },
  cellStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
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
 * The Change notices tab (AC-92, state 65): the plan's notices, newest first,
 * the newest 50 with no pager this round. This tab is the **list and its true
 * empty state only** - the general door and the composer are the follow-on
 * round (the U4a/U4b split), so no verb is drawn here.
 *
 * Timing and the per-channel counts are derived by the read; the counts line is
 * the drawing's reached-only grammar (`Email 97 · WhatsApp 54 · SMS 0 · Inbox
 * 128`), and the row's audience denominator is not drawn in this state.
 */
export function ChangeNoticesTab({ eventId }: { readonly eventId: string }) {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const { baseUrl, session } = useSession();
  const { formatDate, formatInstant } = useDateTimeFormat();
  const token = session?.token ?? '';

  const noticesQuery = useQuery({
    queryKey: ['plan-change-notices', baseUrl, eventId],
    queryFn: ({ signal }) => listPlanChangeNotices(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const notices = noticesQuery.data?.notices ?? [];

  return (
    <section className={listStyles.panel} aria-label="Change notices">
      <div className={listStyles.panelHead}>
        <Text className={listStyles.panelTitle}>Change notices</Text>
        <Text size={200} className={listStyles.muted}>
          {notices.length} notice{notices.length === 1 ? '' : 's'} · newest first
        </Text>
      </div>

      {noticesQuery.isPending ? (
        <div className={styles.state}>
          <Spinner label="Loading the change notices…" />
        </div>
      ) : noticesQuery.isError ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>The change notices could not be loaded</MessageBarTitle>
            {noticesQuery.error instanceof Error
              ? noticesQuery.error.message
              : 'Check the API connection and try again.'}
          </MessageBarBody>
        </MessageBar>
      ) : notices.length === 0 ? (
        <div className={styles.empty}>
          <Text className={listStyles.emptyTitle}>No change notice yet</Text>
          <Text size={200} className={listStyles.muted}>
            A notice is authored for one date; the first one it sends is listed here.
          </Text>
        </div>
      ) : (
        <div className={listStyles.tableWrap}>
          <Table className={styles.table} size="small" aria-label="Plan change notices">
            <colgroup>
              <col style={{ width: '12%' }} />
              <col style={{ width: '22%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '25%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '9%' }} />
              <col style={{ width: '11%' }} />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Date</TableHeaderCell>
                <TableHeaderCell>Notice</TableHeaderCell>
                <TableHeaderCell>Timing</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Reason</TableHeaderCell>
                <TableHeaderCell>Author</TableHeaderCell>
                <TableHeaderCell>Sent</TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {notices.map((notice) => (
                <TableRow key={notice.id}>
                  <TableCell>{formatDate(notice.occurrenceDate) || '—'}</TableCell>
                  <TableCell>{notice.title}</TableCell>
                  <TableCell>{noticeTimingWord(notice.timing)}</TableCell>
                  <TableCell>
                    <div className={styles.cellStack}>
                      <Badge appearance="tint" size="small" color={noticeStatusColour(notice)}>
                        {noticeStatusWord(notice.status)}
                      </Badge>
                      <span className={styles.detail}>{noticeCountsLine(notice.counts)}</span>
                    </div>
                  </TableCell>
                  <TableCell>{notice.reason ?? '—'}</TableCell>
                  <TableCell>{notice.author}</TableCell>
                  <TableCell>{formatInstant(notice.sentAt) || '—'}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <p className={styles.footnote}>
        A notice is authored for one date: its words are the reason&apos;s, its values this
        event&apos;s, and no instance or slot moves. Append-only - a sent notice is never edited or
        deleted, and a delivery&apos;s retry or replay lives on the Deliveries landing, never here.
        The newest 50, no pager this round.
      </p>
    </section>
  );
}

function noticeStatusColour(
  notice: NotificationChangeNoticeRow,
): 'success' | 'danger' | 'warning' | 'subtle' | 'informative' {
  switch (notice.status) {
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
