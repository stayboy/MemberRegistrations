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
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { isUnauthorized } from '../../api/errors';
import { listNotificationPreferences } from '../../api/notification-preferences';
import { useSession } from '../../auth/SessionProvider';
import { NotificationFilterBar } from '../../components/NotificationFilterBar';
import { PageFrame } from '../../components/PageFrame';
import { RowActionsMenu } from '../../components/RowActionsMenu';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import {
  MUTES_BLOCKS_PAGE_SIZE,
  groupPreferencesByMember,
  mutesBlocksPanelMeta,
  mutesBlocksPagerMeta,
  memberMatchesClass,
  preferenceClassCounts,
  preferenceClassFilterLabel,
  preferenceCoversLabel,
  preferenceIdentityLabel,
  PREFERENCE_CLASS_FILTERS,
  type PreferenceClassFilter,
} from '../../format/notification-preferences';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { AddPreferenceDialog } from './AddPreferenceDialog';

const useStyles = makeStyles({
  table: {
    minWidth: '760px',
  },
  identity: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: '190px',
    maxWidth: '320px',
  },
  name: {
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
    textDecoration: 'none',
    ':hover': { textDecoration: 'underline' },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  memberNo: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  badges: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalXS,
  },
  ends: {
    whiteSpace: 'nowrap',
  },
  pager: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    paddingTop: tokens.spacingVerticalS,
    ...{
      borderTop: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    },
  },
  pagerVerbs: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  footnote: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    margin: 0,
  },
  note: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    margin: 0,
  },
});

/**
 * The landing's own state, carried to the member's detail page and back again
 * (N-12): the back link restores the search, the chip and the page the officer
 * left, and a direct load with no router state returns to the plain landing.
 */
export interface MutesBlocksLandingState {
  readonly q: string;
  readonly chip: PreferenceClassFilter;
  readonly page: number;
}

function detailHref(memberNo: string): string {
  return `/notifications/mutes-blocks/${encodeURIComponent(memberNo)}`;
}

/**
 * Notifications → Mutes & blocks (N-12, FR-44; AC-54). The landing is a P-2
 * bar over a P-1 grid, **one row per member**:
 *
 * - **One unfiltered read.** The page sends one live read and filters it
 *   client-side, so every chip keeps a real count and the panel meta and the
 *   pager come from the same rows (N-12, OS-17).
 * - **The chips count members**, not preferences: Mutes and Blocks may exceed
 *   All, and the page says so beneath the grid.
 * - **No lift sits on the landing.** The trailing menu holds **Open member
 *   record** and **New mute or block for this member**; the lift is on the
 *   member's own detail page.
 */
