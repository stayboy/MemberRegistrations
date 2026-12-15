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
  Tab,
  TabList,
  Text,
  Tooltip,
} from '@fluentui/react-components';
import { AddRegular, DeleteRegular, EditRegular } from '@fluentui/react-icons';
import { useMutation, useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import { problemCode } from '../../api/errors';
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
import { getNotificationDefaults } from '../../api/notification-defaults';
import { useSession } from '../../auth/SessionProvider';
import {
  canAddNotificationSlot,
  NOTIFICATION_SLOT_MAX,
  offsetInWords,
} from '../../format/notification-offset';
import { ussdScreens } from '../../format/notification-counters';
import { notificationVariableCount } from '../../format/notification-variables';
import { channelLabel, slotKindLabel } from '../../format/notifications';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { AddSlotDialog } from './AddSlotDialog';
import {
  SlotWizardDialog,
  type LoadSlotPreview,
  type SlotSaveRequest,
  type SlotWizardChannel,
  type SlotWizardFullPreview,
  type SlotWizardStep,
  type SlotWizardStoredPreview,
  type SlotWizardTarget,
} from './SlotWizardDialog';
import { VariablesPanel } from './VariablesPanel';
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
 *
 * Every row opens the **slot wizard**: the row's **Edit** verb opens its
 * Message step, and each channel line opens that channel's pane. The wizard
 * holds a local draft and writes once, on **Save and preview**, through the same
 * PUT this panel owns - so the etag, the revision and the error handling stay
 * here - and the saved detail goes back to the wizard because the Preview step's
 * identity is that PUT's own `(revision, updatedAt)` (FR-78, AC-111).
 *
 * The section carries two tabs: **Slots**, the schedule above, and
 * **Variables**, the reference of the body names the revision's kinds can use
 * (N-7).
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

/** A stale or missing `If-Match` is answered by a re-read, never by a blind retry. */
function isStaleCode(code: string | null | undefined): boolean {
  return code === 'template_revision_stale' || code === 'if_match_required';
}

/** What the wizard is open on: the slot, the step and where it was opened from. */
interface WizardOpen {
  readonly target: SlotWizardTarget;
  readonly step: SlotWizardStep;
  readonly openedFrom: string | null;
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
  onEdit,
  onOpenChannel,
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
  onEdit(): void;
  onOpenChannel(channel: SlotWizardChannel): void;
}) {
  const styles = useTemplateStyles();
  const removeLabel = `Remove slot ${position}, ${slotKindLabel(slot.kind)} ${words}`;
  const editLabel = `Edit slot ${position}, ${slotKindLabel(slot.kind)} ${words}`;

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
              <Button
                appearance="transparent"
                size="small"
                className={line.inherits ? styles.channelButtonInherits : styles.channelButton}
                aria-label={`${channelLabel(line.channel)}: ${line.text}`}
                title={line.text}
                onClick={() => onOpenChannel(line.channel)}
              >
                {line.text}
              </Button>
            </div>
          ))}
        </div>
      </TableCell>
      <TableCell>
        <div className={styles.rowActions}>
          <Tooltip content="Open this slot in the wizard" relationship="description">
            <Button
              size="small"
              appearance="subtle"
              icon={<EditRegular />}
              aria-label={editLabel}
              disabled={removing}
              onClick={onEdit}
            />
          </Tooltip>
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
        </div>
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
  /** The wizard's Full preview door: the page opens its dialog at this pair. */
  onOpenFullPreview(target: SlotWizardFullPreview): void;
}

