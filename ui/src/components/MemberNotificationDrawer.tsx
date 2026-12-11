import {
  Badge,
  Button,
  MessageBar,
  MessageBarActions,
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
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import { useInfiniteQuery, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  listMemberNotificationDeliveries,
  type NotificationDeliveryRow,
} from '../api/notification-deliveries';
import {
  getMemberNotificationSettings,
  listMemberInbox,
  type NotificationInboxMessage,
} from '../api/notification-preferences';
import { useSession } from '../auth/SessionProvider';
import {
  deliveryKindLabel,
  deliveryReadState,
  deliveryStatusDetail,
  deliveryStatusWord,
  groupDeliveriesByEvent,
  isRetryableFailure,
  preferenceSummaryLine,
  retryGroupLabel,
} from '../format/notification-deliveries';
import { channelLabel } from '../format/notifications';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { DrawerShell } from './DrawerShell';
import { RetryDeliveriesDialog } from './RetryDeliveriesDialog';

const useStyles = makeStyles({
  headLine: {
    display: 'flex',
    alignItems: 'baseline',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
  },
  headName: {
    fontSize: tokens.fontSizeBase500,
    fontWeight: tokens.fontWeightSemibold,
    lineHeight: tokens.lineHeightBase500,
  },
  headNo: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  prefLine: {
    margin: 0,
  },
  prefLink: {
    color: tokens.colorBrandForeground1,
    textDecoration: 'none',
    fontSize: tokens.fontSizeBase300,
    ':hover': { textDecoration: 'underline' },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  meta: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  message: {
    padding: tokens.spacingVerticalS,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusMedium,
  },
  messageTop: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  messageTitle: {
    fontWeight: tokens.fontWeightSemibold,
    fontSize: tokens.fontSizeBase300,
  },
  messageMeta: {
    marginTop: '2px',
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
  },
  messageBody: {
    margin: 0,
    marginTop: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalXS,
    ...shorthands.borderLeft('2px', 'solid', tokens.colorBrandForeground1),
    backgroundColor: tokens.colorBrandBackground2,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    whiteSpace: 'pre-wrap',
  },
  group: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    paddingBlockStart: tokens.spacingVerticalS,
    borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
  },
  groupHead: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalS,
  },
  groupName: {
    fontWeight: tokens.fontWeightSemibold,
  },
  groupMeta: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    marginInlineStart: tokens.spacingHorizontalXS,
  },
  table: {
    minWidth: '560px',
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
  wrap: {
    whiteSpace: 'normal',
  },
  mono: {
    fontFamily: tokens.fontFamilyMonospace,
    whiteSpace: 'nowrap',
    overflow: 'hidden',
    textOverflow: 'ellipsis',
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalL,
    textAlign: 'center',
  },
  note: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

const PAGE_SIZE = 50;

export type MemberNotificationTab = 'inbox' | 'deliveries';

export interface MemberNotificationDrawerProps {
  readonly open: boolean;
  /** The member the opening surface fixed; never a picker (FR-51). */
  readonly memberNo: string;
  /** The identity from the opening row or the member record page. */
  readonly displayName: string;
  readonly initialTab?: MemberNotificationTab;
  readonly onClose: () => void;
}

function inboxDate(
  message: NotificationInboxMessage,
  formatInstantDate: (value: string | null | undefined) => string,
): string {
  return formatInstantDate(message.sentAt ?? message.createdAt);
}

/**
 * The member notification drawer (FR-51, AC-55): the shared feature component
 * on `DrawerShell`. It fetches its member's inbox, deliveries and live mutes and
 * blocks, so a later surface reuses it rather than re-rendering the history.
 *
 * - **Inbox** is pending first and shows the rendered bodies. The read never
 *   sets `read_at`; only the member's own read does. A row carries the wire's
 *   title, date and state - the inbox read serves no per-message channels.
 * - **Deliveries** groups by event, newest group first, and regroups as pages
 *   append at fifty. A group carries its channel rows and one group retry; the
 *   drawer has no per-row selection and keeps the member's full history.
 * - The preferences line counts the live mutes and blocks and names the
 *   earliest end, linking to the canonical detail. There is no cadence line, no
 *   lift control and no read write.
 */
export function MemberNotificationDrawer({
  open,
  memberNo,
  displayName,
  initialTab = 'inbox',
  onClose,
}: MemberNotificationDrawerProps) {
  const styles = useStyles();
  const { baseUrl, session } = useSession();
  const queryClient = useQueryClient();
  const { formatInstant, formatInstantDate, formatDate } = useDateTimeFormat();
  const token = session?.token ?? '';
  const enabled = open && Boolean(token) && memberNo.length > 0;

  const [tab, setTab] = useState<MemberNotificationTab>(initialTab);
  const [retryGroup, setRetryGroup] = useState<{
    readonly label: string;
    readonly rows: readonly NotificationDeliveryRow[];
  } | null>(null);
  const [notice, setNotice] = useState<{ intent: 'success' | 'warning'; text: string } | null>(
    null,
  );

  const settingsQuery = useQuery({
    queryKey: ['notification-settings', baseUrl, memberNo],
    queryFn: ({ signal }) => getMemberNotificationSettings(baseUrl, token, memberNo, signal),
    enabled,
  });

  const inboxQuery = useInfiniteQuery({
    queryKey: ['member-notification-inbox', baseUrl, memberNo],
    queryFn: ({ signal, pageParam }) =>
      listMemberInbox(baseUrl, token, memberNo, { cursor: pageParam, limit: PAGE_SIZE }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled,
  });

  const deliveriesQuery = useInfiniteQuery({
    queryKey: ['member-notification-deliveries', baseUrl, memberNo],
    queryFn: ({ signal, pageParam }) =>
      listMemberNotificationDeliveries(baseUrl, token, memberNo, { cursor: pageParam }, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (lastPage) => lastPage.nextCursor,
    enabled,
  });

  const inboxMessages = inboxQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const pendingCount = inboxQuery.data?.pages[0]?.pendingCount ?? 0;
  const deliveryRows = deliveriesQuery.data?.pages.flatMap((page) => page.items) ?? [];
  const groups = groupDeliveriesByEvent(deliveryRows);
  const settings = settingsQuery.data;
  const mutes = settings?.mutes ?? [];
  const blocks = settings?.blocks ?? [];

  return (
    <DrawerShell
      open={open}
      label={`Member notifications for ${displayName}`}
      width={700}
      head={
        <span className={styles.headLine}>
          <span className={styles.headName}>{displayName}</span>
          <span className={styles.headNo}>{memberNo}</span>
        </span>
      }
      onClose={onClose}
    >
      <div className={styles.body}>
        <TabList
          selectedValue={tab}
          onTabSelect={(_, data) => setTab(data.value as MemberNotificationTab)}
          aria-label="Member notifications"
        >
          <Tab value="inbox">Inbox</Tab>
          <Tab value="deliveries">Deliveries</Tab>
        </TabList>

        <p className={styles.prefLine}>
          <Link
            className={styles.prefLink}
            to={`/notifications/mutes-blocks/${encodeURIComponent(memberNo)}`}
            onClick={onClose}
          >
            {preferenceSummaryLine(mutes, blocks, formatDate)}
          </Link>
        </p>

        {notice ? (
          <MessageBar intent={notice.intent}>
            <MessageBarBody>{notice.text}</MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button size="small" appearance="transparent" onClick={() => setNotice(null)}>
                  Dismiss
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {tab === 'inbox' ? (
          <div className={styles.body}>
            <div className={styles.meta}>
              <span>
                <b>{pendingCount} pending</b> · {inboxMessages.length} messages shown
              </span>
              <span>pending first</span>
            </div>
            {inboxQuery.isPending ? (
              <div className={styles.state}>
                <Spinner label="Loading messages…" />
              </div>
            ) : inboxQuery.isError ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>The inbox could not be loaded</MessageBarTitle>
                  {inboxQuery.error instanceof Error
                    ? inboxQuery.error.message
                    : 'Check the API connection and try again.'}
                </MessageBarBody>
                <MessageBarActions
                  containerAction={
                    <Button
                      size="small"
                      appearance="transparent"
                      onClick={() => {
                        void inboxQuery.refetch();
                      }}
                    >
                      Retry
                    </Button>
                  }
                />
              </MessageBar>
            ) : inboxMessages.length === 0 ? (
              <div className={styles.empty}>
                <Text weight="semibold">No messages yet</Text>
                <Text size={200} className={styles.note}>
                  A message appears here when a plan sends one to this member.
                </Text>
              </div>
            ) : (
              <>
                {inboxMessages.map((message) => (
                  <article key={message.id} className={styles.message}>
                    <div className={styles.messageTop}>
                      <span className={styles.messageTitle}>{message.title}</span>
                      <Badge
                        appearance="tint"
                        size="small"
                        color={message.readAt ? 'subtle' : 'warning'}
                      >
                        {message.readAt ? 'read' : 'pending'}
                      </Badge>
                    </div>
                    <div className={styles.messageMeta}>
                      {inboxDate(message, formatInstantDate)}
                    </div>
                    <p className={styles.messageBody}>{message.bodyText}</p>
                  </article>
                ))}
                {inboxQuery.hasNextPage ? (
                  <div>
                    <Button
                      size="small"
                      disabled={inboxQuery.isFetchingNextPage}
                      onClick={() => {
                        void inboxQuery.fetchNextPage();
                      }}
                    >
                      Load more
                    </Button>{' '}
                    <Text size={200} className={styles.note}>
                      50 per page
                    </Text>
                  </div>
                ) : null}
              </>
            )}
            <p className={styles.note}>
              Opening this drawer sets no read mark; only the member’s own read does. A mute or a
              block skips a channel, never the message, so a skipped delivery still leaves the
              message here.
            </p>
          </div>
        ) : (
          <div className={styles.body}>
            <div className={styles.meta}>
              <span>
                <b>
                  {groups.length} {groups.length === 1 ? 'event' : 'events'}
                </b>{' '}
                · {deliveryRows.length} deliveries shown
              </span>
              <span>newest group first</span>
            </div>
            {deliveriesQuery.isPending ? (
              <div className={styles.state}>
                <Spinner label="Loading deliveries…" />
              </div>
            ) : deliveriesQuery.isError ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>The deliveries could not be loaded</MessageBarTitle>
                  {deliveriesQuery.error instanceof Error
                    ? deliveriesQuery.error.message
                    : 'Check the API connection and try again.'}
                </MessageBarBody>
                <MessageBarActions
                  containerAction={
                    <Button
                      size="small"
                      appearance="transparent"
                      onClick={() => {
                        void deliveriesQuery.refetch();
                      }}
                    >
                      Retry
                    </Button>
                  }
                />
              </MessageBar>
            ) : groups.length === 0 ? (
              <div className={styles.empty}>
                <Text weight="semibold">No deliveries yet</Text>
                <Text size={200} className={styles.note}>
                  A delivery appears here when a plan reaches this member, sends one or skips one.
                </Text>
              </div>
            ) : (
              <>
                {groups.map((group) => (
                  <section key={group.eventId} className={styles.group}>
                    <div className={styles.groupHead}>
                      <span>
                        <span className={styles.groupName}>{group.eventName}</span>
                        <span className={styles.groupMeta}>
                          {group.rows.length} {group.rows.length === 1 ? 'channel' : 'channels'} ·{' '}
                          {group.retryable.length} retryable
                        </span>
                      </span>
                      <Button
                        size="small"
                        disabled={group.retryable.length === 0}
                        onClick={() => {
                          setNotice(null);
                          setRetryGroup({
                            label: group.eventName,
                            rows: group.rows,
                          });
                        }}
                      >
                        {retryGroupLabel(group.retryable.length)}
                      </Button>
                    </div>
                    <div>
                      <Table
                        className={styles.table}
                        size="small"
                        aria-label={`Deliveries for ${group.eventName}`}
                      >
                        <colgroup>
                          <col style={{ width: '12%' }} />
                          <col style={{ width: '12%' }} />
                          <col style={{ width: '18%' }} />
                          <col style={{ width: '22%' }} />
                          <col style={{ width: '18%' }} />
                          <col style={{ width: '18%' }} />
                        </colgroup>
                        <TableHeader>
                          <TableRow>
                            <TableHeaderCell>Channel</TableHeaderCell>
                            <TableHeaderCell>Kind</TableHeaderCell>
                            <TableHeaderCell>Status</TableHeaderCell>
                            <TableHeaderCell>Destination</TableHeaderCell>
                            <TableHeaderCell>Created</TableHeaderCell>
                            <TableHeaderCell>Sent</TableHeaderCell>
                          </TableRow>
                        </TableHeader>
                        <TableBody>
                          {group.rows.map((row) => {
                            const detail = deliveryStatusDetail(row);
                            const readState = deliveryReadState(row);
                            return (
                              <TableRow key={row.id}>
                                <TableCell>{channelLabel(row.channel)}</TableCell>
                                <TableCell>{deliveryKindLabel(row.kind)}</TableCell>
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
                                    {detail ? (
                                      <span className={styles.detail}>{detail}</span>
                                    ) : null}
                                    {readState ? (
                                      <span className={styles.detail}>{readState}</span>
                                    ) : null}
                                  </div>
                                </TableCell>
                                <TableCell className={styles.mono}>
                                  {row.destinationMasked ?? '—'}
                                </TableCell>
                                <TableCell className={styles.wrap}>
                                  {formatInstant(row.createdAt)}
                                </TableCell>
                                <TableCell className={styles.wrap}>
                                  {row.sentAt ? formatInstant(row.sentAt) : '—'}
                                </TableCell>
                              </TableRow>
                            );
                          })}
                        </TableBody>
                      </Table>
                    </div>
                  </section>
                ))}
                {deliveriesQuery.hasNextPage ? (
                  <div>
                    <Button
                      size="small"
                      disabled={deliveriesQuery.isFetchingNextPage}
                      onClick={() => {
                        void deliveriesQuery.fetchNextPage();
                      }}
                    >
                      Load more
                    </Button>{' '}
                    <Text size={200} className={styles.note}>
                      50 per page · groups regroup as pages append
                    </Text>
                  </div>
                ) : null}
              </>
            )}
            <p className={styles.note}>
              A group retry names the ids it saw, never a filter, and re-checks the member’s live
              mutes and blocks, so it can end skipped. Only retryable failures are offered; a
              terminal one never is. Destinations are masked, and this tab keeps the whole history.
            </p>
          </div>
        )}
      </div>

      <RetryDeliveriesDialog
        open={retryGroup !== null}
        scope={{
          retryable: (retryGroup?.rows ?? []).filter(isRetryableFailure),
          terminal: (retryGroup?.rows ?? []).filter(
            (row) => row.status === 'failed' && !isRetryableFailure(row),
          ),
        }}
        contextLabel={retryGroup?.label ?? 'this group'}
        onClose={() => setRetryGroup(null)}
        onCompleted={(result) => {
          setRetryGroup(null);
          setNotice({
            intent: result.refused > 0 ? 'warning' : 'success',
            text: `${result.retried} ${result.retried === 1 ? 'delivery was' : 'deliveries were'} retried${result.refused > 0 ? ` · ${result.refused} refused` : ''}.`,
          });
          void deliveriesQuery.refetch();
          // The panel reads the same member's delivery keys; a retry changes
          // the rows under both of them.
          void queryClient.invalidateQueries({
            queryKey: ['member-notification-deliveries', baseUrl, memberNo],
          });
        }}
      />
    </DrawerShell>
  );
}
