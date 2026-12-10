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
  Tooltip,
} from '@fluentui/react-components';
import { AddRegular, DeleteRegular } from '@fluentui/react-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import {
  previewNotificationTemplate,
  saveNotificationTemplate,
  type NotificationChannel,
  type NotificationTemplateContent,
  type NotificationTemplateDetail,
  type NotificationTemplateEvent,
  type NotificationTemplateScheduleSlot,
  type NotificationTemplateScheduleSlotInput,
  type NotificationTemplateScope,
} from '../../api/notification-templates';
import { useSession } from '../../auth/SessionProvider';
import {
  canAddNotificationSlot,
  NOTIFICATION_SLOT_MAX,
  offsetInWords,
} from '../../format/notification-offset';
import { ussdScreens } from '../../format/notification-counters';
import { channelLabel, slotKindLabel } from '../../format/notifications';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { AddSlotDialog } from './AddSlotDialog';
import { useTemplateStyles } from './templates-styles';

/**
 * The template editor's **Schedule & content** panel (FR-70, FR-76, AC-96). One
 * row per slot in schedule order, carrying the kind, the offset in words, the
 * resolved instant and one line per channel the slot carries.
 *
 * Add and remove are writes, not local edits: the whole revision is PUT with
 * the read's `If-Match`, so every row the wizard later opens already carries its
 * server-assigned `slotId` and a failed write leaves the panel exactly as it
 * was. No id is ever minted here - the write maps the read's schedule down to
 * `kind`, `anchor` and `offsetMinutes` (the contract's strict write shape).
 *
 * A slot is removable only while it is the **last** of its kind: the client
 * offers no drag and no reorder, so a positional id never shifts. The rule is
 * stated where it matters (the disabled remove names the reason, and the note
 * under the table says why), and removing a slot also drops the override keyed
 * on it - an override naming a slot the schedule no longer carries would be
 * refused `422 slot_override_invalid`.
 */

interface ChannelLine {
  readonly channel: NotificationChannel;
  readonly text: string;
  readonly inherits: boolean;
}

const CHANNEL_ORDER: readonly NotificationChannel[] = ['email', 'sms', 'whatsapp'];

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

function payloadBody(payload: unknown): string {
  const record = asRecord(payload);
  return record && typeof record.bodyText === 'string' ? record.bodyText : '';
}

/**
 * A payload's short snippet: the plain-text alternative for email and SMS, the
 * approved template plus its variable atoms for WhatsApp. The row is a summary;
 * the wizard shows the whole body on its channel pane.
 */
function payloadSnippet(payload: unknown): string {
  const record = asRecord(payload);
  if (!record) return 'Own message';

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
  return subject || 'Own message';
}

function firstIndexInKind(
  schedule: readonly NotificationTemplateScheduleSlot[],
  kind: NotificationTemplateScheduleSlot['kind'],
): number {
  return schedule.findIndex((slot) => slot.kind === kind);
}

function isLastInKind(
  schedule: readonly NotificationTemplateScheduleSlot[],
  index: number,
): boolean {
  const slot = schedule[index];
  if (!slot) return false;
  return !schedule.slice(index + 1).some((candidate) => candidate.kind === slot.kind);
}

