import { Badge, Text } from '@fluentui/react-components';
import type {
  NotificationTemplateTriggerPreviewBlock,
  NotificationTriggerKind,
} from '../../api/notification-templates';
import { TRIGGER_KIND_LABELS } from '../../format/notifications';
import { useTemplateStyles } from './templates-styles';

/**
 * One trigger kind rendered for all four channels with the sample values the
 * preview read returns (event-occurrence-media Q14, mock 83). Shared by the
 * page preview dialog and the trigger content wizard's Preview step.
 */
export function TriggerKindPreview({
  kind,
  blocks,
  showNotes = true,
}: {
  readonly kind: NotificationTriggerKind;
  readonly blocks: readonly NotificationTemplateTriggerPreviewBlock[];
  readonly showNotes?: boolean;
}) {
  const styles = useTemplateStyles();
  return (
    <>
      <div className={styles.triggerHead}>
        <Text weight="semibold">{TRIGGER_KIND_LABELS[kind]}</Text>
        <Badge appearance="tint" size="small" color="informative">
          {kind}
        </Badge>
      </div>
      {blocks.length === 0 ? (
        <Text size={200} className={styles.muted}>
          This trigger kind carries no content yet.
        </Text>
      ) : (
        <div className={styles.triggerGrid}>
          {blocks.map((block) => (
            <div key={block.channel} className={styles.triggerCell}>
              <Text className={styles.triggerCellLabel}>
                {block.channel === 'email'
                  ? 'Email · subject'
                  : block.channel === 'sms'
                    ? 'SMS · plain text'
                    : block.channel === 'whatsapp'
                      ? 'WhatsApp · approved template'
                      : 'Inbox · from SMS'}
              </Text>
              {block.channel === 'email' && block.subject ? (
                <Text className={styles.triggerCellText} weight="semibold">
                  {block.subject}
                </Text>
              ) : null}
              <Text className={styles.triggerCellText}>
                {block.channel === 'whatsapp' && block.templateName
                  ? `${block.templateName} · ${block.body}`
                  : block.body}
              </Text>
            </div>
          ))}
        </div>
      )}
      {showNotes ? (
        <>
          <Text size={200} className={styles.muted}>
            <b>No file is attached on any channel.</b> A PDF or a link is reached through its
            shortened first-party link in the email, SMS, inbox and USSD body; WhatsApp carries the
            title alone, because v1 has no URL-button template. The trigger content is frozen with
            the revision, so this render is what a plan in force would send.
          </Text>
          <Text size={200} className={styles.muted}>
            Sample values only — the occurrence, the sub-activity and the item are the
            sample&apos;s, not a member&apos;s.
          </Text>
        </>
      ) : null}
    </>
  );
}
