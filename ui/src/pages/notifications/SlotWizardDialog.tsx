import {
  Badge,
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Radio,
  RadioGroup,
  Spinner,
  Tab,
  TabList,
  Text,
} from '@fluentui/react-components';
import { CheckmarkRegular } from '@fluentui/react-icons';
import { Suspense, lazy, useState } from 'react';
import type {
  NotificationChannel,
  NotificationSlotAnchor,
  NotificationSlotKind,
  NotificationTemplateContent,
  NotificationTemplateDetail,
  NotificationTemplatePreview,
  NotificationTemplateScheduleSlot,
} from '../../api/notification-templates';
import type { NotificationDefaults } from '../../api/notification-defaults';
import { whatsappTemplateAllowlist } from '../../api/notification-defaults';
import {
  contentAfterDraft,
  draftAsInherit,
  draftAsOwn,
  draftForSlot,
  type SlotDraft,
} from '../../format/notification-draft';
import { isNotificationOffsetInBounds, offsetInWords } from '../../format/notification-offset';
import { notificationSlotPreset } from '../../format/notification-presets';
import { findInboxWithoutSms } from '../../format/notification-payloads';
import { slotKindLabel } from '../../format/notifications';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { PageSpinner } from '../../components/PageSpinner';
import {
  isNoSamplePreview,
  NO_SAMPLE_COPY,
  previewSlotResolutionText,
  previewSlots,
  TemplatePreviewBlocks,
} from '../../components/TemplatePreviewBlocks';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { SlotMessageFields } from './SlotMessageFields';
import { InboxContentPane, SmsContentPane, WhatsappContentPane } from './SlotContentPanes';
import { useTemplateStyles } from './templates-styles';

/**
 * The email pane pulls the TipTap editor with it, so it is loaded as its own
 * chunk: the wizard's other channels and the rest of the notifications pages
 * never pay for it. The module has a named export, so the dynamic import maps
 * it onto `React.lazy`'s `default` contract.
 */
const EmailContentPane = lazy(() =>
  import('../../components/EmailContentPane').then((module) => ({
    default: module.EmailContentPane,
  })),
);

/**
 * The **slot wizard**: the three-step editor a row opens (FR-70, FR-76, AC-96,
 * FR-78).
 *
 * The rail is **Message → Content → Preview**. The Preview step renders the
 * **stored** revision only: **Save and preview** on Content writes the revision
 * through the panel's PUT, stays open and enters Preview on the detail that PUT
 * returned, whose `(revision, updatedAt)` is the identity the gate compares. The
 * step is available only while the stored head is that same save - another
 * officer's save withdraws it again - and edits made after the save stay out of
 * the preview, which keeps drawing the stored revision under the caveat copy and
 * a dirty mark on the step.
 *
 * The wizard holds a **local draft** and writes nothing until that verb: the
 * draft's four channel bodies, its ownership and its timing, applied to the
 * revision the panel owns. The one PUT is the panel's; the wizard only hands over
 * what it has changed, and keeps its edits when the write fails.
 */
export type SlotWizardStep = 'message' | 'content' | 'preview';

/** The channel a pane edits; `ussd` is the member's inbox body. */
export type SlotWizardChannel = 'email' | 'sms' | 'whatsapp' | 'ussd';

export interface SlotWizardTarget {
  /** The slot the wizard opens on. */
  readonly slotId: string;
  /** The channel the Content step opens on, or null for the Message step. */
  readonly channel: SlotWizardChannel | null;
}

/** What the wizard hands the panel: the edited slot and the edited content. */
export interface SlotSaveRequest {
  readonly slotId: string;
  readonly anchor: NotificationSlotAnchor;
  readonly offsetMinutes: number;
  readonly content: NotificationTemplateContent;
}

/** The stored head's identity: the pair the Preview gate compares. */
export interface SlotWizardStoredHead {
  readonly revision: number;
  readonly updatedAt: string;
}

