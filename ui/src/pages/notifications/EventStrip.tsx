import { Badge, Text, makeStyles, tokens } from '@fluentui/react-components';
import { Link } from 'react-router-dom';
import type { EventParentDetailItem } from '../../api/events';
import { eventAnchorLabel, memberDateFieldLabel } from '../../format/events-list';

const useStyles = makeStyles({
  strip: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
    padding: `${tokens.spacingVerticalM} ${tokens.spacingHorizontalL}`,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  head: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  headFacts: {
    display: 'flex',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
  title: {
    fontWeight: tokens.fontWeightSemibold,
  },
  facts: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
    gap: `${tokens.spacingVerticalS} ${tokens.spacingHorizontalL}`,
  },
  fact: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  factLabel: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  factValue: {
    fontSize: tokens.fontSizeBase300,
  },
});

/**
 * The plan page's full-width event strip (AC-92, the U4a amendment): the event
 * details the rail used to carry, between the plan line and the tabs - its
 * cycle, next occurrence, venue, audience, status and the link back to the
 * event. It reads the event parent the plan read is anchored on; a failed read
 * says so rather than drawing half the facts.
 */
export function EventStrip({
  event,
  loading = false,
  audienceCount,
  formatDate,
}: {
  readonly event: EventParentDetailItem | undefined;
  /** The event read is still in flight: a neutral line, never a failure flash. */
  readonly loading?: boolean;
  /** The event's audience size, from the plan's per-channel counts read. */
  readonly audienceCount: number | undefined;
  readonly formatDate: (value: string | null | undefined) => string;
}) {
  const styles = useStyles();

  if (!event) {
    return (
      <section className={styles.strip} aria-label="Event">
        <Text size={200}>{loading ? 'Loading the event…' : 'The event could not be loaded.'}</Text>
      </section>
    );
  }

  const next = event.occurrences.find((occurrence) => occurrence.status !== 'cancelled');
  const nonAttended = (event.eventType ?? 'attended') === 'non_attended';
  const memberDate = event.occurrenceSource === 'member_date';
  const cycle = event.period?.name ?? (event.occurrences.length > 1 ? 'recurring' : 'one date');
  const nextVenue = next?.venue?.trim() || event.venueName;
  const audience =
    event.audiences.length > 0
      ? event.audiences.map((entry) => entry.name).join(', ')
      : (event.audience?.name ?? '—');
  const nextLabel = next
    ? `${formatDate(next.date)}${next.startTime ? `, ${next.startTime}` : ''}${
        next.endTime ? `-${next.endTime}` : ''
      }`
    : '—';
  const statusWord = `${event.status.charAt(0).toUpperCase()}${event.status.slice(1)}`;

  return (
    <section className={styles.strip} aria-label="Event">
      <div className={styles.head}>
        <div className={styles.headFacts}>
          <Text className={styles.title}>Event</Text>
          <Badge appearance="outline" size="small">
            {statusWord}
          </Badge>
          {nonAttended ? (
            <Badge appearance="tint" color="informative" size="small">
              Non-attended
            </Badge>
          ) : null}
          {memberDate ? (
            <Badge appearance="tint" color="brand" size="small">
              {`Member-date · ${eventAnchorLabel(event)}`}
            </Badge>
          ) : null}
          {nonAttended && event.occurrenceSource ? (
            <Badge appearance="outline" size="small">
              {event.occurrenceSource === 'manual'
                ? 'Manual dates'
                : event.occurrenceSource === 'member_date'
                  ? memberDateFieldLabel(event.memberDateField)
                  : 'Series'}
            </Badge>
          ) : null}
          <Text size={200}>· {cycle}</Text>
        </div>
        <Link to={`/events/${encodeURIComponent(event.id)}`}>Open the event</Link>
      </div>
      <div className={styles.facts}>
        <Fact label="Cycle" value={cycle} />
        <Fact label="Next occurrence" value={nextLabel} />
        <Fact
          label="Venue"
          value={
            nonAttended ? (nextVenue ?? 'Per occurrence') : (event.venueName ?? event.venueType)
          }
        />
        <Fact
          label="Audience"
          value={audienceCount !== undefined ? `${audience} · ${audienceCount} members` : audience}
        />
        <Fact label="Status" value={statusWord} />
      </div>
    </section>
  );
}

function Fact({ label, value }: { readonly label: string; readonly value: string }) {
  const styles = useStyles();
  return (
    <div className={styles.fact}>
      <span className={styles.factLabel}>{label}</span>
      <span className={styles.factValue}>{value}</span>
    </div>
  );
}
