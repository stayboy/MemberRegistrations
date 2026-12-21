import {
  Badge,
  Button,
  Dropdown,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Popover,
  PopoverSurface,
  PopoverTrigger,
  Menu,
  MenuItem,
  MenuList,
  MenuPopover,
  MenuTrigger,
  SearchBox,
  Switch,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Tooltip,
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import {
  AddRegular,
  ArrowClockwiseRegular,
  DismissRegular,
  MoreHorizontalRegular,
  OpenRegular,
  SearchRegular,
} from '@fluentui/react-icons';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { isUnauthorized } from '../api/errors';
import {
  listMembers,
  restoreMember,
  type MemberSummary,
  type MemberStatus,
  type SubscriptionSummary,
} from '../api/members';
import { listSeries } from '../api/series';
import { useSession } from '../auth/SessionProvider';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { ContactsDialog } from '../components/ContactsDialog';
import { DialogShell } from '../components/DialogShell';
import { MemberAvatar } from '../components/MemberAvatar';
import { PageFrame } from '../components/PageFrame';
import { usePublishPageContext } from '../assistant/page-context';
import { routePatternForPath } from '../assistant/routes';
import {
  attendanceDescription,
  contactLabel,
  formatAttendance,
  memberInitials,
  memberLabel,
  memberName,
  subscriptionDescription,
  subscriptionLabel,
} from '../format/member';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { FindByContactDialog } from './FindByContactDialog';

const PAGE_SIZE = 25;
const SEARCH_DEBOUNCE_MS = 300;

const useStyles = makeStyles({
  page: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalL,
    width: '100%',
  },
  toolbar: {
    display: 'flex',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
    alignItems: 'center',
  },
  search: {
    flex: '1 1 280px',
    minWidth: '240px',
    maxWidth: '440px',
  },
  statusFilter: {
    minWidth: '150px',
  },
  seriesFilter: {
    minWidth: '200px',
  },
  chip: {
    display: 'inline-flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    paddingInlineStart: tokens.spacingHorizontalS,
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusCircular,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  panel: {
    ...shorthands.border('1px', 'solid', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
    overflow: 'hidden',
  },
  tableWrap: {
    overflowX: 'auto',
  },
  table: {
    minWidth: '960px',
  },
  state: {
    display: 'flex',
    justifyContent: 'center',
    padding: tokens.spacingVerticalXXL,
    ...shorthands.border('1px', 'dashed', tokens.colorNeutralStroke2),
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground2,
  },
  memberCell: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalM,
    minWidth: '220px',
  },
  nameRow: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
    flexWrap: 'wrap',
  },
  memberLink: {
    color: tokens.colorNeutralForeground1,
    fontWeight: tokens.fontWeightSemibold,
    textDecoration: 'none',
    ':hover': { textDecoration: 'underline', color: tokens.colorBrandForeground1 },
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  memberNo: {
    color: tokens.colorNeutralForeground3,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
  },
  pills: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    flexWrap: 'wrap',
  },
  pillTrigger: {
    display: 'inline-flex',
    borderRadius: tokens.borderRadiusMedium,
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  ministries: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalXS,
    flexWrap: 'wrap',
  },
  attendanceTrigger: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    minWidth: '118px',
    borderRadius: tokens.borderRadiusMedium,
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  attendanceText: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground1,
    whiteSpace: 'nowrap',
  },
  attendanceTrack: {
    display: 'block',
    width: '100%',
    height: '3px',
    backgroundColor: tokens.colorNeutralBackground4,
    borderRadius: tokens.borderRadiusCircular,
    overflow: 'hidden',
  },
  attendanceFill: {
    display: 'block',
    height: '100%',
    backgroundColor: tokens.colorBrandBackground,
  },
  statusText: {
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
    whiteSpace: 'nowrap',
    ':focus-visible': {
      outline: `2px solid ${tokens.colorStrokeFocus2}`,
      outlineOffset: '2px',
    },
  },
  footer: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
    flexWrap: 'wrap',
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    ...shorthands.borderTop('1px', 'solid', tokens.colorNeutralStroke2),
    backgroundColor: tokens.colorNeutralBackground2,
  },
  footerActions: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  restoreContent: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    maxHeight: '320px',
    overflowY: 'auto',
  },
  restoreList: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    gap: tokens.spacingVerticalXS,
  },
  empty: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingVerticalXXL,
    textAlign: 'center',
  },
  emptyTitle: {
    fontWeight: tokens.fontWeightSemibold,
  },
  visuallyHidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    margin: '-1px',
    padding: 0,
    overflow: 'hidden',
    clip: 'rect(0 0 0 0)',
    whiteSpace: 'nowrap',
    border: 0,
  },
  popoverList: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    margin: 0,
    padding: 0,
    listStyleType: 'none',
    maxWidth: '320px',
  },
});

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Check the API connection and try again.';
}