/** The stored revision's blocks, as the panel's own read answers them. */
export interface SlotWizardStoredPreview {
  readonly preview: NotificationTemplatePreview;
  /** The sample event's name and instant, drawn as the labelled sample. */
  readonly sampleName: string | null;
}

export type LoadSlotPreview = (revision: number) => Promise<SlotWizardStoredPreview>;

/** The pair the Full preview door hands the page dialog. */
export interface SlotWizardFullPreview {
  readonly slotId: string;
  readonly channel: SlotWizardChannel;
}

export interface SlotWizardDialogProps {
  readonly open: boolean;
  readonly target: SlotWizardTarget;
  readonly schedule: readonly NotificationTemplateScheduleSlot[];
  readonly content: NotificationTemplateContent;
  /** The church's defaults, the allowlist the WhatsApp pane offers. */
  readonly defaults: NotificationDefaults | undefined;
  /** The instant the slot resolves, for the header line. */
  readonly resolvedText: string | null;
  /** Where the wizard was opened from, when it was opened from a line. */
  readonly openedFrom: string | null;
  /** The step the wizard opens on. */
  readonly initialStep: SlotWizardStep;
  /** The stored head the panel holds: the Preview gate's other half. */
  readonly storedHead: SlotWizardStoredHead;
  /** The write the panel owns; it answers the saved detail and rejects with the API's error. */
  readonly onSave: (request: SlotSaveRequest) => Promise<NotificationTemplateDetail>;
  /** The read of a stored revision's blocks, for the Preview step. */
  readonly loadPreview: LoadSlotPreview;
  /** The Full preview door: close the wizard, open the page dialog at this pair. */
  readonly onFullPreview: (target: SlotWizardFullPreview) => void;
  /** Re-read the detail after a stale save, so the next write carries a fresh token. */
  readonly onReload: () => Promise<unknown>;
  readonly onClose: () => void;
}

const CHANNEL_LABELS: Readonly<Record<SlotWizardChannel, string>> = {
  email: 'Email',
  sms: 'SMS',
  whatsapp: 'WhatsApp',
  ussd: 'Inbox',
};

const CHANNEL_ORDER: readonly SlotWizardChannel[] = ['email', 'sms', 'whatsapp', 'ussd'];

/** The exact caveat the Preview step carries once the form has unsaved edits. */
export const UNSAVED_PREVIEW_CAVEAT =
  'Showing the saved revision — your unsaved edits are not in this preview';

/** A stale or missing `If-Match` is answered by a re-read, never by a blind retry. */
function isStaleFailure(failure: WriteFailure): boolean {
  return failure.code === 'template_revision_stale' || failure.code === 'if_match_required';
}

/** The draft as one comparable string: what "unsaved edits" means for the gate. */
function draftIdentity(draft: SlotDraft, offsetText: string): string {
  return JSON.stringify([draft.anchor, draft.owns, draft.bodies, offsetText]);
}

