import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
} from '@fluentui/react-components';
import type { ReactNode } from 'react';

/**
 * The shared dialog shell (round `notifications-mutes-blocks`, Q10a).
 *
 * It is a **presentational** shell over Fluent's own `Dialog` primitives, not
 * a rewrite of them: the open state, the title, the content and the actions
 * are Fluent's, so focus management, the Escape key and the ARIA wiring come
 * from the library (AGENTS §16). A caller brings its own body, its own footer
 * wording and its own pending state; the shell owns only the frame.
 *
 * Call sites, each of which implements one of the round's criteria:
 *
 * - `LiftPreferenceDialog` (the Mutes & blocks detail's lift) - AC-54's
 *   `Unmute`/`Unblock` with the authorisation pair.
 * - `ReasonDialog` (Codes' void and Registrations' reject) - FR-42g's shared
 *   reason prompt; it still owns its draft and clears it on close.
 * - `ConfirmDialog` (the shared destructive confirmation) - FR-54; it still
 *   blocks the close while it is busy.
 *
 * `contentClassName` passes a layout class through to `DialogContent`, so a
 * migrated caller keeps its own body layout without the shell knowing it.
 */
export interface DialogShellProps {
  readonly open: boolean;
  readonly title: string;
  /** The dialog's body. */
  readonly children: ReactNode;
  /** The confirm button's label; omitted when the dialog has no confirm. */
  readonly confirmLabel?: string;
  readonly cancelLabel?: string;
  /** Disables both buttons while a request is in flight. */
  readonly pending?: boolean;
  /** Disables the confirm button on its own (a form's own readiness rule). */
  readonly confirmDisabled?: boolean;
  /** The confirm button's label while the request is in flight. */
  readonly pendingLabel?: string;
  /** Refuses the close while a request is in flight (`ConfirmDialog`'s rule). */
  readonly closeBlocked?: boolean;
  /** Unmount the surface as soon as the dialog closes instead of waiting out the exit motion. */
  readonly unmountOnClose?: boolean;
  readonly onConfirm?: () => void;
  readonly onCancel: () => void;
  /** A layout class for `DialogContent`, so a caller keeps its own body. */
  readonly contentClassName?: string;
  /** Extra content for the actions row, before the two buttons. */
  readonly actionsContent?: ReactNode;
}

export function DialogShell({
  open,
  title,
  children,
  confirmLabel,
  cancelLabel = 'Cancel',
  pending = false,
  confirmDisabled = false,
  pendingLabel,
  closeBlocked = false,
  unmountOnClose = true,
  onConfirm,
  onCancel,
  contentClassName,
  actionsContent,
}: DialogShellProps) {
  return (
    <Dialog
      open={open}
      unmountOnClose={unmountOnClose}
      onOpenChange={(_, data) => {
        if (!data.open && !closeBlocked) onCancel();
      }}
    >
      <DialogSurface aria-label={title}>
        <DialogBody>
          <DialogTitle>{title}</DialogTitle>
          <DialogContent className={contentClassName}>{children}</DialogContent>
          <DialogActions>
            {actionsContent}
            <Button appearance="secondary" onClick={onCancel} disabled={pending}>
              {cancelLabel}
            </Button>
            {onConfirm && confirmLabel ? (
              <Button
                appearance="primary"
                onClick={onConfirm}
                disabled={pending || confirmDisabled}
              >
                {pending && pendingLabel ? pendingLabel : confirmLabel}
              </Button>
            ) : null}
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
