import {
  Button,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Text,
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import {
  listMemberNotificationDeliveries,
  type NotificationDeliveryRow,
} from '../api/notification-deliveries';
import { getMemberNotificationSettings, listMemberInbox } from '../api/notification-preferences';
import { useSession } from '../auth/SessionProvider';
import {
  deliveryKindLabel,
  deliveryReadState,
  deliveryStatusWord,
  muteScopeLine,
  preferenceAuthorisationLabel,
} from '../format/notification-deliveries';
import { channelLabel } from '../format/notifications';
import { MUTE_KIND_LABELS } from '../format/notification-preferences';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { useMemberDetailStyles } from './member-detail-styles';
import type { MemberNotificationTab } from '../components/MemberNotificationDrawer';

const useStyles = makeStyles({
  subhead: {
    margin: 0,
    paddingInlineStart: tokens.spacingHorizontalXS,
    ...shorthands.borderLeft('3px', 'solid', tokens.colorBrandForeground1),
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  pending: {
    borderInlineStartColor: tokens.colorPaletteMarigoldBorderActive,
  },
  sent: {
    borderInlineStartColor: tokens.colorPaletteGreenForeground1,
  },
  restricted: {
    borderInlineStartColor: tokens.colorPaletteRedForeground1,
  },
  list: {
    display: 'flex',
    flexDirection: 'column',
    listStyleType: 'none',
    margin: 0,
    padding: 0,
  },
  line: {
    display: 'block',
    paddingBlock: '3px',
    borderBottom: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    fontSize: tokens.fontSizeBase300,
    lineHeight: tokens.lineHeightBase300,
    textAlign: 'left',
    color: tokens.colorNeutralForeground1,
    textDecoration: 'none',
  },
  lineLast: {
    borderBottomStyle: 'none',
    paddingBottom: 0,
  },
  lineButton: {
    width: '100%',
    minHeight: 0,
    height: 'auto',
    padding: 0,
    justifyContent: 'flex-start',
    fontWeight: tokens.fontWeightRegular,
    color: tokens.colorNeutralForeground1,
  },
  dest: {
    color: tokens.colorBrandForeground1,
    textDecoration: 'underline',
    textUnderlineOffset: '2px',
  },
  tail: {
    color: tokens.colorNeutralForeground3,
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
  },
  unavailable: {
    margin: 0,
  },
});

function deliveryDate(
  row: NotificationDeliveryRow,
  formatInstantDate: (value: string | null | undefined) => string,
): string {
  return formatInstantDate(row.sentAt ?? row.createdAt);
}

/**
 * The member overview's notifications panel (FR-51, AC-55; owner sidebar
 * refinement, 2026-12-11). A page-local **feature** component: it owns the same
 * three reads the drawer does - settings, the inbox's `pendingCount` and the
 * member's first delivery page - and derives a sidebar-style listing from them,
 * with no new wire.
 *
 * It names the next pending deliveries from a `status=queued` read (not the
 * newest page client-side), the most recent sent and failed deliveries (a failed
 * status word in the error colour, a sent row marked Read/Unread), and every live
 * mute and block with its scope or channel, its narrowed kinds, its end date and
 * its authorisation indicator, linking to the canonical Mutes & blocks detail.
 * The header's **Inbox** button carries the live pending count and opens the
 * drawer at Inbox in every state; there is no cadence line and no lift control.
 */
export interface MemberNotificationsPanelProps {
  readonly memberNo: string;
  readonly displayName: string;
  readonly onOpen: (tab: MemberNotificationTab) => void;
}

export function MemberNotificationsPanel({
  memberNo,
  displayName,
  onOpen,
}: MemberNotificationsPanelProps) {
  const styles = useStyles();
  const detailStyles = useMemberDetailStyles();
  const { baseUrl, session } = useSession();
  const { formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';
  const enabled = Boolean(token) && memberNo.length > 0;

  const settingsQuery = useQuery({
    queryKey: ['notification-settings', baseUrl, memberNo],
    queryFn: ({ signal }) => getMemberNotificationSettings(baseUrl, token, memberNo, signal),
    enabled,
  });

  const inboxQuery = useQuery({
    queryKey: ['member-notification-inbox', baseUrl, memberNo, 'count'],
    queryFn: ({ signal }) => listMemberInbox(baseUrl, token, memberNo, { limit: 1 }, signal),
    enabled,
  });

  const deliveriesQuery = useQuery({
    queryKey: ['member-notification-deliveries', baseUrl, memberNo, 'panel'],
    queryFn: ({ signal }) => listMemberNotificationDeliveries(baseUrl, token, memberNo, {}, signal),
    enabled,
  });

  const upcomingQuery = useQuery({
    queryKey: ['member-notification-deliveries', baseUrl, memberNo, 'panel', 'queued'],
    queryFn: ({ signal }) =>
      listMemberNotificationDeliveries(baseUrl, token, memberNo, { status: 'queued' }, signal),
    enabled,
  });

  const settings = settingsQuery.data;
  const mutes = settings?.mutes ?? [];
  const blocks = settings?.blocks ?? [];
  const quietWindow = quietHoursLabel(settings?.quietFrom ?? null, settings?.quietHours ?? null);
  const deliveries = deliveriesQuery.data?.items ?? [];
  const pending = upcomingQuery.data?.items ?? [];
  const recent = deliveries
    .filter((row) => row.status === 'sent' || row.status === 'failed')
    .slice(0, 3);
  const pendingCount = inboxQuery.data?.pendingCount ?? 0;
  const upcoming = pending.slice(0, 2);

  const loading =
    settingsQuery.isPending ||
    inboxQuery.isPending ||
    deliveriesQuery.isPending ||
    upcomingQuery.isPending;
  const failed =
    settingsQuery.isError || inboxQuery.isError || deliveriesQuery.isError || upcomingQuery.isError;
  const nothing =
    !loading &&
    !failed &&
    upcoming.length === 0 &&
    recent.length === 0 &&
    mutes.length === 0 &&
    blocks.length === 0;
  const detailHref = `/notifications/mutes-blocks/${encodeURIComponent(memberNo)}`;

  return (
    <section
      className={detailStyles.section}
      aria-labelledby="member-notifications-heading"
      data-testid="member-notifications-panel"
    >
      <div className={detailStyles.sectionHeader}>
        <h2 id="member-notifications-heading" className={detailStyles.sectionTitle}>
          Notifications
        </h2>
        <Button size="small" appearance="secondary" onClick={() => onOpen('inbox')}>
          Inbox{pendingCount > 0 ? ` (${pendingCount})` : ''}
        </Button>
      </div>

      {loading ? (
        <Spinner label={`Loading notifications for ${displayName}…`} />
      ) : failed ? (
        <MessageBar intent="warning" className={styles.unavailable}>
          <MessageBarBody>
            <MessageBarTitle>Notifications unavailable</MessageBarTitle>
          </MessageBarBody>
        </MessageBar>
      ) : (
        <>
          {nothing ? <Text className={detailStyles.muted}>No notifications yet</Text> : null}
          {upcoming.length > 0 ? (
            <>
              <h3 className={`${styles.subhead} ${styles.pending}`}>Upcoming</h3>
              <ul className={styles.list}>
                {upcoming.map((row, index, shown) => (
                  <li key={row.id}>
                    <Button
                      appearance="transparent"
                      className={`${styles.line} ${styles.lineButton} ${
                        index === shown.length - 1 ? styles.lineLast : ''
                      }`}
                      onClick={() => onOpen('deliveries')}
                    >
                      <span>
                        {deliveryKindLabel(row.kind)} ·{' '}
                        <span className={styles.dest}>{row.eventName}</span>{' '}
                        <span className={styles.tail}>— {channelLabel(row.channel)}</span>
                      </span>
                    </Button>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {recent.length > 0 ? (
            <>
              <h3 className={`${styles.subhead} ${styles.sent}`}>Recently sent</h3>
              <ul className={styles.list}>
                {recent.map((row, index) => {
                  const sent = row.status === 'sent';
                  const readState = deliveryReadState(row);
                  return (
                    <li key={row.id}>
                      <Button
                        appearance="transparent"
                        className={`${styles.line} ${styles.lineButton} ${
                          index === recent.length - 1 ? styles.lineLast : ''
                        }`}
                        onClick={() => onOpen('deliveries')}
                      >
                        <span>
                          <span className={styles.dest}>{row.eventName}</span> ·{' '}
                          {channelLabel(row.channel)} · {deliveryKindLabel(row.kind)} ·{' '}
                          <span className={sent ? undefined : styles.error}>
                            {sent ? 'sent' : deliveryStatusWord(row.status)}
                          </span>{' '}
                          <span className={styles.tail}>
                            {deliveryDate(row, formatInstantDate)}
                            {sent && readState ? ` · ${readState}` : ''}
                          </span>
                        </span>
                      </Button>
                    </li>
                  );
                })}
              </ul>
            </>
          ) : null}

          {mutes.length > 0 || blocks.length > 0 ? (
            <>
              <h3 className={`${styles.subhead} ${styles.restricted}`}>Mutes &amp; blocks</h3>
              <ul className={styles.list}>
                {mutes.map((row) => (
                  <li key={row.id}>
                    <Link className={styles.line} to={detailHref}>
                      <span className={styles.dest}>{muteScopeLine(row, MUTE_KIND_LABELS)}</span>{' '}
                      <span className={styles.tail}>
                        — ends {formatInstantDate(row.expiresAt)} ·{' '}
                        {preferenceAuthorisationLabel(row)}
                      </span>
                    </Link>
                  </li>
                ))}
                {blocks.map((row) => (
                  <li key={row.id}>
                    <Link className={styles.line} to={detailHref}>
                      <span className={styles.dest}>
                        {row.channel ? channelLabel(row.channel) : '—'} blocked
                      </span>{' '}
                      <span className={styles.tail}>
                        — ends {formatInstantDate(row.expiresAt)} ·{' '}
                        {preferenceAuthorisationLabel(row)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          ) : null}

          {settings ? (
            <>
              <h3 className={styles.subhead}>Settings</h3>
              <div className={styles.line}>
                <span>Quiet hours</span>{' '}
                <span className={styles.tail}>- {quietWindow} · set in USSD</span>
              </div>
              <div className={`${styles.line} ${styles.lineLast}`}>
                <span>Life-event notices</span>{' '}
                <span className={styles.tail}>
                  - {settings.lifeEventOptOut === true ? "Off, at the member's request" : 'On'}
                </span>
              </div>
            </>
          ) : null}
        </>
      )}
    </section>
  );
}

function quietHoursLabel(from: string | null, hours: number | null): string | null {
  if (!from || hours === null || hours === undefined) return 'Off';
  const [hour, minute] = from.split(':').map(Number);
  if (hour === undefined || minute === undefined || Number.isNaN(hour) || Number.isNaN(minute)) {
    return 'Off';
  }
  const endHour = (hour + hours) % 24;
  const fmt = (h: number, m: number) =>
    `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  return `${fmt(hour, minute)}-${fmt(endHour, minute)}, church time · held, never dropped`;
}
