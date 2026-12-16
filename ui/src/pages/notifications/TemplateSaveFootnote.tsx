import { Text } from '@fluentui/react-components';
import type { NotificationTemplateRevision } from '../../api/notification-templates';
import { useTemplateStyles } from './templates-styles';

/**
 * The save/`If-Match` footnote the editor's three panes share (FR-87, grill Q6).
 * It was the rail's revisions disclosure footnote; the disclosure is gone, so
 * the foot of each pane carries it - a save writes a draft **beside** the ready
 * revision, a template holds at most one draft, and every save is conditional.
 *
 * The draft clause names the head's revision only while the head **is** the
 * draft: on a ready head there is no draft yet, and "overwrites the draft" is
 * the honest wording (drawings 39 and 39f).
 */
export interface TemplateSaveFootnoteProps {
  readonly head: Pick<NotificationTemplateRevision, 'revision' | 'state'>;
}

export function TemplateSaveFootnote({ head }: TemplateSaveFootnoteProps) {
  const styles = useTemplateStyles();

  return (
    <Text size={200} block className={styles.paneFootnote}>
      A save writes a draft <b>beside</b> the ready revision, which keeps serving until the draft is
      published. A template holds at most one draft: a second save before <b>Publish</b> overwrites
      {head.state === 'draft'
        ? ` r${head.revision} in place at the same revision number.`
        : ' the draft in place at the same revision number.'}{' '}
      Every save carries the revision&rsquo;s <code>If-Match</code> - a stale token answers{' '}
      <code>409 template_revision_stale</code>, an absent one <code>422 if_match_required</code>.
    </Text>
  );
}
