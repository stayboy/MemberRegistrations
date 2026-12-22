import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Text,
  Textarea,
} from '@fluentui/react-components';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { isUnauthorized } from '../api/errors';
import { cancelEventOccurrence, cancelEventOccurrenceById } from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useEventStyles } from './events-styles';

/** AC-64: the reason is validated here, so `reason_required` is never reached. */
export const CANCEL_REASON_REQUIRED = 'Enter a reason for cancelling this date.';

/**
 * Call site: EventDetailPage, from the occurrence row's **Cancel** (FR-42e,
 * AC-62), and the change-notice composer's Why step (FR-83). One
 * `POST …/occurrences/:date/cancel` with the reason as `{ note }`. The failure is
 * the dialog's own banner and the reason the operator typed stays put (AC-64).
 *
 * **The success state** (AC-62) swaps the form for a confirmation: the date is
 * cancelled and members were not told, the register's note is shown (never
 * prefilled into member-facing text), and - while a plan is in force - the
 * dialog offers **Send a change notice**, which hands off to the plan page with
 * `?compose=<date>`. With no plan in force it says so and offers only **Close**.
 * The parent decides whether the confirmation is seen: the event detail keeps
 * the dialog mounted; the composer closes itself, so its cancel door re-opens
 * the composer instead (the `onDateCancelled` contract).
 *
 * `initialNote` is the prefill the composer's door needs: the sentence the
 * officer typed on Why becomes the occurrence's note, which explains the
 * silence to officers and is never member-facing.
 */
export function CancelOccurrenceDialog({
  eventId,
  date,
  occurrenceId,
  dateLabel,
  initialNote = '',
  planInForce,
  onClose,
  onCancelled,
}: {
  eventId: string;
  /** The UTC calendar date the cancel route addresses. */
  date: string;
  /** When supplied, cancel by occurrence id (venue-keyed same-day occurrences). */
  occurrenceId?: string;
  /** The formatted date the title and body name. */
  dateLabel: string;
  /** The note the dialog opens with; the composer passes its typed sentence. */
  initialNote?: string;
  /** True while a revision is in force; the success state's handoff needs it. */
  planInForce: boolean;
  onClose: () => void;
  /** The date is cancelled; the parent re-reads what the cancel moved. */
  onCancelled: () => void;
}) {
  const styles = useEventStyles();
  const navigate = useNavigate();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const [note, setNote] = useState(initialNote);
  const [noteError, setNoteError] = useState<string | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [cancelled, setCancelled] = useState(false);

  const mutation = useMutation({
    mutationFn: (reason: string) =>
      occurrenceId
        ? cancelEventOccurrenceById(baseUrl, token, eventId, occurrenceId, { note: reason })
        : cancelEventOccurrence(baseUrl, token, eventId, date, { note: reason }),
  });

  function submit(): void {
    if (mutation.isPending) return;

    const reason = note.trim();
    if (!reason) {
      setNoteError(CANCEL_REASON_REQUIRED);
      return;
    }

    setNoteError(null);
    setFailure(null);
    mutation.mutate(reason, {
      onSuccess: () => {
        // The parent decides whether the confirmation is seen: the event detail
        // keeps this dialog mounted (AC-62), the composer unmounts it.
        setCancelled(true);
        onCancelled();
      },
      onError: (error: unknown) => {
        if (isUnauthorized(error)) {
          void signOut();
          return;
        }
        setFailure(writeFailure(error, 'The date was not cancelled'));
      },
    });
  }

  function sendNotice(): void {
    navigate(
      `/events/${encodeURIComponent(eventId)}/notifications?compose=${encodeURIComponent(date)}`,
    );
    onClose();
  }

  const reason = note.trim();

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label={cancelled ? 'Date cancelled' : 'Cancel this date'}>
        <DialogBody>
          <DialogTitle>{cancelled ? 'Date cancelled' : 'Cancel this date'}</DialogTitle>
          {cancelled ? (
            <>
              <DialogContent className={styles.dialogContent}>
                <Text size={200} className={styles.muted}>
                  The occurrence on {dateLabel} is cancelled. Members were not told.
                </Text>
                {reason ? (
                  <>
                    <Text size={200}>Reason: {reason}</Text>
                    <Text size={200} className={styles.muted}>
                      The reason is recorded on the cancelled occurrence; it is not used in the
                      notice.
                    </Text>
                  </>
                ) : null}
                <Text size={200} className={styles.muted}>
                  {planInForce
                    ? 'Send a change notice to tell members what changed.'
                    : 'No plan is in force for this event, so there is no change notice to send.'}
                </Text>
              </DialogContent>
              <DialogActions>
                <Button appearance="secondary" onClick={onClose}>
                  Close
                </Button>
                {planInForce ? (
                  <Button appearance="primary" onClick={sendNotice}>
                    Send a change notice
                  </Button>
                ) : null}
              </DialogActions>
            </>
          ) : (
            <>
              <DialogContent className={styles.dialogContent}>
                <Text size={200} className={styles.muted}>
                  The occurrence on {dateLabel} is marked cancelled and keeps its reason. Its
                  history stays readable; nothing is deleted, and the schedule is unchanged.
                </Text>

                <Field
                  label="Reason"
                  required
                  hint="The reason is recorded on the cancelled occurrence."
                  validationState={noteError ? 'error' : 'none'}
                  validationMessage={noteError}
                >
                  <Textarea
                    value={note}
                    rows={3}
                    maxLength={200}
                    resize="vertical"
                    onChange={(_, data) => {
                      setNote(data.value);
                      setNoteError(null);
                    }}
                  />
                </Field>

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
                  Keep date
                </Button>
                <Button appearance="primary" onClick={submit} disabled={mutation.isPending}>
                  {mutation.isPending ? 'Cancelling…' : 'Cancel date'}
                </Button>
              </DialogActions>
            </>
          )}
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
