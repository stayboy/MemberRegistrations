import {
  Button,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
} from '@fluentui/react-components';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { problemCode } from '../../api/errors';
import {
  saveNotificationTemplate,
  type NotificationChannel,
  type NotificationTemplateContent,
  type NotificationTemplateDetail,
  type NotificationTemplateScheduleSlot,
  type NotificationTemplateScope,
  type NotificationTriggerKind,
} from '../../api/notification-templates';
import { getNotificationDefaults } from '../../api/notification-defaults';
import { useSession } from '../../auth/SessionProvider';
import {
  channelLabel,
  TRIGGER_KIND_DESCRIPTIONS,
  TRIGGER_KIND_LABELS,
} from '../../format/notifications';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { TemplateSaveFootnote } from './TemplateSaveFootnote';
import { contentWithTriggerPayload, TriggerContentDialog } from './TriggerContentDialog';
import { useTemplateStyles } from './templates-styles';

const TRIGGER_KINDS: readonly NotificationTriggerKind[] = [
  'occurrence_opened',
  'activity_start',
  'media_posted',
];
const CHANNEL_ORDER: readonly NotificationChannel[] = ['email', 'sms', 'whatsapp', 'ussd'];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function payloadSnippet(payload: unknown): string {
  const record = asRecord(payload);
  if (!record) return 'Add content';
  const bodyText = typeof record.bodyText === 'string' ? record.bodyText.trim() : '';
  if (bodyText) return bodyText;
  const templateName = typeof record.templateName === 'string' ? record.templateName.trim() : '';
  if (templateName) {
    const map = asRecord(record.parameterMap);
    const names = map ? Object.keys(map) : [];
    return names.length > 0
      ? `${templateName} · ${names.map((name) => `{{${name}}}`).join(', ')}`
      : templateName;
  }
  const subject = typeof record.subject === 'string' ? record.subject.trim() : '';
  return subject || 'Add content';
}

function scheduleInput(schedule: readonly NotificationTemplateScheduleSlot[]): {
  kind: NotificationTemplateScheduleSlot['kind'];
  anchor: NotificationTemplateScheduleSlot['anchor'];
  offsetMinutes: number;
}[] {
  return schedule.map(({ kind, anchor, offsetMinutes }) => ({ kind, anchor, offsetMinutes }));
}

function isStaleCode(code: string | null | undefined): boolean {
  return code === 'template_revision_stale' || code === 'if_match_required';
}

