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
import { AddRegular, ArchiveRegular, EditRegular } from '@fluentui/react-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { isUnauthorized } from '../../api/errors';
import {
  listChangeReasons,
  retireChangeReason,
  type NotificationChangeReason,
} from '../../api/notification-change';
import { useSession } from '../../auth/SessionProvider';
import { NotificationFilterBar } from '../../components/NotificationFilterBar';
import { PageFrame } from '../../components/PageFrame';
import { RowActionsMenu } from '../../components/RowActionsMenu';
import { useNotificationListStyles } from '../../components/notification-list-styles';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { ReasonEditorDialog } from './ReasonEditorDialog';
import {
  REASON_HEAD_BASE,
  REASON_STATE_FILTERS,
  reasonAboutLabel,
  reasonChannelsLine,
  reasonChannelsNote,
  reasonHeadMeta,
  reasonIsRetired,
  reasonMatchesSearch,
  reasonsForState,
  reasonsPanelMeta,
  reasonStateCounts,
  reasonStateFilterLabel,
  reasonStateLabel,
  type ReasonStateFilter,
} from '../../format/notification-reasons';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

const useStyles = makeStyles({
  // The drawing's seven columns: Reason, About, Channels, Used in, Last edited,
  // State and the trailing kebab.
  table: {
    minWidth: '920px',
    tableLayout: 'fixed',
  },
  cellStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '1px',
  },
  // The `cell-stack small` line of drawing 50.
  note: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
    lineHeight: tokens.lineHeightBase100,
  },
  nowrap: {
    whiteSpace: 'nowrap',
  },
  count: {
    fontVariantNumeric: 'tabular-nums',
  },
  footnote: {
    margin: 0,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
});

/**
 * What slice 3's `ReasonEditorDialog` opens on (Q3): **New** carries no reason,
 * **Edit** carries the row it names.
 */
export interface ReasonEditorRequest {
  readonly mode: 'new' | 'edit';
  readonly reason: NotificationChangeReason | null;
}

export interface ReasonsPageProps {
  /**
   * The editor seam. The page owns the request state: **New reason** and a
   * row's **Edit** set it, and the renderer mounts the `ReasonEditorDialog`
   * over the page with that request and the close callback. Closing refetches
   * the catalogue, so the row a save wrote (or the row a create added) is drawn
   * on the same response the chips count.
   *
   * Slice 3 mounts the real dialog by default; a test may pass its own renderer
   * to observe the seam without the dialog's own reads.
   */
  readonly renderEditor?: (request: ReasonEditorRequest, onClose: () => void) => ReactNode;
}

/** The real editor behind the seam: one dialog for a create and an edit. */
function mountReasonEditor(request: ReasonEditorRequest, onClose: () => void): ReactNode {
  return (
    <ReasonEditorDialog
      // A new mount per open, so a second open never inherits the first draft.
      key={request.reason?.id ?? 'new'}
      mode={request.mode}
      reason={request.reason}
      onClose={onClose}
    />
  );
}

/**
 * Notifications → Reasons (FR-83, AC-105; drawing 50).
 *
 * - **One unfiltered read.** The page sends no parameter: the search filters
 *   label and body client-side, and the All/Live/Retired chips, the head meta
 *   and the panel meta all come from the same response.
 * - **Retire is immediate** (Q6): the row menu's destructive verb writes and
 *   refetches, and the row stays - retired, Edit-only. A refusal banners above
 *   the grid and the row keeps its state.
 * - **The read's failure claims nothing** (drawing 79): no bar, no chips, no
 *   counts; the panel holds the MessageBar and its retry.
 */