function SubscriptionsCell({ subscriptions }: { subscriptions?: readonly SubscriptionSummary[] }) {
  const styles = useStyles();

  if (!subscriptions || subscriptions.length === 0) {
    return <Text className={styles.muted}>—</Text>;
  }

  const visible = subscriptions.slice(0, 2);
  const hidden = subscriptions.length - visible.length;

  return (
    <div className={styles.pills}>
      {visible.map((subscription) => {
        const description = subscriptionDescription(subscription);
        return (
          <Tooltip key={subscription.id} content={description} relationship="description" withArrow>
            <span className={styles.pillTrigger} role="note" tabIndex={0} aria-label={description}>
              <Badge
                appearance="outline"
                color={subscription.kind === 'life_insurance' ? 'brand' : 'informative'}
                size="small"
              >
                {subscriptionLabel(subscription.kind)}
              </Badge>
            </span>
          </Tooltip>
        );
      })}
      {hidden > 0 ? (
        <Popover withArrow>
          <PopoverTrigger disableButtonEnhancement>
            <Button
              size="small"
              appearance="transparent"
              aria-label={`${hidden} more subscriptions`}
            >
              +{hidden}
            </Button>
          </PopoverTrigger>
          <PopoverSurface>
            <ul className={styles.popoverList}>
              {subscriptions.slice(visible.length).map((subscription) => (
                <li key={subscription.id}>
                  <Text weight="semibold">{subscriptionLabel(subscription.kind)}</Text>{' '}
                  <Text size={200}>{subscriptionDescription(subscription)}</Text>
                </li>
              ))}
            </ul>
          </PopoverSurface>
        </Popover>
      ) : null}
    </div>
  );
}

function AttendanceCell({
  summary,
  hasSeries,
}: {
  summary: MemberSummary['attendance'];
  hasSeries: boolean;
}) {
  const styles = useStyles();

  if (!hasSeries) return <Text className={styles.muted}>—</Text>;

  const description = attendanceDescription(summary);
  const percent =
    summary && summary.expected > 0
      ? Math.min(100, Math.round((summary.attended / summary.expected) * 100))
      : 0;

  return (
    <Tooltip content={description} relationship="description" withArrow>
      <span className={styles.attendanceTrigger} role="note" tabIndex={0} aria-label={description}>
        <span className={styles.attendanceText}>{formatAttendance(summary)}</span>
        <span className={styles.attendanceTrack} aria-hidden="true">
          <span className={styles.attendanceFill} style={{ width: `${percent}%` }} />
        </span>
      </span>
    </Tooltip>
  );
}

function StatusCell({ member }: { member: MemberSummary }) {
  const styles = useStyles();
  const { formatInstant, formatInstantTitle } = useDateTimeFormat();
  const label = member.archivedAt ? 'Archived' : 'Active';
  const archivedAt = member.archivedAt ? formatInstant(member.archivedAt) : '';
  const detail = member.archivedAt ? `Archived ${archivedAt}` : 'Active member';

  return (
    <Tooltip content={detail} relationship="description" withArrow>
      <span
        className={styles.statusText}
        role="note"
        tabIndex={0}
        aria-label={`${label}: ${detail}`}
        title={formatInstantTitle(member.archivedAt)}
      >
        {label}
      </span>
    </Tooltip>
  );
}

