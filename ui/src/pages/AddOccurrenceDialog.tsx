import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Dropdown,
  Field,
  Input,
  MessageBar,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Text,
} from '@fluentui/react-components';
import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { isUnauthorized } from '../api/errors';
import { addEventOccurrence, type CreateEventOccurrenceInput } from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import { useEventStyles } from './events-styles';

type KindChoice = 'auto' | 'birth' | 'death' | 'wedding';

/**
 * 36-event-detail-standing-add-occurrence: one ceremony occurrence added to a
 * standing non-attended event. The occurrence is keyed by (date, venue), so
 * two same-day ceremonies at different venues coexist; zero, one or two linked
 * members map the ceremony into profile history, with the life-event date kept
 * distinct from the ceremony date (birth -> mother, death -> deceased or linked
 * relative, wedding -> both spouses).
 */
export function AddOccurrenceDialog({
  eventId,
  eventName,
  eventTypeLabel,
  sourceLabel,
  onClose,
  onAdded,
}: {
  readonly eventId: string;
  readonly eventName: string;
  readonly eventTypeLabel: string;
  readonly sourceLabel: string;
  readonly onClose: () => void;
  readonly onAdded: () => void;
}) {
  const styles = useEventStyles();
  const { baseUrl, session, signOut } = useSession();
  const { formatDate } = useDateTimeFormat();
  const token = session?.token ?? '';
  const [date, setDate] = useState('');
  const [venue, setVenue] = useState('');
  const [subject, setSubject] = useState('');
  const [member1, setMember1] = useState('');
  const [member2, setMember2] = useState('');
  const [lifeEventDate, setLifeEventDate] = useState('');
  const [kind, setKind] = useState<KindChoice>('auto');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const mutation = useMutation({
    mutationFn: (input: CreateEventOccurrenceInput) =>
      addEventOccurrence(baseUrl, token, eventId, input),
  });

  function submit(): void {
    if (mutation.isPending) return;
    if (!date.trim()) {
      setFieldError('Choose the ceremony date.');
      return;
    }
    if (!venue.trim()) {
      setFieldError('Enter the ceremony venue.');
      return;
    }
    setFieldError(null);
    setFailure(null);
    const links = [member1.trim(), member2.trim()].filter(Boolean);
    if (links.length > 2) {
      setFieldError('Link at most two members (both spouses for a wedding).');
      return;
    }
    mutation.mutate(
      {
        date: date.trim(),
        venue: venue.trim(),
        ...(subject.trim() ? { subject: subject.trim() } : {}),
        ...(links.length > 0 ? { subjectMemberNos: links } : {}),
        ...(lifeEventDate.trim() ? { lifeEventDate: lifeEventDate.trim() } : {}),
        ...(kind === 'auto' ? {} : { lifeEventKind: kind }),
      },
      {
        onSuccess: () => {
          onAdded();
          onClose();
        },
        onError: (error: unknown) => {
          if (isUnauthorized(error)) {
            void signOut();
            return;
          }
          setFailure(writeFailure(error, 'The occurrence was not added'));
        },
      },
    );
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Add occurrence">
        <DialogBody>
          <DialogTitle>Add occurrence</DialogTitle>
          <DialogContent className={styles.dialogContent}>
            <Text size={200} className={styles.muted}>
              {`${eventName} · ${eventTypeLabel.toLowerCase()}, ${sourceLabel.toLowerCase()} · the occurrence is keyed by its date and venue, so two ceremonies on one day at different venues coexist.`}
            </Text>

            <Field label="Ceremony date" required>
              <Input
                type="date"
                aria-label="Ceremony date"
                value={date}
                onChange={(_, data) => {
                  setDate(data.value);
                  setFieldError(null);
                }}
              />
            </Field>

            <Field label="Venue" required>
              <Input
                aria-label="Venue"
                value={venue}
                maxLength={120}
                onChange={(_, data) => {
                  setVenue(data.value);
                  setFieldError(null);
                }}
              />
            </Field>

            <Field
              label="Subject"
              hint="Free text for display. It is never used for targeting or offering the notice."
            >
              <Input
                aria-label="Subject"
                value={subject}
                maxLength={300}
                onChange={(_, data) => setSubject(data.value)}
              />
            </Field>

            <Field
              label="Linked members"
              hint="Zero, one or two: one for a birth (the mother) or a death (the deceased), two for a wedding (both spouses). Used only to map the ceremony into profile history and to erase on purge."
            >
              <Input
                aria-label="Linked member 1"
                placeholder="Member number (e.g. M-1001)"
                value={member1}
                onChange={(_, data) => {
                  setMember1(data.value);
                  setFieldError(null);
                }}
              />
            </Field>
            <Field label="Second linked member (optional)">
              <Input
                aria-label="Linked member 2"
                placeholder="Member number (e.g. M-1002)"
                value={member2}
                onChange={(_, data) => {
                  setMember2(data.value);
                  setFieldError(null);
                }}
              />
            </Field>

            <Field label="Life-event date">
              <Input
                type="date"
                aria-label="Life-event date"
                value={lifeEventDate}
                onChange={(_, data) => setLifeEventDate(data.value)}
              />
            </Field>

            <Field label="Records">
              <Dropdown
                aria-label="Records"
                value={
                  kind === 'auto'
                    ? `Inferred from the ceremony${date ? ` · ceremony ${formatDate(date)}` : ''}`
                    : `${kind.charAt(0).toUpperCase()}${kind.slice(1)}${date ? ` · ceremony ${formatDate(date)}` : ''}`
                }
                selectedOptions={[kind]}
                onOptionSelect={(_, data) =>
                  setKind((data.optionValue as KindChoice | undefined) ?? 'auto')
                }
              >
                <Option value="auto">Inferred from the ceremony</Option>
                <Option value="birth">Birth</Option>
                <Option value="death">Death</Option>
                <Option value="wedding">Wedding</Option>
              </Dropdown>
            </Field>

            <Text size={200} className={styles.muted}>
              The life-event date is when the death occurred and the ceremony date is when the
              church holds it; both are recorded, and the profile entry carries the life-event date.
              No attendance, clock-in or headcount is created for this occurrence.
            </Text>

            {fieldError ? (
              <Text role="alert" size={200} className={styles.muted}>
                {fieldError}
              </Text>
            ) : null}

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
              {mutation.isPending ? 'Adding…' : 'Add occurrence'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
