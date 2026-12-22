import {
  Button,
  Dropdown,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
} from '@fluentui/react-components';
import { ArrowClockwiseRegular, SearchRegular } from '@fluentui/react-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { isUnauthorized } from '../api/errors';
import { archiveEventParent, listOpenEndedEvents, type OpenEndedEventItem } from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { ConfirmDialog } from '../components/ConfirmDialog';
import { PageFrame } from '../components/PageFrame';
import { writeFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { useEventStyles } from './events-styles';

type SourceFilter = 'all' | 'series' | 'manual';

function errorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return error.message;
  return 'Check the API connection and try again.';
}

function sourceLabel(event: Pick<OpenEndedEventItem, 'occurrenceSource'>): string {
  return event.occurrenceSource === 'manual' ? 'Manual dates' : 'Weekly series';
}

/**
 * The periodic audit of open-ended non-attended events (35-open-ended-events).
 * Member-date events are excluded: their rolling notices never go stale, so
 * they cannot age into a cleanup decision. Archiving is a human decision and
 * never runs automatically.
 */
export function OpenEndedEventsPage() {
  const styles = useEventStyles();
  const queryClient = useQueryClient();
  const { baseUrl, session, signOut } = useSession();
  const { formatDate } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [search, setSearch] = useState('');
  const [source, setSource] = useState<SourceFilter>('all');
  const [archiveTarget, setArchiveTarget] = useState<OpenEndedEventItem | null>(null);

  const query = useQuery({
    queryKey: ['events', baseUrl, 'open-ended'],
    queryFn: () => listOpenEndedEvents(baseUrl, token),
    enabled: Boolean(token),
  });

  if (isUnauthorized(query.error)) void signOut();

  const archiveMutation = useMutation({
    mutationFn: (eventId: string) => archiveEventParent(baseUrl, token, eventId),
    onSuccess: () => {
      setArchiveTarget(null);
      void queryClient.invalidateQueries({ queryKey: ['events', baseUrl] });
    },
  });

  const rows = useMemo(() => query.data ?? [], [query.data]);
  const filtered = useMemo(() => {
    const needle = search.trim().toLowerCase();
    return rows.filter((event) => {
      if (source !== 'all' && event.occurrenceSource !== source) return false;
      if (!needle) return true;
      return (
        event.name.toLowerCase().includes(needle) ||
        (event.eventNo ?? '').toLowerCase().includes(needle)
      );
    });
  }, [rows, search, source]);

  const liveOfferings = filtered.reduce((total, event) => total + event.liveOfferingCount, 0);
  const pendingPledges = filtered.reduce((total, event) => total + event.pendingPledgeCount, 0);
  const oldest = filtered.reduce((max, event) => Math.max(max, event.ageDays), 0);

  return (
    <PageFrame
      sectionId="events"
      title="Open-ended events"
      submenu="Open-ended events"
      description="Non-attended events with no end date, for the periodic audit. Member-date events are excluded: their notices roll every year and never go stale."
      actions={[
        {
          id: 'refresh',
          kind: 'utility',
          label: 'Refresh',
          icon: <ArrowClockwiseRegular />,
          onSelect: () => {
            void query.refetch();
          },
          disabled: query.isFetching,
        },
      ]}
    >
      <div className={styles.page}>
        <div className={styles.toolbar}>
          <Input
            type="search"
            aria-label="Search open-ended events"
            placeholder="Search by name or event number"
            value={search}
            onChange={(_event, data) => setSearch(data.value)}
            contentBefore={<SearchRegular />}
          />
          <Dropdown
            aria-label="Occurrence source filter"
            value={source === 'all' ? 'All sources' : sourceLabel({ occurrenceSource: source })}
            selectedOptions={[source]}
            onOptionSelect={(_event, data) =>
              setSource((data.optionValue as SourceFilter | undefined) ?? 'all')
            }
          >
            <Option value="all">All sources</Option>
            <Option value="series">Weekly series</Option>
            <Option value="manual">Manual dates</Option>
          </Dropdown>
        </div>

        {query.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>Open-ended events could not be loaded</MessageBarTitle>
              {errorMessage(query.error)}
              <Button
                size="small"
                appearance="transparent"
                onClick={() => {
                  void query.refetch();
                }}
              >
                Retry
              </Button>
            </MessageBarBody>
          </MessageBar>
        ) : null}

        {archiveMutation.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>
                {writeFailure(archiveMutation.error, 'The event was not archived').title}
              </MessageBarTitle>
              {writeFailure(archiveMutation.error, 'The event was not archived').message}
            </MessageBarBody>
          </MessageBar>
        ) : null}

        <section className={styles.panel} aria-label="Open-ended events">
          {query.isPending ? (
            <div className={styles.state}>
              <Spinner label="Loading open-ended events…" />
            </div>
          ) : filtered.length === 0 ? (
            <div className={styles.empty}>
              <Text className={styles.emptyTitle}>
                {rows.length === 0
                  ? 'No open-ended events'
                  : 'No open-ended events match these filters'}
              </Text>
              <Text size={200} className={styles.muted}>
                An open-ended non-attended event has no end date; nothing expires it automatically.
              </Text>
            </div>
          ) : (
            <>
              <div className={styles.tableWrap}>
                <Table size="small" aria-label="Open-ended events">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Event</TableHeaderCell>
                      <TableHeaderCell>Created</TableHeaderCell>
                      <TableHeaderCell>Age</TableHeaderCell>
                      <TableHeaderCell>Next occurrence</TableHeaderCell>
                      <TableHeaderCell>Offerings</TableHeaderCell>
                      <TableHeaderCell>Pending pledges</TableHeaderCell>
                      <TableHeaderCell>Actions</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((event) => (
                      <TableRow key={event.id}>
                        <TableCell>
                          <div className={styles.identity}>
                            <Link
                              className={styles.link}
                              to={`/events/${encodeURIComponent(event.id)}`}
                            >
                              {event.name}
                            </Link>
                            <Text size={200} className={styles.muted}>
                              {`${event.eventNo || 'No number yet'} · ${sourceLabel(event)}`}
                            </Text>
                          </div>
                        </TableCell>
                        <TableCell>{formatDate(event.createdDate)}</TableCell>
                        <TableCell>{`${event.ageDays} days`}</TableCell>
                        <TableCell>
                          {event.nextOccurrence ? (
                            formatDate(event.nextOccurrence)
                          ) : (
                            <Text size={200} className={styles.muted}>
                              No future occurrence
                            </Text>
                          )}
                        </TableCell>
                        <TableCell>{event.liveOfferingCount}</TableCell>
                        <TableCell>{event.pendingPledgeCount}</TableCell>
                        <TableCell>
                          <Button
                            size="small"
                            appearance="secondary"
                            aria-label={`Archive ${event.name}`}
                            onClick={() => setArchiveTarget(event)}
                          >
                            Archive
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
              <div className={styles.listFooter}>
                <Text size={200} className={styles.muted}>
                  {`${filtered.length} open-ended ${filtered.length === 1 ? 'event' : 'events'} · ${liveOfferings} live ${liveOfferings === 1 ? 'offering' : 'offerings'} · ${pendingPledges} pending ${pendingPledges === 1 ? 'pledge' : 'pledges'} · oldest ${oldest} days`}
                </Text>
              </div>
            </>
          )}
        </section>
      </div>

      <ConfirmDialog
        open={archiveTarget !== null}
        title="Archive this event?"
        message={
          archiveTarget
            ? `Archive ${archiveTarget.name}? Its future notification instances are cancelled, the event leaves the active list and becomes read-only, and its occurrences and history are kept. Archiving is terminal: there is no restore.`
            : ''
        }
        confirmLabel="Archive event"
        busy={archiveMutation.isPending}
        onConfirm={() => {
          if (archiveTarget) archiveMutation.mutate(archiveTarget.id);
        }}
        onCancel={() => {
          if (!archiveMutation.isPending) setArchiveTarget(null);
        }}
      />
    </PageFrame>
  );
}
