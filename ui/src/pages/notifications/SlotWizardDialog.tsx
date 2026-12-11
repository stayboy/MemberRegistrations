import {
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
  Tab,
  TabList,
  Text,
} from '@fluentui/react-components';
import { CheckmarkRegular } from '@fluentui/react-icons';
import { Suspense, lazy, useState } from 'react';
import type {
  NotificationSlotAnchor,
  NotificationSlotKind,
  NotificationTemplateContent,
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
 * The **slot wizard**: the three-step editor a row opens (FR-70, FR-76, AC-96).
 *
 * The rail is **Message → Content → Preview**. The Preview step is disabled and
 * says so plainly: the sample render belongs to U1b-2, and the wizard never
 * pretends otherwise.
 *
 * The wizard holds a **local draft** and writes nothing until the officer
 * presses **Save**: the draft's four channel bodies, its ownership and its
 * timing, applied to the revision the panel owns. The one PUT is the panel's;
 * the wizard only hands over what it has changed, and keeps its edits when the
 * write fails.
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
  /** The write the panel owns; it rejects with the API's error. */
  readonly onSave: (request: SlotSaveRequest) => Promise<void>;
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

/** A stale or missing `If-Match` is answered by a re-read, never by a blind retry. */
function isStaleFailure(failure: WriteFailure): boolean {
  return failure.code === 'template_revision_stale' || failure.code === 'if_match_required';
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
  onSave,
  onReload,
  onClose,
}: SlotWizardDialogProps) {
  const styles = useTemplateStyles();
  const [step, setStep] = useState<SlotWizardStep>(initialStep);
  const [channel, setChannel] = useState<SlotWizardChannel>(target.channel ?? 'email');
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [saving, setSaving] = useState(false);
  const [draft, setDraft] = useState<SlotDraft>(() =>
    draftForSlot(content, schedule, target.slotId),
  );
  const [offsetText, setOffsetText] = useState(() => String(draft.offsetMinutes));
  const [presetId, setPresetId] = useState<string | null>(null);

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
   * officer in the form would let a second Save repeat the same refusal, so the
   * one action closes the wizard and re-reads the record the panel owns.
   */
  async function closeAndReload(): Promise<void> {
    onClose();
    await onReload();
  }

  async function save(): Promise<void> {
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
      await onSave({
        slotId: target.slotId,
        anchor: draft.anchor,
        offsetMinutes: anchorHasOffset ? offsetMinutes : 0,
        content: nextContent,
      });
      onClose();
    } catch (error) {
      // The draft is kept exactly as it was: the officer's edits are not lost
      // to a failed write (FR-88).
      setFailure(writeFailure(error, 'The slot could not be saved'));
    } finally {
      setSaving(false);
    }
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
                {[words, resolvedText, openedFrom].filter(Boolean).join(' · ')}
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
                    {step === 'content' ? <CheckmarkRegular /> : '1'}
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
                    2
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
                <Button appearance="transparent" className={styles.railStep} disabled>
                  <span className={styles.railNumber} aria-hidden="true">
                    3
                  </span>
                  <span className={styles.railLabel}>
                    Preview
                    <span className={styles.railHint}>the sample render comes with U1b-2</span>
                  </span>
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
                ) : (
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
                )}
              </div>
            </div>
          </DialogContent>
          <DialogActions className={styles.wizardFooter}>
            <Button appearance="secondary" onClick={onClose} disabled={saving}>
              Cancel
            </Button>
            {step === 'content' ? (
              <Button appearance="secondary" onClick={() => setStep('message')} disabled={saving}>
                Previous
              </Button>
            ) : null}
            {step === 'message' ? (
              <Button appearance="primary" onClick={() => setStep('content')} disabled={saving}>
                Next
              </Button>
            ) : null}
            {step === 'content' ? (
              <Button
                appearance="primary"
                onClick={() => void save()}
                disabled={saving || !offsetInBounds}
              >
                {saving ? 'Saving…' : 'Save'}
              </Button>
            ) : null}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
