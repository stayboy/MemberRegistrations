import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Dropdown,
  Field,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Spinner,
  Tab,
  TabList,
  Text,
} from '@fluentui/react-components';
import { DismissRegular } from '@fluentui/react-icons';
import { useQuery } from '@tanstack/react-query';
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  previewNotificationTemplate,
  type NotificationChannel,
  type NotificationTemplateEvent,
  type NotificationTemplateTriggerPreviewBlock,
  type NotificationTriggerKind,
} from '../../api/notification-templates';
import { ApiError, problemCode } from '../../api/errors';
import { useSession } from '../../auth/SessionProvider';
import {
  isNoSamplePreview,
  NO_SAMPLE_COPY,
  PreviewChannelPager,
  previewSlotChannels,
  previewSlotLabel,
  previewSlotResolutionText,
  previewSlots,
  TemplatePreviewBlocks,
} from '../../components/TemplatePreviewBlocks';
import { channelLabel, TRIGGER_KIND_LABELS } from '../../format/notifications';
import { getNotificationDefaults } from '../../api/notification-defaults';
import { TriggerKindPreview } from './TriggerKindPreview';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { useTemplateStyles } from './templates-styles';

/**
 * FR-78's read-only preview, opened from the editor's bare-icon utility (and by
 * the wizard's **Full preview** door, which presets the slot and channel).
 *
 * The surface draws **one slot × one channel at a time**: the slot chooser fixes
 * the slot, the channel toggles name the channel, and the shared
 * `TemplatePreviewBlocks` draws the pair as the message sends. The filtering and
 * the counts sit on the right rail the signed 29 v22 drawing shows - the
 * sample-event picker, the slot chooser and its resolved line, the channel
 * toggles and the recipient counts - leaving the render the whole main column.
 * The sample-event picker sits over the events the page already read; the first
 * match is selected by default and **always sent explicitly**.
 *
 * Two refusals have their own answer. The no-sample branch (no event matches the
 * Applies to) is a `200` that says there is nothing to fill in. A `422` names the
 * sample the read will not accept - the scope moved since the page read it - and
 * the only verb is **Refresh events**: the picker resets to the refreshed first
 * row and asks again with *that* id, never with the one that was refused.
 */

/** How long the door's outline holds the block it pointed at. */
const HIGHLIGHT_MS = 1200;

export interface TemplatePreviewDialogProps {
  readonly open: boolean;
  readonly templateId: string;
  /** The head revision the read carries: each revision's blocks live under their
   * own query entry, so a preview re-opened after a save cannot serve the
   * previous revision's cached render. */
  readonly headRevision: number | undefined;
  /** The events the Applies to selects, as the page already read them. */
  readonly events: readonly NotificationTemplateEvent[];
  /** The slot the dialog opens on (the wizard's door). */
  readonly initialSlotId?: string | null;
  /** The channel the dialog opens on, when the slot carries it. */
  readonly initialChannel?: NotificationChannel | null;
  /** The slot the door pointed at: its block is outlined briefly. */
  readonly focusSlotId?: string | null;
  /** Re-read the matching events after a refused sample; returns the fresh rows. */
  onRefreshEvents(): Promise<readonly NotificationTemplateEvent[]>;
  onClose(): void;
}

