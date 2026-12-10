import {
  Badge,
  Button,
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
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { AddRegular, ArrowClockwiseRegular } from '@fluentui/react-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { problemCode } from '../../api/errors';
import {
  getMemberNotificationSettings,
  liftNotificationBlock,
  liftNotificationMute,
  type NotificationAuthorisationPair,
  type NotificationPreferenceRow,
} from '../../api/notification-preferences';
import { useSession } from '../../auth/SessionProvider';
import { PageFrame } from '../../components/PageFrame';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import {
  memberPreferencesSummary,
  preferenceIdentityLabel,
  preferenceScopeLabel,
  preferenceScopeWithKindLabel,
  preferenceSourceLabel,
  preferenceStatusLabel,
} from '../../format/notification-preferences';
import { writeFailure } from '../../format/write-errors';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { AddPreferenceDialog } from './AddPreferenceDialog';
import { LiftPreferenceDialog } from './LiftPreferenceDialog';
import type { MutesBlocksLandingState } from './MutesBlocksPage';

const useStyles = makeStyles({
  back: {
    display: 'inline-flex',
    alignItems: 'center',
    color: tokens.colorBrandForeground1,
    textDecoration: 'none',
    fontSize: tokens.fontSizeBase200,
    ':hover': { textDecoration: 'underline' },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  table: {
    minWidth: '640px',
  },
  number: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase300,
  },
  status: {
    whiteSpace: 'nowrap',
  },
  ends: {
    whiteSpace: 'nowrap',
  },
  note: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/**
 * One member's live preferences (N-12, FR-44, FR-50; AC-54). The canonical
 * list a lift acts on: the member's own mutes and channel blocks, each with its
 * status, scope or channel, end date and how it was set, and its own
 * `Unmute`/`Unblock`.
 *
 * The head falls back to `displayName` when no live row supplies a gender or an
 * age, because the settings read carries the identity only as a name.
 */
export function MutesBlocksMemberPage() {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const { memberNo = '' } = useParams();
  const location = useLocation();
  const { baseUrl, session } = useSession();
  const { formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';

  const [notice, setNotice] = useState<{ title: string; message: string } | null>(null);
  const [liftTarget, setLiftTarget] = useState<NotificationPreferenceRow | null>(null);
  const [liftError, setLiftError] = useState<string | null>(null);
  const [createOpen, setCreateOpen] = useState(false);

  const settingsQuery = useQuery({
    queryKey: ['notification-settings', baseUrl, memberNo],
    queryFn: ({ signal }) => getMemberNotificationSettings(baseUrl, token, memberNo, signal),
    enabled: Boolean(token) && memberNo.length > 0,
  });

  const settings = settingsQuery.data;
  const rows: NotificationPreferenceRow[] = [
    ...(settings?.mutes ?? []),
    ...(settings?.blocks ?? []),
  ];

  const lift = useMutation({
    mutationFn: async ({
      row,
      pair,
    }: {
      row: NotificationPreferenceRow;
      pair: NotificationAuthorisationPair;
    }) => {
      if (row.kind === 'channel_block') {
        return liftNotificationBlock(baseUrl, token, memberNo, row.id, pair);
      }
      return liftNotificationMute(baseUrl, token, memberNo, row.id, pair);
    },
    onSuccess: async (_result, variables) => {
      setLiftTarget(null);
      setLiftError(null);
      await settingsQuery.refetch();
      setNotice({
        title: 'Preference lifted',
        message: `${preferenceIdentityLabel(
          settings?.displayName ?? memberNo,
          variables.row.gender,
          variables.row.age,
        )} no longer has the ${variables.row.kind === 'channel_block' ? 'block' : 'mute'} of ${preferenceScopeLabel(variables.row)}.`,
      });
    },
    onError: async (error) => {
      if (problemCode(error) === 'preference_not_live') {
        // The row is gone: the dialog closes, the page refetches and the
        // refusal is reported in the page's own banner (N-12, criterion 4).
        setLiftTarget(null);
        setLiftError(null);
        await settingsQuery.refetch();
        const failure = writeFailure(error, 'That preference has already ended');
        setNotice({ title: failure.title, message: failure.message });
        return;
      }
      // Any other failure keeps the dialog open, with the typed reference.
      setLiftError(writeFailure(error, 'The preference could not be lifted').message);
    },
  });

  const landingState = (location.state ?? null) as MutesBlocksLandingState | null;
  const identityLabel = preferenceIdentityLabel(
    settings?.displayName ?? memberNo,
    rows[0]?.gender ?? null,
    rows[0]?.age ?? null,
  );

  const group = {
    memberNo,
    displayName: settings?.displayName ?? memberNo,
    gender: rows[0]?.gender ?? null,
    age: rows[0]?.age ?? null,
    mutes: settings?.mutes ?? [],
    blocks: settings?.blocks ?? [],
    nextToEnd: null,
  };

  return (
    <PageFrame
      sectionId="notifications"
      title={identityLabel}
      submenu="Mutes & blocks"
      description={`${memberPreferencesSummary(group)} · the lift for each sits on its own row.`}
      actions={[
        {
          id: 'refresh',
          kind: 'utility',
          label: 'Refresh',
          icon: <ArrowClockwiseRegular />,
          onSelect: () => {
            void settingsQuery.refetch();
          },
          disabled: settingsQuery.isFetching,
        },
        {
          id: 'new-preference',
          kind: 'verb',
          label: 'New mute or block',
          icon: <AddRegular />,
          onSelect: () => setCreateOpen(true),
        },
      ]}
    >
      <div className={listStyles.page}>
        <Link
          className={styles.back}
          to="/notifications/mutes-blocks"
          state={landingState ?? undefined}
        >
          <span aria-hidden="true">← </span>Back to live mutes and blocks
        </Link>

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

        <section className={listStyles.panel} aria-label="Live mutes and blocks">
          <div className={listStyles.panelHead}>
            <Text className={listStyles.panelTitle}>Live mutes and blocks</Text>
            <Text size={200} className={listStyles.muted}>
              {`${rows.length} in view`}
            </Text>
          </div>

          {settingsQuery.isPending ? (
            <div className={listStyles.state}>
              <Spinner label="Loading preferences…" />
            </div>
          ) : settingsQuery.isError ? (
            <MessageBar intent="error">
              <MessageBarBody>
                <MessageBarTitle>Preferences could not be loaded</MessageBarTitle>
                {settingsQuery.error instanceof Error
                  ? settingsQuery.error.message
                  : 'Check the API connection and try again.'}
              </MessageBarBody>
              <MessageBarActions
                containerAction={
                  <Button
                    size="small"
                    appearance="transparent"
                    onClick={() => {
                      void settingsQuery.refetch();
                    }}
                  >
                    Retry
                  </Button>
                }
              />
            </MessageBar>
          ) : rows.length === 0 ? (
            <div className={listStyles.empty}>
              <Text className={listStyles.emptyTitle}>Nothing live for this member</Text>
              <Text size={200} className={listStyles.muted}>
                Every mute and channel block they set has ended or been lifted.
              </Text>
            </div>
          ) : (
            <div className={listStyles.tableWrap}>
              <Table
                className={styles.table}
                size="small"
                aria-label={`Live mutes and blocks for ${settings?.displayName ?? memberNo}`}
              >
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Status</TableHeaderCell>
                    <TableHeaderCell>Scope or channel</TableHeaderCell>
                    <TableHeaderCell>How it was set</TableHeaderCell>
                    <TableHeaderCell>Ends</TableHeaderCell>
                    <TableHeaderCell>
                      <span className={listStyles.muted}>Actions</span>
                    </TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {rows.map((row) => (
                    <TableRow key={row.id}>
                      <TableCell className={styles.status}>
                        <Badge
                          appearance="tint"
                          size="small"
                          color={row.kind === 'channel_block' ? 'warning' : 'subtle'}
                        >
                          {preferenceStatusLabel(row)}
                        </Badge>
                      </TableCell>
                      <TableCell>{preferenceScopeWithKindLabel(row)}</TableCell>
                      <TableCell>{preferenceSourceLabel(row)}</TableCell>
                      <TableCell className={styles.ends}>
                        {formatInstantDate(row.expiresAt)}
                      </TableCell>
                      <TableCell>
                        <Button
                          size="small"
                          onClick={() => {
                            setLiftError(null);
                            setLiftTarget(row);
                          }}
                        >
                          {row.kind === 'channel_block' ? 'Unblock' : 'Unmute'}
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}

          <Text size={200} className={styles.note}>
            The lift records the actor, the method, the reference and the time. Nothing already
            skipped is sent, and each preference ends by itself on its date.
          </Text>
        </section>
      </div>

      <LiftPreferenceDialog
        open={liftTarget !== null}
        row={liftTarget}
        memberLabel={identityLabel}
        memberNo={memberNo}
        pending={lift.isPending}
        error={liftError}
        onClose={() => {
          setLiftTarget(null);
          setLiftError(null);
        }}
        onConfirm={(pair) => {
          if (liftTarget) lift.mutate({ row: liftTarget, pair });
        }}
      />

      <AddPreferenceDialog
        open={createOpen}
        fixedMemberNo={memberNo}
        fixedMemberLabel={`${memberNo} · ${identityLabel}`}
        liveRows={rows}
        onClose={() => setCreateOpen(false)}
        onCreated={() => {
          setCreateOpen(false);
          void settingsQuery.refetch();
          setNotice({
            title: 'Preference saved',
            message: `${identityLabel}'s preference is live and will be listed here.`,
          });
        }}
      />
    </PageFrame>
  );
}
