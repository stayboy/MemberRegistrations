import {
  Dropdown,
  Label,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Radio,
  RadioGroup,
  Text,
  Textarea,
  makeStyles,
  tokens,
} from '@fluentui/react-components';
import { useMemo, useState } from 'react';
import type {
  NotificationPlanSlot,
  NotificationSuppressionInput,
} from '../../api/notification-plans';
import { slotControlLabel } from '../../format/notification-plans';
import { DialogShell } from '../../components/DialogShell';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  axes: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: tokens.spacingHorizontalM,
  },
  axis: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    flexGrow: 1,
    minWidth: '180px',
  },
  hint: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  note: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
});

type Axis = 'kind' | 'slot' | 'channel';

const KINDS = ['announce', 'reminder', 'starts', 'last'] as const;
const CHANNELS = ['email', 'whatsapp', 'sms'] as const;

/**
 * State 49's "Add a send control" dialog (FR-90): one axis - a whole kind, one
 * slot of a kind, or one delivery channel - then its named value, and an
 * optional note. A slot is named by its kind and 1-based position in that kind,
 * never by a slot id, so the control means the same slot after a revision. The
 * inbox is not a channel (N-5) and is never offered.
 *
 * The dialog owns its draft; the panel owns the write and its refusal. A closed
 * dialog clears the draft, so reopening starts from Kind.
 */
export function AddControlDialog({
  open,
  slots,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  readonly open: boolean;
  /** The in-force revision's slots; empty when nothing is in force. */
  readonly slots: readonly NotificationPlanSlot[];
  readonly pending: boolean;
  readonly error: string | null;
  readonly onCancel: () => void;
  readonly onSubmit: (input: NotificationSuppressionInput) => void;
}) {
  // Mounted only while open, so every opening starts from Kind with a clean
  // note: the draft is the dialog's, not the page's.
  if (!open) return null;
  return (
    <AddControlDialogBody
      slots={slots}
      pending={pending}
      error={error}
      onCancel={onCancel}
      onSubmit={onSubmit}
    />
  );
}