export function ReasonsPage({ renderEditor }: ReasonsPageProps = {}) {
  const styles = useStyles();
  const listStyles = useNotificationListStyles();
  const { baseUrl, session, signOut } = useSession();
  const { formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';

  const [searchText, setSearchText] = useState('');
  const [chip, setChip] = useState<ReasonStateFilter>('all');
  const [retireFailure, setRetireFailure] = useState<WriteFailure | null>(null);
  const [editor, setEditor] = useState<ReasonEditorRequest | null>(null);

  const listQuery = useQuery({
    queryKey: ['notification-change-reasons', baseUrl],
    queryFn: ({ signal }) => listChangeReasons(baseUrl, token, signal),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (isUnauthorized(listQuery.error)) void signOut();
  }, [listQuery.error, signOut]);

  const rows = useMemo(() => listQuery.data?.reasons ?? [], [listQuery.data]);
  const fromScratchCount = listQuery.data?.fromScratchCount ?? 0;
  const counts = useMemo(() => reasonStateCounts(rows), [rows]);
  const q = searchText.trim();
  const visible = useMemo(
    () => reasonsForState(rows, chip).filter((reason) => reasonMatchesSearch(reason, q)),
    [rows, chip, q],
  );

  const retire = useMutation({
    mutationFn: (id: string) => retireChangeReason(baseUrl, token, id),
    onSuccess: async () => {
      setRetireFailure(null);
      await listQuery.refetch();
    },
    onError: (error) => {
      setRetireFailure(writeFailure(error, 'The reason could not be retired'));
    },
  });

  /** A create or edit lands here: the write's row is redrawn from a fresh read. */
  function closeEditor(): void {
    setEditor(null);
    void listQuery.refetch();
  }

  function emptyTitle(): string {
    if (q) return 'No reason matches';
    if (chip === 'retired') return 'No retired reasons';
    if (chip === 'live') return 'No live reasons';
    return 'No reasons yet';
  }

  function emptyBody(): ReactNode {
    if (q) {
      return `No reason's label or body carries "${q}". The chips still count the whole catalogue.`;
    }
    if (chip !== 'all') return 'Choose another filter to see the rest of the catalogue.';
    return (
      <>
        A reason is the drafting aid for a change notice: one sentence the notice starts from, with
        the event&apos;s own values filled in. Choose <strong>New reason</strong> to write the first
        one.
      </>
    );
  }

  return (
    <PageFrame
      sectionId="notifications"
      title="Change reasons"
      submenu="Reasons"
      // Drawing 50's meta is the read's own counts; while it is pending or has
      // failed the line is the base sentence alone (drawing 79).
      description={listQuery.isSuccess ? reasonHeadMeta(rows, fromScratchCount) : REASON_HEAD_BASE}
      actions={[
        {
          id: 'new-reason',
          kind: 'verb',
          label: 'New reason',
          icon: <AddRegular />,
          primary: true,
          onSelect: () => setEditor({ mode: 'new', reason: null }),
        },
      ]}
    >
      <div className={listStyles.page}>
        {/* AC-106's rule for a failed read: no counts are claimed, so no bar is drawn. */}
        {listQuery.isSuccess ? (
          <NotificationFilterBar
            searchValue={searchText}
            onSearchChange={setSearchText}
            searchPlaceholder="Search reasons"
            searchAriaLabel="Search reasons by label or body"
            filters={REASON_STATE_FILTERS.map((filter) => ({
              id: filter,
              label: reasonStateFilterLabel(filter),
              count: counts[filter],
            }))}
            activeFilter={chip}
            onFilterChange={(id) => setChip(id as ReasonStateFilter)}
            filterGroupLabel="Filter by state"
            selectedCountClassName={listStyles.chipCountSelected}
          />
        ) : null}

        {retireFailure ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>{retireFailure.title}</MessageBarTitle>
              {retireFailure.message}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => setRetireFailure(null)}
                >
                  Dismiss
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        <section className={listStyles.panel} aria-label="Change reasons">
          <div className={listStyles.panelHead}>
            <Text className={listStyles.panelTitle}>Reasons</Text>
            <Text size={200} className={listStyles.muted}>
              {listQuery.isSuccess
                ? reasonsPanelMeta(visible.length, rows.length, counts.live)
                : ''}
            </Text>
          </div>

          {listQuery.isPending ? (
            <div className={listStyles.state}>
              <Spinner label="Loading reasons…" />
            </div>
          ) : listQuery.isError ? (
            // Drawing 79: the failure is the panel's whole body, and Retry is the
            // only verb it claims.
            <MessageBar intent="error">
              <MessageBarBody>
                <MessageBarTitle>The reasons could not be read.</MessageBarTitle>
                Nothing is listed, counted or filtered until the read succeeds.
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
          ) : visible.length === 0 ? (
            <div className={listStyles.empty}>
              <Text className={listStyles.emptyTitle}>{emptyTitle()}</Text>
              <Text size={200} className={listStyles.muted}>
                {emptyBody()}
              </Text>
            </div>
          ) : (
            <div className={listStyles.tableWrap}>
              <Table className={styles.table} size="small" aria-label="Change reasons">
                <colgroup>
                  <col style={{ width: '27%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '26%' }} />
                  <col style={{ width: '8%' }} />
                  <col style={{ width: '12%' }} />
                  <col style={{ width: '10%' }} />
                  <col style={{ width: '7%' }} />
                </colgroup>
                <TableHeader>
                  <TableRow>
                    <TableHeaderCell>Reason</TableHeaderCell>
                    <TableHeaderCell>About</TableHeaderCell>
                    <TableHeaderCell>Channels it drafts</TableHeaderCell>
                    <TableHeaderCell>Used in</TableHeaderCell>
                    <TableHeaderCell>Last edited</TableHeaderCell>
                    <TableHeaderCell>State</TableHeaderCell>
                    <TableHeaderCell>
                      <span className={listStyles.muted}>Actions</span>
                    </TableHeaderCell>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {visible.map((reason) => {
                    const retired = reasonIsRetired(reason);
                    return (
                      <TableRow key={reason.id}>
                        <TableCell>
                          <strong>{reason.label}</strong>
                        </TableCell>
                        <TableCell>{reasonAboutLabel(reason.about)}</TableCell>
                        <TableCell>
                          <div className={styles.cellStack}>
                            <span>{reasonChannelsLine(reason)}</span>
                            <span className={styles.note}>{reasonChannelsNote(reason)}</span>
                          </div>
                        </TableCell>
                        <TableCell className={styles.count}>{reason.usedInCount}</TableCell>
                        <TableCell className={styles.nowrap}>
                          {formatInstantDate(reason.updatedAt) || '—'}
                        </TableCell>
                        <TableCell>
                          <Badge
                            appearance="tint"
                            color={retired ? 'subtle' : 'success'}
                            size="small"
                          >
                            {reasonStateLabel(reason)}
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <RowActionsMenu
                            label={`Actions for ${reason.label}`}
                            items={[
                              {
                                id: 'edit',
                                label: 'Edit',
                                icon: <EditRegular />,
                                onSelect: () => setEditor({ mode: 'edit', reason }),
                              },
                              // Q6: the destructive verb is offered while the row
                              // is live, and last, after the menu's separator.
                              ...(retired
                                ? []
                                : [
                                    {
                                      id: 'retire',
                                      label: 'Retire',
                                      icon: <ArchiveRegular />,
                                      destructive: true,
                                      disabled: retire.isPending,
                                      onSelect: () => retire.mutate(reason.id),
                                    },
                                  ]),
                            ]}
                          />
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          {listQuery.isSuccess ? (
            <p className={styles.footnote}>
              <strong>Used in</strong> counts the notices whose text came from the reason. A retired
              reason is not offered in the composer and still reads on every notice it sent: the
              notice stores the text that went out, so editing a reason never rewrites history.
            </p>
          ) : null}
        </section>
      </div>

      {editor ? (renderEditor ?? mountReasonEditor)(editor, closeEditor) : null}
    </PageFrame>
  );
}