export function SchedulePanel({
  templateId,
  detail,
  etag,
  draft,
  events,
  onSaved,
  onOpenFullPreview,
}: SchedulePanelProps) {
  const styles = useTemplateStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';

  const [addOpen, setAddOpen] = useState(false);
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [tab, setTab] = useState<'slots' | 'variables'>('slots');
  const [wizard, setWizard] = useState<WizardOpen | null>(null);

  const head = detail.headRevision;
  const schedule = head.schedule;

  // The same read the schedule rows' resolved instant comes from. It is not the
  // page dialog's cache entry: the dialog's key carries the sample event and the
  // head revision, so this one answers the head with the server's default sample.
  const previewQuery = useQuery({
    queryKey: ['notification-template-preview', baseUrl, templateId, head.revision],
    queryFn: ({ signal }) => previewNotificationTemplate(baseUrl, token, templateId, { signal }),
    enabled: Boolean(token),
  });

  // The church's defaults, read while the wizard is open: the WhatsApp pane
  // offers the church's approved templates and nothing else (FR-62).
  const defaultsQuery = useQuery({
    queryKey: ['notification-defaults', baseUrl],
    queryFn: ({ signal }) => getNotificationDefaults(baseUrl, token, signal),
    enabled: Boolean(token) && wizard !== null,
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

  /**
   * The stale answer's one verb: re-read the detail so the next PUT carries the
   * server's current token, and dismiss the banner only once the read landed.
   * The rows themselves are always the server's read, so nothing local is lost.
   */
  async function reloadAfterStale(): Promise<void> {
    try {
      await onSaved();
      setFailure(null);
    } catch {
      // The re-read failed too; the banner and the rows remain as they were.
    }
  }

  const sampleEventId = previewQuery.data?.sampleEventId;
  const sampleEvent = sampleEventId
    ? (events.find((event) => event.id === sampleEventId) ?? null)
    : null;
  const sampleEventName = sampleEvent?.name ?? null;
  /** The labelled sample the wizard's Preview step draws: the event and its day. */
  const sampleEventLabel = sampleEvent
    ? [
        sampleEvent.name,
        sampleEvent.nextOccurrence ? format.formatDate(sampleEvent.nextOccurrence) : null,
      ]
        .filter(Boolean)
        .join(' · ')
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

  /**
   * The wizard's write: the one PUT that carries its edited slot and its edited
   * content. The wizard keeps its own draft and shows the failure itself; the
   * panel owns the etag, the revision and the re-read. The saved detail travels
   * back because the Preview gate's identity is the PUT's own `(revision,
   * updatedAt)`, never a guess at what the read will say next (FR-78, AC-111).
   */
  async function saveSlot(request: SlotSaveRequest): Promise<NotificationTemplateDetail> {
    const index = schedule.findIndex((slot) => slot.slotId === request.slotId);
    if (index < 0) throw new Error('The slot is no longer in the schedule.');
    const nextSchedule = scheduleInput(schedule).map((entry, position) =>
      position === index
        ? { kind: entry.kind, anchor: request.anchor, offsetMinutes: request.offsetMinutes }
        : entry,
    );
    try {
      return await write.mutateAsync({ schedule: nextSchedule, content: request.content });
    } catch (error) {
      // The wizard shows the stale failure itself and offers the close-and-reload
      // path; the panel must not leave a second copy of it behind the modal.
      if (isStaleCode(problemCode(error))) setFailure(null);
      throw error;
    }
  }

  /**
   * The Preview step's read: the **stored** revision's blocks, on the sample the
   * panel's own preview read resolved, so the wizard previews one event rather
   * than a second choice.
   */
  const loadStoredPreview: LoadSlotPreview = async (revision) => {
    const preview = await previewNotificationTemplate(baseUrl, token, templateId, {
      sampleEventId: sampleEventId ?? undefined,
      revision,
    });
    return { preview, sampleName: sampleEventLabel } satisfies SlotWizardStoredPreview;
  };

  function openWizard(
    slotId: string,
    channel: SlotWizardChannel | null,
    step: SlotWizardStep,
    openedFrom: string | null,
  ): void {
    setFailure(null);
    setWizard({ target: { slotId, channel }, step, openedFrom });
  }

  const kinds = [...new Set(schedule.map((slot) => slot.kind))];
  const variableCount = notificationVariableCount(kinds);
  const kindCount = kinds.length;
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

      <TabList
        selectedValue={tab}
        onTabSelect={(_, data) => setTab(data.value as 'slots' | 'variables')}
        aria-label="Schedule and content"
      >
        <Tab value="slots">{`Slots ${schedule.length}`}</Tab>
        <Tab value="variables">{`Variables ${variableCount}`}</Tab>
      </TabList>

      {tab === 'variables' ? (
        <VariablesPanel kinds={kinds} />
      ) : (
        <>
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
                        onEdit={() =>
                          openWizard(slot.slotId, null, 'message', `opened from slot ${index + 1}`)
                        }
                        onOpenChannel={(channel) =>
                          openWizard(
                            slot.slotId,
                            channel,
                            'content',
                            `opened from the ${channelLabel(channel)} line`,
                          )
                        }
                      />
                    );
                  })}
                </TableBody>
              </Table>
            </div>
          )}

          <div className={styles.note}>
            <Text size={200}>
              Every row is one slot: the kind, the offset in words against its anchor, the instant
              it resolves for the first matching event, and one labelled line per channel the slot
              carries. A channel with no body and no inheritance is omitted. Every line opens that
              channel&apos;s editor in the wizard, and the row&apos;s <strong>Edit</strong> opens
              the slot&apos;s message and timing. A later slot of a kind{' '}
              <strong>inherits the first</strong> slot&apos;s message; <strong>Own message</strong>{' '}
              copies all four channels — Email, SMS, WhatsApp and Inbox — and the slot then stands
              alone (FR-70). A slot can be removed only while it is the last of its kind: removing
              an earlier one would renumber the later slots and strand the messages they own, so
              remove the later rows first. Slots stay in schedule order — there is no drag and no
              reorder.
            </Text>
          </div>
        </>
      )}

      {addOpen ? (
        <AddSlotDialog
          onClose={() => setAddOpen(false)}
          onAdd={addSlot}
          pending={write.isPending}
          existingKinds={kinds}
        />
      ) : null}

      {wizard ? (
        <SlotWizardDialog
          key={`${wizard.target.slotId}:${wizard.target.channel ?? 'message'}`}
          open
          target={wizard.target}
          schedule={schedule}
          content={head.content}
          defaults={defaultsQuery.data}
          resolvedText={
            schedule.find((slot) => slot.slotId === wizard.target.slotId)
              ? resolvedText(schedule.find((slot) => slot.slotId === wizard.target.slotId)!)
              : null
          }
          openedFrom={wizard.openedFrom}
          initialStep={wizard.step}
          storedHead={{ revision: head.revision, updatedAt: detail.updatedAt }}
          onSave={saveSlot}
          loadPreview={loadStoredPreview}
          onFullPreview={(target) => {
            // The door closes the wizard and hands the page the pair to open.
            setWizard(null);
            onOpenFullPreview(target);
          }}
          onReload={onSaved}
          onClose={() => setWizard(null)}
        />
      ) : null}
    </section>
  );
}
