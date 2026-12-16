import { Badge, Text, type BadgeProps } from '@fluentui/react-components';
import type {
  NotificationTemplateDetail,
  NotificationTemplateRevision,
  NotificationTemplateRevisionState,
} from '../../api/notification-templates';
import { frozenPlansLine, type InForceRevisionCount } from '../../format/notification-in-force';
import { useTemplateStyles } from './templates-styles';

type BadgeColor = NonNullable<BadgeProps['color']>;

function stateColor(state: NotificationTemplateRevisionState): BadgeColor {
  if (state === 'ready') return 'success';
  if (state === 'superseded') return 'subtle';
  return 'informative';
}

/** The newest published revision below the head: what this head followed. */
function previousPublished(
  revisions: readonly NotificationTemplateRevision[],
  head: NotificationTemplateRevision,
): NotificationTemplateRevision | null {
  return (
    revisions
      .filter((row) => row.revision < head.revision && row.publishedAt !== null)
      .sort((left, right) => right.revision - left.revision)[0] ?? null
  );
}

export interface TemplatePlanLineProps {
  readonly detail: NotificationTemplateDetail;
  /** The in-force read counted per revision; null while it is unread or failed. */
  readonly inForceCountByRevision: readonly InForceRevisionCount[] | null;
}

/**
 * The editor's plan line, under the page title (drawings 39 and 39f; grill Q7).
 * One line answers what the revision history means to the plans: which revision
 * is head and in what state, which revision actually serves, and how many plans
 * hold which revision.
 *
 * The middle clause has two shapes and no third. While the head is a **draft**,
 * the ready revision is serving and the line says until when. After the publish,
 * the previous revision is superseded and the head is what new revisions use.
 * The frozen clause is drawn only from a landed read: an unread or failed
 * in-force list omits it rather than claiming a zero.
 */
export function TemplatePlanLine({ detail, inForceCountByRevision }: TemplatePlanLineProps) {
  const styles = useTemplateStyles();
  const head = detail.headRevision;
  const ready = detail.readyRevision;
  const previous = previousPublished(detail.revisions, head);

  const serving =
    head.state === 'draft' && ready !== null && ready.revision !== head.revision
      ? `r${ready.revision} · ready is serving until r${head.revision} is published`
      : previous !== null
        ? `r${previous.revision} · superseded — r${head.revision} is what new revisions use`
        : null;
  const frozen = frozenPlansLine(inForceCountByRevision);

  return (
    <div className={styles.planLine}>
      <Badge appearance="tint" color={stateColor(head.state)} size="medium">
        {`r${head.revision} · ${head.state}`}
      </Badge>
      {serving === null ? null : (
        <Text size={200} className={styles.planLineNote}>
          {serving}
        </Text>
      )}
      {frozen === null ? null : (
        <Text size={200} className={styles.planLineNote}>
          {frozen}
        </Text>
      )}
    </div>
  );
}