/** The channels a row carries, as an inherited mark or a short snippet (FR-76). */
function channelLines(
  slot: NotificationTemplateScheduleSlot,
  index: number,
  schedule: readonly NotificationTemplateScheduleSlot[],
  content: NotificationTemplateContent,
): ChannelLine[] {
  const override = content.slotOverrides?.[slot.slotId];
  const kindPayload = content.kinds[slot.kind];
  const isFirst = firstIndexInKind(schedule, slot.kind) === index;

  const effective = (channel: NotificationChannel): unknown => {
    if (isFirst) return kindPayload?.[channel];
    return override?.[channel] ?? kindPayload?.[channel];
  };
  const inherits = (channel: NotificationChannel): boolean =>
    !isFirst && override?.[channel] === undefined;

  const lines: ChannelLine[] = [];
  for (const channel of CHANNEL_ORDER) {
    const payload = effective(channel);
    if (!payload) continue;
    lines.push({
      channel,
      inherits: inherits(channel),
      text: inherits(channel)
        ? `Inherits the first ${slotKindLabel(slot.kind)}`
        : payloadSnippet(payload),
    });
  }

  // The inbox is the last line wherever the slot carries SMS: it reads the SMS
  // body unless the slot (or its kind) owns a custom inbox body (FR-70, FR-84).
  if (effective('sms')) {
    const ussd = effective('ussd');
    if (inherits('ussd') && ussd) {
      lines.push({
        channel: 'ussd',
        inherits: true,
        text: `Inherits the first ${slotKindLabel(slot.kind)}`,
      });
    } else if (ussd) {
      const screens = ussdScreens(payloadBody(ussd));
      lines.push({
        channel: 'ussd',
        inherits: false,
        text: `own · ${screens} screen${screens === 1 ? '' : 's'}`,
      });
    } else {
      lines.push({ channel: 'ussd', inherits: false, text: 'from SMS' });
    }
  }

  return lines;
}

/** The read's schedule mapped down to the contract's strict write shape. */
function scheduleInput(
  schedule: readonly NotificationTemplateScheduleSlot[],
): NotificationTemplateScheduleSlotInput[] {
  return schedule.map(({ kind, anchor, offsetMinutes }) => ({ kind, anchor, offsetMinutes }));
}

/** Drop the override keyed on a removed slot; an orphan key is refused at save. */
function withoutSlotOverride(
  content: NotificationTemplateContent,
  slotId: string,
): NotificationTemplateContent {
  const overrides = content.slotOverrides;
  if (!overrides || !(slotId in overrides)) return content;
  const rest = Object.fromEntries(Object.entries(overrides).filter(([key]) => key !== slotId));
  return { ...content, slotOverrides: rest };
}

interface ScheduleChange {
  readonly schedule: readonly NotificationTemplateScheduleSlotInput[];
  readonly content: NotificationTemplateContent;
}

/** One slot's row: presentational, every value and callback comes from the panel. */
function SlotRow({
  slot,
  position,
  words,
  resolved,
  lines,
  canRemove,
  removeHint,
  removing,
  onRemove,
}: {
  slot: NotificationTemplateScheduleSlot;
  position: number;
  words: string;
  resolved: string;
  lines: readonly ChannelLine[];
  canRemove: boolean;
  removeHint: string;
  removing: boolean;
  onRemove(): void;
}) {
  const styles = useTemplateStyles();
  const removeLabel = `Remove slot ${position}, ${slotKindLabel(slot.kind)} ${words}`;

  return (
    <TableRow>
      <TableCell>
        <div className={styles.kindCell}>
          <span className={styles.rowMarker} aria-hidden="true">
            {position}
          </span>
          <Text weight="semibold">{slotKindLabel(slot.kind)}</Text>
        </div>
      </TableCell>
      <TableCell>
        <div className={styles.scheduleCell}>
          <Text>{words}</Text>
          <Text size={200} className={styles.muted}>
            {resolved}
          </Text>
        </div>
      </TableCell>
      <TableCell>
        <div className={styles.contentCell}>
          {lines.map((line) => (
            <div key={line.channel} className={styles.channelLine}>
              <Text size={200} className={styles.channelLabel}>
                {channelLabel(line.channel)}
              </Text>
              <Text
                size={200}
                className={line.inherits ? styles.inherits : styles.channelText}
                title={line.text}
              >
                {line.text}
              </Text>
            </div>
          ))}
        </div>
      </TableCell>
      <TableCell>
        <Tooltip content={removeHint} relationship="description">
          <Button
            size="small"
            appearance="subtle"
            icon={<DeleteRegular />}
            aria-label={removeLabel}
            disabled={!canRemove || removing}
            onClick={onRemove}
          />
        </Tooltip>
      </TableCell>
    </TableRow>
  );
}

