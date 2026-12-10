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
  Input,
  Option,
  Radio,
  RadioGroup,
  Text,
} from '@fluentui/react-components';
import { useState } from 'react';
import type {
  NotificationSlotAnchor,
  NotificationSlotKind,
  NotificationTemplateScheduleSlotInput,
} from '../../api/notification-templates';
import {
  isNotificationOffsetInBounds,
  NOTIFICATION_OFFSET_BOUNDS,
  offsetInWords,
} from '../../format/notification-offset';
import {
  NOTIFICATION_SLOT_PRESETS,
  notificationSlotPreset,
} from '../../format/notification-presets';
import { slotKindLabel } from '../../format/notifications';
import { useTemplateStyles } from './templates-styles';

/**
 * The add step of the slot wizard (FR-70, FR-76). U1b-1's Message step is this
 * dialog: the kind, the anchor in words and the offset, with the five standard
 * instants setting the anchor and the offset in one choice. The Content and
 * Preview steps are the next slice, so this dialog stops where they begin.
 *
 * The first save of a new kind's schedule is this dialog's **Add slot**: the
 * panel appends the slot and PUTs the whole revision, so the row the wizard
 * later edits already carries its server-assigned `slotId`. The kind is fixed
 * once added - a correction is remove and add - and a later slot of a kind
 * inherits the first slot's message unless it is given its own.
 */

const KIND_OPTIONS: readonly NotificationSlotKind[] = ['announce', 'reminder', 'starts', 'last'];

const ANCHOR_OPTIONS: readonly {
  readonly value: NotificationSlotAnchor;
  readonly label: string;
}[] = [
  { value: 'event_start', label: "The event's start" },
  { value: 'event_end', label: "The event's end" },
  { value: 'occurrence_start', label: "Each occurrence's start" },
  { value: 'occurrence_end', label: "Each occurrence's end" },
  { value: 'revision', label: 'When the template is revised' },
];

function anchorLabel(anchor: NotificationSlotAnchor): string {
  return ANCHOR_OPTIONS.find((option) => option.value === anchor)?.label ?? anchor;
}

export function AddSlotDialog({
  onClose,
  onAdd,
  pending,
  existingKinds,
}: {
  onClose(): void;
  onAdd(slot: NotificationTemplateScheduleSlotInput): void;
  /** The panel's PUT is in flight; both verbs wait for it. */
  pending: boolean;
  /** The kinds the schedule already carries, so a later slot is named as one. */
  existingKinds: readonly NotificationSlotKind[];
}) {
  const styles = useTemplateStyles();
  // The brief's default: a slot at the event's start, i.e. `event_start` +0.
  const [kind, setKind] = useState<NotificationSlotKind>('reminder');
  const [anchor, setAnchor] = useState<NotificationSlotAnchor>('event_start');
  const [offsetText, setOffsetText] = useState('0');
  const [presetId, setPresetId] = useState<string | null>('event-start');

  const offsetMinutes = Number(offsetText);
  // A revision-anchored slot resolves at the act of revising, so it has no
  // instant to offset from: the field disables rather than storing a number
  // the schedule would ignore (FR-70, AC-96).
  const anchorHasOffset = anchor !== 'revision';
  const inBounds =
    !anchorHasOffset ||
    (offsetText.trim() !== '' &&
      Number.isInteger(offsetMinutes) &&
      isNotificationOffsetInBounds(offsetMinutes));

  function choosePreset(id: string): void {
    const preset = notificationSlotPreset(id);
    if (!preset) return;
    setPresetId(preset.id);
    setAnchor(preset.anchor);
    setOffsetText(String(preset.offsetMinutes));
  }

  function add(): void {
    if (!inBounds) return;
    onAdd({ kind, anchor, offsetMinutes: anchorHasOffset ? offsetMinutes : 0 });
  }

  const inheritsFirst = existingKinds.includes(kind);

  return (
    <Dialog open onOpenChange={(_, data) => (data.open ? undefined : onClose())}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Add a slot</DialogTitle>
          <DialogContent>
            <div className={styles.dialogFields}>
              <Field
                label="Kind"
                hint="A slot's kind is fixed once it is added; a correction is remove and add."
              >
                <Dropdown
                  aria-label="Kind"
                  value={slotKindLabel(kind)}
                  selectedOptions={[kind]}
                  onOptionSelect={(_, data) => {
                    if (!data.optionValue) return;
                    setKind(data.optionValue as NotificationSlotKind);
                  }}
                >
                  {KIND_OPTIONS.map((candidate) => (
                    <Option key={candidate} value={candidate} text={slotKindLabel(candidate)}>
                      {slotKindLabel(candidate)}
                    </Option>
                  ))}
                </Dropdown>
              </Field>

              {inheritsFirst ? (
                <Text size={200} className={styles.muted}>
                  {`This is a later ${slotKindLabel(kind)} slot: it inherits the first ${slotKindLabel(kind)}'s message unless the wizard gives it its own. `}
                  <strong>Own message</strong>
                  {
                    ' copies all four channels — Email, SMS, WhatsApp and Inbox — and the slot then stands alone (FR-70).'
                  }
                </Text>
              ) : null}

              <Field
                label="Start from a preset"
                hint="A preset sets the anchor and the offset in one choice."
              >
                <RadioGroup
                  aria-label="Start from a preset"
                  value={presetId ?? ''}
                  onChange={(_, data) => choosePreset(data.value)}
                >
                  {NOTIFICATION_SLOT_PRESETS.map((preset) => (
                    <Radio key={preset.id} value={preset.id} label={preset.label} />
                  ))}
                </RadioGroup>
              </Field>

              <div className={styles.composerRow}>
                <Field label="Anchor">
                  <Dropdown
                    aria-label="Anchor"
                    value={anchorLabel(anchor)}
                    selectedOptions={[anchor]}
                    onOptionSelect={(_, data) => {
                      if (!data.optionValue) return;
                      setAnchor(data.optionValue as NotificationSlotAnchor);
                      setPresetId(null);
                    }}
                  >
                    {ANCHOR_OPTIONS.map((option) => (
                      <Option key={option.value} value={option.value} text={option.label}>
                        {option.label}
                      </Option>
                    ))}
                  </Dropdown>
                </Field>

                <Field
                  label="Offset"
                  validationState={inBounds ? 'none' : 'error'}
                  validationMessage={
                    inBounds
                      ? undefined
                      : `Whole minutes within ${NOTIFICATION_OFFSET_BOUNDS.min} to ${NOTIFICATION_OFFSET_BOUNDS.max} (±14 days).`
                  }
                >
                  <Input
                    aria-label="Offset in minutes"
                    type="number"
                    step={1}
                    value={offsetText}
                    disabled={!anchorHasOffset}
                    onChange={(_, data) => {
                      setOffsetText(data.value);
                      setPresetId(null);
                    }}
                  />
                </Field>
              </div>

              <Text size={200} className={styles.words}>
                {!anchorHasOffset
                  ? 'This slot resolves at the revise instant, so it carries no offset.'
                  : inBounds
                    ? offsetInWords(anchor, offsetMinutes)
                    : 'An offset outside ±14 days cannot be saved; the controls are disabled rather than accepting it.'}
              </Text>
            </div>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={pending}>
              Cancel
            </Button>
            <Button appearance="primary" onClick={add} disabled={!inBounds || pending}>
              Add slot
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
