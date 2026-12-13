import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Badge,
  Spinner,
  Text,
} from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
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

export function EditorRail({ detail, baseUrl, token }: EditorRailProps) {
  const styles = useTemplateStyles();
  const { formatInstant, formatInstantDate } = useDateTimeFormat();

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
                return (
                  <li
                    key={row.revision}
                    className={head ? `${styles.railRow} ${styles.railHeadRow}` : styles.railRow}
                  >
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
                    <Text size={200} className={styles.railRowMeta}>
                      {head
                        ? formatInstant(revisionDate(row))
                        : formatInstantDate(revisionDate(row))}
                    </Text>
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
