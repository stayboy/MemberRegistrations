import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Badge,
  Button,
  mergeClasses,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { ChevronDownRegular, ChevronRightRegular } from '@fluentui/react-icons';
import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import type { ComponentProps } from 'react';
import {
  getNotificationTemplateInForce,
  type NotificationTemplateDetail,
  type NotificationTemplateInForceRow,
  type NotificationTemplateRevision,
  type NotificationTemplateRevisionState,
} from '../../api/notification-templates';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { useTemplateStyles } from './templates-styles';

type BadgeColor = ComponentProps<typeof Badge>['color'];

/**
 * Notifications → Templates → the record's right rail (FR-76, FR-82; drawings
 * 39 and 39c). Two count-headed **disclosures**, both folded on arrival:
 *
 * - **Revisions** reads the detail read's own `revisions` - the head bold with
 *   its instant, the ready revision marked `serving`, the rest date-only - so a
 *   save adds no read.
 * - **In force** asks `GET …/in-force`: the events whose plan revision is in
 *   force from this template, grouped by the frozen revision, newest first. The
 *   server page is at most 100, so a `nextCursor` makes the header say `100+`
 *   and the body say the rest are on Plans; the header's `at rN` counts only the
 *   rows this page carries at the ready revision, never a total it was not sent.
 *
 * The prose under each list is the drawing's own: it says what a save does and
 * what a frozen plan holds. It is a disclosure's footnote, not a hint, because
 * both facts are the ones an officer misreads (a draft is not in force; a plan
 * keeps the revision it froze until Re-freeze).
 */
export interface EditorRailProps {
  readonly detail: NotificationTemplateDetail;
  readonly baseUrl: string;
  readonly token: string;
}

function revisionColor(state: NotificationTemplateRevisionState): BadgeColor {
  if (state === 'ready') return 'success';
  if (state === 'superseded') return 'subtle';
  return 'informative';
}

interface FrozenGroup {
  readonly revision: number;
  readonly rows: readonly NotificationTemplateInForceRow[];
}

/** Newest frozen revision first; the server's own `inForceSince` order is kept inside a group. */
function frozenGroups(rows: readonly NotificationTemplateInForceRow[]): FrozenGroup[] {
  const groups = new Map<number, NotificationTemplateInForceRow[]>();
  for (const row of rows) {
    const group = groups.get(row.revision);
    if (group) group.push(row);
    else groups.set(row.revision, [row]);
  }
  return [...groups.entries()]
    .sort(([left], [right]) => right - left)
    .map(([revision, groupRows]) => ({ revision, rows: groupRows }));
}

function revisionDate(row: NotificationTemplateRevision): string {
  return row.publishedAt ?? row.updatedAt;
}

/** The stored summary's blocks: a section title and its `- ` lines. */
export interface StoredSummaryBlock {
  readonly title: string;
  readonly lines: readonly string[];
}

/**
 * Split the frozen summary text back into its sections (FR-87). The text is the
 * stored form: a title line followed by `- ` lines, blocks separated by a blank
 * line; a no-change summary is one line with no bullets and reads as a note.
 */
export function storedSummaryBlocks(text: string): {
  readonly blocks: readonly StoredSummaryBlock[];
  readonly note: string | null;
} {
  const parts = text
    .split(/\n\s*\n/)
    .map((part) => part.trim())
    .filter((part) => part.length > 0);
  const blocks: StoredSummaryBlock[] = [];
  for (const part of parts) {
    const lines = part
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0);
    const title = lines[0] ?? '';
    const bullets = lines
      .slice(1)
      .filter((line) => line.startsWith('- '))
      .map((line) => line.slice(2));
    if (bullets.length === 0 && lines.length === 1) {
      return { blocks: [], note: title };
    }
    blocks.push({ title, lines: bullets });
  }
  return { blocks, note: null };
}