export interface SchedulePanelProps {
  readonly templateId: string;
  /** The head revision the rows, their content and the `If-Match` come from. */
  readonly detail: NotificationTemplateDetail;
  /** The ETag the detail read advertised; an empty token is refused at save. */
  readonly etag: string;
  /** The record's live form values: a slot write replaces the whole revision. */
  readonly draft: {
    readonly name: string;
    readonly description: string;
    readonly scope: NotificationTemplateScope;
  };
  /** The scope's matching events, so a resolved line can name its sample. */
  readonly events: readonly NotificationTemplateEvent[];
  /** Re-read the detail after a write, so the rows and ETag are the server's. */
  onSaved(): Promise<unknown>;
}

export function SchedulePanel({
  templateId,
  detail,
  etag,
  draft,
  events,
  onSaved,
}: SchedulePanelProps) {
  const styles = useTemplateStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';

  const [addOpen, setAddOpen] = useState(false);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const head = detail.headRevision;
  const schedule = head.schedule;

  // The same read the Preview dialog uses, and the same cache entry: the
  // resolved instant is the preview's per-slot answer, never a client guess.
  const previewQuery = useQuery({
    queryKey: ['notification-template-preview', baseUrl, templateId, head.revision],
    queryFn: ({ signal }) =>
      previewNotificationTemplate(baseUrl, token, templateId, undefined, signal),
    enabled: Boolean(token),
  });

  const write = useMutation({
    mutationFn: (change: ScheduleChange) =>
      saveNotificationTemplate(
        baseUrl,
        token,
        templateId,
        {
          name: draft.name.trim(),
          description: draft.description.trim(),
          scope: draft.scope,
          schedule: change.schedule,
          content: change.content,
        },
        etag,
      ),
    onSuccess: async () => {
      setFailure(null);
      setAddOpen(false);
      await onSaved();
    },
    onError: (error) => {
      // The rows are the server's read, so nothing on screen moved; closing the
      // dialog brings the banner into view rather than hiding it behind the modal.
      setAddOpen(false);
      setFailure(writeFailure(error, 'The schedule could not be changed'));
    },
  });

  const sampleEventId = previewQuery.data?.sampleEventId;
  const sampleEventName = sampleEventId
    ? (events.find((event) => event.id === sampleEventId)?.name ?? null)
    : null;

  function resolvedText(slot: NotificationTemplateScheduleSlot): string {
    if (slot.anchor === 'revision') return 'resolves at the revise instant';
    if (previewQuery.isError) return 'the instant could not be resolved';
    if (previewQuery.isPending) return 'resolving the instant…';
    const entry = previewQuery.data?.slots.find((candidate) => candidate.slotId === slot.slotId);
    if (!entry) return 'the instant is not resolved yet';
    if (entry.resolvedAt) {
      const instant = format.formatInstant(entry.resolvedAt);
      return `resolves ${instant}${sampleEventName ? ` for ${sampleEventName}` : ''}`;
    }
    return slot.anchor.startsWith('occurrence')
      ? 'no live occurrence yet'
      : 'waits for a matching event';
  }

  function addSlot(slot: NotificationTemplateScheduleSlotInput): void {
    write.mutate({
      schedule: [...scheduleInput(head.schedule), slot],
      content: head.content,
    });
  }

  function removeSlot(index: number): void {
    const slot = head.schedule[index];
    if (!slot || !isLastInKind(head.schedule, index)) return;
    write.mutate({
      schedule: scheduleInput(head.schedule).filter((_, position) => position !== index),
      content: withoutSlotOverride(head.content, slot.slotId),
    });
  }

  const kindCount = new Set(schedule.map((slot) => slot.kind)).size;
  const inheritsCount = schedule.filter(
    (slot, index) => firstIndexInKind(schedule, slot.kind) !== index,
  ).length;
  const atCap = !canAddNotificationSlot(schedule.length);
  const meta = `${schedule.length} of ${NOTIFICATION_SLOT_MAX} slots · ${kindCount} kind${kindCount === 1 ? '' : 's'} · ${inheritsCount} ${inheritsCount === 1 ? 'inherits' : 'inherit'}`;

  return (
    <section className={styles.section} aria-label="Schedule and content">
      <div className={styles.sectionHead}>
        <Text className={styles.sectionTitle}>Schedule &amp; content</Text>
        <div className={styles.scheduleControls}>
          <Text size={200} className={styles.muted}>
            {meta}
          </Text>
          <Tooltip
            content={
              atCap
                ? `A template holds at most ${NOTIFICATION_SLOT_MAX} slots`
                : 'Add a slot at the event’s start, then set its timing'
            }
            relationship="description"
          >
            <Button
              icon={<AddRegular />}
              disabled={atCap || write.isPending}
              onClick={() => {
                setFailure(null);
                setAddOpen(true);
              }}
            >
              Add a slot
            </Button>
          </Tooltip>
        </div>
      </div>

      {failure ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>{failure.title}</MessageBarTitle>
            {failure.message}
          </MessageBarBody>
          <MessageBarActions
            containerAction={
              <Button size="small" appearance="transparent" onClick={() => setFailure(null)}>
                Dismiss
              </Button>
            }
          />
        </MessageBar>
      ) : null}

      {schedule.length === 0 ? (
        <Text size={200} className={styles.muted}>
          This draft has no slots yet. A template needs at least one before it can be published.
        </Text>
      ) : (
        <div className={styles.tableWrap}>
          <Table className={styles.slotTable} size="small" aria-label="Slots">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Kind</TableHeaderCell>
                <TableHeaderCell>Schedule</TableHeaderCell>
                <TableHeaderCell>Content</TableHeaderCell>
                <TableHeaderCell>
                  <span className={styles.muted}>Actions</span>
                </TableHeaderCell>
              </TableRow>
            </TableHeader>
            <TableBody>
              {schedule.map((slot, index) => {
                const lastInKind = isLastInKind(schedule, index);
                return (
                  <SlotRow
                    key={slot.slotId}
                    slot={slot}
                    position={index + 1}
                    words={offsetInWords(slot.anchor, slot.offsetMinutes)}
                    resolved={resolvedText(slot)}
                    lines={channelLines(slot, index, schedule, head.content)}
                    canRemove={lastInKind}
                    removeHint={
                      lastInKind
                        ? 'Remove this slot'
                        : `Remove the later ${slotKindLabel(slot.kind).toLowerCase()} slots first`
                    }
                    removing={write.isPending}
                    onRemove={() => removeSlot(index)}
                  />
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <div className={styles.note}>
        <Text size={200}>
          Every row is one slot: the kind, the offset in words against its anchor, the instant it
          resolves for the first matching event, and one labelled line per channel the slot carries.
          A channel with no body and no inheritance is omitted. A later slot of a kind{' '}
          <strong>inherits the first</strong> slot&apos;s message; <strong>Own message</strong>{' '}
          copies all four channels — Email, SMS, WhatsApp and Inbox — and the slot then stands alone
          (FR-70). A slot can be removed only while it is the last of its kind: removing an earlier
          one would renumber the later slots and strand the messages they own, so remove the later
          rows first. Slots stay in schedule order — there is no drag and no reorder.
        </Text>
      </div>

      {addOpen ? (
        <AddSlotDialog
          onClose={() => setAddOpen(false)}
          onAdd={addSlot}
          pending={write.isPending}
          existingKinds={[...new Set(schedule.map((slot) => slot.kind))]}
        />
      ) : null}
    </section>
  );
}
