import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Input,
  Text,
} from '@fluentui/react-components';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isUnauthorized } from '../api/errors';
import { clearOccurrenceScheduledOpen, setOccurrenceScheduledOpen } from '../api/occurrence-media';
import { useOccurrenceOpenState } from './OccurrenceOpenState';
import type { EventOccurrenceItem, EventParentDetailItem } from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { TriggerFailureBanner } from './OccurrenceTriggerParts';
import { useEventStyles } from './events-styles';

/**
 * Converts a wall-clock date/time in the event's IANA timezone to an
 * offset-bearing ISO instant. Two passes settle the zone offset for the wall
 * clock the officer typed.
 */
export function zonedWallClockInstant(date: string, time: string, timeZone: string): string | null {
  const dateMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date);
  const timeMatch = /^(\d{2}):(\d{2})$/.exec(time);
  if (!dateMatch || !timeMatch) return null;
  const year = Number(dateMatch[1]);
  const month = Number(dateMatch[2]);
  const day = Number(dateMatch[3]);
  const hour = Number(timeMatch[1]);
  const minute = Number(timeMatch[2]);
  const guess = Date.UTC(year, month - 1, day, hour, minute);
  if (!Number.isFinite(guess)) return null;

  const wallAt = (utcMs: number): number => {
    const parts = new Intl.DateTimeFormat('en-US', {
      timeZone,
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hourCycle: 'h23',
    })
      .formatToParts(new Date(utcMs))
      .reduce<Record<string, number>>((values, part) => {
        if (part.type !== 'literal') values[part.type] = Number(part.value);
        return values;
      }, {});
    return Date.UTC(
      parts.year ?? year,
      (parts.month ?? month) - 1,
      parts.day ?? day,
      parts.hour ?? hour,
      parts.minute ?? minute,
    );
  };

  const firstOffset = wallAt(guess) - guess;
  const first = guess - firstOffset;
  const secondOffset = wallAt(first) - first;
  const instant = guess - secondOffset;
  const parsed = new Date(instant);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toISOString();
}

/**
 * **Scheduled open** (event-occurrence-media Q4 delta): an explicit
 * officer-set future instant, never defaulted and never back-dated. Setting a
 * new date/time replaces the current schedule; clearing leaves the occurrence
 * unopened until someone marks it.
 */
export function ScheduledOpenDialog({
  event,
  occurrence,
  onClose,
  onChanged,
}: {
  readonly event: EventParentDetailItem;
  readonly occurrence: EventOccurrenceItem;
  readonly onClose: () => void;
  readonly onChanged: () => void;
}) {
  const openQuery = useOccurrenceOpenState(event.id, occurrence.id);
  const openState = openQuery.data ?? null;
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const venue = occurrence.venue || event.venueName || 'the venue';
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const dateLabel = format.formatDate(occurrence.date);

  const mutation = useMutation({
    mutationFn: (input: { kind: 'set'; scheduledFor: string } | { kind: 'clear' }) =>
      input.kind === 'set'
        ? setOccurrenceScheduledOpen(baseUrl, token, event.id, occurrence.id, {
            scheduledFor: input.scheduledFor,
          })
        : clearOccurrenceScheduledOpen(baseUrl, token, event.id, occurrence.id),
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({
        queryKey: ['occurrence-open', baseUrl, event.id, occurrence.id],
      });
      void queryClient.invalidateQueries({ queryKey: ['events', baseUrl] });
      onChanged();
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The scheduled opening was not changed'));
    },
  });

  const currentScheduled = openState?.scheduledFor ?? null;

  function submit(): void {
    if (mutation.isPending) return;
    if (!date || !time) {
      setFieldError('Choose both a date and a time for the opening.');
      return;
    }
    const instant = zonedWallClockInstant(date, time, event.timezone);
    if (!instant) {
      setFieldError('Choose a valid date and time.');
      return;
    }
    if (Date.parse(instant) <= Date.now()) {
      setFieldError('A scheduled opening is a future instant only — it is never back-dated.');
      return;
    }
    setFieldError(null);
    setFailure(null);
    mutation.mutate({ kind: 'set', scheduledFor: instant });
  }

  function clear(): void {
    if (mutation.isPending) return;
    setFailure(null);
    mutation.mutate({ kind: 'clear' });
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Scheduled open">
        <DialogBody>
          <DialogTitle>{`Scheduled opening for ${dateLabel}`}</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {`${event.name} · ${times} · ${venue} · ${event.timezone}. A scheduled opening is a future instant only — it is never back-dated.`}
            </Text>
            <div className={styles.dialogPair}>
              <Field
                label="Date"
                required
                validationState={fieldError ? 'error' : 'none'}
                validationMessage={fieldError ?? undefined}
              >
                <Input
                  type="date"
                  aria-label="Date"
                  value={date}
                  onChange={(_, data) => {
                    setDate(data.value);
                    setFieldError(null);
                  }}
                />
              </Field>
              <Field label="Time" required>
                <Input
                  type="time"
                  aria-label="Time"
                  value={time}
                  onChange={(_, data) => {
                    setTime(data.value);
                    setFieldError(null);
                  }}
                />
              </Field>
            </div>
            <Text size={200} className={styles.dialogHint}>
              Nothing is filled in for you: <b>there is no default and no automatic schedule</b>,
              because you are the one in charge of the opening. The notice fires from the
              notification tick at the time you set — within 15 minutes of it, and never before.
            </Text>
            <div className={styles.paneScope}>
              <Text size={200}>
                {currentScheduled
                  ? `Currently set: ${format.formatInstant(currentScheduled)}`
                  : 'Nothing is scheduled for this occurrence.'}
              </Text>
              {currentScheduled ? (
                <Button
                  size="small"
                  appearance="transparent"
                  onClick={clear}
                  disabled={mutation.isPending}
                >
                  Clear schedule
                </Button>
              ) : null}
            </div>
            <Text size={200} className={styles.dialogHint}>
              Setting a new date and time replaces it; clearing leaves the occurrence unopened until
              someone marks it. Every set and clear is recorded with the actor and the instant.
            </Text>
            <TriggerFailureBanner failure={failure} />
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button appearance="primary" onClick={submit} disabled={mutation.isPending}>
              {mutation.isPending ? 'Saving…' : 'Set schedule'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
