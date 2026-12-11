import {
  Dropdown,
  Field,
  Input,
  Option,
  Radio,
  RadioGroup,
  Text,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';
import type {
  NotificationSlotAnchor,
  NotificationSlotKind,
} from '../../api/notification-templates';
import {
  isNotificationOffsetInBounds,
  NOTIFICATION_OFFSET_BOUNDS,
  offsetInWords,
} from '../../format/notification-offset';
import {
  NOTIFICATION_SLOT_PRESETS,
  type NotificationSlotPreset,
} from '../../format/notification-presets';
import { slotKindLabel } from '../../format/notifications';
import { useTemplateStyles } from './templates-styles';

/**
 * The **message fields** of a slot: its kind, its anchor and its offset, with
 * the five standard instants as presets (FR-70).
 *
 * The component is presentational and shared by the two surfaces that show
 * them - the **Add** dialog, which appends the slot and PUTs the revision, and
 * the slot wizard's **Message** step, which edits an existing slot. The kind is
 * fixed once a slot is added, so `kindLocked` disables that dropdown for the
 * wizard and leaves it free for the dialog.
 */
export interface SlotMessageFieldsProps {
  readonly kind: NotificationSlotKind;
  readonly anchor: NotificationSlotAnchor;
  /** The offset as typed; an empty or out-of-bounds value is refused. */
  readonly offsetText: string;
  readonly presetId: string | null;
  /** The kind is fixed for an existing slot (FR-70). */
  readonly kindLocked?: boolean;
  /** The kinds the schedule already carries, so a later slot is named as one. */
  readonly existingKinds?: readonly NotificationSlotKind[];
  readonly presets?: readonly NotificationSlotPreset[];
  /** A note under the kind, such as the inheritance rule for a later slot. */
  readonly note?: ReactNode;
  readonly onKindChange: (kind: NotificationSlotKind) => void;
  readonly onAnchorChange: (anchor: NotificationSlotAnchor) => void;
  readonly onOffsetTextChange: (text: string) => void;
  readonly onPresetChange: (presetId: string) => void;
}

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

export function SlotMessageFields({
  kind,
  anchor,
  offsetText,
  presetId,
  kindLocked = false,
  existingKinds = [],
  presets = NOTIFICATION_SLOT_PRESETS,
  note,
  onKindChange,
  onAnchorChange,
  onOffsetTextChange,
  onPresetChange,
}: SlotMessageFieldsProps) {
  const styles = useTemplateStyles();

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

  const inheritsFirst = existingKinds.includes(kind);

  return (
    <div className={styles.dialogFields}>
      <Field
        label="Kind"
        hint="A slot's kind is fixed once it is added; a correction is remove and add."
      >
        <Dropdown
          aria-label="Kind"
          disabled={kindLocked}
          value={slotKindLabel(kind)}
          selectedOptions={[kind]}
          onOptionSelect={(_, data) => {
            if (!data.optionValue) return;
            onKindChange(data.optionValue as NotificationSlotKind);
          }}
        >
          {KIND_OPTIONS.map((candidate) => (
            <Option key={candidate} value={candidate} text={slotKindLabel(candidate)}>
              {slotKindLabel(candidate)}
            </Option>
          ))}
        </Dropdown>
      </Field>

      {note}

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
          onChange={(_, data) => onPresetChange(data.value)}
        >
          {presets.map((preset) => (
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
              onAnchorChange(data.optionValue as NotificationSlotAnchor);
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
            onChange={(_, data) => onOffsetTextChange(data.value)}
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
  );
}
