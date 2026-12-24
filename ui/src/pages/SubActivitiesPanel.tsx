import {
  Badge,
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Spinner,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Textarea,
} from '@fluentui/react-components';
import { AddRegular } from '@fluentui/react-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { isUnauthorized } from '../api/errors';
import {
  cancelSubActivity,
  createSubActivity,
  updateSubActivity,
  type SubActivity,
} from '../api/occurrence-media';
import type { EventOccurrenceItem } from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { useEventStyles } from './events-styles';

function SubActivityDialog({
  eventId,
  occurrence,
  eventName,
  venue,
  editing,
  onClose,
  onSaved,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly eventName: string;
  readonly venue: string;
  readonly editing: SubActivity | null;
  readonly onClose: () => void;
  readonly onSaved: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [name, setName] = useState(editing?.name ?? '');
  const [start, setStart] = useState(editing?.startTime ?? '');
  const [end, setEnd] = useState(editing?.endTime ?? '');
  const [errors, setErrors] = useState<{ name?: string; start?: string; end?: string }>({});
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const dateLabel = format.formatDate(occurrence.date);

  const mutation = useMutation({
    mutationFn: () => {
      const body = {
        name: name.trim(),
        startTime: start,
        endTime: end.trim() ? end : null,
      };
      return editing
        ? updateSubActivity(baseUrl, token, eventId, occurrence.id, editing.id, body)
        : createSubActivity(baseUrl, token, eventId, occurrence.id, body);
    },
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({ queryKey: ['occurrence-sub-activities', baseUrl] });
      onSaved();
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The sub-activity could not be saved'));
    },
  });

  function submit(): void {
    if (mutation.isPending) return;
    const next: { name?: string; start?: string; end?: string } = {};
    if (!name.trim()) next.name = 'Name is required.';
    if (!start) next.start = 'Starts is required.';
    if (start && end && end <= start) next.end = 'Ends must be after starts.';
    setErrors(next);
    if (Object.keys(next).length > 0) return;
    setFailure(null);
    mutation.mutate();
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label={editing ? 'Edit sub-activity' : 'Add a sub-activity'}>
        <DialogBody>
          <DialogTitle>
            {editing
              ? `Edit the sub-activity on ${dateLabel}`
              : `Add a sub-activity to ${dateLabel}`}
          </DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {`${eventName} · ${times}. A sub-activity belongs to this occurrence alone; it is not copied to another date.`}
            </Text>
            <Field
              label="Name"
              required
              hint="The notice says this name, not the event's."
              validationState={errors.name ? 'error' : 'none'}
              validationMessage={errors.name}
            >
              <Input
                aria-label="Name"
                value={name}
                maxLength={200}
                onChange={(_, data) => {
                  setName(data.value);
                  setErrors((current) => ({ ...current, name: undefined }));
                }}
              />
            </Field>
            <div className={styles.dialogPair}>
              <Field
                label="Starts"
                required
                validationState={errors.start ? 'error' : 'none'}
                validationMessage={errors.start}
              >
                <Input
                  type="time"
                  aria-label="Starts"
                  value={start}
                  onChange={(_, data) => {
                    setStart(data.value);
                    setErrors((current) => ({ ...current, start: undefined }));
                  }}
                />
              </Field>
              <Field
                label="Ends (optional)"
                validationState={errors.end ? 'error' : 'none'}
                validationMessage={errors.end}
              >
                <Input
                  type="time"
                  aria-label="Ends (optional)"
                  value={end}
                  onChange={(_, data) => {
                    setEnd(data.value);
                    setErrors((current) => ({ ...current, end: undefined }));
                  }}
                />
              </Field>
            </div>
            <Field label="Venue">
              <Input
                aria-label="Venue"
                value={`${venue} · inherited from the occurrence`}
                readOnly
              />
            </Field>
            <Text size={200} className={styles.dialogHint}>
              The start time fires <b>activity_start</b> on the tick, within 15 minutes of it.
              Creating or moving one <b>after</b> its start sends nothing; moving or cancelling{' '}
              <b>before</b> it retimes or cancels the pending notice. No automatic notice tells
              members of the change — the per-date change notice does.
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
              {mutation.isPending ? 'Saving…' : editing ? 'Save changes' : 'Add sub-activity'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

function CancelSubActivityDialog({
  eventId,
  occurrence,
  eventName,
  venue,
  subActivity,
  onClose,
  onCancelled,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly eventName: string;
  readonly venue: string;
  readonly subActivity: SubActivity;
  readonly onClose: () => void;
  readonly onCancelled: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const dateLabel = format.formatDate(occurrence.date);
  const endLabel = subActivity.endTime ? `–${format.formatTime(subActivity.endTime)}` : '';

  const mutation = useMutation({
    mutationFn: () =>
      cancelSubActivity(baseUrl, token, eventId, occurrence.id, subActivity.id, {
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      }),
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({ queryKey: ['occurrence-sub-activities', baseUrl] });
      onCancelled();
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The sub-activity was not cancelled'));
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Cancel sub-activity">
        <DialogBody>
          <DialogTitle>{`Cancel ${subActivity.name}?`}</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {`${eventName} · ${dateLabel} · ${format.formatTime(subActivity.startTime)}${endLabel} · ${venue}. The row is kept as Cancelled, never deleted.`}
            </Text>
            <Field
              label="Reason (optional)"
              hint="It stays on the row's history and is not sent to members."
            >
              <Textarea
                aria-label="Reason (optional)"
                value={reason}
                rows={3}
                maxLength={500}
                resize="vertical"
                onChange={(_, data) => setReason(data.value)}
              />
            </Field>
            <Text size={200} className={styles.dialogHint}>
              Its pending <b>activity_start</b> notice stops if it has not fired.{' '}
              <b>No automatic notice</b> tells members it was cancelled.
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
              Keep it
            </Button>
            <Button
              appearance="primary"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Cancelling…' : 'Cancel sub-activity'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

export function SubActivitiesPanel({
  eventId,
  occurrence,
  eventName,
  venue,
  readOnly,
  items,
  loading,
  error,
  onRetry,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem | null;
  readonly eventName: string;
  readonly venue: string;
  readonly readOnly: boolean;
  readonly items: readonly SubActivity[];
  readonly loading: boolean;
  readonly error: unknown;
  readonly onRetry: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const [editing, setEditing] = useState<SubActivity | null | undefined>(undefined);
  const [cancelling, setCancelling] = useState<SubActivity | null>(null);

  if (!occurrence) {
    return (
      <div className={styles.emptyPane}>
        <Text className={styles.emptyTitle}>No occurrence in this window</Text>
        <Text size={200} className={styles.muted}>
          Sub-activities belong to one occurrence. Widen the window to see a date.
        </Text>
      </div>
    );
  }

  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const dateLabel = format.formatDate(occurrence.date);

  return (
    <section aria-label="Sub-activities">
      <div className={styles.paneScope}>
        <Text>
          <b>{dateLabel}</b>
          {` · ${times} · ${venue}`}
        </Text>
        <Text className={styles.paneScopeGrow}>
          {readOnly ? 'this occurrence is read-only' : 'the venue is inherited from the occurrence'}
        </Text>
        {readOnly ? (
          <Badge appearance="outline" size="small">
            Read-only
          </Badge>
        ) : (
          <Button
            size="small"
            icon={<AddRegular />}
            appearance="secondary"
            onClick={() => setEditing(null)}
          >
            Add sub-activity
          </Button>
        )}
      </div>

      {error ? (
        <div className={styles.emptyPane}>
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The sub-activities could not be read</MessageBarTitle>
              {error instanceof Error && error.message.trim()
                ? error.message
                : 'Check the API connection and try again.'}
              <Button size="small" appearance="transparent" onClick={onRetry}>
                Retry
              </Button>
            </MessageBarBody>
          </MessageBar>
        </div>
      ) : loading ? (
        <div className={styles.emptyPane}>
          <Spinner size="tiny" label="Reading sub-activities…" />
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyPane}>
          <Text className={styles.emptyTitle}>
            {readOnly ? 'No sub-activity' : 'No sub-activity yet'}
          </Text>
          <Text size={200} className={styles.muted}>
            {readOnly
              ? "Read-only: an archived event's dates cannot gain a sub-activity."
              : 'Sub-activities belong to one occurrence. Use Add sub-activity to create one for this date.'}
          </Text>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <Table
            className={styles.sessionTable}
            size="small"
            aria-label="Sub-activities of this occurrence"
          >
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Sub-activity</TableHeaderCell>
                <TableHeaderCell>Starts</TableHeaderCell>
                <TableHeaderCell>Ends</TableHeaderCell>
                <TableHeaderCell>Venue</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell aria-label="Action" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <div className={styles.itemStack}>
                      <Text className={styles.itemTitle}>{item.name}</Text>
                      {item.status === 'cancelled' ? (
                        <Text size={200} className={styles.muted}>
                          {item.cancelReason ? `Cancelled: ${item.cancelReason}` : 'Cancelled'}
                        </Text>
                      ) : null}
                    </div>
                  </TableCell>
                  <TableCell>{format.formatTime(item.startTime)}</TableCell>
                  <TableCell>{item.endTime ? format.formatTime(item.endTime) : '—'}</TableCell>
                  <TableCell>
                    <Text size={200} className={styles.muted}>
                      {`${venue} · inherited`}
                    </Text>
                  </TableCell>
                  <TableCell>
                    <Badge
                      appearance="tint"
                      color={item.status === 'cancelled' ? 'danger' : 'informative'}
                      size="small"
                      className={styles.statusPill}
                    >
                      {item.status === 'cancelled' ? 'Cancelled' : 'Scheduled'}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {readOnly || item.status === 'cancelled' ? null : (
                      <div className={styles.rowActions}>
                        <Button
                          size="small"
                          appearance="transparent"
                          aria-label={`Edit ${item.name}`}
                          onClick={() => setEditing(item)}
                        >
                          Edit
                        </Button>
                        <Button
                          size="small"
                          appearance="transparent"
                          aria-label={`Cancel ${item.name}`}
                          onClick={() => setCancelling(item)}
                        >
                          Cancel
                        </Button>
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      <Text as="p" size={200} className={styles.tableNote}>
        {readOnly
          ? 'A cancelled occurrence is read-only: its sub-activities are kept as they were, and no start fires.'
          : 'Each start fires activity_start on the tick, within 15 minutes of it. A cancelled row is kept, never deleted; no automatic notice tells members of a move or a cancellation.'}
      </Text>

      {editing !== undefined ? (
        <SubActivityDialog
          eventId={eventId}
          occurrence={occurrence}
          eventName={eventName}
          venue={venue}
          editing={editing}
          onClose={() => setEditing(undefined)}
          onSaved={() => undefined}
        />
      ) : null}
      {cancelling ? (
        <CancelSubActivityDialog
          eventId={eventId}
          occurrence={occurrence}
          eventName={eventName}
          venue={venue}
          subActivity={cancelling}
          onClose={() => setCancelling(null)}
          onCancelled={() => undefined}
        />
      ) : null}
    </section>
  );
}
