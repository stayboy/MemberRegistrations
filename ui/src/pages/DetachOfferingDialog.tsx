import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Text,
} from '@fluentui/react-components';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { ApiError, isUnauthorized } from '../api/errors';
import { detachOffering } from '../api/offerings';
import { useSession } from '../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useEventStyles } from './events-styles';

export interface DetachTarget {
  readonly offeringId: string;
  readonly name: string;
}

export interface DetachOfferingDialogProps {
  readonly eventId: string;
  readonly offering: DetachTarget;
  readonly onClose: () => void;
  /** `204`: the page closes this dialog and refreshes the event read. */
  readonly onDetached: () => void;
  /** A `404` on a stale row: the page closes, refreshes and shows the failure. */
  readonly onRefused: (failure: WriteFailure) => void;
}

/**
 * Call site: EventDetailPage's **Active offerings** panel (FR-39). A detach
 * **ends** the attachment - history stays - so the copy names what survives: the
 * gifts and counts already in the register, and the occurrence totals. Nothing
 * is blocked by a gift or a count (Q7); a stale row is the server's `404`.
 */
export function DetachOfferingDialog({
  eventId,
  offering,
  onClose,
  onDetached,
  onRefused,
}: DetachOfferingDialogProps) {
  const styles = useEventStyles();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const mutation = useMutation({
    mutationFn: () => detachOffering(baseUrl, token, eventId, offering.offeringId),
  });

  function submit(): void {
    if (mutation.isPending) return;
    setFailure(null);
    mutation.mutate(undefined, {
      onSuccess: () => onDetached(),
      onError: (error: unknown) => {
        if (isUnauthorized(error)) {
          void signOut();
          return;
        }
        if (error instanceof ApiError && error.status === 404) {
          onRefused(writeFailure(error, 'The offering was not detached'));
          return;
        }
        setFailure(writeFailure(error, 'The offering was not detached'));
      },
    });
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label={`Detach ${offering.name}?`}>
        <DialogBody>
          <DialogTitle>Detach {offering.name}?</DialogTitle>
          <DialogContent className={styles.dialogContent}>
            <Text>
              The offering stops appearing for this event and on its giving surfaces. Gifts and
              counts already recorded stay in the register and stay in the occurrence totals.
              Re-attaching starts a new attachment and does not carry its per-date exceptions.
            </Text>

            {failure ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>{failure.title}</MessageBarTitle>
                  {failure.message}
                </MessageBarBody>
              </MessageBar>
            ) : null}
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button appearance="primary" onClick={submit} disabled={mutation.isPending}>
              {mutation.isPending ? 'Detaching…' : 'Detach'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
