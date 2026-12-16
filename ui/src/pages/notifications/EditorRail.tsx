import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  Badge,
  Spinner,
  Text,
  type BadgeProps,
} from '@fluentui/react-components';
import { Link } from 'react-router-dom';
import type {
  NotificationTemplateEvent,
  NotificationTemplateInForceList,
  NotificationTemplateInForceRow,
} from '../../api/notification-templates';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { useTemplateStyles } from './templates-styles';

type BadgeColor = NonNullable<BadgeProps['color']>;

function eventStatusColor(status: NotificationTemplateEvent['status']): BadgeColor {
  if (status === 'active') return 'success';
  if (status === 'archived') return 'subtle';
  return 'informative';
}

/** The event's own status word; a template state is a different vocabulary. */
function eventStatusText(status: NotificationTemplateEvent['status']): string {
  if (status === 'active') return 'Active';
  if (status === 'archived') return 'Archived';
  return 'Draft';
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

/** The scope's matching events, as the page's read answered them. */
export interface EditorRailMatching {
  readonly items: readonly NotificationTemplateEvent[];
  readonly pending: boolean;
  readonly error: boolean;
}

/** The in-force read, as the page's one read answered it. */
export interface EditorRailInForce {
  readonly read: NotificationTemplateInForceList | null;
  readonly pending: boolean;
  readonly error: boolean;
}

export interface EditorRailProps {
  /** The revision new plans offer; null while nothing is ready. */
  readonly readyRevision: number | null;
  readonly matching: EditorRailMatching;
  readonly inForce: EditorRailInForce;
}

/**
 * Notifications → Templates → the record's right rail (FR-76, FR-82; drawings
 * 39 and 39f). Two panels, both driven by the page's reads:
 *
 * - **Matching events** is the scope's read-only preview: the events the
 *   Applies to selects, with each event's own status. It is a visible panel,
 *   not a disclosure - the officer reads it against the scope above it.
 * - **In force** is a count-headed **disclosure**, folded on arrival: the
 *   events whose plan revision is in force from this template, grouped by the
 *   frozen revision, newest first. The server page is at most 100, so a
 *   `nextCursor` makes the header say `100+` and the body say the rest are on
 *   Plans; the header's `at rN` counts only the rows this page carries at the
 *   ready revision, never a total it was not sent.
 *
 * The Revisions disclosure this rail used to carry is gone (grill Q1/Q5): the
 * history is a pane of the editor's own strip, where a four-column ledger with
 * a clamped reason fits, and the save footnote moved to the panes' feet.
 */
export function EditorRail({ readyRevision, matching, inForce }: EditorRailProps) {
  const styles = useTemplateStyles();
  const { formatInstantDate } = useDateTimeFormat();

  const total = inForce.read?.total ?? 0;
  const truncated = Boolean(inForce.read?.nextCursor);
  const atReady = (inForce.read?.items ?? []).filter(
    (row) => readyRevision !== null && row.revision === readyRevision,
  ).length;

  const inForceNote = inForce.pending
    ? 'reading plans…'
    : inForce.error
      ? 'plans could not be read'
      : total === 0
        ? '0 plans'
        : `${truncated ? `${total}+` : total} plans${
            readyRevision === null ? '' : ` · ${atReady} at r${readyRevision}`
          }`;

  return (
    <div className={styles.rail}>
      <section className={styles.section} aria-label="Matching events">
        <div className={styles.sectionHead}>
          <Text className={styles.sectionTitle}>Matching events</Text>
          <Text size={200} className={styles.muted}>
            Read-only: matching is the scope, never a plan in force.
          </Text>
        </div>
        {matching.pending ? (
          <Spinner size="tiny" label="Reading the matching events…" />
        ) : matching.error ? (
          <Text size={200} className={styles.muted}>
            The matching events could not be read.
          </Text>
        ) : matching.items.length === 0 ? (
          <Text size={200} className={styles.muted}>
            No event matches this Applies to yet.
          </Text>
        ) : (
          <ul className={styles.matches}>
            {matching.items.map((event) => (
              <li key={event.id} className={styles.matchRow}>
                <Text>{`${event.eventNo ? `${event.eventNo} · ` : ''}${event.name}`}</Text>
                <Badge appearance="tint" color={eventStatusColor(event.status)} size="small">
                  {eventStatusText(event.status)}
                </Badge>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Accordion multiple collapsible>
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
              {inForce.pending ? (
                <Spinner size="tiny" label="Reading the plans in force…" />
              ) : inForce.error ? (
                <Text size={200} className={styles.railError}>
                  The plans in force could not be read.
                </Text>
              ) : total === 0 ? (
                <Text size={200} className={styles.railNote}>
                  In force on no event.
                </Text>
              ) : (
                <>
                  {frozenGroups(inForce.read?.items ?? []).map((group) => (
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
                    the ready revision it froze even after a newer one is published;{' '}
                    <b>Re-freeze</b> is what adopts the newer ready revision, and it is offered on
                    the plan status page.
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
    </div>
  );
}
