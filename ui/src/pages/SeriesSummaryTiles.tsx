import { Card, Text } from '@fluentui/react-components';
import type { SeriesSummaryDto } from '../api/series';
import { useEventStyles } from './events-styles';

function percentLabel(rate: number): string {
  return new Intl.NumberFormat(undefined, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(rate);
}

function SummaryTile({
  label,
  value,
  caption,
}: {
  label: string;
  value: string | number;
  caption: string;
}) {
  const styles = useEventStyles();
  return (
    <Card className={styles.metric}>
      <Text className={styles.metricLabel}>{label}</Text>
      <Text className={styles.metricValue}>{value}</Text>
      <Text className={styles.metricCaption}>{caption}</Text>
    </Card>
  );
}

/**
 * Call site: EventDetailPage's parent read (the retired SeriesDetailPage used it
 * too, FR-6e). Four presentational tiles fed by one summary request. The
 * occurrence count is the list the page already renders, so the tile and the
 * table cannot disagree; the mock's rail and per-occurrence columns stay queued.
 *
 * The Offerings tile is a **count with no money in it** (owner, 2026-11-26): an
 * offering is not tied to one currency, so its caption names the attachment only
 * and the names live in the identity card's summary row.
 */
export function SeriesSummaryTiles({
  summary,
  occurrenceCount,
  formatDate,
  label = 'Series summary',
  expectedLabel,
  period,
}: {
  summary: SeriesSummaryDto;
  occurrenceCount: number;
  formatDate: (date: string) => string;
  /** The region's accessible name; an event detail passes "Event summary". */
  label?: string;
  /**
   * "Roster" on both detail pages: the expected count is the transitional roster
   * (FR-6e, amended 2026-11-23), so it is labelled and kept apart from present.
   */
  expectedLabel?: string;
  /**
   * The period variant (FR-6e, owner 2026-12-01): a period event's first two tiles
   * are **Dates** and **Roster**. `from`/`to` are the event's stored range, the
   * caption of Dates; `roster` is the register the occurrence list carries for its
   * first date, captioned with the audience's name - a period's dates share one
   * register, so it is stated once rather than per date.
   */
  period?: {
    readonly from: string;
    readonly to: string;
    /** The window list's first date, named in the caption when the registers differ. */
    readonly firstDate: string;
    readonly audienceName: string;
    /** Every date's register, so the caption states how far the first date's figure holds. */
    readonly registers: readonly number[];
  };
}) {
  const styles = useEventStyles();
  // FR-6e: the roster is the window list's first figure, and the caption states how far it holds -
  // a member who joins mid-period is in the later dates' register and not the earlier ones.
  const roster = period?.registers[0] ?? 0;
  // "No roster" is the empty-window case and the all-zero register; a window whose first date is 0 but
  // whose later dates are not states the date its figure belongs to.
  const noRoster =
    period !== undefined &&
    (period.registers.length === 0 || period.registers.every((value) => value === 0));
  const rosterCaption = period
    ? noRoster
      ? 'No roster in this window'
      : period.registers.every((value) => value === roster)
        ? `${period.audienceName}, at every date`
        : `${period.audienceName}, on ${formatDate(period.firstDate)}`
    : '';
  const { attendance, offerings } = summary;
  const { memberSessions, lastHeld, headcountSessions } = attendance;
  const headcountNote =
    headcountSessions.held > 0 ? ` · ${headcountSessions.held} headcount-only` : '';
  const lastHeldCaption = lastHeld
    ? expectedLabel
      ? `${lastHeld.present} present · ${expectedLabel} ${lastHeld.expected} on ${formatDate(lastHeld.date)}${headcountNote}`
      : `${lastHeld.present} of ${lastHeld.expected} on ${formatDate(lastHeld.date)}${headcountNote}`
    : period
      ? 'No date has started'
      : 'No held sessions in this window';

  return (
    <section className={styles.metrics} aria-label={label}>
      {period ? (
        <>
          <SummaryTile
            label="Dates"
            value={occurrenceCount}
            caption={`${formatDate(period.from)} – ${formatDate(period.to)}`}
          />
          <SummaryTile label="Roster" value={roster} caption={rosterCaption} />
        </>
      ) : (
        <>
          <SummaryTile
            label="Next occurrence"
            value={summary.nextOccurrence ? formatDate(summary.nextOccurrence) : 'None in 90 days'}
            caption="From today, up to 90 days"
          />
          <SummaryTile label="Occurrences" value={occurrenceCount} caption="in this window" />
        </>
      )}
      <SummaryTile
        label="Attendance"
        value={memberSessions.rate === null ? '—' : percentLabel(memberSessions.rate)}
        caption={lastHeldCaption}
      />
      <SummaryTile
        label="Offerings"
        value={offerings.attachedCount}
        caption={offerings.attachedCount > 0 ? 'attached to this event' : 'None attached'}
      />
    </section>
  );
}
