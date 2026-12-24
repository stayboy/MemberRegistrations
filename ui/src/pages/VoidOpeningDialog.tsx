import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Text,
  Textarea,
} from '@fluentui/react-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isUnauthorized } from '../api/errors';
import { voidOccurrenceOpen } from '../api/occurrence-media';
import { useOccurrenceOpenState } from './OccurrenceOpenState';
import type { EventOccurrenceItem, EventParentDetailItem } from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { TriggerFailureBanner } from './OccurrenceTriggerParts';
import { useEventStyles } from './events-styles';

/** The void reason is required and validated here, so `reason_required` is never reached. */
export const VOID_REASON_REQUIRED = 'Enter a reason for voiding this opening.';

/**
 * **Void opening** (event-occurrence-media Q5): an append-only correction with
 * a required reason. A pending trigger is suppressed if it has not fanned out;
 * a sent notice cannot be unsent; both facts remain and no second automatic
 * notice follows.
 */
export function VoidOpeningDialog({
  event,
  occurrence,
  onClose,
  onVoided,
}: {
  readonly event: EventParentDetailItem;
  readonly occurrence: EventOccurrenceItem;
  readonly onClose: () => void;
  readonly onVoided: () => void;
}) {
  const openQuery = useOccurrenceOpenState(event.id, occurrence.id);
  const openState = openQuery.data ?? null;
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [reasonError, setReasonError] = useState<string | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const venue = occurrence.venue || event.venueName || 'the venue';
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const dateLabel = format.formatDate(occurrence.date);
  const opened = openState?.opened;

  const mutation = useMutation({
    mutationFn: (input: { reason: string }) =>
      voidOccurrenceOpen(baseUrl, token, event.id, occurrence.id, input),
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({
        queryKey: ['occurrence-open', baseUrl, event.id, occurrence.id],
      });
      void queryClient.invalidateQueries({ queryKey: ['events', baseUrl] });
      onVoided();
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The opening was not voided'));
    },
  });

  function submit(): void {
    if (mutation.isPending) return;
    const trimmed = reason.trim();
    if (!trimmed) {
      setReasonError(VOID_REASON_REQUIRED);
      return;
    }
    setReasonError(null);
    setFailure(null);
    mutation.mutate({ reason: trimmed });
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Void opening">
        <DialogBody>
          <DialogTitle>{`Void the opening of ${dateLabel}?`}</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {opened
                ? `Opened ${format.formatInstantTime(opened.openedAt)} by ${opened.openedBy} · ${dateLabel} · ${times} · ${venue}.`
                : `${dateLabel} · ${times} · ${venue}.`}
            </Text>
            <Field
              label="Reason"
              required
              hint="Required: it stays with the void fact on the occurrence's history and is never sent to members."
              validationState={reasonError ? 'error' : 'none'}
              validationMessage={reasonError ?? undefined}
            >
              <Textarea
                aria-label="Reason"
                value={reason}
                rows={3}
                maxLength={500}
                resize="vertical"
                onChange={(_, data) => {
                  setReason(data.value);
                  setReasonError(null);
                }}
              />
            </Field>
            <div className={styles.dialogNotice}>
              <Text weight="semibold">What this does.</Text>
              <Text size={200} className={styles.dialogHint}>
                A pending trigger is suppressed if it has not fanned out. A notice that has already
                sent cannot be unsent: <b>both facts remain</b>, and{' '}
                <b>no second automatic notice</b> is sent. Use the per-date change notice if members
                must be told.
              </Text>
            </div>
            <TriggerFailureBanner failure={failure} />
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={mutation.isPending}>
              Keep the opening
            </Button>
            <Button appearance="primary" onClick={submit} disabled={mutation.isPending}>
              {mutation.isPending ? 'Voiding…' : 'Void opening'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