function AddControlDialogBody({
  slots,
  pending,
  error,
  onCancel,
  onSubmit,
}: {
  readonly slots: readonly NotificationPlanSlot[];
  readonly pending: boolean;
  readonly error: string | null;
  readonly onCancel: () => void;
  readonly onSubmit: (input: NotificationSuppressionInput) => void;
}) {
  const styles = useStyles();
  const [axis, setAxis] = useState<Axis>('kind');
  const [kind, setKind] = useState<(typeof KINDS)[number]>('announce');
  const [slotKey, setSlotKey] = useState<string>('');
  const [channel, setChannel] = useState<(typeof CHANNELS)[number]>('email');
  const [note, setNote] = useState('');

  // The slots named by kind and 1-based position in that kind; the resolver's
  // position is used when it wrote one, and the schedule order otherwise.
  const slotOptions = useMemo(() => {
    const positions = new Map<string, number>();
    return [...slots]
      .sort((left, right) => left.sortOrder - right.sortOrder)
      .map((slot) => {
        const next = (positions.get(slot.kind) ?? 0) + 1;
        positions.set(slot.kind, next);
        const position = slot.positionInKind ?? next;
        return { ...slot, position };
      });
  }, [slots]);

  const pickedSlot = slotOptions.find((slot) => slot.slotId === slotKey) ?? slotOptions[0];

  function submit(): void {
    const trimmed = note.trim();
    const input: NotificationSuppressionInput =
      axis === 'kind'
        ? { axis: 'kind', kind }
        : axis === 'channel'
          ? { axis: 'channel', channel }
          : {
              axis: 'slot',
              kind: pickedSlot!.kind,
              positionInKind: pickedSlot!.position,
            };
    onSubmit(trimmed.length > 0 ? { ...input, note: trimmed } : input);
  }

  return (
    <DialogShell
      open
      title="Add a send control"
      confirmLabel="Add control"
      confirmDisabled={axis === 'slot' && !pickedSlot}
      pending={pending}
      onConfirm={submit}
      onCancel={onCancel}
      contentClassName={styles.body}
    >
      <Text size={200} className={styles.hint}>
        A control applies to this event alone, and only to work not yet sent: a due, sending or sent
        instance never moves. It is live - read at fan-out and at delivery - so the plan&apos;s
        counts can fall without a revision.
      </Text>
      <div className={styles.axes}>
        <RadioGroup
          aria-label="What to control"
          layout="horizontal"
          value={axis}
          onChange={(_, data) => {
            setAxis(data.value as Axis);
          }}
        >
          <Radio
            value="kind"
            label={
              <span className={styles.axis}>
                <b>Kind</b>
                <span className={styles.hint}>A whole kind, every channel - an announcement</span>
              </span>
            }
          />
          <Radio
            value="slot"
            disabled={slotOptions.length === 0}
            label={
              <span className={styles.axis}>
                <b>Slot</b>
                <span className={styles.hint}>One slot only - the second reminder</span>
              </span>
            }
          />
          <Radio
            value="channel"
            label={
              <span className={styles.axis}>
                <b>Channel</b>
                <span className={styles.hint}>
                  Selected channels only - Email, SMS and WhatsApp. The inbox is not a delivery
                  channel.
                </span>
              </span>
            }
          />
        </RadioGroup>
      </div>

      {axis === 'kind' ? (
        <div className={styles.note}>
          <Label htmlFor="send-control-kind">Kind</Label>
          <Dropdown
            id="send-control-kind"
            aria-label="Kind"
            value={kindLabel(kind)}
            selectedOptions={[kind]}
            onOptionSelect={(_, data) => {
              setKind(data.optionValue as (typeof KINDS)[number]);
            }}
          >
            {KINDS.map((value) => (
              <Option key={value} value={value} text={kindLabel(value)}>
                {kindLabel(value)}
              </Option>
            ))}
          </Dropdown>
        </div>
      ) : axis === 'slot' ? (
        <div className={styles.note}>
          <Label htmlFor="send-control-slot">Slot</Label>
          <Dropdown
            id="send-control-slot"
            aria-label="Slot"
            value={pickedSlot ? slotControlLabel(pickedSlot) : 'No slot to name'}
            selectedOptions={pickedSlot ? [pickedSlot.slotId] : []}
            onOptionSelect={(_, data) => {
              if (data.optionValue) setSlotKey(data.optionValue);
            }}
          >
            {slotOptions.map((slot) => (
              <Option key={slot.slotId} value={slot.slotId} text={slotControlLabel(slot)}>
                {slotControlLabel(slot)}
              </Option>
            ))}
          </Dropdown>
          <span className={styles.hint}>
            Named by its kind and its 1-based position in that kind, never by an id, so the control
            means the same slot after a revision or a re-freeze.
            {pickedSlot ? ` This one resolves ${slotControlLabel(pickedSlot)}.` : ''}
          </span>
        </div>
      ) : (
        <div className={styles.note}>
          <Label htmlFor="send-control-channel">Channel</Label>
          <Dropdown
            id="send-control-channel"
            aria-label="Channel"
            value={channelLabel(channel)}
            selectedOptions={[channel]}
            onOptionSelect={(_, data) => {
              setChannel(data.optionValue as (typeof CHANNELS)[number]);
            }}
          >
            {CHANNELS.map((value) => (
              <Option key={value} value={value} text={channelLabel(value)}>
                {channelLabel(value)}
              </Option>
            ))}
          </Dropdown>
          <span className={styles.hint}>
            Only that channel&apos;s deliveries are skipped; the inbox row is still written from the
            slot&apos;s SMS body.
          </span>
        </div>
      )}

      <div className={styles.note}>
        <Label htmlFor="send-control-note">Note · optional</Label>
        <Textarea
          id="send-control-note"
          aria-label="Note"
          value={note}
          onChange={(_, data) => {
            setNote(data.value);
          }}
        />
      </div>

      <Text size={200} className={styles.hint}>
        A kind or slot control stops the instance and its inbox row. A channel control skips only
        that channel&apos;s deliveries - the inbox row is still written and keeps the SMS body. Any
        officer may add one; the register has no per-officer permission.
      </Text>

      {error ? (
        <MessageBar intent="error">
          <MessageBarBody>
            <MessageBarTitle>The control was not added</MessageBarTitle>
            {error}
          </MessageBarBody>
        </MessageBar>
      ) : null}
    </DialogShell>
  );
}

function kindLabel(kind: (typeof KINDS)[number]): string {
  switch (kind) {
    case 'announce':
      return 'Announcements';
    case 'reminder':
      return 'Reminders';
    case 'starts':
      return 'Starts';
    case 'last':
      return 'Last calls';
  }
}

function channelLabel(channel: (typeof CHANNELS)[number]): string {
  switch (channel) {
    case 'email':
      return 'Email';
    case 'whatsapp':
      return 'WhatsApp';
    case 'sms':
      return 'SMS';
  }
}
