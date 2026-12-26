import {
  Badge,
  Button,
  Checkbox,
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
  Spinner,
  Tab,
  TabList,
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableHeaderCell,
  TableRow,
  Text,
  Textarea,
} from '@fluentui/react-components';
import { AddRegular, CopyRegular } from '@fluentui/react-icons';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { isUnauthorized } from '../api/errors';
import {
  createOccurrenceMediaLink,
  createOccurrenceMediaPdf,
  issueOccurrenceAccessCode,
  listOccurrenceAccessCodes,
  patchOccurrenceMedia,
  postOccurrenceMedia,
  replaceOccurrenceMediaLink,
  replaceOccurrenceMediaPdf,
  voidOccurrenceAccessCode,
  withdrawOccurrenceMedia,
  type AccessCode,
  type AccessCodeIssueResult,
  type OccurrenceMediaItem,
  type SubActivity,
} from '../api/occurrence-media';
import type { EventOccurrenceItem } from '../api/events';
import { useSession } from '../auth/SessionProvider';
import { RowActionsMenu, type RowAction } from '../components/RowActionsMenu';
import { writeFailure, type WriteFailure } from '../format/write-errors';
import { useDateTimeFormat } from '../shell/DateTimeProvider';
import {
  TriggerAcknowledgementField,
  TriggerFailureBanner,
  TriggerPreviewState,
  TriggerReachSummary,
  useOccurrenceTriggerPreview,
} from './OccurrenceTriggerParts';
import { zonedWallClockInstant } from './ScheduledOpenDialog';
import { useEventStyles } from './events-styles';

const MAX_PDF_BYTES = 10 * 1024 * 1024;
const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

/**
 * The occurrence's default access-code expiry: the occurrence end in the
 * event's timezone (occurrence end time, else event end time, else the end of
 * the occurrence date). Built through the same wall-clock helper the
 * scheduled-open dialog uses so the zone offset is exact.
 */
export function occurrenceEndInstant(
  occurrence: EventOccurrenceItem,
  eventEndTime: string | null,
  timezone: string,
): string | null {
  const explicit = occurrence.endTime ?? eventEndTime;
  if (explicit) return zonedWallClockInstant(occurrence.date, explicit.slice(0, 5), timezone);
  const endMinute = zonedWallClockInstant(occurrence.date, '23:59', timezone);
  if (!endMinute) return null;
  return new Date(Date.parse(endMinute) + 59_999).toISOString();
}

function accessCodeHint(code: AccessCode): string {
  return code.codeHint ?? '******';
}

function accessStatusWords(status: AccessCode['status']): 'Active' | 'Expired' | 'Voided' {
  if (status === 'active') return 'Active';
  if (status === 'expired') return 'Expired';
  return 'Voided';
}

function verifiedAccessBadge(
  item: OccurrenceMediaItem,
  readOnly: boolean,
): 'Allowed' | 'Off' | 'read-only' {
  if (readOnly || mediaStatusWords(item) === 'Ended') return 'read-only';
  if (mediaStatusWords(item) === 'Live' && item.allowVerifiedAnonymous) return 'Allowed';
  return 'Off';
}

/** Display words for an item's state: Draft / Live / Ended (mock 47). */
export function mediaStatusWords(item: OccurrenceMediaItem): 'Draft' | 'Live' | 'Ended' {
  if (item.status === 'draft') return 'Draft';
  if (item.status === 'withdrawn') return 'Ended';
  if (item.visibleUntil && Date.parse(item.visibleUntil) <= Date.now()) return 'Ended';
  return 'Live';
}

function kindWords(kind: OccurrenceMediaItem['kind']): string {
  return kind === 'pdf' ? 'PDF' : 'Link';
}

function sizeLabel(item: OccurrenceMediaItem): string | null {
  if (item.kind !== 'pdf' || item.content.byteSize === null) return null;
  const kb = Math.round(item.content.byteSize / 1024);
  return `${kb} KB`;
}

function visibleUntilInstant(date: string): string | null {
  return date ? `${date}T23:59:59.000Z` : null;
}

function PdfDropzone({
  file,
  error,
  onFile,
}: {
  readonly file: File | null;
  readonly error: string | null;
  readonly onFile: (file: File | null) => void;
}) {
  const styles = useEventStyles();
  const inputRef = useRef<HTMLInputElement | null>(null);

  function choose(candidate: File | null): void {
    if (!candidate) {
      onFile(null);
      return;
    }
    if (candidate.size > MAX_PDF_BYTES) {
      onFile(candidate);
      return;
    }
    onFile(candidate);
  }

  return (
    <div className={styles.triggerBlock}>
      <div
        className={styles.dropzone}
        role="group"
        aria-label="PDF upload"
        onDragOver={(event) => event.preventDefault()}
        onDrop={(event) => {
          event.preventDefault();
          const dropped = event.dataTransfer.files[0] ?? null;
          choose(dropped);
        }}
      >
        <Text>
          <b>Drop a PDF here, or </b>
          <Button size="small" appearance="transparent" onClick={() => inputRef.current?.click()}>
            browse
          </Button>
        </Text>
        <Text size={200} className={styles.dialogHint}>
          One file, up to 10 MiB, checked as a real PDF. No image, office file, video or audio.
        </Text>
        <input
          ref={inputRef}
          className={styles.dropzoneInput}
          type="file"
          accept="application/pdf,.pdf"
          aria-label="Choose a PDF file"
          onChange={(event) => choose(event.target.files?.[0] ?? null)}
        />
      </div>
      {file ? (
        <Text
          size={200}
        >{`Selected: ${file.name} · ${Math.max(1, Math.round(file.size / 1024))} KB`}</Text>
      ) : null}
      {error ? (
        <Text size={200} role="alert" className={styles.muted}>
          {error}
        </Text>
      ) : null}
    </div>
  );
}