export function MutesBlocksPage() {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const navigate = useNavigate();
  const location = useLocation();
  const { baseUrl, session, signOut } = useSession();
  const { formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';

  const landingState = (location.state ?? null) as MutesBlocksLandingState | null;

  const [searchText, setSearchText] = useState(landingState?.q ?? '');
  const [chip, setChip] = useState<PreferenceClassFilter>(landingState?.chip ?? 'all');
  const [page, setPage] = useState(landingState?.page ?? 1);
  const [createOpen, setCreateOpen] = useState(false);
  const [createMember, setCreateMember] = useState<{ memberNo: string; label: string } | null>(
    null,
  );

  const listQuery = useQuery({
    queryKey: ['notification-preferences', baseUrl],
    queryFn: ({ signal }) => listNotificationPreferences(baseUrl, token, signal),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (isUnauthorized(listQuery.error)) void signOut();
  }, [listQuery.error, signOut]);

  const rows = useMemo(() => listQuery.data?.items ?? [], [listQuery.data]);
  const groups = useMemo(() => groupPreferencesByMember(rows), [rows]);
  const counts = useMemo(() => preferenceClassCounts(groups), [groups]);

  const filtered = useMemo(() => {
    const needle = searchText.trim().toLowerCase();
    return groups.filter((group) => {
      if (!memberMatchesClass(group, chip)) return false;
      if (!needle) return true;
      return `${group.displayName} ${group.memberNo}`.toLowerCase().includes(needle);
    });
  }, [groups, chip, searchText]);

  const pages = Math.max(1, Math.ceil(filtered.length / MUTES_BLOCKS_PAGE_SIZE));
  const current = Math.min(page, pages);
  const visible = filtered.slice(
    (current - 1) * MUTES_BLOCKS_PAGE_SIZE,
    current * MUTES_BLOCKS_PAGE_SIZE,
  );

  const landingStateFor = (): MutesBlocksLandingState => ({
    q: searchText,
    chip,
    page: current,
  });

  function openCreate(member: { memberNo: string; label: string } | null): void {
    setCreateMember(member);
    setCreateOpen(true);
  }

  return (
    <PageFrame
      sectionId="notifications"
      title="Mutes & blocks"
      submenu="Mutes & blocks"
      description="Every live mute and channel block, who set it and when it ends, with the lift for a member who changes their mind."
      actions={[
        {
          id: 'refresh',
          kind: 'utility',
          label: 'Refresh',
          icon: <ArrowClockwiseRegular />,
          onSelect: () => {
            void listQuery.refetch();
          },
          disabled: listQuery.isFetching,
        },
        {
          id: 'new-preference',
          kind: 'verb',
          label: 'New mute or block',
          icon: <AddRegular />,
          onSelect: () => openCreate(null),
        },
      ]}
    >
      <div className={listStyles.page}>
        <NotificationFilterBar
          searchValue={searchText}
          onSearchChange={(value) => {
            setSearchText(value);
            setPage(1);
          }}
          searchPlaceholder="Search member or number"
          searchAriaLabel="Search mutes and blocks by member name or number"
          filters={PREFERENCE_CLASS_FILTERS.map((filter) => ({
            id: filter,
            label: preferenceClassFilterLabel(filter),
            count: counts[filter],
          }))}
          activeFilter={chip}
          onFilterChange={(id) => {
            setChip(id as PreferenceClassFilter);
            setPage(1);
          }}
          filterGroupLabel="Filter by class"
          selectedCountClassName={listStyles.chipCountSelected}
        />

        {listQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Mutes and blocks could not be loaded</MessageBarTitle>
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
        ) : null}

        <section className={listStyles.panel} aria-label="Live mutes and blocks">
          <div className={listStyles.panelHead}>
            <Text className={listStyles.panelTitle}>Live mutes and blocks</Text>
            <Text size={200} className={listStyles.muted}>
              {mutesBlocksPanelMeta(visible.length, filtered.length)}
            </Text>
          </div>

          {listQuery.isPending ? (
            <div className={listStyles.state}>
              <Spinner label="Loading mutes and blocks…" />
            </div>
          ) : visible.length === 0 ? (
            listQuery.isError ? null : (
              <div className={listStyles.empty}>
                <Text className={listStyles.emptyTitle}>
                  {searchText.trim()
                    ? 'No member matches this search'
                    : chip === 'all'
                      ? 'No live mutes or blocks'
                      : `No member has a ${preferenceClassFilterLabel(chip).toLowerCase()} row`}
                </Text>
                <Text size={200} className={listStyles.muted}>
                  {searchText.trim()
                    ? `Nothing matches “${searchText.trim()}”. Clear the search to see every member.`
                    : 'A mute or a block appears here the moment a member or an officer sets one.'}
                </Text>
              </div>
            )
          ) : (
            <>
              <div className={listStyles.tableWrap}>
                <Table className={styles.table} size="small" aria-label="Live mutes and blocks">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Member</TableHeaderCell>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Covers</TableHeaderCell>
                      <TableHeaderCell>Next to end</TableHeaderCell>
                      <TableHeaderCell>
                        <span className={listStyles.muted}>Actions</span>
                      </TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((group) => (
                      <TableRow key={group.memberNo}>
                        <TableCell>
                          <div className={styles.identity}>
                            <Link
                              className={styles.name}
                              to={detailHref(group.memberNo)}
                              state={landingStateFor()}
                            >
                              {preferenceIdentityLabel(group.displayName, group.gender, group.age)}
                            </Link>
                            <Text size={200} className={styles.memberNo}>
                              {group.memberNo}
                            </Text>
                          </div>
                        </TableCell>
                        <TableCell>
                          <div className={styles.badges}>
                            {group.mutes.length > 0 ? (
                              <Badge appearance="tint" size="small" color="subtle">
                                {`Muted ${group.mutes.length}`}
                              </Badge>
                            ) : null}
                            {group.blocks.length > 0 ? (
                              <Badge appearance="tint" size="small" color="warning">
                                {`Blocked ${group.blocks.length}`}
                              </Badge>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>{preferenceCoversLabel(group)}</TableCell>
                        <TableCell className={styles.ends}>
                          {formatInstantDate(group.nextToEnd)}
                        </TableCell>
                        <TableCell>
                          <RowActionsMenu
                            label={`Actions for ${group.displayName}`}
                            items={[
                              {
                                id: 'open-member',
                                label: 'Open member record',
                                onSelect: () => {
                                  navigate(`/members/${encodeURIComponent(group.memberNo)}`);
                                },
                              },
                              {
                                id: 'new-preference',
                                label: 'New mute or block for this member',
                                onSelect: () =>
                                  openCreate({
                                    memberNo: group.memberNo,
                                    label: `${group.memberNo} · ${preferenceIdentityLabel(
                                      group.displayName,
                                      group.gender,
                                      group.age,
                                    )}`,
                                  }),
                              },
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <div className={styles.pager}>
                <Text size={200} className={listStyles.muted}>
                  {mutesBlocksPagerMeta(current, pages, MUTES_BLOCKS_PAGE_SIZE)}
                </Text>
                <div className={styles.pagerVerbs}>
                  <Button
                    size="small"
                    disabled={current <= 1}
                    onClick={() => setPage(Math.max(1, current - 1))}
                  >
                    Previous
                  </Button>
                  <Button
                    size="small"
                    disabled={current >= pages}
                    onClick={() => setPage(Math.min(pages, current + 1))}
                  >
                    Next
                  </Button>
                </div>
              </div>
            </>
          )}
        </section>

        <p className={styles.footnote}>
          <b>A mute or block</b> ends by itself on its date. <b>Lifting one early</b> happens only
          at the member&apos;s own request; <b>the audit</b> keeps the actor, the method, the
          reference and the time.
        </p>
        <p className={styles.note}>
          The chips count members, not preferences, so Mutes and Blocks add up past All when a
          member carries both. The event card counts these and never lists the names: who declined
          one service is privacy, not an explanation. The named list is here and on the
          member&apos;s own record.
        </p>
      </div>

      <AddPreferenceDialog
        open={createOpen}
        fixedMemberNo={createMember?.memberNo ?? null}
        fixedMemberLabel={createMember?.label ?? null}
        liveRows={rows}
        onClose={() => setCreateOpen(false)}
        onCreated={(memberNo) => {
          setCreateOpen(false);
          navigate(detailHref(memberNo), { state: landingStateFor() });
        }}
      />
    </PageFrame>
  );
}
