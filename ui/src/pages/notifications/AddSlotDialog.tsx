import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from '@fluentui/react-components';
import { useState } from 'react';
import type {
  NotificationSlotAnchor,
  NotificationSlotKind,
  NotificationTemplateScheduleSlotInput,
} from '../../api/notification-templates';
import { isNotificationOffsetInBounds } from '../../format/notification-offset';
import { notificationSlotPreset } from '../../format/notification-presets';
import { SlotMessageFields } from './SlotMessageFields';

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
 *
 * The fields themselves are the shared `SlotMessageFields`, so the add dialog
 * and the wizard's Message step cannot drift apart.
 */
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

  return (
    <Dialog open onOpenChange={(_, data) => (data.open ? undefined : onClose())}>
      <DialogSurface>
        <DialogBody>
          <DialogTitle>Add a slot</DialogTitle>
          <DialogContent>
            <SlotMessageFields
              kind={kind}
              anchor={anchor}
              offsetText={offsetText}
              presetId={presetId}
              existingKinds={existingKinds}
              onKindChange={setKind}
              onAnchorChange={(next) => {
                setAnchor(next);
                setPresetId(null);
              }}
              onOffsetTextChange={(text) => {
                setOffsetText(text);
                setPresetId(null);
              }}
              onPresetChange={choosePreset}
            />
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