function MediaItemDialog({
  mode,
  eventId,
  occurrence,
  item,
  subActivities,
  onClose,
}: {
  readonly mode: 'create' | 'edit' | 'replace';
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly item: OccurrenceMediaItem | null;
  readonly subActivities: readonly SubActivity[];
  readonly onClose: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();

  const [attachment, setAttachment] = useState<'link' | 'pdf'>(
    mode === 'create' ? 'link' : (item?.kind ?? 'link'),
  );
  const [linkUrl, setLinkUrl] = useState(
    mode === 'replace' && item?.kind === 'link' ? (item.content.linkUrl ?? '') : '',
  );
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfError, setPdfError] = useState<string | null>(null);
  const [title, setTitle] = useState(item?.title ?? '');
  const [description, setDescription] = useState(item?.description ?? '');
  const [subActivityId, setSubActivityId] = useState(item?.subActivityId ?? '');
  const [visibleUntil, setVisibleUntil] = useState(item?.visibleUntil?.slice(0, 10) ?? '');
  const [copyToFuture, setCopyToFuture] = useState(false);
  const [allowVerified, setAllowVerified] = useState(
    mode === 'edit' ? Boolean(item?.allowVerifiedAnonymous) : false,
  );
  const [errors, setErrors] = useState<{
    link?: string;
    pdf?: string;
    title?: string;
  }>({});
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const dateLabel = format.formatDate(occurrence.date);

  const titleText =
    mode === 'create'
      ? `Add media to ${dateLabel}`
      : mode === 'edit'
        ? `Edit media '${item?.title ?? ''}'`
        : `Replace media '${item?.title ?? ''}'`;

  const mutation = useMutation({
    mutationFn: async () => {
      const trimmedTitle = title.trim();
      const trimmedDescription = description.trim();
      if (mode === 'create') {
        // The create/replace schemas do not accept the verified-access flag;
        // an allowed item is created first and the flag PATCHed on its id.
        const created =
          attachment === 'link'
            ? await createOccurrenceMediaLink(baseUrl, token, eventId, occurrence.id, {
                kind: 'link',
                title: trimmedTitle,
                ...(trimmedDescription ? { description: trimmedDescription } : {}),
                subActivityId: subActivityId || null,
                visibleUntil: visibleUntilInstant(visibleUntil),
                linkUrl: linkUrl.trim(),
                ...(copyToFuture ? { copyToFutureOccurrences: true } : {}),
              })
            : await (() => {
                if (!pdfFile) throw new Error('Choose a PDF file to upload.');
                return createOccurrenceMediaPdf(baseUrl, token, eventId, occurrence.id, pdfFile, {
                  title: trimmedTitle,
                  ...(trimmedDescription ? { description: trimmedDescription } : {}),
                  subActivityId: subActivityId || null,
                  visibleUntil: visibleUntilInstant(visibleUntil),
                  ...(copyToFuture ? { copyToFutureOccurrences: true } : {}),
                });
              })();
        if (!allowVerified) return created;
        return patchOccurrenceMedia(baseUrl, token, eventId, occurrence.id, created.item.id, {
          allowVerifiedAnonymous: true,
        });
      }
      if (!item) throw new Error('The media item has not loaded.');
      if (mode === 'edit') {
        return patchOccurrenceMedia(baseUrl, token, eventId, occurrence.id, item.id, {
          title: trimmedTitle,
          description: trimmedDescription ? trimmedDescription : null,
          subActivityId: subActivityId || null,
          visibleUntil: visibleUntilInstant(visibleUntil),
          ...(copyToFuture ? { copyToFutureOccurrences: true } : {}),
          allowVerifiedAnonymous: allowVerified,
        });
      }
      // replace: a new immutable revision under the same token
      if (item.kind === 'link') {
        return replaceOccurrenceMediaLink(baseUrl, token, eventId, occurrence.id, item.id, {
          linkUrl: linkUrl.trim(),
          ...(trimmedTitle ? { title: trimmedTitle } : {}),
          description: trimmedDescription ? trimmedDescription : null,
        });
      }
      if (!pdfFile) throw new Error('Choose a PDF file to upload.');
      return replaceOccurrenceMediaPdf(baseUrl, token, eventId, occurrence.id, item.id, pdfFile, {
        ...(trimmedTitle ? { title: trimmedTitle } : {}),
        ...(trimmedDescription ? { description: trimmedDescription } : {}),
      });
    },
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({ queryKey: ['occurrence-media', baseUrl] });
      void queryClient.invalidateQueries({ queryKey: ['occurrence-trigger-preview', baseUrl] });
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The media item was not saved'));
    },
  });

  function submit(): void {
    if (mutation.isPending) return;
    const next: { link?: string; pdf?: string; title?: string } = {};
    if (!title.trim()) next.title = 'Title is required.';
    if (mode === 'create' || (mode === 'replace' && item?.kind === 'link')) {
      if (attachment === 'link' && !linkUrl.trim()) next.link = 'A link is required.';
    }
    if (mode === 'create' || (mode === 'replace' && item?.kind === 'pdf')) {
      if (attachment === 'pdf') {
        if (!pdfFile) next.pdf = 'Choose a PDF file.';
        else if (pdfFile.size > MAX_PDF_BYTES) next.pdf = 'The PDF must be 10 MiB or smaller.';
        else if (
          pdfFile.type !== '' &&
          pdfFile.type !== 'application/pdf' &&
          !pdfFile.name.toLowerCase().endsWith('.pdf')
        ) {
          next.pdf = 'Only a PDF file is accepted.';
        }
      }
    }
    setErrors(next);
    setPdfError(next.pdf ?? null);
    if (Object.keys(next).length > 0) return;
    setFailure(null);
    mutation.mutate();
  }

  const showAttachmentChoice = mode === 'create' || mode === 'replace';
  const effectiveAttachment = mode === 'edit' ? (item?.kind ?? 'link') : attachment;

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label={titleText}>
        <DialogBody>
          <DialogTitle>{titleText}</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            {mode === 'create' ? (
              <Text size={200} className={styles.dialogHint}>
                Either an HTTPS link or one PDF, belonging to this occurrence or to one of its
                sub-activities.
              </Text>
            ) : null}
            {showAttachmentChoice ? (
              <TabList
                selectedValue={effectiveAttachment}
                onTabSelect={(_, data) => {
                  if (mode === 'create') setAttachment(data.value as 'link' | 'pdf');
                }}
                aria-label="What you are attaching"
              >
                <Tab value="link">HTTPS link</Tab>
                {mode === 'create' || item?.kind === 'pdf' ? (
                  <Tab value="pdf">PDF upload</Tab>
                ) : null}
              </TabList>
            ) : null}

            {effectiveAttachment === 'link' ? (
              <Field
                label="Link"
                required
                validationState={errors.link ? 'error' : 'none'}
                validationMessage={errors.link}
              >
                <Input
                  aria-label="Link"
                  value={linkUrl}
                  placeholder="https://"
                  onChange={(_, data) => {
                    setLinkUrl(data.value);
                    setErrors((current) => ({ ...current, link: undefined }));
                  }}
                />
              </Field>
            ) : (
              <PdfDropzone
                file={pdfFile}
                error={pdfError}
                onFile={(file) => {
                  setPdfFile(file);
                  setPdfError(null);
                  setErrors((current) => ({ ...current, pdf: undefined }));
                }}
              />
            )}

            <div className={styles.dialogPair}>
              <Field
                label="Title"
                required
                validationState={errors.title ? 'error' : 'none'}
                validationMessage={errors.title}
              >
                <Input
                  aria-label="Title"
                  value={title}
                  maxLength={200}
                  onChange={(_, data) => {
                    setTitle(data.value);
                    setErrors((current) => ({ ...current, title: undefined }));
                  }}
                />
              </Field>
              {mode !== 'replace' ? (
                <Field label="Belongs to">
                  <Dropdown
                    aria-label="Belongs to"
                    value={
                      subActivities.find((candidate) => candidate.id === subActivityId)?.name ??
                      'Occurrence-wide'
                    }
                    selectedOptions={[subActivityId]}
                    onOptionSelect={(_, data) =>
                      setSubActivityId(data.optionValue === '' ? '' : (data.optionValue ?? ''))
                    }
                  >
                    <Option value="" text="Occurrence-wide">
                      Occurrence-wide
                    </Option>
                    {subActivities.map((candidate) => (
                      <Option key={candidate.id} value={candidate.id} text={candidate.name}>
                        {candidate.name}
                      </Option>
                    ))}
                  </Dropdown>
                </Field>
              ) : null}
            </div>

            <Field label="Description (optional)">
              <Textarea
                aria-label="Description (optional)"
                value={description}
                maxLength={280}
                rows={3}
                resize="vertical"
                onChange={(_, data) => setDescription(data.value)}
              />
            </Field>
            <div className={styles.dialogCount}>
              <span>{`${description.length} of 280 characters`}</span>
              {mode !== 'replace' ? (
                <span>
                  <Text size={200} className={styles.dialogHint}>
                    Visible until
                  </Text>{' '}
                  <Input
                    type="date"
                    aria-label="Visible until"
                    value={visibleUntil}
                    onChange={(_, data) => setVisibleUntil(data.value)}
                  />
                </span>
              ) : null}
            </div>

            {mode !== 'replace' ? (
              <Checkbox
                label="Copy to future occurrences"
                checked={copyToFuture}
                onChange={(_, data) => setCopyToFuture(Boolean(data.checked))}
              />
            ) : null}
            {mode !== 'replace' ? (
              <Text size={200} className={styles.dialogHint}>
                One separate item per future scheduled occurrence; occurrences generated later start
                empty, each copy with its own link. Copies start with verified anonymous access off.
              </Text>
            ) : null}

            {mode !== 'replace' ? (
              <div className={styles.triggerBlock}>
                <Checkbox
                  label="Allow verified anonymous access"
                  checked={allowVerified}
                  onChange={(_, data) => setAllowVerified(Boolean(data.checked))}
                />
                <Text size={200} className={styles.dialogHint}>
                  {allowVerified
                    ? 'On. This item is listed in the event access code, so an anonymous caller who enters the code reaches it on a basic phone. It stays shareable by anyone who holds its link, whether or not the caller has the code - so it must not contain member personal data: no names, phone numbers or member numbers.'
                    : mode === 'edit'
                      ? 'Off. This item is not listed in the event access code. It stays shareable by anyone who holds its link, so it must not contain member personal data.'
                      : "Off. Allowed items are reachable from this occurrence's event access code. A draft takes effect only when it is posted; a withdrawn item is read-only."}
                </Text>
              </div>
            ) : null}

            <MessageBar intent="warning">
              <MessageBarBody>
                <b>Allowed links and PDFs stay shareable by anyone holding the link.</b> Anyone
                holding an item&apos;s link can open it, so keep member personal data — names, phone
                numbers, member numbers — out of a PDF and out of a link.
              </MessageBarBody>
            </MessageBar>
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
              {mutation.isPending
                ? 'Saving…'
                : mode === 'create'
                  ? 'Save draft'
                  : mode === 'edit'
                    ? 'Save changes'
                    : 'Replace'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

function PostMediaDialog({
  eventId,
  occurrence,
  eventName,
  venue,
  item,
  frozenTemplateLabel,
  onClose,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly eventName: string;
  readonly venue: string;
  readonly item: OccurrenceMediaItem;
  readonly frozenTemplateLabel: string | null;
  readonly onClose: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [ack, setAck] = useState('');
  const [ackInvalid, setAckInvalid] = useState(false);
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const previewQuery = useOccurrenceTriggerPreview(eventId, occurrence.id, 'media_posted');
  const preview = previewQuery.data;
  const dateLabel = format.formatDate(occurrence.date);
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const size = sizeLabel(item);
  const scope = `${item.subActivityName ?? 'occurrence-wide'}`;
  const context = `${eventName} · ${dateLabel} · ${times} · ${venue} · ${kindWords(item.kind)}${size ? ` · ${size}` : ''} · ${scope}.`;

  const mutation = useMutation({
    mutationFn: (note: string | null) =>
      postOccurrenceMedia(baseUrl, token, eventId, occurrence.id, item.id, {
        ...(note ? { acknowledgement: { note } } : {}),
      }),
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({ queryKey: ['occurrence-media', baseUrl] });
      void queryClient.invalidateQueries({ queryKey: ['occurrence-trigger-preview', baseUrl] });
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The media item was not posted'));
    },
  });

  const ready = previewQuery.isSuccess && preview !== undefined && !mutation.isPending;
  const confirmDisabled = !ready || (preview?.acknowledgementRequired === true && !ack.trim());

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

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Post live">
        <DialogBody>
          <DialogTitle>{`Post live '${item.title}'?`}</DialogTitle>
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
                    preview.reason === 'no_content' && frozenTemplateLabel
                      ? `${frozenTemplateLabel} carries no media_posted content, so posting publishes the item and queues nothing.`
                      : preview.reason === 'no_plan'
                        ? 'No notification plan is in force for this event, so no trigger notice will send.'
                        : preview.message
                  }
                  zeroNotice="Email 0 · WhatsApp 0 · SMS 0 · Inbox 0 — the item is still visible to members at its link."
                />
                <Text size={200} className={styles.dialogHint}>
                  The notice carries the title and the shortened link{' '}
                  <span className={styles.mono}>{item.shortUrl.replace(/^https?:\/\//, '')}</span>{' '}
                  in email, SMS, inbox and the USSD body (
                  <span className={styles.mono}>https://</span> in email and SMS);{' '}
                  <b>WhatsApp carries the title alone</b>. <b>No file is attached on any channel</b>
                  , in this round or in v1.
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
                <Text size={200} className={styles.dialogHint}>
                  Posting live sets the item visible and fires <b>media_posted</b> once. Editing its
                  words later, or replacing the file, does not send again.
                </Text>
                <Text size={200} className={styles.dialogHint}>
                  Verified anonymous access is <b>{item.allowVerifiedAnonymous ? 'on' : 'off'}</b>{' '}
                  for this item, so the event access code{' '}
                  {item.allowVerifiedAnonymous
                    ? 'will list it while it is live.'
                    : 'will not list it.'}{' '}
                  Its link is unchanged: anyone holding it can open it, code or no code.
                </Text>
              </>
            ) : null}
            <TriggerFailureBanner failure={failure} />
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose} disabled={mutation.isPending}>
              Cancel
            </Button>
            <Button appearance="primary" onClick={submit} disabled={confirmDisabled}>
              {mutation.isPending ? 'Posting…' : 'Post live'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

function WithdrawMediaDialog({
  eventId,
  occurrence,
  eventName,
  venue,
  item,
  onClose,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly eventName: string;
  readonly venue: string;
  readonly item: OccurrenceMediaItem;
  readonly onClose: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [failure, setFailure] = useState<WriteFailure | null>(null);

  const dateLabel = format.formatDate(occurrence.date);
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const context = [
    item.postedAt ? `Live since ${format.formatInstant(item.postedAt)}` : 'Posted',
    kindWords(item.kind),
    item.subActivityName ?? 'occurrence-wide',
    `revision r${item.revision}`,
    `${eventName} · ${dateLabel} · ${times} · ${venue}`,
  ].join(' · ');

  const mutation = useMutation({
    mutationFn: () =>
      withdrawOccurrenceMedia(baseUrl, token, eventId, occurrence.id, item.id, {
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      }),
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({ queryKey: ['occurrence-media', baseUrl] });
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The media item was not stopped'));
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Stop sharing">
        <DialogBody>
          <DialogTitle>{`Stop sharing '${item.title}'?`}</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {`${context}.`}
            </Text>
            <MessageBar intent="warning">
              <MessageBarBody>
                <b>Stopping sharing removes this item from member views immediately.</b> Its link
                stops working (<b>404</b>), and the item leaves USSD and the member&apos;s list. The
                item and its history stay in the record — no bytes are deleted.
              </MessageBarBody>
            </MessageBar>
            <Text size={200} className={styles.dialogHint}>
              Verified anonymous access is <b>{item.allowVerifiedAnonymous ? 'on' : 'off'}</b> for
              this item, so the event access code{' '}
              {item.allowVerifiedAnonymous
                ? 'will stop listing it once it is withdrawn.'
                : 'does not list it.'}{' '}
              Its link is unchanged: anyone holding it can open it, code or no code.
            </Text>
            <Field label="Reason (optional)">
              <Textarea
                aria-label="Reason (optional)"
                value={reason}
                rows={3}
                maxLength={500}
                resize="vertical"
                onChange={(_, data) => setReason(data.value)}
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
              Keep it live
            </Button>
            <Button
              appearance="primary"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Stopping…' : 'Stop sharing'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

export function OccurrenceMediaPanel({
  eventId,
  occurrence,
  eventName,
  venue,
  timezone,
  eventEndTime,
  readOnly,
  items,
  loading,
  error,
  onRetry,
  subActivities,
  frozenTemplateLabel,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem | null;
  readonly eventName: string;
  readonly venue: string;
  readonly timezone: string;
  readonly eventEndTime: string | null;
  readonly readOnly: boolean;
  readonly items: readonly OccurrenceMediaItem[];
  readonly loading: boolean;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly subActivities: readonly SubActivity[];
  readonly frozenTemplateLabel: string | null;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const [itemDialog, setItemDialog] = useState<{
    readonly mode: 'create' | 'edit' | 'replace';
    readonly item: OccurrenceMediaItem | null;
  } | null>(null);
  const [posting, setPosting] = useState<OccurrenceMediaItem | null>(null);
  const [withdrawing, setWithdrawing] = useState<OccurrenceMediaItem | null>(null);

  if (!occurrence) {
    return (
      <div className={styles.emptyPane}>
        <Text className={styles.emptyTitle}>No occurrence in this window</Text>
        <Text size={200} className={styles.muted}>
          Media belongs to one occurrence. Widen the window to see a date.
        </Text>
      </div>
    );
  }

  const dateLabel = format.formatDate(occurrence.date);
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);

  return (
    <section aria-label="Occurrence media">
      <div className={styles.paneScope}>
        <Text>
          <b>{dateLabel}</b>
          {` · ${times} · ${venue}`}
        </Text>
        <Text className={styles.paneScopeGrow}>
          {readOnly ? 'this occurrence is read-only' : 'served at one capability URL each'}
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
            onClick={() => setItemDialog({ mode: 'create', item: null })}
          >
            Add media
          </Button>
        )}
      </div>
      {!readOnly ? (
        <Text as="p" size={200} className={styles.dialogHint}>
          <b>Allow verified anonymous access</b> — off by default. An allowed item is reachable from
          this occurrence&apos;s event access code and{' '}
          <b>stays shareable by anyone who holds its link</b>, so it must not contain member
          personal data.
        </Text>
      ) : null}

      {error ? (
        <div className={styles.emptyPane}>
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The occurrence media could not be read</MessageBarTitle>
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
          <Spinner size="tiny" label="Reading occurrence media…" />
        </div>
      ) : items.length === 0 ? (
        <div className={styles.emptyPane}>
          <Text className={styles.emptyTitle}>
            {readOnly ? 'No occurrence media' : 'No occurrence media yet'}
          </Text>
          <Text size={200} className={styles.muted}>
            {readOnly
              ? "Read-only: an archived event's dates cannot gain media."
              : 'Media belongs to one occurrence. Use Add media to attach a link or a PDF to this date.'}
          </Text>
        </div>
      ) : (
        <div className={styles.tableWrap}>
          <Table className={styles.mediaTable} size="small" aria-label="Occurrence media">
            <colgroup>
              <col style={{ width: '22%' }} />
              <col style={{ width: '9%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '11%' }} />
              <col style={{ width: '5%' }} />
              <col style={{ width: '14%' }} />
              <col style={{ width: '11%' }} />
            </colgroup>
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Item</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Posted</TableHeaderCell>
                <TableHeaderCell>Visible until</TableHeaderCell>
                <TableHeaderCell>Rev</TableHeaderCell>
                <TableHeaderCell>Verified access</TableHeaderCell>
                <TableHeaderCell aria-label="Action" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const statusWords = mediaStatusWords(item);
                const size = sizeLabel(item);
                const verified = verifiedAccessBadge(item, readOnly);
                const actions: RowAction[] = [];
                if (!readOnly && item.status !== 'withdrawn') {
                  if (statusWords === 'Draft') {
                    actions.push({
                      id: 'post',
                      label: 'Post live…',
                      onSelect: () => setPosting(item),
                    });
                  }
                  actions.push({
                    id: 'edit',
                    label: 'Edit media…',
                    onSelect: () => setItemDialog({ mode: 'edit', item }),
                  });
                  actions.push({
                    id: 'replace',
                    label: 'Replace…',
                    onSelect: () => setItemDialog({ mode: 'replace', item }),
                  });
                  if (statusWords === 'Live') {
                    actions.push({
                      id: 'withdraw',
                      label: 'Stop sharing',
                      destructive: true,
                      onSelect: () => setWithdrawing(item),
                    });
                  }
                }
                const ended =
                  statusWords === 'Ended' && item.status === 'withdrawn'
                    ? `ended ${item.withdrawnAt ? format.formatInstantDate(item.withdrawnAt) : ''}`.trim()
                    : statusWords === 'Ended'
                      ? `ended ${item.visibleUntil ? format.formatInstantDate(item.visibleUntil) : ''}`.trim()
                      : item.postedAt
                        ? format.formatInstant(item.postedAt)
                        : 'never posted';
                return (
                  <TableRow key={item.id}>
                    <TableCell>
                      <div className={styles.itemStack}>
                        <Text className={styles.itemTitle}>{item.title}</Text>
                        <Text size={200} className={styles.itemMeta}>
                          {`${item.subActivityName ?? 'Occurrence'} · ${item.kind}`}
                        </Text>
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={styles.itemStack}>
                        <Badge appearance="outline" size="small">
                          {kindWords(item.kind)}
                        </Badge>
                        {size ? (
                          <Text size={200} className={styles.itemMeta}>
                            {size}
                          </Text>
                        ) : null}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={styles.statusStack}>
                        <Badge
                          appearance="tint"
                          color={
                            statusWords === 'Draft'
                              ? 'informative'
                              : statusWords === 'Ended'
                                ? 'danger'
                                : 'success'
                          }
                          size="small"
                        >
                          {statusWords}
                        </Badge>
                        <Text size={200} className={styles.itemMeta}>
                          {ended}
                        </Text>
                      </div>
                    </TableCell>
                    <TableCell>
                      {item.postedAt ? format.formatInstant(item.postedAt) : '—'}
                    </TableCell>
                    <TableCell>
                      {item.visibleUntil ? format.formatInstantDate(item.visibleUntil) : '—'}
                    </TableCell>
                    <TableCell>
                      <span className={styles.mono}>{`r${item.revision}`}</span>
                    </TableCell>
                    <TableCell>
                      {verified === 'Allowed' ? (
                        <Badge appearance="tint" color="brand" size="small">
                          Allowed
                        </Badge>
                      ) : verified === 'Off' ? (
                        <Badge appearance="outline" size="small">
                          Off
                        </Badge>
                      ) : (
                        <Text size={200} className={styles.muted}>
                          read-only
                        </Text>
                      )}
                    </TableCell>
                    <TableCell>
                      {readOnly ? (
                        <Text size={200} className={styles.muted}>
                          read-only
                        </Text>
                      ) : item.status === 'withdrawn' ? (
                        <Text size={200} className={styles.muted}>
                          {item.withdrawReason ? `Reason: ${item.withdrawReason}` : 'Ended'}
                        </Text>
                      ) : (
                        <RowActionsMenu label={`More actions for ${item.title}`} items={actions} />
                      )}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}

      <Text as="p" size={200} className={styles.tableNote}>
        {readOnly
          ? 'Occurrence cancelled: nothing here is surfaced or fired, and the rows stay exactly as they were — history is never rewritten and no bytes are deleted.'
          : 'A posted item fires media_posted once; editing or replacing it does not send again. Stop sharing removes it from member views at once — its link answers 404 — and the item and its history stay in the record.'}
      </Text>

      {!readOnly ? (
        <OccurrenceAccessCodePanel
          eventId={eventId}
          occurrence={occurrence}
          eventName={eventName}
          venue={venue}
          timezone={timezone}
          eventEndTime={eventEndTime}
        />
      ) : null}

      {itemDialog ? (
        <MediaItemDialog
          key={`${itemDialog.mode}:${itemDialog.item?.id ?? 'new'}`}
          mode={itemDialog.mode}
          eventId={eventId}
          occurrence={occurrence}
          item={itemDialog.item}
          subActivities={subActivities}
          onClose={() => setItemDialog(null)}
        />
      ) : null}
      {posting ? (
        <PostMediaDialog
          eventId={eventId}
          occurrence={occurrence}
          eventName={eventName}
          venue={venue}
          item={posting}
          frozenTemplateLabel={frozenTemplateLabel}
          onClose={() => setPosting(null)}
        />
      ) : null}
      {withdrawing ? (
        <WithdrawMediaDialog
          eventId={eventId}
          occurrence={occurrence}
          eventName={eventName}
          venue={venue}
          item={withdrawing}
          onClose={() => setWithdrawing(null)}
        />
      ) : null}
    </section>
  );
}

// -- occurrence event access code --------------------------------------------------

function OccurrenceAccessCodePanel({
  eventId,
  occurrence,
  eventName,
  venue,
  timezone,
  eventEndTime,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly eventName: string;
  readonly venue: string;
  readonly timezone: string;
  readonly eventEndTime: string | null;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  const [issuingOpen, setIssuingOpen] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [voidingCode, setVoidingCode] = useState<AccessCode | null>(null);
  const [issued, setIssued] = useState<{
    readonly result: AccessCodeIssueResult;
    readonly superseded: AccessCode | null;
  } | null>(null);

  const codesQuery = useQuery({
    queryKey: ['occurrence-access-codes', baseUrl, eventId, occurrence.id],
    queryFn: ({ signal }) =>
      listOccurrenceAccessCodes(baseUrl, token, eventId, occurrence.id, signal),
    enabled: Boolean(token),
    retry: false,
  });

  const codes = codesQuery.data?.items ?? [];
  const activeCode = codes.find((code) => code.status === 'active') ?? null;

  return (
    <section aria-label="Event access code" className={styles.panel}>
      <div className={styles.sectionHeader}>
        <h2 className={styles.panelTitle}>Event access code</h2>
        {activeCode ? (
          <>
            <Badge appearance="tint" color="success" size="small">
              Active
            </Badge>
            <Text size={200} className={styles.muted}>
              {`expires ${format.formatInstant(activeCode.expiresAt)}`}
            </Text>
          </>
        ) : (
          <Badge appearance="outline" size="small">
            Not issued
          </Badge>
        )}
        <div className={styles.panelVerbs}>
          <Button size="small" appearance="secondary" onClick={() => setIssuingOpen(true)}>
            Issue code
          </Button>
        </div>
      </div>
      <div className={styles.accessPanelBody}>
        {codesQuery.isError ? (
          <MessageBar intent="error">
            <MessageBarBody>
              <MessageBarTitle>The event access codes could not be read</MessageBarTitle>
              {codesQuery.error instanceof Error && codesQuery.error.message.trim()
                ? codesQuery.error.message
                : 'Check the API connection and try again.'}
              <Button
                size="small"
                appearance="transparent"
                onClick={() => void codesQuery.refetch()}
              >
                Retry
              </Button>
            </MessageBarBody>
          </MessageBar>
        ) : activeCode ? (
          <>
            <Text size={200} className={styles.dialogHint}>
              One shared six-digit code for this occurrence, <b>shown once</b> at issue and never
              listed again — the record keeps a hint (two digits, a mask, the last digit) and a
              hash, never the code itself. An anonymous caller enters it from <b>5 Event access</b>{' '}
              and sees only this occurrence&apos;s scheduled sub-activities and the media allowed
              above; announce it at the venue.
            </Text>
            <div className={styles.accessCodeLine}>
              <Text>
                Code <b className={styles.mono}>{accessCodeHint(activeCode)}</b>
              </Text>
              <Text>·</Text>
              <Text>
                <b>{activeCode.redemptionCount}</b> redemptions
              </Text>
              {activeCode.lastRedeemedAt ? (
                <>
                  <Text>·</Text>
                  <Text>{`last ${format.formatInstant(activeCode.lastRedeemedAt)}`}</Text>
                </>
              ) : null}
              <Text>·</Text>
              <Text>
                {`issued ${format.formatInstant(activeCode.issuedAt)} by ${activeCode.issuedBy}`}
              </Text>
            </div>
            <div className={styles.accessCodeLine}>
              <Button size="small" appearance="secondary" onClick={() => setHistoryOpen(true)}>
                View all codes
              </Button>
              <Button
                size="small"
                appearance="secondary"
                onClick={() => setVoidingCode(activeCode)}
              >
                Void
              </Button>
            </div>
            <Text size={200} className={styles.dialogHint}>
              {activeCode.redemptionCount > 0
                ? `Redemptions count successful code entries: the same person entering the code again in a new session counts again, so ${activeCode.redemptionCount} is not ${activeCode.redemptionCount} people.`
                : 'Redemptions count successful code entries: the same person entering the code again in a new session counts again, so the number is not a count of unique people.'}
            </Text>
          </>
        ) : (
          <Text size={200} className={styles.dialogHint}>
            One shared six-digit code for this occurrence, <b>shown once</b> at issue and never
            listed again — the record keeps only a hash, so no screen can recover it. An anonymous
            caller enters it from <b>5 Event access</b> and sees only this occurrence&apos;s
            scheduled sub-activities and the media allowed above; announce it at the venue.
          </Text>
        )}
      </div>

      {issuingOpen ? (
        <IssueAccessCodeDialog
          eventId={eventId}
          occurrence={occurrence}
          eventName={eventName}
          venue={venue}
          timezone={timezone}
          eventEndTime={eventEndTime}
          activeCode={activeCode}
          onIssued={(result, superseded) => {
            setIssuingOpen(false);
            setHistoryOpen(false);
            setIssued({ result, superseded });
          }}
          onClose={() => setIssuingOpen(false)}
        />
      ) : null}
      {issued ? (
        <ShowOnceAccessCodeDialog
          eventName={eventName}
          occurrence={occurrence}
          venue={venue}
          result={issued.result}
          superseded={issued.superseded}
          onClose={() => setIssued(null)}
        />
      ) : null}
      {historyOpen ? (
        <AccessCodeHistoryDialog
          eventName={eventName}
          occurrence={occurrence}
          venue={venue}
          codes={codes}
          loading={codesQuery.isPending}
          error={codesQuery.error}
          onRetry={() => void codesQuery.refetch()}
          onVoid={(code) => {
            setHistoryOpen(false);
            setVoidingCode(code);
          }}
          onIssue={() => {
            setHistoryOpen(false);
            setIssuingOpen(true);
          }}
          onClose={() => setHistoryOpen(false)}
        />
      ) : null}
      {voidingCode ? (
        <VoidAccessCodeDialog
          eventId={eventId}
          occurrence={occurrence}
          code={voidingCode}
          onVoided={() => setVoidingCode(null)}
          onClose={() => setVoidingCode(null)}
        />
      ) : null}
    </section>
  );
}

function IssueAccessCodeDialog({
  eventId,
  occurrence,
  eventName,
  venue,
  timezone,
  eventEndTime,
  activeCode,
  onIssued,
  onClose,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly eventName: string;
  readonly venue: string;
  readonly timezone: string;
  readonly eventEndTime: string | null;
  readonly activeCode: AccessCode | null;
  readonly onIssued: (result: AccessCodeIssueResult, superseded: AccessCode | null) => void;
  readonly onClose: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [date, setDate] = useState('');
  const [time, setTime] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  // Captured once when the dialog opens so render-time default/cap checks stay pure.
  const [now] = useState(() => Date.now());

  const dateLabel = format.formatDate(occurrence.date);
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const context = `${eventName} · ${dateLabel} · ${times} · ${venue}.`;
  const defaultExpiry = occurrenceEndInstant(occurrence, eventEndTime, timezone);
  const capExpiry = defaultExpiry
    ? new Date(Date.parse(defaultExpiry) + SEVEN_DAYS_MS).toISOString()
    : null;
  const defaultUsable = defaultExpiry !== null && Date.parse(defaultExpiry) > now;
  const capExpired = capExpiry === null || Date.parse(capExpiry) <= now;

  const mutation = useMutation({
    mutationFn: (expiresAt: string | undefined) =>
      issueOccurrenceAccessCode(
        baseUrl,
        token,
        eventId,
        occurrence.id,
        expiresAt ? { expiresAt } : {},
      ),
    onSuccess: (result) => {
      setFailure(null);
      void queryClient.invalidateQueries({ queryKey: ['occurrence-access-codes', baseUrl] });
      onIssued(result, activeCode);
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The event access code was not issued'));
    },
  });

  function submit(): void {
    if (mutation.isPending || capExpired) return;
    if (!date && !time) {
      if (!defaultUsable) {
        setFieldError('The occurrence has ended — choose an explicit future expiry date and time.');
        return;
      }
      setFieldError(null);
      setFailure(null);
      mutation.mutate(undefined);
      return;
    }
    if (!date || !time) {
      setFieldError('Choose both an expiry date and time, or leave both blank for the default.');
      return;
    }
    const instant = zonedWallClockInstant(date, time, timezone);
    if (!instant) {
      setFieldError('Choose a valid expiry date and time.');
      return;
    }
    if (Date.parse(instant) <= now) {
      setFieldError('The expiry must be a future instant.');
      return;
    }
    if (capExpiry && Date.parse(instant) > Date.parse(capExpiry)) {
      setFieldError(
        `The expiry can be no later than 7 days after the occurrence ends (${format.formatInstant(capExpiry)}).`,
      );
      return;
    }
    setFieldError(null);
    setFailure(null);
    mutation.mutate(instant);
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Issue event access code">
        <DialogBody>
          <DialogTitle>Issue event access code</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>{`${context}`}</Text>
            {activeCode ? (
              <MessageBar intent="warning">
                <MessageBarBody>
                  <MessageBarTitle>
                    {`This supersedes the active code ${accessCodeHint(activeCode)}.`}
                  </MessageBarTitle>
                  Issuing a new code voids the active code immediately; it stays in the history as
                  superseded.
                </MessageBarBody>
              </MessageBar>
            ) : null}
            <Text size={200} className={styles.dialogHint}>
              {defaultExpiry && defaultUsable
                ? `Default expiry is ${format.formatInstant(defaultExpiry)}, the occurrence's end. Enter a different date and time to override it; the latest allowed is ${capExpiry ? format.formatInstant(capExpiry) : 'unavailable'} (the occurrence's end plus 7 days).`
                : `The occurrence has ended. Choose an explicit future expiry date and time; the latest allowed is ${capExpiry ? format.formatInstant(capExpiry) : 'unavailable'} (the occurrence's end plus 7 days).`}
            </Text>
            {defaultExpiry ? (
              <Text size={200} className={styles.dialogHint}>
                {`Occurrence end: ${format.formatInstant(defaultExpiry)} · 7-day cap: ${capExpiry ? format.formatInstant(capExpiry) : 'unavailable'}`}
              </Text>
            ) : null}
            {capExpired ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>No code can be issued</MessageBarTitle>
                  The 7-day expiry window after this occurrence has closed.
                </MessageBarBody>
              </MessageBar>
            ) : null}
            <div className={styles.dialogPair}>
              <Field
                label="Expiry date (optional)"
                validationState={fieldError ? 'error' : 'none'}
                validationMessage={fieldError ?? undefined}
              >
                <Input
                  type="date"
                  aria-label="Expiry date (optional)"
                  value={date}
                  onChange={(_, data) => {
                    setDate(data.value);
                    setFieldError(null);
                  }}
                />
              </Field>
              <Field label="Expiry time (optional)">
                <Input
                  type="time"
                  aria-label="Expiry time (optional)"
                  value={time}
                  onChange={(_, data) => {
                    setTime(data.value);
                    setFieldError(null);
                  }}
                />
              </Field>
            </div>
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
            <Button
              appearance="primary"
              onClick={submit}
              disabled={mutation.isPending || capExpired}
            >
              {mutation.isPending ? 'Issuing…' : activeCode ? 'Issue and supersede' : 'Issue code'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

function ShowOnceAccessCodeDialog({
  eventName,
  occurrence,
  venue,
  result,
  superseded,
  onClose,
}: {
  readonly eventName: string;
  readonly occurrence: EventOccurrenceItem;
  readonly venue: string;
  readonly result: AccessCodeIssueResult;
  readonly superseded: AccessCode | null;
  readonly onClose: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const [copied, setCopied] = useState(false);
  const dateLabel = format.formatDate(occurrence.date);
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const hint = result.item.codeHint ?? '******';

  async function copy(): Promise<void> {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(result.code);
      }
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open) onClose();
      }}
    >
      <DialogSurface aria-label="Event access code issued">
        <DialogBody>
          <DialogTitle>Event access code issued</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {`${eventName} · ${dateLabel} · ${times} · ${venue}.`}
            </Text>
            <div className={styles.accessCodeLine}>
              <Text as="p" className={styles.accessCodeValue}>
                {result.code}
              </Text>
              <Button
                size="small"
                appearance="secondary"
                icon={<CopyRegular />}
                onClick={() => void copy()}
              >
                {copied ? 'Copied' : 'Copy'}
              </Button>
            </div>
            <Text size={200} className={styles.dialogHint}>
              <b>Shown once.</b> Closing this dialog is the end of it: the code cannot be listed,
              looked up or recovered — the record keeps its hint <b>{hint}</b> and a hash. If it is
              lost, void it and issue a new code.
            </Text>
            <MessageBar intent="warning">
              <MessageBarBody>
                <b>Announce it at the venue</b> — a screen, a notice or by word. Nothing is sent by
                SMS, WhatsApp or email to an anonymous caller, and using the code records no
                attendance, headcount or member.
              </MessageBarBody>
            </MessageBar>
            <Text size={200} className={styles.dialogHint}>
              {`Active from now until ${format.formatInstant(result.item.expiresAt)}.`}
              {superseded
                ? ` Issuing it voided the active code ${accessCodeHint(superseded)} from ${format.formatInstantDate(superseded.issuedAt)}, which stays in the history as superseded.`
                : ''}
            </Text>
          </DialogContent>
          <DialogActions>
            <Button appearance="primary" onClick={onClose}>
              Done
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

function VoidAccessCodeDialog({
  eventId,
  occurrence,
  code,
  onVoided,
  onClose,
}: {
  readonly eventId: string;
  readonly occurrence: EventOccurrenceItem;
  readonly code: AccessCode;
  readonly onVoided: () => void;
  readonly onClose: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const { baseUrl, session, signOut } = useSession();
  const token = session?.token ?? '';
  const queryClient = useQueryClient();
  const [reason, setReason] = useState('');
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const hint = accessCodeHint(code);

  const mutation = useMutation({
    mutationFn: () =>
      voidOccurrenceAccessCode(baseUrl, token, eventId, occurrence.id, code.id, {
        ...(reason.trim() ? { reason: reason.trim() } : {}),
      }),
    onSuccess: () => {
      setFailure(null);
      void queryClient.invalidateQueries({ queryKey: ['occurrence-access-codes', baseUrl] });
      onVoided();
      onClose();
    },
    onError: (error: unknown) => {
      if (isUnauthorized(error)) {
        void signOut();
        return;
      }
      setFailure(writeFailure(error, 'The event access code was not voided'));
    },
  });

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open && !mutation.isPending) onClose();
      }}
    >
      <DialogSurface aria-label="Void event access code">
        <DialogBody>
          <DialogTitle>Void event access code</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {`Event code ${hint} for the occurrence on ${format.formatDate(occurrence.date)}.`}
            </Text>
            <MessageBar intent="warning">
              <MessageBarBody>
                <b>Voiding stops this code immediately.</b> Any anonymous caller using it loses
                access at the next read. The row stays in the history with the actor, time and
                reason.
              </MessageBarBody>
            </MessageBar>
            <Field label="Reason (optional)">
              <Textarea
                aria-label="Reason (optional)"
                value={reason}
                rows={3}
                maxLength={500}
                resize="vertical"
                onChange={(_, data) => setReason(data.value)}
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
              Cancel
            </Button>
            <Button
              appearance="primary"
              onClick={() => mutation.mutate()}
              disabled={mutation.isPending}
            >
              {mutation.isPending ? 'Voiding…' : 'Void'}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

function AccessCodeHistoryDialog({
  eventName,
  occurrence,
  venue,
  codes,
  loading,
  error,
  onRetry,
  onVoid,
  onIssue,
  onClose,
}: {
  readonly eventName: string;
  readonly occurrence: EventOccurrenceItem;
  readonly venue: string;
  readonly codes: readonly AccessCode[];
  readonly loading: boolean;
  readonly error: unknown;
  readonly onRetry: () => void;
  readonly onVoid: (code: AccessCode) => void;
  readonly onIssue: () => void;
  readonly onClose: () => void;
}) {
  const styles = useEventStyles();
  const format = useDateTimeFormat();
  const dateLabel = format.formatDate(occurrence.date);
  const times = occurrence.endTime
    ? `${format.formatTime(occurrence.startTime)}–${format.formatTime(occurrence.endTime)}`
    : format.formatTime(occurrence.startTime);
  const voidedWithReasons = codes.filter((code) => code.status === 'voided' && code.voidReason);

  return (
    <Dialog
      open
      onOpenChange={(_, data) => {
        if (!data.open) onClose();
      }}
    >
      <DialogSurface aria-label="Event access codes" className={styles.dialogSurface}>
        <DialogBody>
          <DialogTitle>Event access codes</DialogTitle>
          <DialogContent className={styles.dialogBody}>
            <Text size={200} className={styles.dialogHint}>
              {`${eventName} · ${dateLabel} · ${times} · ${venue}.`}
            </Text>
            {error ? (
              <MessageBar intent="error">
                <MessageBarBody>
                  <MessageBarTitle>The event access codes could not be read</MessageBarTitle>
                  {error instanceof Error && error.message.trim()
                    ? error.message
                    : 'Check the API connection and try again.'}
                  <Button size="small" appearance="transparent" onClick={onRetry}>
                    Retry
                  </Button>
                </MessageBarBody>
              </MessageBar>
            ) : loading ? (
              <Spinner size="tiny" label="Reading event access codes…" />
            ) : (
              <div className={styles.tableWrap}>
                <Table size="small" aria-label="Event access codes">
                  <TableHeader>
                    <TableRow>
                      <TableHeaderCell>Status</TableHeaderCell>
                      <TableHeaderCell>Event code</TableHeaderCell>
                      <TableHeaderCell>Issued</TableHeaderCell>
                      <TableHeaderCell>Expires</TableHeaderCell>
                      <TableHeaderCell>Redemptions</TableHeaderCell>
                      <TableHeaderCell>Action</TableHeaderCell>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {codes.map((code) => (
                      <TableRow key={code.id}>
                        <TableCell>
                          <div className={styles.statusStack}>
                            <Badge
                              appearance="tint"
                              color={
                                code.status === 'active'
                                  ? 'success'
                                  : code.status === 'expired'
                                    ? 'informative'
                                    : 'danger'
                              }
                              size="small"
                            >
                              {accessStatusWords(code.status)}
                            </Badge>
                            {code.status === 'voided' && code.voidedAt ? (
                              <Text size={200} className={styles.itemMeta}>
                                {`voided ${format.formatInstant(code.voidedAt)}${code.voidedBy ? ` by ${code.voidedBy}` : ''}`}
                              </Text>
                            ) : null}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className={styles.mono}>{accessCodeHint(code)}</span>
                        </TableCell>
                        <TableCell>
                          <div className={styles.itemStack}>
                            <Text>{format.formatInstant(code.issuedAt)}</Text>
                            <Text size={200} className={styles.itemMeta}>
                              {code.issuedBy}
                            </Text>
                          </div>
                        </TableCell>
                        <TableCell>{format.formatInstant(code.expiresAt)}</TableCell>
                        <TableCell>
                          <div className={styles.itemStack}>
                            <Text>{code.redemptionCount}</Text>
                            <Text size={200} className={styles.itemMeta}>
                              {code.lastRedeemedAt
                                ? `last ${format.formatInstant(code.lastRedeemedAt)}`
                                : 'never redeemed'}
                            </Text>
                          </div>
                        </TableCell>
                        <TableCell>
                          {code.status === 'active' ? (
                            <Button
                              size="small"
                              appearance="transparent"
                              onClick={() => onVoid(code)}
                            >
                              Void
                            </Button>
                          ) : (
                            <Text size={200} className={styles.muted}>
                              —
                            </Text>
                          )}
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
            {voidedWithReasons.map((code) => (
              <Text key={`${code.id}-reason`} size={200} className={styles.dialogHint}>
                {`Voided ${code.voidedAt ? format.formatInstant(code.voidedAt) : ''}${code.voidedBy ? ` by ${code.voidedBy}` : ''}: “${code.voidReason ?? ''}”`}
              </Text>
            ))}
            <Text size={200} className={styles.dialogHint}>
              Each row shows the code&apos;s <b>hint</b> — the first two digits, three masked digits
              and the last digit. The rest is kept only as a hash, so the full code cannot be
              listed, looked up or recovered; it exists once, in the dialog that issues it. A code
              issued before hints were kept reads <b>******</b>.
            </Text>
            <Text size={200} className={styles.dialogHint}>
              <b>Redemptions</b> count successful code entries — the same person entering the code
              again in a new session counts again, so the number is not a count of people. Voiding
              stops a code at the next read and the row stays as history.
            </Text>
          </DialogContent>
          <DialogActions>
            <Button appearance="secondary" onClick={onClose}>
              Close
            </Button>
            <Button appearance="primary" onClick={onIssue}>
              Issue code
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}
