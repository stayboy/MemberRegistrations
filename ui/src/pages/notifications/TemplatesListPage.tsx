import {
  Badge,
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  SearchBox,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  ToggleButton,
} from '@fluentui/react-components';
import {
  AddRegular,
  ArchiveRegular,
  ArrowClockwiseRegular,
  SearchRegular,
} from '@fluentui/react-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ComponentProps } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { isUnauthorized } from '../../api/errors';
import {
  archiveNotificationTemplate,
  listNotificationTemplates,
  type NotificationTemplateListRow,
} from '../../api/notification-templates';
import { useSession } from '../../auth/SessionProvider';
import { PageFrame } from '../../components/PageFrame';
import { RowActionsMenu } from '../../components/RowActionsMenu';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import {
  archivedRowStateText,
  channelLabel,
  lastEditedText,
  scopeSummaryText,
  slotKindLabel,
  templateStateCounts,
  templateStateFilterLabel,
  templateStateLabel,
  templatesPanelMeta,
  TEMPLATE_STATE_FILTERS,
  type TemplateStateFilter,
} from '../../format/notifications';
import { useDebouncedValue } from '../../hooks/useDebouncedValue';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { useTemplateStyles } from './templates-styles';

type BadgeColor = ComponentProps<typeof Badge>['color'];

/** The debounce the bar's search waits before it sends `q` (P-2, `useDebouncedValue`). */
const SEARCH_DEBOUNCE_MS = 300;

function stateColor(state: NotificationTemplateListRow['state']): BadgeColor {
  if (state === 'ready') return 'success';
  if (state === 'archived') return 'subtle';
  return 'informative';
}

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Check the API connection and try again.';
}

function editorHref(row: NotificationTemplateListRow): string {
  return `/notifications/templates/${encodeURIComponent(row.id)}`;
}

/**
 * Notifications → Templates (FR-49, FR-77; drawing 38). The landing is a P-2
 * bar over a P-1 grid:
 *
 * - **One unfiltered read.** The page sends `q` and nothing else. `state` is
 *   never sent: a state-filtered request would collapse every other chip's
 *   count, so the chips filter the returned rows client-side and all four
 *   counts, the panel meta and the row count come from the same response.
 * - **The row's identity is its name.** The name links to the editor; the
 *   trailing menu holds **Archive** only (the drawing's `Edit` is a P-1
 *   duplicate); an archived row draws no trigger because its name still links
 *   and FR-75 keeps it editable.
 */
