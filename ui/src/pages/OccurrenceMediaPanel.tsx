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
import { AddRegular } from '@fluentui/react-icons';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useRef, useState } from 'react';
import { isUnauthorized } from '../api/errors';
import {
  createOccurrenceMediaLink,
  createOccurrenceMediaPdf,
  patchOccurrenceMedia,
  postOccurrenceMedia,
  replaceOccurrenceMediaLink,
  replaceOccurrenceMediaPdf,
  withdrawOccurrenceMedia,
  type OccurrenceMediaItem,
  type SubActivity,
} from '../api/occurrence-media';
import type { EventOccurrenceItem } from '../api/events';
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

const MAX_PDF_BYTES = 10 * 1024 * 1024;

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
        if (attachment === 'link') {
          return createOccurrenceMediaLink(baseUrl, token, eventId, occurrence.id, {
            kind: 'link',
            title: trimmedTitle,
            ...(trimmedDescription ? { description: trimmedDescription } : {}),
            subActivityId: subActivityId || null,
            visibleUntil: visibleUntilInstant(visibleUntil),
            linkUrl: linkUrl.trim(),
            ...(copyToFuture ? { copyToFutureOccurrences: true } : {}),
          });
        }
        if (!pdfFile) throw new Error('Choose a PDF file to upload.');
        return createOccurrenceMediaPdf(baseUrl, token, eventId, occurrence.id, pdfFile, {
          title: trimmedTitle,
          ...(trimmedDescription ? { description: trimmedDescription } : {}),
          subActivityId: subActivityId || null,
          visibleUntil: visibleUntilInstant(visibleUntil),
          ...(copyToFuture ? { copyToFutureOccurrences: true } : {}),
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
                empty, each copy with its own link.
              </Text>
            ) : null}

            <MessageBar intent="warning">
              <MessageBarBody>
                <b>Documents are shareable by link.</b> Anyone holding an item&apos;s link can open
                it, so keep member personal data — names, phone numbers, member numbers — out of a
                PDF and out of a link.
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
          <Table className={styles.sessionTable} size="small" aria-label="Occurrence media">
            <TableHeader>
              <TableRow>
                <TableHeaderCell>Item</TableHeaderCell>
                <TableHeaderCell>Type</TableHeaderCell>
                <TableHeaderCell>Status</TableHeaderCell>
                <TableHeaderCell>Posted</TableHeaderCell>
                <TableHeaderCell>Visible until</TableHeaderCell>
                <TableHeaderCell>Rev</TableHeaderCell>
                <TableHeaderCell aria-label="Action" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => {
                const statusWords = mediaStatusWords(item);
                const size = sizeLabel(item);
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
                          className={styles.statusPill}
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
                      {readOnly ? (
                        <Text size={200} className={styles.muted}>
                          read-only
                        </Text>
                      ) : item.status === 'withdrawn' ? (
                        <Text size={200} className={styles.muted}>
                          {item.withdrawReason ? `Reason: ${item.withdrawReason}` : 'Ended'}
                        </Text>
                      ) : (
                        <div className={styles.rowActions}>
                          {statusWords === 'Draft' ? (
                            <Button
                              size="small"
                              appearance="transparent"
                              aria-label={`Post live ${item.title}`}
                              onClick={() => setPosting(item)}
                            >
                              Post live
                            </Button>
                          ) : null}
                          <Button
                            size="small"
                            appearance="transparent"
                            aria-label={`Edit ${item.title}`}
                            onClick={() => setItemDialog({ mode: 'edit', item })}
                          >
                            Edit
                          </Button>
                          <Button
                            size="small"
                            appearance="transparent"
                            aria-label={`Replace ${item.title}`}
                            onClick={() => setItemDialog({ mode: 'replace', item })}
                          >
                            Replace
                          </Button>
                          {statusWords === 'Live' ? (
                            <Button
                              size="small"
                              appearance="transparent"
                              aria-label={`Stop sharing ${item.title}`}
                              onClick={() => setWithdrawing(item)}
                            >
                              Stop sharing
                            </Button>
                          ) : null}
                        </div>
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
