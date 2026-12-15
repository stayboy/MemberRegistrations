import { Badge, Spinner, Text, makeStyles, tokens } from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { useSession } from '../../auth/SessionProvider';
import { getNotificationPlan, listNotificationSuppressions } from '../../api/notification-plans';
import {
  coverageCaption,
  coverageLabel,
  planNextSend,
  suppressionSummaryLine,
} from '../../format/notification-plans';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';

const useStyles = makeStyles({
  card: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    padding: tokens.spacingHorizontalL,
    border: `${tokens.strokeWidthThin} solid ${tokens.colorNeutralStroke2}`,
    borderRadius: tokens.borderRadiusLarge,
    backgroundColor: tokens.colorNeutralBackground1,
  },
  head: {
    display: 'flex',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: tokens.spacingHorizontalM,
  },
  title: {
    fontSize: tokens.fontSizeBase400,
    fontWeight: tokens.fontWeightSemibold,
    color: tokens.colorNeutralForeground1,
  },
  muted: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  row: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: tokens.spacingHorizontalS,
  },
});

/**
 * The event detail's notifications card (AC-52, FR-49, FR-99).
 *
 * A read-only summary: the plan's status, the frozen template and the next
 * send, one line naming any live suppression, the **derived coverage state**
 * (Covered / Waiting / Uncovered / Held, each with FR-80's caption where one
 * applies) and a link to the plan page - which is the card's **only** control.
 * The card authors nothing: the template owns the words.
 *
 * A cancelled plan reads **Cancelled**, never a coverage word: a cancel is the
 * officer's own answer, not an absence of coverage (FR-99). A draft event names
 * its status as the reason nothing is in force, because a revision is made in
 * force only on an active event.
 *
 * A failed read - of the plan **or** of the suppressions - reads **Plan
 * unavailable**, never "no plan": the register does not know, and saying
 * otherwise would be a lie.
 */
export function PlanStatusCard({
  eventId,
  eventStatus,
}: {
  readonly eventId: string;
  /** The event's own status, so the card can name why nothing is in force. */
  readonly eventStatus: string;
}) {
  const styles = useStyles();
  const { baseUrl, session } = useSession();
  const { formatInstant, formatInstantDate } = useDateTimeFormat();
  const token = session?.token ?? '';

  const planQuery = useQuery({
    queryKey: ['notification-plan', baseUrl, eventId],
    queryFn: ({ signal }) => getNotificationPlan(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const suppressionsQuery = useQuery({
    queryKey: ['notification-suppressions', baseUrl, eventId],
    queryFn: ({ signal }) => listNotificationSuppressions(baseUrl, token, eventId, signal),
    enabled: Boolean(token) && eventId.length > 0,
  });

  const plan = planQuery.data;
  const unavailable = planQuery.isError || suppressionsQuery.isError;
  const inForce = plan?.revisions.find((revision) => revision.status === 'in_force') ?? null;
  const cancelledRevision = [...(plan?.revisions ?? [])]
    .reverse()
    .find((revision) => revision.status === 'cancelled');
  const nextSend = planNextSend(plan?.instances ?? []);
  const suppressionLine = suppressionSummaryLine(suppressionsQuery.data?.suppressions ?? []);
  const caption = plan ? coverageCaption(plan) : null;

  return (
    <section className={styles.card} aria-label="Notifications" data-testid="plan-status-card">
      <div className={styles.head}>
        <Text className={styles.title}>Notifications</Text>
        <Text size={200} className={styles.muted} data-testid="plan-status-card-state">
          {/* AC-52: a failed read never reads as no plan. */}
          {unavailable
            ? 'Plan unavailable'
            : planQuery.isPending
              ? 'loading…'
              : plan?.status === 'in_force'
                ? `active · plan r${plan.revision}`
                : plan?.status === 'cancelled'
                  ? `cancelled · plan r${plan.revision}`
                  : 'not revised'}
        </Text>
      </div>

      {unavailable ? (
        <>
          <Text>
            <b>Plan unavailable</b>
          </Text>
          <Text size={200} className={styles.muted}>
            The plan could not be read, so this page cannot say whether the event notifies anyone.
          </Text>
        </>
      ) : planQuery.isPending ? (
        <Spinner size="tiny" label="Reading the plan…" />
      ) : plan?.status === 'in_force' ? (
        <>
          <div className={styles.row}>
            <Badge appearance="tint" size="small" color="success">
              In force
            </Badge>
            {plan.coverage === 'covered' ? (
              <Badge appearance="outline" size="small" color="success">
                {coverageLabel('covered')}
              </Badge>
            ) : null}
            <Text size={200}>
              since {formatInstant(inForce?.madeInForceAt) || '—'}
              {nextSend ? ` · next send ${formatInstantDate(nextSend.sendAt)}` : ''}
            </Text>
          </div>
          <div className={styles.row}>
            <Text size={200}>
              {plan.template
                ? `${plan.template.name} · r${plan.template.revision} frozen`
                : 'frozen'}
            </Text>
            {suppressionLine ? <Text size={200}>{suppressionLine}</Text> : null}
          </div>
          <Text size={200} className={styles.muted}>
            The event owns the plan; the template owns the words. Changing the plan makes a new
            revision, and this card names the one in force.
          </Text>
        </>
      ) : plan?.status === 'cancelled' ? (
        <>
          <div className={styles.row}>
            <Badge appearance="tint" size="small">
              Cancelled
            </Badge>
            <Text size={200}>since {formatInstant(cancelledRevision?.cancelledAt) || '—'}</Text>
          </div>
          <Text size={200} className={styles.muted}>
            {cancelledRevision?.cancelReason ?? 'No reason recorded'}. Members were not told.
          </Text>
        </>
      ) : (
        <>
          <Text>
            <b>Not notified yet</b>
          </Text>
          <div className={styles.row}>
            {plan?.coverage ? (
              <Badge appearance="outline" size="small">
                {coverageLabel(plan.coverage)}
              </Badge>
            ) : null}
            {caption ? <Text size={200}>{caption}</Text> : null}
          </div>
          <Text size={200} className={styles.muted}>
            {eventStatus === 'draft'
              ? 'The event is draft, so a revision cannot be made in force: publishing it opens the plan.'
              : `The event is ${eventStatus}, so no revision is in force and nobody is notified.`}
          </Text>
        </>
      )}

      <Link to={`/events/${encodeURIComponent(eventId)}/notifications`}>Open plan</Link>
    </section>
  );
}