export function MembersPage({ defaultStatus = 'active' }: { defaultStatus?: MemberStatus }) {
  const styles = useStyles();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';

  const [searchParams, setSearchParams] = useSearchParams();
  const status: MemberStatus =
    (searchParams.get('status') ?? defaultStatus) === 'archived' ? 'archived' : 'active';
  const seriesId = searchParams.get('seriesId') ?? '';
  const [searchText, setSearchText] = useState(() => searchParams.get('q') ?? '');
  const debouncedSearch = useDebouncedValue(searchText.trim(), SEARCH_DEBOUNCE_MS);
  const [contactsFor, setContactsFor] = useState<MemberSummary | null>(null);
  const [findByContactOpen, setFindByContactOpen] = useState(false);
  // Read once: the report link seeds the filter; afterwards the chip owns it.
  const [unassigned, setUnassigned] = useState(() => searchParams.get('unassigned') === 'true');
  const queryClient = useQueryClient();
  const [restoreFor, setRestoreFor] = useState<MemberSummary | null>(null);
  const [restorePickerOpen, setRestorePickerOpen] = useState(false);
  const [restorePick, setRestorePick] = useState<string | null>(null);
  const [restoreError, setRestoreError] = useState<string | null>(null);
  const restoreReturnFocus = useRef<(() => void) | null>(null);

  const restoreMutation = useMutation({
    mutationFn: (memberNo: string) => restoreMember(baseUrl, token, memberNo),
  });
  usePublishPageContext(
    status === 'archived'
      ? {
          routePattern: routePatternForPath(pathname) ?? '/members',
          verification: null,
          archived: true,
          hasUnprovenContact: false,
          confirmed: false,
        }
      : null,
    {
      'restore-member': (returnFocus) => {
        restoreReturnFocus.current = returnFocus ?? null;
        setRestorePick(null);
        setRestoreError(null);
        setRestorePickerOpen(true);
      },
    },
  );

  const setParam = useCallback(
    (key: string, value: string | null) => {
      setSearchParams(
        (current) => {
          const next = new URLSearchParams(current);
          if (value) next.set(key, value);
          else next.delete(key);
          return next;
        },
        { replace: true },
      );
    },
    [setSearchParams],
  );

  // Keep a shareable, restorable filtered view in the URL (FR-20).
  useEffect(() => {
    if ((searchParams.get('q') ?? '') === debouncedSearch) return;
    setParam('q', debouncedSearch || null);
  }, [debouncedSearch, searchParams, setParam]);

  const membersQuery = useInfiniteQuery({
    queryKey: ['members', baseUrl, status, unassigned, debouncedSearch, seriesId],
    queryFn: ({ pageParam, signal }) =>
      listMembers(baseUrl, token, {
        q: debouncedSearch || undefined,
        status,
        unassigned: unassigned || undefined,
        includeAttendance: Boolean(seriesId),
        seriesId: seriesId || undefined,
        limit: PAGE_SIZE,
        cursor: pageParam || undefined,
        signal,
      }),
    initialPageParam: '',
    getNextPageParam: (lastPage) => lastPage.nextCursor ?? undefined,
    enabled: Boolean(token),
  });

  const seriesQuery = useQuery({
    queryKey: ['series', baseUrl],
    queryFn: ({ signal }) => listSeries(baseUrl, token, { signal }),
    enabled: Boolean(token),
    staleTime: 5 * 60_000,
  });

  useEffect(() => {
    if (isUnauthorized(membersQuery.error) || isUnauthorized(seriesQuery.error)) {
      void signOut();
    }
  }, [membersQuery.error, seriesQuery.error, signOut]);

  // The API pages forward by cursor, so the register keeps a page index over the pages it has already
  // fetched: Prev walks back through them, and Next fetches one more only when it must.
  const pageKey = [status, searchText, seriesId, unassigned ? 'unassigned' : ''].join('|');
  const [pageState, setPageState] = useState({ key: pageKey, index: 0 });
  const pageIndex = pageState.key === pageKey ? pageState.index : 0;
  const setPageIndex = (update: (index: number) => number) =>
    setPageState({ key: pageKey, index: update(pageIndex) });
  const pages = membersQuery.data?.pages ?? [];
  const currentPage = pages[Math.min(pageIndex, Math.max(pages.length - 1, 0))];
  const members = currentPage?.items ?? [];

  const archivedItems = membersQuery.data?.pages.flatMap((page) => page.items) ?? [];
  function returnRestoreFocus(): void {
    const cb = restoreReturnFocus.current;
    restoreReturnFocus.current = null;
    cb?.();
  }

  function runRestore(memberNo: string): void {
    setRestoreError(null);
    restoreMutation.mutate(memberNo, {
      onSuccess: () => {
        setRestoreFor(null);
        setRestorePickerOpen(false);
        setRestorePick(null);
        void queryClient.invalidateQueries({ queryKey: ['members', baseUrl] });
        returnRestoreFocus();
      },
      onError: (error: unknown) => {
        if (isUnauthorized(error)) {
          void signOut();
          return;
        }
        setRestoreError(
          error instanceof Error && error.message ? error.message : 'The restore failed.',
        );
      },
    });
  }
  const seriesOptions = seriesQuery.data ?? [];
  const selectedSeries = seriesOptions.find((series) => series.id === seriesId);

  const emptyTitle = debouncedSearch
    ? 'No members match'
    : unassigned
      ? 'No unassigned members'
      : status === 'archived'
        ? 'No archived members'
        : 'No members yet';
  const emptyBody = debouncedSearch
    ? 'Try a different name, member number or series.'
    : unassigned
      ? 'Every active member has an active shepherding assignment.'
      : status === 'archived'
        ? 'Archived registrations will appear here when a member is archived.'
        : 'Members will appear here once the register has been imported or a member is added.';

  return (
    <PageFrame
      sectionId="members"
      title="Members"
      submenu={status === 'archived' ? 'Archived' : 'All members'}
      description="Look up a registration, review attendance, ministries and coverage, or open a member record to make changes."
      actions={[
        {
          id: 'add-member',
          kind: 'verb',
          label: 'Add member',
          icon: <AddRegular />,
          onSelect: () => {
            navigate('/members/new');
          },
        },
        {
          id: 'refresh',
          kind: 'utility',
          label: 'Refresh',
          icon: <ArrowClockwiseRegular />,
          onSelect: () => {
            void membersQuery.refetch();
          },
          disabled: membersQuery.isFetching,
        },
      ]}
    >
      <div className={styles.page}>
        <div className={styles.toolbar}>
          <SearchBox
            className={styles.search}
            value={searchText}
            placeholder="Search name or member no."
            aria-label="Search members by name or member number"
            contentBefore={<SearchRegular />}
            onChange={(_, data) => setSearchText(data.value)}
          />

          <Switch
            className={styles.statusFilter}
            label="Archived"
            checked={status === 'archived'}
            onChange={(_, data) => {
              // The register has two views, not a third "all" one: the switch is the clearer control
              // for the same binary state, and the route keeps saying which view this is.
              const next: MemberStatus = data.checked ? 'archived' : 'active';
              const nextParams = new URLSearchParams(searchParams);
              nextParams.set('status', next);
              navigate({
                pathname: next === 'archived' ? '/members/archived' : '/members',
                search: nextParams.toString(),
              });
            }}
          />

          <Dropdown
            className={styles.seriesFilter}
            aria-label="Attendance series"
            value={selectedSeries?.name ?? 'All series'}
            selectedOptions={[seriesId]}
            onOptionSelect={(_, data) => {
              setParam('seriesId', data.optionValue || null);
            }}
          >
            <Option value="">All series</Option>
            {seriesOptions.map((series) => (
              <Option key={series.id} value={series.id}>
                {series.name}
              </Option>
            ))}
          </Dropdown>

          <Button
            appearance="secondary"
            icon={<SearchRegular />}
            onClick={() => setFindByContactOpen(true)}
          >
            Find by contact
          </Button>

          {unassigned ? (
            <span className={styles.chip}>
              <Badge appearance="tint" color="brand" size="medium">
                Unassigned
              </Badge>
              <Button
                size="small"
                appearance="transparent"
                icon={<DismissRegular />}
                aria-label="Remove Unassigned filter"
                onClick={() => {
                  setUnassigned(false);
                  setParam('unassigned', null);
                }}
              />
            </span>
          ) : null}
        </div>

        {membersQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Members could not be loaded</MessageBarTitle>
              {errorMessage(membersQuery.error)}
              <Button
                size="small"
                appearance="transparent"
                onClick={() => {
                  void membersQuery.refetch();
                }}
              >
                Retry
              </Button>
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {seriesQuery.isError ? (
          <MessageBar intent="warning">
            <MessageBarBody>
              <MessageBarTitle>Series unavailable</MessageBarTitle>
              The attendance filter could not load the series list. The grid still works without it.
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {membersQuery.isError ? null : (
          <section className={styles.panel} aria-label="Members">
            {membersQuery.isPending ? (
              <div className={styles.state}>
                <Spinner label="Loading members…" />
              </div>
            ) : members.length === 0 ? (
              <div className={styles.empty}>
                <Text className={styles.emptyTitle}>{emptyTitle}</Text>
                <Text size={200} className={styles.muted}>
                  {emptyBody}
                </Text>
              </div>
            ) : (
              <>
                <div className={styles.tableWrap}>
                  <Table className={styles.table} size="small" aria-label="Members">
                    <TableHeader>
                      <TableRow>
                        <TableHeaderCell>Member</TableHeaderCell>
                        <TableHeaderCell>Contacts</TableHeaderCell>
                        <TableHeaderCell>Ministries</TableHeaderCell>
                        <TableHeaderCell>Welfare &amp; Services</TableHeaderCell>
                        <TableHeaderCell>Attendance</TableHeaderCell>
                        <TableHeaderCell>Status</TableHeaderCell>
                        <TableHeaderCell>
                          <span className={styles.visuallyHidden}>Actions</span>
                        </TableHeaderCell>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {members.map((member) => {
                        const name = memberName(member);
                        const label = memberLabel(member);
                        return (
                          <TableRow key={member.memberNo}>
                            <TableCell>
                              <div className={styles.memberCell}>
                                <MemberAvatar
                                  memberNo={member.memberNo}
                                  photoUpdatedAt={member.photoUpdatedAt}
                                  name={name}
                                  initials={memberInitials(member)}
                                  size={32}
                                  data-testid={`member-avatar-${member.memberNo}`}
                                />
                                <div>
                                  <div className={styles.nameRow}>
                                    <Link
                                      className={styles.memberLink}
                                      to={`/members/${encodeURIComponent(member.memberNo)}`}
                                    >
                                      {label}
                                    </Link>
                                    {member.isPresbyter ? (
                                      <Tooltip
                                        content="Eligible to hold a shepherding roster"
                                        relationship="description"
                                      >
                                        <Badge
                                          appearance="tint"
                                          color="informative"
                                          size="small"
                                          role="note"
                                          tabIndex={0}
                                          aria-label="Presbyter: eligible to hold a shepherding roster"
                                        >
                                          Presbyter
                                        </Badge>
                                      </Tooltip>
                                    ) : null}
                                  </div>
                                  <Text size={200} className={styles.memberNo}>
                                    {member.memberNo}
                                  </Text>
                                </div>
                              </div>
                            </TableCell>
                            <TableCell>
                              <Button
                                size="small"
                                appearance="transparent"
                                aria-label={`${contactLabel(member.contactCount)} for ${label}`}
                                onClick={() => setContactsFor(member)}
                              >
                                {contactLabel(member.contactCount)}
                              </Button>
                            </TableCell>
                            <TableCell>
                              {member.ministries.length === 0 ? (
                                <Text className={styles.muted}>—</Text>
                              ) : (
                                <div className={styles.ministries}>
                                  {member.ministries.map((ministry) => (
                                    <Badge
                                      key={ministry.code}
                                      appearance="outline"
                                      color="informative"
                                      size="small"
                                      title={ministry.name}
                                    >
                                      {ministry.code}
                                    </Badge>
                                  ))}
                                </div>
                              )}
                            </TableCell>
                            <TableCell>
                              <SubscriptionsCell subscriptions={member.subscriptions} />
                            </TableCell>
                            <TableCell>
                              <AttendanceCell
                                summary={member.attendance}
                                hasSeries={seriesId.length > 0}
                              />
                            </TableCell>
                            <TableCell>
                              <StatusCell member={member} />
                            </TableCell>
                            <TableCell>
                              <Menu>
                                <MenuTrigger disableButtonEnhancement>
                                  <Button
                                    size="small"
                                    appearance="subtle"
                                    icon={<MoreHorizontalRegular />}
                                    aria-label={`More actions for ${label} (${member.memberNo})`}
                                  />
                                </MenuTrigger>
                                <MenuPopover>
                                  <MenuList>
                                    <MenuItem
                                      icon={<OpenRegular />}
                                      onClick={() => {
                                        navigate(`/members/${encodeURIComponent(member.memberNo)}`);
                                      }}
                                    >
                                      Open member
                                    </MenuItem>
                                    <MenuItem onClick={() => setContactsFor(member)}>
                                      Contacts
                                    </MenuItem>
                                    {member.archivedAt ? (
                                      <MenuItem onClick={() => setRestoreFor(member)}>
                                        Restore
                                      </MenuItem>
                                    ) : null}
                                  </MenuList>
                                </MenuPopover>
                              </Menu>
                            </TableCell>
                          </TableRow>
                        );
                      })}
                    </TableBody>
                  </Table>
                </div>
                <div className={styles.footer}>
                  <Text size={200} className={styles.muted}>
                    {members.length} {unassigned ? 'unassigned' : status}{' '}
                    {members.length === 1 ? 'member' : 'members'} on this page · cursor pagination
                  </Text>
                  <div className={styles.footerActions}>
                    {membersQuery.isFetchingNextPage ? <Spinner size="tiny" /> : null}
                    <Button
                      size="small"
                      disabled={pageIndex === 0}
                      onClick={() => {
                        setPageIndex((index) => Math.max(index - 1, 0));
                      }}
                    >
                      Prev
                    </Button>
                    <Button
                      size="small"
                      disabled={
                        membersQuery.isFetchingNextPage ||
                        (pageIndex >= pages.length - 1 && !membersQuery.hasNextPage)
                      }
                      onClick={() => {
                        if (pageIndex < pages.length - 1) {
                          setPageIndex((index) => index + 1);
                          return;
                        }
                        void membersQuery.fetchNextPage().then(() => {
                          setPageIndex((index) => index + 1);
                        });
                      }}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              </>
            )}
          </section>
        )}
      </div>

      <ContactsDialog
        member={contactsFor}
        open={contactsFor !== null}
        onOpenChange={(open) => {
          if (!open) setContactsFor(null);
        }}
        onOpenMember={(no) => navigate(`/members/${encodeURIComponent(no)}`)}
      />

      <FindByContactDialog open={findByContactOpen} onOpenChange={setFindByContactOpen} />

      <ConfirmDialog
        open={restoreFor !== null}
        title={`Restore ${restoreFor ? memberLabel(restoreFor) : 'this member'}?`}
        message={
          restoreError
            ? `The restore failed: ${restoreError}`
            : 'The member returns to the active register with their history intact. The record is reactivated only when you confirm.'
        }
        confirmLabel="Restore member"
        busy={restoreMutation.isPending}
        onConfirm={() => {
          if (restoreFor) runRestore(restoreFor.memberNo);
        }}
        onCancel={() => {
          setRestoreFor(null);
          returnRestoreFocus();
        }}
      />

      <DialogShell
        open={restorePickerOpen}
        title="Restore a Member"
        confirmLabel="Restore member"
        confirmDisabled={!restorePick}
        pending={restoreMutation.isPending}
        onConfirm={() => {
          if (restorePick) runRestore(restorePick);
        }}
        onCancel={() => {
          setRestorePickerOpen(false);
          setRestorePick(null);
          setRestoreError(null);
          returnRestoreFocus();
        }}
        contentClassName={styles.restoreContent}
      >
        <Text size={200}>
          Choose the archived member to restore. Nothing changes until you confirm.
        </Text>
        {restoreError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The member was not restored</MessageBarTitle>
              {restoreError}
            </MessageBarBody>
          </MessageBar>
        ) : null}
        <div className={styles.restoreList}>
          {archivedItems.length === 0 ? (
            <Text size={200}>No archived member is in view.</Text>
          ) : (
            archivedItems.map((member) => (
              <Button
                key={member.memberNo}
                appearance={restorePick === member.memberNo ? 'primary' : 'secondary'}
                aria-pressed={restorePick === member.memberNo}
                onClick={() => setRestorePick(member.memberNo)}
              >
                {memberLabel(member)}
              </Button>
            ))
          )}
        </div>
      </DialogShell>
    </PageFrame>
  );
}