export function TemplatePreviewDialog({
  open,
  templateId,
  headRevision,
  events,
  initialSlotId = null,
  initialChannel = null,
  focusSlotId = null,
  onRefreshEvents,
  onClose,
}: TemplatePreviewDialogProps) {
  const styles = useTemplateStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';

  const [pickedEventId, setPickedEventId] = useState<string | null>(null);
  const [slotId, setSlotId] = useState<string | null>(() => initialSlotId ?? focusSlotId);
  const [channel, setChannel] = useState<NotificationChannel | null>(initialChannel);
  const [triggerKind, setTriggerKind] = useState<NotificationTriggerKind | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [highlight, setHighlight] = useState(Boolean(focusSlotId));
  /** The scrolling body: the door's outline is brought into view inside it. */
  const bodyRef = useRef<HTMLDivElement | null>(null);

  // The picker's default is the first match, and it travels on the request: the
  // read is never left to choose a sample the officer cannot see.
  const sampleEventId = pickedEventId ?? events[0]?.id ?? null;

  const previewQuery = useQuery({
    queryKey: [
      'notification-template-preview',
      baseUrl,
      templateId,
      headRevision,
      sampleEventId ?? 'none',
    ],
    queryFn: ({ signal }) =>
      previewNotificationTemplate(baseUrl, token, templateId, {
        sampleEventId: sampleEventId ?? undefined,
        signal,
      }),
    enabled: open && Boolean(token && templateId),
  });

  const preview = previewQuery.data;

  // The church's SMS cap, read through the same cache key the plan page and the
  // wizard use: while it is in flight the preview states no cap and warns about
  // nothing rather than assuming a zero (FR-57).
  const defaultsQuery = useQuery({
    queryKey: ['notification-defaults', baseUrl],
    queryFn: ({ signal }) => getNotificationDefaults(baseUrl, token, signal),
    enabled: open && Boolean(token),
  });

  // The door's outline starts its clock only once the block it points at exists:
  // a slow read must not spend the highlight before anything is drawn.
  useEffect(() => {
    if (!focusSlotId || !preview || !highlight) return;
    const timer = window.setTimeout(() => setHighlight(false), HIGHLIGHT_MS);
    return () => window.clearTimeout(timer);
  }, [focusSlotId, preview, highlight]);

  // The door's slot is brought into view once its block exists: the body scrolls
  // rather than the officer hunting for the outline below the fold.
  useEffect(() => {
    if (!focusSlotId || !preview) return;
    bodyRef.current
      ?.querySelector('[data-preview-highlighted="true"]')
      ?.scrollIntoView({ block: 'nearest' });
  }, [focusSlotId, preview]);

  const slots = useMemo(() => (preview ? previewSlots(preview) : []), [preview]);
  const activeSlotId = slotId ?? slots[0]?.slotId ?? null;
  const activeEntry = slots.find((entry) => entry.slotId === activeSlotId);
  const carried = preview && activeSlotId ? previewSlotChannels(preview, activeSlotId) : [];
  // The officer's channel stands while the slot carries it; a preset channel the
  // slot does not carry falls to the first it does, and the caption says so.
  const activeChannel = channel && carried.includes(channel) ? channel : (carried[0] ?? null);
  const missingChannel =
    channel && carried.length > 0 && !carried.includes(channel) ? channel : null;

  const triggerBlocks = preview?.triggers ?? [];
  const triggerKindOrder: readonly NotificationTriggerKind[] = [
    'occurrence_opened',
    'activity_start',
    'media_posted',
  ];
  const triggerKinds = triggerBlocks.length > 0 ? triggerKindOrder : [];
  const activeTriggerKind =
    triggerKind && triggerKinds.includes(triggerKind) ? triggerKind : (triggerKinds[0] ?? null);
  const activeTriggerBlocks: readonly NotificationTemplateTriggerPreviewBlock[] =
    activeTriggerKind === null
      ? []
      : triggerBlocks.filter((block) => block.kind === activeTriggerKind);

  const sampleEvent = events.find((event) => event.id === sampleEventId) ?? null;
  const sampleName = sampleEvent
    ? [
        sampleEvent.eventNo ? `${sampleEvent.eventNo} · ${sampleEvent.name}` : sampleEvent.name,
        format.formatDate(sampleEvent.nextOccurrence),
      ]
        .filter(Boolean)
        .join(' · ')
    : null;

  // Two failures, two answers: only a `422 validation_error` is the read refusing
  // a sample the scope no longer selects - the one case with a way forward. A
  // broken read (401, 404, 500, a dead network) gets its sentence and no verb.
  const failure = previewQuery.error instanceof Error ? previewQuery.error : null;
  const refusedSample =
    previewQuery.error instanceof ApiError &&
    previewQuery.error.status === 422 &&
    problemCode(previewQuery.error) === 'validation_error'
      ? previewQuery.error
      : null;
  // Branch (i) is the response itself saying it had no sample: an event the
  // template simply carries nothing for is a different state, drawn as such.
  const noSample = preview !== undefined && isNoSamplePreview(preview);

  async function refreshEvents(): Promise<void> {
    setRefreshing(true);
    try {
      const fresh = await onRefreshEvents();
      // The refused id is dropped with the read that refused it: the picker
      // resets to the refreshed first row, and the query key moves with it.
      setPickedEventId(fresh[0]?.id ?? null);
    } finally {
      setRefreshing(false);
    }
  }

  const position = activeEntry ? slots.indexOf(activeEntry) + 1 : 0;

  function resolvedText(): string {
    if (!activeEntry) return '';
    return previewSlotResolutionText(activeEntry, format);
  }

  // The sample-event picker's own row of the rail; it is drawn only when the
  // page read at least one event to pick from.
  const samplePicker =
    events.length > 0 ? (
      <div className={styles.previewRailSection}>
        <Text size={200} className={styles.previewRailLabel}>
          Sample event
        </Text>
        <Dropdown
          aria-label="Sample event"
          value={sampleEvent?.name ?? 'No matching event'}
          selectedOptions={sampleEventId ? [sampleEventId] : []}
          onOptionSelect={(_, data) => {
            setPickedEventId(data.optionValue ?? null);
            setSlotId(null);
          }}
        >
          {events.map((event) => (
            <Option key={event.id} value={event.id} text={event.name}>
              {event.name}
            </Option>
          ))}
        </Dropdown>
      </div>
    ) : null;

  return (
    <Dialog open={open} onOpenChange={(_, data) => (data.open ? undefined : onClose())}>
      <DialogSurface className={styles.previewSurface}>
        <DialogBody>
          <DialogTitle
            action={
              <Button
                appearance="subtle"
                icon={<DismissRegular />}
                aria-label="Close"
                onClick={onClose}
              />
            }
          >
            {preview ? `Preview · revision ${preview.revision}` : 'Preview'}
          </DialogTitle>
          <DialogContent>
            {previewQuery.isPending ? (
              <div className={styles.state}>
                <Spinner label="Rendering the preview…" />
              </div>
            ) : refusedSample ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>The sample event was refused</MessageBarTitle>
                  {refusedSample.message}
                </MessageBarBody>
                <MessageBarActions
                  containerAction={
                    <Button
                      size="small"
                      appearance="transparent"
                      disabled={refreshing}
                      onClick={() => void refreshEvents()}
                    >
                      Refresh events
                    </Button>
                  }
                />
              </MessageBar>
            ) : failure ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>The preview could not be rendered</MessageBarTitle>
                  {failure.message}
                </MessageBarBody>
              </MessageBar>
            ) : preview && noSample ? (
              <div className={styles.dialogBody}>
                <Text size={200} className={styles.muted}>
                  {NO_SAMPLE_COPY}
                </Text>
              </div>
            ) : preview ? (
              <div className={styles.dialogBody} ref={bodyRef}>
                {triggerKinds.length > 0 && activeTriggerKind ? (
                  <section className={styles.triggerPreviewSection} aria-label="Trigger preview">
                    <Text size={200} className={styles.muted}>
                      One trigger kind at a time, on the four channels the revision carries, on one
                      labelled sample. It writes nothing, calls no provider and carries no
                      member&apos;s data.
                    </Text>
                    <div className={styles.kindPicker}>
                      <TabList
                        selectedValue={activeTriggerKind}
                        onTabSelect={(_, data) =>
                          setTriggerKind(data.value as NotificationTriggerKind)
                        }
                        aria-label="Trigger kind"
                      >
                        {triggerKinds.map((kind) => (
                          <Tab key={kind} value={kind}>
                            {TRIGGER_KIND_LABELS[kind]}
                          </Tab>
                        ))}
                      </TabList>
                      <Text size={200} className={styles.kindNote}>
                        {`${triggerKinds.indexOf(activeTriggerKind) + 1} of ${triggerKinds.length} · choose a kind to read its render`}
                      </Text>
                    </div>
                    <TriggerKindPreview kind={activeTriggerKind} blocks={activeTriggerBlocks} />
                  </section>
                ) : null}

                {preview.blocks.length === 0 && triggerKinds.length === 0 ? (
                  <Text size={200} className={styles.muted}>
                    The revision carries nothing to render yet.
                  </Text>
                ) : preview.blocks.length === 0 ? null : (
                  <div className={styles.previewLayout}>
                    <div className={styles.previewMainColumn}>
                      <Text size={200} className={styles.previewIntro}>
                        One slot on one channel at a time, rendered as the message sends. Pick the
                        slot, then read each channel as its members will receive it.
                      </Text>

                      {preview.blocks.length === 0 ? (
                        <Text size={200} className={styles.muted}>
                          The revision carries nothing to render yet.
                        </Text>
                      ) : (
                        <>
                          {missingChannel ? (
                            <Text size={200} className={styles.muted}>
                              {`This slot carries no ${channelLabel(missingChannel)} - showing ${channelLabel(activeChannel ?? 'sms')}.`}
                            </Text>
                          ) : null}

                          {!activeChannel ? (
                            <Text size={200} className={styles.muted}>
                              This slot carries nothing to preview yet.
                            </Text>
                          ) : activeSlotId ? (
                            <TemplatePreviewBlocks
                              preview={preview}
                              slotId={activeSlotId}
                              channel={activeChannel}
                              onChannelChange={setChannel}
                              sampleName={sampleName}
                              headNote={`slot ${position} · revision ${preview.revision}`}
                              highlighted={highlight}
                              showPager={false}
                              smsMaxSegments={defaultsQuery.data?.smsMaxSegments}
                            />
                          ) : null}
                        </>
                      )}
                    </div>

                    <aside className={styles.previewRail} aria-label="Preview filters and counts">
                      {samplePicker}

                      {preview.blocks.length > 0 && activeEntry ? (
                        <div className={styles.previewRailSection}>
                          {slots.length > 1 ? (
                            <Field label="Slot">
                              <Dropdown
                                aria-label="Slot"
                                value={
                                  activeEntry
                                    ? previewSlotLabel(activeEntry, position)
                                    : 'Choose a slot'
                                }
                                selectedOptions={activeSlotId ? [activeSlotId] : []}
                                onOptionSelect={(_, data) => {
                                  setSlotId(data.optionValue ?? null);
                                  setChannel(null);
                                }}
                              >
                                {slots.map((entry, index) => (
                                  <Option
                                    key={entry.slotId}
                                    value={entry.slotId}
                                    text={previewSlotLabel(entry, index + 1)}
                                  >
                                    {previewSlotLabel(entry, index + 1)}
                                  </Option>
                                ))}
                              </Dropdown>
                            </Field>
                          ) : (
                            <Text size={200} className={styles.previewRailLabel}>
                              Slot
                            </Text>
                          )}

                          {resolvedText() ? (
                            <Text size={200} className={styles.muted}>
                              {resolvedText()}
                            </Text>
                          ) : null}
                        </div>
                      ) : null}

                      {preview.blocks.length > 0 && activeChannel ? (
                        <div className={styles.previewRailSection}>
                          <Text size={200} className={styles.previewRailLabel}>
                            Channel
                          </Text>
                          <PreviewChannelPager
                            channels={carried}
                            channel={activeChannel}
                            onChannelChange={setChannel}
                            vertical
                          />
                        </div>
                      ) : null}

                      <div className={styles.previewRailSection}>
                        <Text size={200} className={styles.previewRailLabel}>
                          Recipients
                        </Text>
                        <div className={styles.previewRailCounts}>
                          <Text size={200}>{`${preview.counts.audience} recipients`}</Text>
                          <Text size={200}>{`Email ${preview.counts.email}`}</Text>
                          <Text size={200}>{`WhatsApp ${preview.counts.whatsapp}`}</Text>
                          <Text size={200}>{`SMS ${preview.counts.sms}`}</Text>
                          <Text size={200}>{`Inbox ${preview.counts.ussd}`}</Text>
                          <Text size={200}>
                            {`SMS ${preview.smsSegmentRange.min}–${preview.smsSegmentRange.max} segments`}
                          </Text>
                        </div>
                      </div>
                    </aside>
                  </div>
                )}
              </div>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose}>
              Close
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
