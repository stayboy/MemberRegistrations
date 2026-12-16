import { Label, Text, Textarea, makeStyles, tokens } from '@fluentui/react-components';
import { DialogShell } from '../../components/DialogShell';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
  },
  note: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
});

/**
 * State 67's confirmation: a channel's switch never suppresses or unsuppresses
 * on its own - the officer confirms, and only then is the control written or
 * revoked. The body states what stops or starts and names the live control the
 * act would end. The note is offered for a suppression only: a revoke carries
 * no note on the wire.
 */
export function SendControlDialog({
  open,
  title,
  effect,
  confirmLabel,
  withNote,
  note,
  pending,
  onNoteChange,
  onCancel,
  onConfirm,
}: {
  readonly open: boolean;
  readonly title: string;
  readonly effect: string;
  readonly confirmLabel: string;
  /** True for a suppression; a revoke has nowhere to put a note. */
  readonly withNote: boolean;
  readonly note: string;
  readonly pending: boolean;
  readonly onNoteChange: (value: string) => void;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}) {
  const styles = useStyles();
  return (
    <DialogShell
      open={open}
      title={title}
      confirmLabel={confirmLabel}
      pending={pending}
      onConfirm={onConfirm}
      onCancel={onCancel}
      contentClassName={styles.body}
    >
      <Text size={200}>{effect}</Text>
      {withNote ? (
        <div className={styles.note}>
          <Label htmlFor="send-control-dialog-note">Note · optional</Label>
          <Textarea
            id="send-control-dialog-note"
            aria-label="Note"
            value={note}
            onChange={(_, data) => {
              onNoteChange(data.value);
            }}
          />
        </div>
      ) : null}
    </DialogShell>
  );
}
