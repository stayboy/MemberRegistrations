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
  Spinner,
  Text,
} from '@fluentui/react-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isUnauthorized } from '../api/errors';
import { markOccurrenceOpened } from '../api/occurrence-media';
import { useOccurrenceOpenState } from './OccurrenceOpenState';
import type { EventOccurrenceItem, EventParentDetailItem } from '../api/events';
import type { NotificationPlan } from '../api/notification-plans';
import { useSession } from '../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import {
  TriggerAcknowledgementField,
  TriggerFailureBanner,
  TriggerPreviewState,
  TriggerReachSummary,
  useOccurrenceTriggerPreview,
} from './OccurrenceTriggerParts';
import { useEventStyles } from './events-styles';

/**
 * **Mark opened** (event-occurrence-media Q4, Q5, Q22): the today-only manual
 * opening fact. The confirmation names the occurrence and its date, shows the
 * server-computed reach and channels (counts only), asks for the typed
 * acknowledgement above the church threshold, and switches to the record-only
 * variant when the preview says no trigger notice will send.
 */
export function MarkOpenedDialog({
  event,
  occurrence,
  plan,
  onClose,
  onOpened,
}: {
  readonly event: EventParentDetailItem;
  readonly occurrence: EventOccurrenceItem;
  readonly plan: NotificationPlan | undefined;
  readonly onClose: () => void;
  readonly onOpened: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [ack, setAck] = useState('');
  const [ackInvalid, setAckInvalid] = useState(false);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const openQuery = useOccurrenceOpenState(event.id, occurrence.id);
  const openState = openQuery.data ?? null;
  const previewQuery = useOccurrenceTriggerPreview(event.id, occurrence.id, 'occurrence_opened');
  const preview = previewQuery.data;
  const recordOnly = preview !== undefined && !preview.willNotify;

  const venue = occurrence.venue || event.venueName || 'the venue';
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const dateLabel = format.formatDate(occurrence.date);
  const context = `${event.name} · ${dateLabel} · ${times} · ${venue} · the event's timezone is ${event.timezone}.`;

  const mutation = useMutation({
    mutationFn: (note: string | null) =>
      markOccurrenceOpened(baseUrl, token, event.id, occurrence.id, {
        ...(note ? { acknowledgement: { note } } : {}),
      }),
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({
        queryKey: ['occurrence-open', baseUrl, event.id, occurrence.id],
      });
      void queryClient.invalidateQueries({ queryKey: ['events', baseUrl] });
      void queryClient.invalidateQueries({
        queryKey: ['occurrence-trigger-preview', baseUrl],
      });
      onOpened();
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The occurrence was not marked opened'));
    },
  });

  const ready = previewQuery.isSuccess && preview !== undefined && !mutation.isPending;
  const ackOk = !preview?.acknowledgementRequired || (ack.trim().length > 0 && !ackInvalid);
  const confirmDisabled = !ready || !ackOk;

  function submit(): void {
    if (mutation.isPending || !preview) return;
    if (preview.acknowledgementRequired) {
      const note = ack.trim();
      if (!note) {
        setAckInvalid(true);
        return;
      }
      mutation.mutate(note);
      return;
    }
    mutation.mutate(null);
  }

  const openedAt = openState?.opened?.openedAt;
  const planLine = plan?.template
    ? `The notice is occurrence_opened from ${plan.template.name} · r${plan.template.revision} frozen (plan r${plan.revision}). It is time-critical, so quiet hours do not hold it.`
    : 'The notice is occurrence_opened from the frozen template in force. It is time-critical, so quiet hours do not hold it.';

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label={recordOnly ? 'Record the opening' : 'Mark opened'}>
        <DialogBody>
          <DialogTitle>
            {recordOnly ? `Record the opening of ${dateLabel}` : `Mark ${dateLabel} opened?`}
          </DialogTitle>
          <DialogContent className={styles.dialogBody}>
            {previewQuery.isPending ? (
              <Spinner size="tiny" label="Reading the projected reach…" />
            ) : previewQuery.isError ? (
              <TriggerPreviewState loading={false} error={previewQuery.error}>
                {null}
              </TriggerPreviewState>
            ) : preview ? (
              <>
                <TriggerReachSummary
                  preview={preview}
                  context={context}
                  noNoticeCopy={
                    preview.reason === 'no_plan'
                      ? 'No notification plan is in force for this event, so no trigger notice will send.'
                      : preview.message
                  }
                  zeroNotice={
                    recordOnly
                      ? undefined
                      : 'Email 0 · WhatsApp 0 · SMS 0 · Inbox 0 — counts only; no member list is shown.'
                  }
                />
                {recordOnly ? (
                  <div className={styles.dialogNotice}>
                    <Text size={200} className={styles.dialogHint}>
                      The opening is recorded only. Nothing is queued on any channel, and a plan
                      opened later never sends this opening retroactively.
                    </Text>
                    <Text size={200} className={styles.dialogHint}>
                      The fact is still worth recording: the occurrence carries an <b>Opened</b>{' '}
                      marker beside its state, and that marker is what this record keeps. Live stays
                      clock-derived and <b>End of session</b> is unchanged.
                    </Text>
                  </div>
                ) : (
                  <>
                    <Text size={200} className={styles.dialogHint}>
                      {planLine}
                    </Text>
                    <Text size={200} className={styles.dialogHint}>
                      Marking opened records an append-only fact with your actor and the
                      server&apos;s instant. <b>Live stays clock-derived</b> and{' '}
                      <b>End of session</b> is unchanged — the occurrence then carries an{' '}
                      <b>Opened</b> marker beside its state.
                    </Text>
                    <TriggerAcknowledgementField
                      preview={preview}
                      value={ack}
                      invalid={ackInvalid}
                      onChange={(value) => {
                        setAck(value);
                        setAckInvalid(false);
                      }}
                    />
                  </>
                )}
                {openedAt ? (
                  <MessageBar intent="info">
                    <MessageBarBody>
                      <MessageBarTitle>Already opened</MessageBarTitle>
                      {`This occurrence already carries an opened fact from ${format.formatInstant(openedAt)}.`}
                    </MessageBarBody>
                  </MessageBar>
                ) : null}
              </>
            ) : null}
            <TriggerFailureBanner failure={failure} />
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button appearance="primary" onClick={submit} disabled={confirmDisabled}>
              {mutation.isPending
                ? recordOnly
                  ? 'Recording…'
                  : 'Marking…'
                : recordOnly
                  ? 'Record opening'
                  : 'Mark opened'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