export function TemplatesListPage() {
  const styles = useTemplateStyles();
  const navigate = useNavigate();
  const { baseUrl, session, signOut } = useSession();
  const { formatInstant } = useDateTimeFormat();
  const token = session?.token ?? '';

  const [searchText, setSearchText] = useState('');
  const [chip, setChip] = useState<TemplateStateFilter>('all');
  const [archiveFailure, setArchiveFailure] = useState<WriteFailure | null>(null);

  const q = useDebouncedValue(searchText.trim(), SEARCH_DEBOUNCE_MS);

  const listQuery = useQuery({
    queryKey: ['notification-templates', baseUrl, q],
    queryFn: ({ signal }) =>
      listNotificationTemplates(baseUrl, token, { q: q || undefined, signal }),
    enabled: Boolean(token),
  });

  useEffect(() => {
    if (isUnauthorized(listQuery.error)) void signOut();
  }, [listQuery.error, signOut]);

  const rows = listQuery.data?.items ?? [];
  const total = listQuery.data?.total ?? 0;
  const counts = templateStateCounts(rows);
  const visible = chip === 'all' ? rows : rows.filter((row) => row.state === chip);

  const archive = useMutation({
    mutationFn: (id: string) => archiveNotificationTemplate(baseUrl, token, id),
    onSuccess: async () => {
      setArchiveFailure(null);
      await listQuery.refetch();
    },
    onError: (error) => {
      setArchiveFailure(writeFailure(error, 'The template could not be archived'));
    },
  });

  function emptyTitle(): string {
    if (q) return 'No template matches this search';
    if (chip !== 'all') return `No ${templateStateFilterLabel(chip).toLowerCase()} template`;
    return 'No templates yet';
  }

  function emptyBody(): string {
    if (q) return `Nothing matches “${q}”. Clear the search to see the whole library.`;
    if (chip !== 'all') {
      return 'Clear the state filter to see every template in the library.';
    }
    return 'New template creates the first one as a draft; it is listed here until you publish it.';
  }

  return (
    <PageFrame
      sectionId="notifications"
      title="Notification templates"
      submenu="Templates"
      description="The library a plan picks from: what each template applies to, the revisions in force and where every one still sends."
      actions={[
        {
          id: 'new-template',
          kind: 'verb',
          label: 'New template',
          icon: <AddRegular />,
          onSelect: () => navigate('/notifications/templates/new'),
        },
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
      ]}
    >
      <div className={styles.page}>
        {/* P-2: search first, then the landing's own filters, between the head and the panel. */}
        <div className={styles.bar}>
          <SearchBox
            className={styles.search}
            value={searchText}
            placeholder="Search name or description"
            aria-label="Search templates by name or description"
            contentBefore={<SearchRegular />}
            onChange={(_, data) => setSearchText(data.value)}
          />
          <div className={styles.chips} role="group" aria-label="Filter by state">
            {TEMPLATE_STATE_FILTERS.map((filter) => (
              <ToggleButton
                key={filter}
                size="small"
                checked={chip === filter}
                appearance={chip === filter ? 'primary' : 'outline'}
                onClick={() => setChip(filter)}
              >
                {templateStateFilterLabel(filter)}
                <span className={styles.chipCount}>{counts[filter]}</span>
              </ToggleButton>
            ))}
          </div>
        </div>

        {listQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Templates could not be loaded</MessageBarTitle>
              {errorMessage(listQuery.error)}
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

        {archiveFailure ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>{archiveFailure.title}</MessageBarTitle>
              {archiveFailure.message}
            </MessageBarBody>
            <MessageBarActions
              containerAction={
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => setArchiveFailure(null)}
                >
                  Dismiss
                </Button>
              }
            />
          </MessageBar>
        ) : null}

        <section className={styles.panel} aria-label="Notification templates">
          <div className={styles.panelHead}>
            <Text className={styles.panelTitle}>Templates</Text>
            <Text size={200} className={styles.muted}>
              {templatesPanelMeta(visible, total)}
            </Text>
          </div>

          {listQuery.isPending ? (
            <div className={styles.state}>
              <Spinner label="Loading templates…" />
            </div>
          ) : visible.length === 0 ? (
            // An error above owns the read's failure; the empty state is the
            // genuinely-empty library's, and the two never draw together (the
            // EventsListPage precedent).
            listQuery.isError ? null : (
              <div className={styles.empty}>
                <Text className={styles.emptyTitle}>{emptyTitle()}</Text>
                <Text size={200} className={styles.muted}>
                  {emptyBody()}
                </Text>
              </div>
            )
          ) : (
            <>
              <div className={styles.tableWrap}>
                <Table className={styles.table} size="small" aria-label="Notification templates">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Template</TableHeaderCell>
                      <TableHeaderCell>Applies to</TableHeaderCell>
                      <TableHeaderCell>Matching events</TableHeaderCell>
                      <TableHeaderCell>In force</TableHeaderCell>
                      <TableHeaderCell>Kinds</TableHeaderCell>
                      <TableHeaderCell>Channels</TableHeaderCell>
                      <TableHeaderCell>Rev</TableHeaderCell>
                      <TableHeaderCell>State</TableHeaderCell>
                      <TableHeaderCell>Last edit</TableHeaderCell>
                      <TableHeaderCell>
                        <span className={styles.muted}>Actions</span>
                      </TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {visible.map((row) => (
                      <TableRow key={row.id}>
                        <TableCell>
                          <div className={styles.identity}>
                            <Link className={styles.name} to={editorHref(row)}>
                              {row.name}
                            </Link>
                            <Text size={200} className={styles.description}>
                              {row.description}
                            </Text>
                          </div>
                        </TableCell>
                        <TableCell>
                          <Text size={200}>{scopeSummaryText(row.scope)}</Text>
                        </TableCell>
                        <TableCell>{row.matchingEventCount}</TableCell>
                        <TableCell>
                          {row.inForceCount}
                          {row.inForceOlderRevisionCount > 0 ? (
                            <Text size={200} className={styles.muted}>
                              {` (${row.inForceOlderRevisionCount} older)`}
                            </Text>
                          ) : null}
                        </TableCell>
                        <TableCell>
                          <Text size={200}>
                            {row.kinds.length === 0
                              ? '—'
                              : row.kinds.map((kind) => slotKindLabel(kind)).join(', ')}
                          </Text>
                        </TableCell>
                        <TableCell>
                          <Text size={200}>
                            {row.channels.length === 0
                              ? '—'
                              : row.channels.map((channel) => channelLabel(channel)).join(', ')}
                          </Text>
                        </TableCell>
                        <TableCell>{row.headRevision}</TableCell>
                        <TableCell>
                          {row.state === 'archived' ? (
                            <Text size={200} className={styles.muted}>
                              {archivedRowStateText(row)}
                            </Text>
                          ) : (
                            <Badge appearance="tint" color={stateColor(row.state)} size="small">
                              {templateStateLabel(row.state)}
                            </Badge>
                          )}
                        </TableCell>
                        <TableCell>{lastEditedText(row.lastEditedAt, formatInstant)}</TableCell>
                        <TableCell>
                          {row.state === 'archived' ? null : (
                            <RowActionsMenu
                              label={`Actions for ${row.name}`}
                              items={[
                                {
                                  id: 'archive',
                                  label: 'Archive',
                                  icon: <ArchiveRegular />,
                                  destructive: true,
                                  disabled: archive.isPending,
                                  onSelect: () => archive.mutate(row.id),
                                },
                              ]}
                            />
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <Text size={200} className={styles.footnote}>
                Matching events would apply today; events in force have a revision frozen from this
                template and still send.
              </Text>
            </>
          )}
        </section>
      </div>
    </PageFrame>
  );
}
