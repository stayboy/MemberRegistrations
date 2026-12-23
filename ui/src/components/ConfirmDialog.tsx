import { Text, makeStyles, tokens } from '@fluentui/react-components';
import { DialogShell } from './DialogShell';

const useStyles = makeStyles({
  content: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalS,
  },
});

export interface ConfirmDialogProps {
  readonly open: boolean;
  readonly title: string;
  readonly message: string;
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  readonly busy?: boolean;
  readonly unmountOnClose?: boolean;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

/**
 * Call sites: MemberDetailPage (archive, end subscription, remove coverage),
 * ContactsDialog (remove contact) and EventDetailPage (archive an event, remove
 * an exception). It is the shared destructive confirmation required by FR-54.
 * An occurrence's cancel is not this dialog: it collects the required reason in
 * its own dialog, because a plain confirm cannot ask for one (FR-42e, AC-62).
 * Purge stays inline in MemberDetailPage because it needs a typed member-number
 * input (FR-28), not a plain confirm.
 *
 * The frame is the shared `DialogShell` (Q10a): the close stays blocked while
 * the dialog is busy, as it always was.
 */
export function ConfirmDialog({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  busy = false,
  unmountOnClose = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const styles = useStyles();

  return (
    <DialogShell
      open={open}
      title={title}
      contentClassName={styles.content}
      pending={busy}
      closeBlocked={busy}
      unmountOnClose={unmountOnClose}
      confirmLabel={confirmLabel}
      cancelLabel={cancelLabel}
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <Text>{message}</Text>
    </DialogShell>
  );
}