export function SlotWizardDialog({
  open,
  target,
  schedule,
  content,
  defaults,
  resolvedText,
  openedFrom,
  initialStep,
  storedHead,
  onSave,
  loadPreview,
  onFullPreview,
  onReload,
  onClose,
}: SlotWizardDialogProps) {
  const styles = useTemplateStyles();
  const format = useDateTimeFormat();
  const [step, setStep] = useState<SlotWizardStep>(initialStep);
  const [channel, setChannel] = useState<SlotWizardChannel>(target.channel ?? 'email');
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<SlotDraft>(() =>
    draftForSlot(content, schedule, target.slotId),
  );
  const [offsetText, setOffsetText] = useState(() => String(draft.offsetMinutes));
  const [presetId, setPresetId] = useState<string | null>(null);
  // The Preview gate: the identity the PUT answered, the draft it was saved at,
  // and the stored revision's own blocks.
  const [savedIdentity, setSavedIdentity] = useState<SlotWizardStoredHead | null>(null);
  const [savedDraftKey, setSavedDraftKey] = useState<string | null>(null);
  const [storedPreview, setStoredPreview] = useState<SlotWizardStoredPreview | null>(null);
  const [previewChannel, setPreviewChannel] = useState<NotificationChannel>(
    target.channel ?? 'email',
  );
  const [previewing, setPreviewing] = useState(false);
  const [previewFailure, setPreviewFailure] = useState<string | null>(null);

  const slot = schedule.find((candidate) => candidate.slotId === target.slotId);
  if (!slot) return null;

  const kind: NotificationSlotKind = slot.kind;
  const position = schedule.indexOf(slot) + 1;
  const firstOfKind = !schedule.some(
    (candidate) => candidate.kind === kind && candidate.slotId !== slot.slotId,
  );
  const offsetMinutes = Number(offsetText);
  const anchorHasOffset = draft.anchor !== 'revision';
  const offsetInBounds =
    !anchorHasOffset ||
    (offsetText.trim() !== '' &&
      Number.isInteger(offsetMinutes) &&
      isNotificationOffsetInBounds(offsetMinutes));

  // The gate's whole test: the stored head must still be the save this wizard
  // made. Another officer's save moves `updatedAt` and withdraws Preview again.
  const identityHolds =
    savedIdentity !== null &&
    storedHead.revision === savedIdentity.revision &&
    storedHead.updatedAt === savedIdentity.updatedAt;
  const dirtyAfterSave =
    identityHolds && savedDraftKey !== null && savedDraftKey !== draftIdentity(draft, offsetText);

  // Adjust-state-during-render (react.dev): a step that just became unavailable
  // is left rather than drawn as if it still were.
  if (step === 'preview' && !identityHolds) setStep('content');

  function setOwnership(owns: boolean): void {
    setDraft((current) =>
      owns
        ? draftAsOwn(current, content, schedule, target.slotId)
        : draftAsInherit(current, content, schedule, target.slotId),
    );
  }

  function choosePreset(id: string): void {
    const preset = notificationSlotPreset(id);
    if (!preset) return;
    setPresetId(preset.id);
    setDraft((current) => ({ ...current, anchor: preset.anchor }));
    setOffsetText(String(preset.offsetMinutes));
  }

  /**
   * A stale save leaves the wizard's token behind the server's: keeping the
   * officer in the form would let a second save repeat the same refusal, so the
   * one action closes the wizard and re-reads the record the panel owns.
   */
  async function closeAndReload(): Promise<void> {
    onClose();
    await onReload();
  }

  /** The Preview step's read: the stored revision's blocks, once per revision. */
  async function loadStored(revision: number): Promise<void> {
    setPreviewing(true);
    setPreviewFailure(null);
    try {
      setStoredPreview(await loadPreview(revision));
    } catch (error) {
      setPreviewFailure(
        error instanceof Error && error.message.trim()
          ? error.message
          : 'The saved revision could not be rendered.',
      );
    } finally {
      setPreviewing(false);
    }
  }

  /**
   * **Save and preview** (FR-78, AC-111): the one write, then the stored revision
   * it produced. The officer's edits are kept - the step renders the save, not
   * the form - so the next change is made back on Content.
   */
  async function saveAndPreview(): Promise<void> {
    if (!offsetInBounds) return;

    const nextContent = contentAfterDraft(content, schedule, target.slotId, draft);
    // The server refuses a `ussd` body with no `sms` body beside it
    // (FR-70, `inbox_without_sms`), so the refusal is made here, before the
    // write, with the officer's own words.
    const orphan = findInboxWithoutSms(nextContent);
    if (orphan) {
      setFailure({
        title: 'The inbox needs an SMS body beside it',
        message:
          'The inbox body is the readable copy the member receives of the SMS body, so the two are written together.',
      });
      return;
    }

    setSaving(true);
    setFailure(null);
    try {
      const saved = await onSave({
        slotId: target.slotId,
        anchor: draft.anchor,
        offsetMinutes: anchorHasOffset ? offsetMinutes : 0,
        content: nextContent,
      });
      const identity: SlotWizardStoredHead = {
        revision: saved.headRevision.revision,
        updatedAt: saved.updatedAt,
      };
      setSavedIdentity(identity);
      setSavedDraftKey(draftIdentity(draft, offsetText));
      setStoredPreview(null);
      setStep('preview');
      await loadStored(identity.revision);
    } catch (error) {
      // The draft is kept exactly as it was: the officer's edits are not lost
      // to a failed write (FR-88).
      setFailure(writeFailure(error, 'The slot could not be saved'));
    } finally {
      setSaving(false);
    }
  }

  function openPreview(): void {
    if (!identityHolds || !savedIdentity) return;
    setStep('preview');
    if (storedPreview?.preview.revision !== savedIdentity.revision) {
      void loadStored(savedIdentity.revision);
    }
  }

  /**
   * The Full preview door: the same slot and the channel the officer was reading.
   * The fallback to the first channel the slot carries is the page dialog's own
   * (with its caption), so the request is passed through unresolved.
   */
  function openFullPreview(): void {
    onFullPreview({ slotId: target.slotId, channel: previewChannel });
  }

  /** The stored slot's resolution, in the read's own words (FR-78's branches). */
  function storedResolutionText(preview: NotificationTemplatePreview): string {
    const entry = previewSlots(preview).find((candidate) => candidate.slotId === target.slotId);
    return entry ? previewSlotResolutionText(entry, format) : '';
  }

  const words = offsetInWords(draft.anchor, anchorHasOffset ? offsetMinutes : 0);

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => {
        if (!data.open) onClose();
      }}
    >
      <DialogSurface className={styles.wizardSurface}>
        <DialogBody>
          <DialogTitle
            action={
              <Text size={200} className={styles.muted}>
                {`Slot ${position} of ${schedule.length}`}
              </Text>
            }
          >
            {`${slotKindLabel(kind)} · slot ${position}`}
          </DialogTitle>
          <DialogContent className={styles.wizardContent}>
            <div className={styles.wizardHeader}>
              <Text size={200} className={styles.muted}>
                {[
                  words,
                  // The Preview step's own line reads the stored revision's
                  // resolution from the read; the header would only repeat it.
                  step === 'preview' ? null : resolvedText,
                  openedFrom,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </Text>
            </div>
            <div className={styles.wizardLayout}>
              <nav className={styles.wizardRail} aria-label="Slot steps">
                <Button
                  appearance="transparent"
                  className={styles.railStep}
                  aria-current={step === 'message' ? 'step' : undefined}
                  onClick={() => setStep('message')}
                >
                  <span className={styles.railNumber} aria-hidden="true">
                    {step === 'content' || step === 'preview' ? <CheckmarkRegular /> : '1'}
                  </span>
                  <span className={styles.railLabel}>
                    Message
                    <span className={styles.railHint}>
                      {draft.owns ? 'own message' : `inherits the first ${slotKindLabel(kind)}`}
                    </span>
                  </span>
                </Button>
                <Button
                  appearance="transparent"
                  className={styles.railStep}
                  aria-current={step === 'content' ? 'step' : undefined}
                  onClick={() => setStep('content')}
                >
                  <span className={styles.railNumber} aria-hidden="true">
                    {step === 'preview' ? <CheckmarkRegular /> : '2'}
                  </span>
                  <span className={styles.railLabel}>
                    Content
                    <span className={styles.railHint}>
                      {step === 'content'
                        ? `four channels · ${CHANNEL_LABELS[channel]}`
                        : 'four channels'}
                    </span>
                  </span>
                </Button>
                <Button
                  appearance="transparent"
                  className={styles.railStep}
                  aria-current={step === 'preview' ? 'step' : undefined}
                  disabled={!identityHolds}
                  onClick={openPreview}
                >
                  <span className={styles.railNumber} aria-hidden="true">
                    3
                  </span>
                  <span className={styles.railLabel}>
                    Preview
                    <span className={styles.railHint}>
                      {identityHolds
                        ? dirtyAfterSave
                          ? 'the saved revision, as it sends'
                          : 'current, as it sends'
                        : 'Save the slot first'}
                    </span>
                  </span>
                  {dirtyAfterSave ? (
                    <Badge
                      className={styles.railDirty}
                      appearance="tint"
                      color="warning"
                      size="small"
                    >
                      unsaved
                    </Badge>
                  ) : null}
                </Button>
              </nav>

              <div className={styles.wizardPane}>
                {failure ? (
                  <MessageBar intent="error">
                    <MessageBarBody>
                      <MessageBarTitle>{failure.title}</MessageBarTitle>
                      {failure.message}
                    </MessageBarBody>
                    {isStaleFailure(failure) ? (
                      <MessageBarActions
                        containerAction={
                          <Button
                            size="small"
                            appearance="transparent"
                            onClick={() => void closeAndReload()}
                          >
                            Close and reload
                          </Button>
                        }
                      />
                    ) : null}
                  </MessageBar>
                ) : null}

                {step === 'message' ? (
                  <div className={styles.paneFields}>
                    <SlotMessageFields
                      kind={kind}
                      anchor={draft.anchor}
                      offsetText={offsetText}
                      presetId={presetId}
                      kindLocked
                      existingKinds={firstOfKind ? [] : [kind]}
                      onKindChange={() => undefined}
                      onAnchorChange={(anchor) => {
                        setPresetId(null);
                        setDraft((current) => ({ ...current, anchor }));
                      }}
                      onOffsetTextChange={(text) => {
                        setPresetId(null);
                        setOffsetText(text);
                      }}
                      onPresetChange={choosePreset}
                    />

                    <Text className={styles.paneLabel}>This slot&apos;s message</Text>
                    {firstOfKind ? (
                      <Text size={200} className={styles.muted}>
                        {`This is the first ${slotKindLabel(kind)} slot, so its message is the ${slotKindLabel(kind)} content every later ${slotKindLabel(kind)} slot inherits. Editing it writes that content.`}
                      </Text>
                    ) : (
                      <>
                        <RadioGroup
                          aria-label="This slot's message"
                          value={draft.owns ? 'own' : 'inherit'}
                          onChange={(_, data) => setOwnership(data.value === 'own')}
                        >
                          <Radio
                            value="inherit"
                            label={`Inherit the first ${slotKindLabel(kind)}'s message`}
                          />
                          <Radio
                            value="own"
                            label={'Own message \u2014 copies all four channels'}
                          />
                        </RadioGroup>
                        <Text size={200} className={styles.muted}>
                          {draft.owns
                            ? 'This slot stands alone: it copies every channel and no longer follows the first slot.'
                            : `This slot sends the first ${slotKindLabel(kind)}'s message. Own message copies every channel so this slot stands alone.`}
                        </Text>
                        {draft.owns ? (
                          <Button size="small" onClick={() => setOwnership(false)}>
                            Revert to inherited
                          </Button>
                        ) : null}
                      </>
                    )}
                  </div>
                ) : step === 'content' ? (
                  <div className={styles.paneFields}>
                    <TabList
                      selectedValue={channel}
                      onTabSelect={(_, data) => setChannel(data.value as SlotWizardChannel)}
                      aria-label="Content channels"
                    >
                      {CHANNEL_ORDER.map((candidate) => (
                        <Tab key={candidate} value={candidate}>
                          {CHANNEL_LABELS[candidate]}
                        </Tab>
                      ))}
                    </TabList>

                    {channel === 'email' ? (
                      <Suspense fallback={<PageSpinner label="Loading the email editor" />}>
                        <EmailContentPane
                          body={draft.bodies.email}
                          readOnly={!draft.owns}
                          onChange={(body) =>
                            setDraft((current) => ({
                              ...current,
                              bodies: { ...current.bodies, email: body },
                            }))
                          }
                        />
                      </Suspense>
                    ) : null}
                    {channel === 'sms' ? (
                      <SmsContentPane
                        body={draft.bodies.sms}
                        readOnly={!draft.owns}
                        smsMaxSegments={defaults?.smsMaxSegments}
                        onChange={(body) =>
                          setDraft((current) => ({
                            ...current,
                            bodies: { ...current.bodies, sms: body },
                          }))
                        }
                      />
                    ) : null}
                    {channel === 'whatsapp' ? (
                      <WhatsappContentPane
                        body={draft.bodies.whatsapp}
                        kind={kind}
                        allowlist={whatsappTemplateAllowlist(defaults)}
                        readOnly={!draft.owns}
                        onChange={(body) =>
                          setDraft((current) => ({
                            ...current,
                            bodies: { ...current.bodies, whatsapp: body },
                          }))
                        }
                      />
                    ) : null}
                    {channel === 'ussd' ? (
                      <InboxContentPane
                        body={draft.bodies.ussd}
                        source={draft.bodies.sms}
                        readOnly={!draft.owns}
                        onChange={(body) =>
                          setDraft((current) => ({
                            ...current,
                            bodies: { ...current.bodies, ussd: body },
                          }))
                        }
                      />
                    ) : null}
                  </div>
                ) : (
                  <div className={styles.paneFields}>
                    {dirtyAfterSave ? (
                      <MessageBar intent="warning">
                        <MessageBarBody>{UNSAVED_PREVIEW_CAVEAT}</MessageBarBody>
                      </MessageBar>
                    ) : null}

                    {previewing ? (
                      <Spinner label="Rendering the saved revision…" />
                    ) : previewFailure ? (
                      <Text size={200} className={styles.muted}>
                        {previewFailure}
                      </Text>
                    ) : storedPreview && isNoSamplePreview(storedPreview.preview) ? (
                      // Branch (i): the read itself has no sample, so there is no
                      // pair to draw - only the copy that says nothing can be
                      // filled in (FR-78), never a "carries no block" line.
                      <Text size={200} className={styles.muted}>
                        {NO_SAMPLE_COPY}
                      </Text>
                    ) : storedPreview ? (
                      <>
                        <Text size={200} className={styles.muted}>
                          {storedResolutionText(storedPreview.preview)}
                        </Text>
                        <TemplatePreviewBlocks
                          preview={storedPreview.preview}
                          slotId={target.slotId}
                          channel={previewChannel}
                          onChannelChange={setPreviewChannel}
                          sampleName={storedPreview.sampleName}
                          headNote={`slot ${position} · revision ${storedPreview.preview.revision}`}
                          smsMaxSegments={defaults?.smsMaxSegments}
                        />
                      </>
                    ) : null}
                  </div>
                )}
              </div>
            </div>
          </DialogContent>
          <DialogActions className={styles.wizardFooter}>
            <Button appearance="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            {step === 'message' ? null : (
              <Button
                appearance="secondary"
                onClick={() => setStep(step === 'preview' ? 'content' : 'message')}
                disabled={saving}
              >
                Previous
              </Button>
            )}
            {step === 'message' ? (
              <Button appearance="primary" onClick={() => setStep('content')} disabled={saving}>
                Next
              </Button>
            ) : null}
            {step === 'content' ? (
              <Button
                appearance="primary"
                onClick={() => void saveAndPreview()}
                disabled={saving || !offsetInBounds}
              >
                {saving ? 'Saving…' : 'Save and preview'}
              </Button>
            ) : null}
            {step === 'preview' ? (
              <Button
                appearance="primary"
                onClick={openFullPreview}
                disabled={!storedPreview || previewing}
              >
                Full preview
              </Button>
            ) : null}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
