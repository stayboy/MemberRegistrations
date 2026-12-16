import {
  Badge,
  Button,
  Menu,
  MenuGroup,
  MenuGroupHeader,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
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
import { ChevronDownRegular } from '@fluentui/react-icons';
import { useQuery } from '@tanstack/react-query';
import type { EventOccurrenceItem } from '../../api/events';
import {
  listPlanChangeNotices,
  type NotificationChangeNoticeRow,
} from '../../api/notification-plan-tabs';
import type { NotificationPlanInstance } from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import { shiftUtcDate } from '../../format/date-window';
import { NOTICE_DOOR_WINDOW_DAYS, noticeDoorDates } from '../../format/notification-plans';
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
  headRight: {
    display: 'flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalM,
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
  // The door's own menu: the drawing's caption, then one row per date with its
  // state trailing. Fluent's Menu owns focus, keyboard and ARIA; only the two
  // words move.
  doorCaption: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    lineHeight: tokens.lineHeightBase100,
  },
  doorTag: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
  },
  doorTagCancelled: {
    color: tokens.colorNeutralForeground2,
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase100,
  },
});

/**
 * The general door's facts, from the page's own reads (AC-92): the event read's
 * occurrences inside the 90-day window and the plan's instances, which say
 * whether a date carries a notification. `canCompose` is true only while a
 * revision is in force and the event is active - otherwise the composer would
 * answer `409 plan_not_in_force` / `409 event_not_active`.
 */
export interface ChangeNoticesDoor {
  readonly occurrences: readonly EventOccurrenceItem[];
  readonly instances: readonly NotificationPlanInstance[];
  /** The page's UTC `today`; the window is today through the next 90 days. */
  readonly today: string;
  readonly canCompose: boolean;
  readonly onCompose: (date: string) => void;
}

/**
 * The Change notices tab (AC-92, states 65 and 74): the plan's notices, newest
 * first, the newest 50 with no pager this round, with its true empty state and
 * the **general door** in the panel head. The door is a menu of the event's
 * dates from today, cancelled dates included and marked; choosing one opens
 * the composer for that date (the date is never chosen inside the band).
 *
 * Timing and the per-channel counts are derived by the read; the counts line is
 * the drawing's reached-only grammar (`Email 97 · WhatsApp 54 · SMS 0 · Inbox
 * 128`), and the row's audience denominator is not drawn in this state.
 */
export function ChangeNoticesTab({
  eventId,
  door,
}: {
  readonly eventId: string;
  readonly door: ChangeNoticesDoor;
}) {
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
        <div className={styles.headRight}>
          <Text size={200} className={listStyles.muted}>
            {notices.length} notice{notices.length === 1 ? '' : 's'} · newest first
          </Text>
          <NoticeDoorMenu door={door} formatDate={formatDate} />
        </div>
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
          <Text className={listStyles.emptyTitle}>No notice has been sent for this plan</Text>
          <Text size={200} className={listStyles.muted}>
            A notice is authored for <b>one date</b>, and a date only needs one when something about
            it changed.{' '}
            {door.canCompose ? (
              <>
                Open <b>Add notice</b> to pick a future date - a cancelled one is offered too,
                because telling members a date is off is the commonest notice of all.
              </>
            ) : (
              <>
                A revision must be in force on an active event before a notice can be composed, so
                there is no date to offer yet.
              </>
            )}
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

/**
 * AC-92's general door: `Add notice` in the panel head, opening a Fluent menu of
 * the event's dates from today inside the 90-day window. A past date is never
 * offered; a cancelled one is offered and carries its reason; a date with no
 * plan instance says so. The chosen date opens the composer - the date is never
 * picked inside the composer's band.
 */
function NoticeDoorMenu({
  door,
  formatDate,
}: {
  readonly door: ChangeNoticesDoor;
  readonly formatDate: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();
  if (!door.canCompose) return null;

  const entries = noticeDoorDates(door.occurrences, door.instances, door.today);
  const windowEnd = shiftUtcDate(door.today, NOTICE_DOOR_WINDOW_DAYS);
  const caption = windowEnd
    ? `From today, within ${NOTICE_DOOR_WINDOW_DAYS} days · to ${formatDate(windowEnd)}`
    : `From today, within ${NOTICE_DOOR_WINDOW_DAYS} days`;

  return (
    <Menu>
      <MenuTrigger disableButtonEnhancement>
        <Button size="small" icon={<ChevronDownRegular aria-hidden="true" />} iconPosition="after">
          Add notice
        </Button>
      </MenuTrigger>
      <MenuPopover>
        <MenuList>
          <MenuGroup>
            <MenuGroupHeader className={styles.doorCaption}>{caption}</MenuGroupHeader>
            {entries.length === 0 ? (
              <MenuItem disabled>No date from today is in this event&apos;s window</MenuItem>
            ) : (
              entries.map((entry) => (
                <MenuItem
                  key={entry.date}
                  secondaryContent={
                    <span className={entry.cancelled ? styles.doorTagCancelled : styles.doorTag}>
                      {entry.tag}
                    </span>
                  }
                  onClick={() => door.onCompose(entry.date)}
                >
                  {formatDate(entry.date)}
                </MenuItem>
              ))
            )}
          </MenuGroup>
        </MenuList>
      </MenuPopover>
    </Menu>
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