export function TriggersPanel({
  templateId,
  detail,
  etag,
  draft,
  onSaved,
}: {
  readonly templateId: string;
  readonly detail: NotificationTemplateDetail;
  readonly etag: string;
  readonly draft: {
    readonly name: string;
    readonly description: string;
    readonly scope: NotificationTemplateScope;
  };
  onSaved(): Promise<unknown>;
}) {
  const styles = useTemplateStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  const [editing, setEditing] = useState<{
    readonly kind: NotificationTriggerKind;
    readonly channel: NotificationChannel;
  } | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const head = detail.headRevision;
  const defaultsQuery = useQuery({
    queryKey: ['notification-defaults', baseUrl],
    queryFn: ({ signal }) => getNotificationDefaults(baseUrl, token, signal),
    enabled: Boolean(token) && editing !== null,
  });

  const write = useMutation({
    mutationFn: (input: {
      readonly kind: NotificationTriggerKind;
      readonly payload: Record<string, unknown>;
    }) => {
      const content: NotificationTemplateContent = contentWithTriggerPayload(
        head.content,
        input.kind,
        input.payload,
      );
      return saveNotificationTemplate(
        baseUrl,
        token,
        templateId,
        {
          name: draft.name.trim(),
          description: draft.description.trim(),
          scope: draft.scope,
          schedule: scheduleInput(head.schedule),
          content,
        },
        etag,
      );
    },
    onError: (error) => {
      setFailure(writeFailure(error, 'The trigger content could not be changed'));
    },
  });

  async function saveTrigger(
    kind: NotificationTriggerKind,
    payload: Record<string, unknown>,
  ): Promise<NotificationTemplateDetail> {
    try {
      const saved = await write.mutateAsync({ kind, payload });
      setFailure(null);
      await onSaved();
      return saved;
    } catch (error) {
      if (isStaleCode(problemCode(error))) setFailure(null);
      throw error;
    }
  }

  async function reloadAfterStale(): Promise<void> {
    try {
      await onSaved();
      setFailure(null);
    } catch {
      // The banner stays when the re-read fails.
    }
  }

  const definedKinds = TRIGGER_KINDS.filter((kind) => asRecord(head.content.kinds[kind]) !== null);
  const meta = `${definedKinds.length} trigger kind${definedKinds.length === 1 ? '' : 's'} · no schedule`;

  return (
    <section className={styles.paneCard} aria-label="Triggers">
      <div className={styles.sectionHead}>
        <Text size={200} className={styles.muted}>
          {meta}
        </Text>
      </div>

      {failure ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>{failure.title}</MessageBarTitle>
            {failure.message}
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              isStaleCode(failure.code) ? (
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={() => void reloadAfterStale()}
                >
                  Reload
                </Button>
              ) : (
                <Button size="small" appearance="transparent" onClick={() => setFailure(null)}>
                  Dismiss
                </Button>
              )
            }
          />
        </MessageBar>
      ) : null}

      <div className={styles.tableWrap}>
        <Table
          className={styles.slotTable}
          size="small"
          aria-label="Trigger content, one row per trigger kind, with the condition it fires on and every channel it carries"
        >
          <TableHeader>
            <TableRow>
              <TableHeaderCell>Kind</TableHeaderCell>
              <TableHeaderCell>Fires when</TableHeaderCell>
              <TableHeaderCell>Content</TableHeaderCell>
            </TableRow>
          </TableHeader>
          <TableBody>
            {TRIGGER_KINDS.map((kind, index) => {
              const payload = asRecord(head.content.kinds[kind]);
              const description = TRIGGER_KIND_DESCRIPTIONS[kind];
              return (
                <TableRow key={kind}>
                  <TableCell>
                    <div className={styles.kindCell}>
                      <span className={styles.rowMarker} aria-hidden="true">
                        {index + 1}
                      </span>
                      <Text weight="semibold">{TRIGGER_KIND_LABELS[kind]}</Text>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className={styles.scheduleCell}>
                      <Text>{description.firesWhen}</Text>
                      <Text size={200} className={styles.muted}>
                        {description.detail}
                      </Text>
                    </div>
                  </TableCell>
                  <TableCell>
                    <div className={styles.contentCell}>
                      {CHANNEL_ORDER.map((channel) => {
                        const snippet =
                          channel === 'ussd'
                            ? payload?.ussd
                              ? payloadSnippet(payload.ussd)
                              : payload?.sms
                                ? 'from SMS'
                                : 'Add content'
                            : payloadSnippet(payload?.[channel]);
                        const label = channel === 'ussd' ? 'Inbox' : channelLabel(channel);
                        return (
                          <div key={channel} className={styles.channelLine}>
                            <Text size={200} className={styles.channelLabel}>
                              {label}
                            </Text>
                            <Button
                              appearance="transparent"
                              size="small"
                              className={
                                snippet === 'from SMS' || snippet === 'Add content'
                                  ? styles.channelButtonInherits
                                  : styles.channelButton
                              }
                              aria-label={`${label}: ${snippet}`}
                              title={`Open the ${label} editor for the ${TRIGGER_KIND_LABELS[kind]} trigger`}
                              onClick={() => setEditing({ kind, channel })}
                            >
                              {snippet}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>

      <div className={styles.note}>
        <Text size={200}>
          A trigger kind is <b>not a slot</b>: it carries no offset, no anchor and no row in the
          schedule, and its condition is the whole of when it fires. The three kinds are closed —{' '}
          <code>occurrence_opened</code>, <code>activity_start</code> and <code>media_posted</code>{' '}
          — and a revision defines their content beside its slots, never instead of them: a template
          still needs at least one scheduled slot (FR-70). <b>WhatsApp</b> carries the title and the
          sub-activity name only, so <code>{'{{mediaUrl}}'}</code> is refused there and allowed in
          email, SMS, inbox and the USSD body (Q14). <b>Sub-activity start</b> fires from the tick
          within 15 minutes of the start, and nothing fires for a start already past.
        </Text>
      </div>

      <TemplateSaveFootnote head={head} />

      {editing ? (
        <TriggerContentDialog
          key={`${editing.kind}:${editing.channel}`}
          templateId={templateId}
          detail={detail}
          kind={editing.kind}
          initialChannel={editing.channel}
          defaults={defaultsQuery.data}
          onSave={saveTrigger}
          onClose={() => setEditing(null)}
        />
      ) : null}
    </section>
  );
}
