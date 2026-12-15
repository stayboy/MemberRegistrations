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
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isUnauthorized } from '../../api/errors';
import { listNotificationPlans, type NotificationPlanListRow } from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { NotificationFilterBar } from '../../components/NotificationFilterBar';
import { PageFrame } from '../../components/PageFrame';
import { RowActionsMenu } from '../../components/RowActionsMenu';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import {
  PLAN_STATE_CHIP_LABELS,
  planEventSubLine,
  planNextSendCell,
  planStateCounts,
  planStateFilterLabel,
  planStateLabel,
  planStatusLine,
  planTemplateCell,
  plansPanelMeta,
  rowsForPlanState,
  type PlanStateFilter,
} from '../../format/notification-plans';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

/** The debounce the bar's search waits before it sends `q` (P-2, `useDebouncedValue`). */
const SEARCH_DEBOUNCE_MS = 300;

const useStyles = makeStyles({
  table: {
    minWidth: '980px',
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
  // The template's description sits beneath its name in one cell and clips to
  // **one** line (FR-97, AC-106: "as one line").
  description: {
    display: '-webkit-box',
    overflow: 'hidden',
    WebkitLineClamp: 1,
    WebkitBoxOrient: 'vertical',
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
 * Notifications → Plans (FR-97, AC-106).
 *
 * One row per active event, left-joined to its plan: an event that was never
 * revised still appears and reads **Not revised**. The search resolves
 * server-side and the state chips filter the rows the read returned, so every
 * chip keeps a real count and the panel's meta describes the same rows the
 * table draws. The page carries no authoring or destructive verb: Revise, Cancel
 * and Re-freeze live on the plan page.
 *
 * The landing carries **no coverage field** this round (FR-99, AC-109): coverage
 * lives on the event card and the plan page.
 */
export function PlansLandingPage() {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const { baseUrl, session, signOut } = useSession();
  const { formatDate, formatInstantDate } = useDateTimeFormat();
  const navigate = useNavigate();
  const token = session?.token ?? '';

  const [searchText, setSearchText] = useState('');
  const [state, setState] = useState<PlanStateFilter>('all');

  // The bar's search waits before it sends `q` (P-2, the shared debounce the
  // templates landing uses); the chips then filter the rows it answered.
  const searchQuery = useDebouncedValue(searchText.trim(), SEARCH_DEBOUNCE_MS);

  const plansQuery = useQuery({
    queryKey: ['notification-plans', baseUrl, searchQuery],
    queryFn: ({ signal }) =>
      listNotificationPlans(baseUrl, token, { q: searchQuery || undefined, signal }),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (isUnauthorized(plansQuery.error)) void signOut();
  }, [plansQuery.error, signOut]);

  const rows = useMemo(() => plansQuery.data?.items ?? [], [plansQuery.data]);
  const counts = useMemo(() => planStateCounts(rows), [rows]);
  const visible = useMemo(() => rowsForPlanState(rows, state), [rows, state]);
  const searching = searchQuery.length > 0;
  // AC-106: **No event matches** is the search's empty state alone. A search
  // that does match rows, with a chip that filters them all out, names the chip
  // instead (P3-13).
  const emptyTitle =
    rows.length === 0
      ? searching
        ? 'No event matches'
        : 'No active events'
      : `No ${planStateFilterLabel(state)} events`;
  const emptyDetail =
    rows.length === 0
      ? searching
        ? 'Clear the search to see every active event.'
        : 'An event appears here once it is active.'
      : 'Choose another filter to see the events that are here.';

  return (
    <PageFrame
      sectionId="notifications"
      title="Notification plans"
      submenu="Plans"
      description="A plan is what an event tells its audience, and when. One plan per event: a change is a revision, and it sends from then on. An event with no plan tells no one."
    >
      <div className={listStyles.page}>
        {plansQuery.isError ? (
          <MessageBar intent="warning">
            <MessageBarBody>
              <MessageBarTitle>Plans could not be loaded</MessageBarTitle>
              {plansQuery.error instanceof Error
                ? plansQuery.error.message
                : 'Check the API connection and try again.'}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => {
                    void plansQuery.refetch();
                  }}
                >
                  Retry
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        {/* AC-106: a failed read claims no counts - the chips render bare. */}
        <NotificationFilterBar
          searchValue={searchText}
          onSearchChange={setSearchText}
          searchPlaceholder="Search event"
          searchAriaLabel="Search plans by event name"
          filters={[
            { id: 'all', label: PLAN_STATE_CHIP_LABELS.all, count: counts.all },
            { id: 'in_force', label: PLAN_STATE_CHIP_LABELS.in_force, count: counts.in_force },
            {
              id: 'not_revised',
              label: PLAN_STATE_CHIP_LABELS.not_revised,
              count: counts.not_revised,
            },
            {
              id: 'cancelled',
              label: PLAN_STATE_CHIP_LABELS.cancelled,
              count: counts.cancelled,
            },
          ]}
          activeFilter={state}
          onFilterChange={(id) => setState(id as PlanStateFilter)}
          filterGroupLabel="Filter by plan state"
          selectedCountClassName={listStyles.chipCountSelected}
          hideCounts={plansQuery.isError}
        />

        <section className={listStyles.panel} aria-label="Plans">
          <div className={listStyles.panelHead}>
            <Text className={listStyles.panelTitle}>Plans</Text>
            <Text size={200} className={listStyles.muted}>
              {plansQuery.isError ? '' : plansPanelMeta(visible, rows.length)}
            </Text>
          </div>

          {plansQuery.isPending ? (
            <div className={styles.state}>
              <Spinner label="Loading plans…" />
            </div>
          ) : plansQuery.isError ? (
            <Text size={200} className={listStyles.muted}>
              No counts are shown while the read is failing.
            </Text>
          ) : visible.length === 0 ? (
            <div className={listStyles.empty}>
              <Text className={listStyles.emptyTitle}>{emptyTitle}</Text>
              <Text size={200} className={listStyles.muted}>
                {emptyDetail}
              </Text>
            </div>
          ) : (
            <>
              <div className={listStyles.tableWrap}>
                <Table className={styles.table} size="small" aria-label="Plans">
                  <colgroup>
                    <col style={{ width: '24%' }} />
                    <col style={{ width: '15%' }} />
                    <col style={{ width: '27%' }} />
                    <col style={{ width: '16%' }} />
                    <col style={{ width: '10%' }} />
                    <col style={{ width: '4%' }} />
                  </colgroup>
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Event</TableHeaderCell>
                      <TableHeaderCell>Plan</TableHeaderCell>
                      <TableHeaderCell>Template</TableHeaderCell>
                      <TableHeaderCell>Next send</TableHeaderCell>
                      <TableHeaderCell>Audience</TableHeaderCell>
                      <TableHeaderCell>
                        <span className={listStyles.muted}>Action</span>
                      </TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((row) => (
                      <PlanRow
                        key={row.eventId}
                        row={row}
                        formatDate={formatDate}
                        formatInstantDate={formatInstantDate}
                        onOpenEvent={(eventId) => {
                          navigate(`/events/${encodeURIComponent(eventId)}`);
                        }}
                      />
                    ))}
                  </TableBody>
                </Table>
              </div>

              <p className={styles.footnote}>
                A plan sends from its last revision until its event ends; cancelling stops it
                sooner. An archived event&apos;s plan leaves this list, and its history stays on the
                event.
              </p>
            </>
          )}
        </section>
      </div>
    </PageFrame>
  );
}

/**
 * One landing row. The **Event** cell is the row's identity link to the plan
 * page (P-1), so the trailing menu never repeats that navigation: it carries
 * **Open event** only (FR-97).
 */
function PlanRow({
  row,
  formatDate,
  formatInstantDate,
  onOpenEvent,
}: {
  readonly row: NotificationPlanListRow;
  readonly formatDate: (value: string | null | undefined) => string;
  readonly formatInstantDate: (value: string | null | undefined) => string;
  readonly onOpenEvent: (eventId: string) => void;
}) {
  const styles = useStyles();
  const statusLine = planStatusLine(row, formatInstantDate);
  const template = planTemplateCell(row);
  const nextSend = planNextSendCell(row, formatInstantDate);

  return (
    <TableRow>
      <TableCell>
        <div className={styles.cellStack}>
          <Link to={`/events/${encodeURIComponent(row.eventId)}/notifications`}>
            {row.eventName}
          </Link>
          <span className={styles.detail}>{planEventSubLine(row, formatDate)}</span>
        </div>
      </TableCell>
      <TableCell>
        <div className={styles.cellStack}>
          <Badge
            appearance="tint"
            size="small"
            color={
              row.state === 'in_force'
                ? 'success'
                : row.state === 'cancelled'
                  ? 'subtle'
                  : 'informative'
            }
          >
            {planStateLabel(row.state)}
          </Badge>
          {statusLine ? <span className={styles.detail}>{statusLine}</span> : null}
        </div>
      </TableCell>
      <TableCell>
        <div className={styles.cellStack}>
          <span>{template.heading}</span>
          {template.description ? (
            <span className={`${styles.detail} ${styles.description}`}>{template.description}</span>
          ) : null}
        </div>
      </TableCell>
      <TableCell>
        <div className={styles.cellStack}>
          <span>{nextSend.date}</span>
          {nextSend.kind ? <span className={styles.detail}>{nextSend.kind}</span> : null}
        </div>
      </TableCell>
      <TableCell>{row.audienceCount.toLocaleString()}</TableCell>
      <TableCell>
        <RowActionsMenu
          label={`Actions for ${row.eventName}`}
          items={[
            {
              id: 'open-event',
              label: 'Open event',
              onSelect: () => {
                onOpenEvent(row.eventId);
              },
            },
          ]}
        />
      </TableCell>
    </TableRow>
  );
}
