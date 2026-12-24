import { Card, Text } from '@fluentui/react-components';
import type { SeriesSummaryDto } from '../api/series';
import { useEventStyles } from './events-styles';

function percentLabel(rate: number): string {
  return new Intl.NumberFormat(undefined, {
    style: 'percent',
    maximumFractionDigits: 0,
  }).format(rate);
}

/**
 * One fact in the rail's list: the label above the value, the caption under it
 * (mock v8's `Summary` rows). The `dt`/`dd` pair carries the fact's semantics; the
 * caption sits inside the `dd`, because a `dl` row grouping holds terms and
 * descriptions only.
 */
function RailFact({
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
    <div className={styles.railFact}>
      <dt className={styles.railFactLabel}>{label}</dt>
      <dd className={styles.railFactValue}>
        <span className={styles.railFactFigure}>{value}</span>
        <span className={styles.railFactNote}>{caption}</span>
      </dd>
    </div>
  );
}

/**
 * Call site: EventDetailPage's parent read, in the detail's 320 px rail (mock v8,
 * owner 2026-12-08). Four presentational facts drawn as a vertical stat list in a
 * panel rather than as a row of tiles: label, value, caption, one row each, no
 * tile chrome. Three facts come from the one summary request; the Offerings count
 * is the event's own attachments, the same list the identity row and the Active
 * offerings panel render, so the rail and the row cannot disagree. The occurrence
 * count is the list the page already renders, so that fact and the table cannot
 * disagree either.
 *
 * The Offerings fact is a **count with no money in it** (owner, 2026-11-26): an
 * offering is not tied to one currency, so its caption names the attachment only
 * and the names live in the identity card's summary row.
 */
export function SeriesSummaryTiles({
  summary,
  occurrenceCount,
  offeringCount,
  formatDate,
  label = 'Series summary',
  expectedLabel,
  period,
  variant = 'rail',
}: {
  summary: SeriesSummaryDto;
  occurrenceCount: number;
  /**
   * The event's own attachments (FR-6e). The rail states this count, because it is
   * the count the identity row and the Active offerings list carry; the summary's
   * `attachedCount` is a window metric (offerings active on a date in the window)
   * and may name a different figure, so it never feeds this fact.
   */
  offeringCount: number;
  formatDate: (date: string) => string;
  /** The region's accessible name; an event detail passes "Event summary". */
  label?: string;
  /**
   * "Roster" on both detail pages: the expected count is the transitional roster
   * (FR-6e, amended 2026-11-23), so it is labelled and kept apart from present.
   */
  expectedLabel?: string;
  /**
   * The period variant (FR-6e, owner 2026-12-01): a period event's first two facts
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
  /** `cards` draws the four facts as the event detail rail's 2×2 KPI dashboard. */
  variant?: 'rail' | 'cards';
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
  const { attendance } = summary;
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

  const facts: readonly { label: string; value: string | number; caption: string }[] = [
    ...(period
      ? [
          {
            label: 'Dates',
            value: occurrenceCount,
            caption: `${formatDate(period.from)} – ${formatDate(period.to)}`,
          },
          { label: 'Roster', value: roster, caption: rosterCaption },
        ]
      : [
          {
            label: 'Next occurrence',
            value: summary.nextOccurrence ? formatDate(summary.nextOccurrence) : 'None in 90 days',
            caption: 'From today, up to 90 days',
          },
          { label: 'Occurrences', value: occurrenceCount, caption: 'in this window' },
        ]),
    {
      label: 'Attendance',
      value: memberSessions.rate === null ? '—' : percentLabel(memberSessions.rate),
      caption: lastHeldCaption,
    },
    {
      label: 'Offerings',
      value: offeringCount,
      caption: offeringCount > 0 ? 'attached to this event' : 'None attached',
    },
  ];

  if (variant === 'cards') {
    return (
      <section aria-label={label}>
        <div className={styles.kpiGrid}>
          {facts.map((fact) => (
            <Card key={fact.label} className={styles.kpiCard}>
              <Text className={styles.kpiLabel}>{fact.label}</Text>
              <Text className={styles.kpiValue}>{fact.value}</Text>
              <Text className={styles.kpiCaption}>{fact.caption}</Text>
            </Card>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section className={styles.panel} aria-label={label}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.panelTitle}>Summary</h2>
        <Text size={200} className={styles.muted}>
          This window
        </Text>
      </div>
      <dl className={styles.railFacts}>
        {facts.map((fact) => (
          <RailFact key={fact.label} label={fact.label} value={fact.value} caption={fact.caption} />
        ))}
      </dl>
    </section>
  );
}