export function EditorRail({ detail, baseUrl, token }: EditorRailProps) {
  const styles = useTemplateStyles();
  const { formatInstant, formatInstantDate } = useDateTimeFormat();
  const [expandedRevisions, setExpandedRevisions] = useState<ReadonlySet<number>>(
    () => new Set<number>(),
  );

  function toggleRevision(revision: number): void {
    setExpandedRevisions((current) => {
      const next = new Set(current);
      if (next.has(revision)) next.delete(revision);
      else next.add(revision);
      return next;
    });
  }

  const inForceQuery = useQuery({
    queryKey: ['notification-template-in-force', baseUrl, detail.id],
    queryFn: ({ signal }) =>
      getNotificationTemplateInForce(baseUrl, token, detail.id, undefined, signal),
  });

  const readyRevision = detail.readyRevision?.revision ?? null;
  const inForce = inForceQuery.data;
  const total = inForce?.total ?? 0;
  const truncated = Boolean(inForce?.nextCursor);
  const atReady = (inForce?.items ?? []).filter(
    (row) => readyRevision !== null && row.revision === readyRevision,
  ).length;

  const inForceNote = inForceQuery.isPending
    ? 'reading plans…'
    : inForceQuery.isError
      ? 'plans could not be read'
      : total === 0
        ? '0 plans'
        : `${truncated ? `${total}+` : total} plans${
            readyRevision === null ? '' : ` · ${atReady} at r${readyRevision}`
          }`;

  return (
    <Accordion className={styles.rail} multiple collapsible>
      <AccordionItem value="revisions">
        <AccordionHeader expandIconPosition="end">
          <span className={styles.railHeader}>
            <Text className={styles.railTitle}>Revisions</Text>
            <Text size={200} className={styles.railHeaderNote}>
              {`${detail.revisionCount} · r${detail.headRevision.revision} ${detail.headRevision.state}`}
            </Text>
          </span>
        </AccordionHeader>
        <AccordionPanel>
          <div className={styles.railBody}>
            <ul className={styles.railRows}>
              {detail.revisions.map((row) => {
                const head = row.revision === detail.headRevision.revision;
                const serving = readyRevision !== null && row.revision === readyRevision;
                const rowClass = mergeClasses(
                  styles.railRow,
                  head ? styles.railHeadRow : undefined,
                );
                const revisionCell = (
                  <span className={styles.railRevision}>
                    {head ? (
                      <strong>{`r${row.revision}`}</strong>
                    ) : (
                      <span>{`r${row.revision}`}</span>
                    )}
                    <Badge appearance="tint" size="small" color={revisionColor(row.state)}>
                      {row.state}
                    </Badge>
                    {serving ? (
                      <Text size={200} className={styles.railServing}>
                        serving
                      </Text>
                    ) : null}
                  </span>
                );
                const metaCell = (
                  <Text size={200} className={styles.railRowMeta}>
                    {head ? formatInstant(revisionDate(row)) : formatInstantDate(revisionDate(row))}
                  </Text>
                );

                // A revision published with a reason expands to the summary and
                // the reason the publish froze (FR-87); a row published before
                // 0045 (or a draft) renders exactly as it always has.
                if (row.publishReason === null) {
                  return (
                    <li key={row.revision} className={rowClass}>
                      {revisionCell}
                      {metaCell}
                    </li>
                  );
                }

                const expanded = expandedRevisions.has(row.revision);
                const panelId = `revision-summary-${row.revision}`;
                // A revision published before 0045 carries no reason (the column
                // stays null): it still anchors the heading, because the compiler
                // diffed against that revision's content.
                const previousPublished = detail.revisions
                  .filter(
                    (candidate) =>
                      candidate.revision < row.revision && candidate.publishedAt !== null,
                  )
                  .sort((left, right) => right.revision - left.revision)[0];
                const summary = row.publishSummary
                  ? storedSummaryBlocks(row.publishSummary)
                  : { blocks: [], note: null };
                return (
                  <li
                    key={row.revision}
                    className={mergeClasses(rowClass, styles.railPublishedRow)}
                    aria-label={`Revision r${row.revision}`}
                  >
                    <Button
                      appearance="transparent"
                      className={styles.railRowToggle}
                      icon={expanded ? <ChevronDownRegular /> : <ChevronRightRegular />}
                      aria-expanded={expanded}
                      aria-controls={panelId}
                      onClick={() => toggleRevision(row.revision)}
                    >
                      {revisionCell}
                      {metaCell}
                    </Button>
                    <Text size={200} className={styles.railReason} title={row.publishReason}>
                      {`“${row.publishReason}”`}
                    </Text>
                    {expanded ? (
                      <div id={panelId} className={styles.railSummary}>
                        <Text size={200} weight="semibold">
                          {previousPublished
                            ? `What changed since r${previousPublished.revision}`
                            : 'What the first publish set'}
                        </Text>
                        {summary.note ? (
                          <Text size={200} className={styles.railNote}>
                            {summary.note}
                          </Text>
                        ) : (
                          summary.blocks.map((block) => (
                            <div key={block.title} className={styles.railSummaryBlock}>
                              <Text size={200} className={styles.railSummaryTitle}>
                                {block.title}
                              </Text>
                              <ul className={styles.railSummaryLines}>
                                {block.lines.map((line, index) => (
                                  <li key={index}>
                                    <Text size={200}>{line}</Text>
                                  </li>
                                ))}
                              </ul>
                            </div>
                          ))
                        )}
                        <Text size={200} weight="semibold">
                          Why this revision?
                        </Text>
                        <Text size={200} className={styles.railNote}>
                          {row.publishReason}
                        </Text>
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            <Text size={200} className={styles.railNote}>
              A save writes a draft <b>beside</b> the ready revision, which keeps serving until the
              draft is published. A template holds at most one draft: a second save before{' '}
              <b>Publish</b> overwrites
              {detail.headRevision.state === 'draft'
                ? ` r${detail.headRevision.revision} in place at the same revision number.`
                : ' the draft in place at the same revision number.'}{' '}
              Every save carries the revision&rsquo;s <code>If-Match</code> - a stale token answers{' '}
              <code>409 template_revision_stale</code>, an absent one{' '}
              <code>422 if_match_required</code>.
            </Text>
          </div>
        </AccordionPanel>
      </AccordionItem>

      <AccordionItem value="in-force">
        <AccordionHeader expandIconPosition="end">
          <span className={styles.railHeader}>
            <Text className={styles.railTitle}>In force</Text>
            <Text size={200} className={styles.railHeaderNote}>
              {inForceNote}
            </Text>
          </span>
        </AccordionHeader>
        <AccordionPanel>
          <div className={styles.railBody}>
            {inForceQuery.isPending ? (
              <Spinner size="tiny" label="Reading the plans in force…" />
            ) : inForceQuery.isError ? (
              <Text size={200} className={styles.railError}>
                The plans in force could not be read.
              </Text>
            ) : total === 0 ? (
              <Text size={200} className={styles.railNote}>
                In force on no event.
              </Text>
            ) : (
              <>
                {frozenGroups(inForce?.items ?? []).map((group) => (
                  <div key={group.revision} className={styles.railGroup}>
                    <div className={styles.railGroupCap}>
                      <Text size={200} weight="semibold">{`Frozen at r${group.revision}`}</Text>
                      <Text size={200} className={styles.railRowMeta}>
                        {group.rows.length === 1 ? '1 event' : `${group.rows.length} events`}
                      </Text>
                    </div>
                    <ul className={styles.railRows}>
                      {group.rows.map((row) => (
                        <li key={row.eventId} className={styles.railRow}>
                          <Link to={`/events/${encodeURIComponent(row.eventId)}`}>
                            {row.eventName}
                          </Link>
                          <Text size={200} className={styles.railRowMeta}>
                            {`${row.eventStatus} · in force ${formatInstantDate(row.inForceSince)}`}
                          </Text>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
                <Text size={200} className={styles.railNote}>
                  Grouped by the <b>ready</b> revision each plan froze, newest first. A plan keeps
                  the ready revision it froze even after a newer one is published; <b>Re-freeze</b>{' '}
                  is what adopts the newer ready revision, and it is offered on the plan status
                  page.
                </Text>
                {truncated ? (
                  <Text size={200} className={styles.railNote}>
                    {`Showing the first ${total} plans — the rest are on Plans.`}
                  </Text>
                ) : null}
              </>
            )}
          </div>
        </AccordionPanel>
      </AccordionItem>
    </Accordion>
  );
}
