import {
  Button,
  Dialog,
  DialogActions,
  DialogBody,
  DialogContent,
  DialogSurface,
  DialogTitle,
  Dropdown,
  Input,
  Label,
  MessageBar,
  MessageBarActions,
  MessageBarBody,
  MessageBarTitle,
  Option,
  Spinner,
  Text,
  Textarea,
  makeStyles,
  shorthands,
  tokens,
} from '@fluentui/react-components';
import { useQuery } from '@tanstack/react-query';
import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { EventParentDetailItem } from '../../api/events';
import {
  composeNoticeDraft,
  listChangeReasons,
  type NotificationChangeDraftInput,
  type NotificationChangeDraftResult,
} from '../../api/notification-change';
import type { NotificationChannel } from '../../api/notification-templates';
import { listNotificationSuppressions, type NotificationPlan } from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { utcToday } from '../../format/member-form';
import {
  COMPOSE_PAGE_LABELS,
  COMPOSE_STEPS,
  NEEDS_CANCELLATION,
  SCHEDULED_NOTICE_TEXT,
  SCRATCH_LABEL,
  SCRATCH_OPTION_VALUE,
  SENTENCE_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  BODY_MAX_LENGTH,
  composeDateFacts,
  emailSubjectProblem,
  noReasonNotice,
  noticeBodyProblem,
  reasonOptions,
  reasonSentenceProblem,
  refusalField,
  sentSplitText,
  type ComposeStep,
} from '../../format/notification-compose';
import {
  COMPOSE_DRAFT_VERSION,
  newComposeDraftId,
  readComposeDraft,
  saveComposeDraft,
  sweepComposeDrafts,
  type ComposeDraftEntry,
} from '../../format/notification-compose-draft';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { CancelOccurrenceDialog } from '../CancelOccurrenceDialog';

const useStyles = makeStyles({
  body: {
    display: 'flex',
    flexDirection: 'column',
    minHeight: '420px',
  },
  // The context band spans the surface (DialogContent's own 4 px inset is
  // cancelled), so it holds above the rail on every step (FR-83).
  band: {
    marginBlockStart: `calc(-1 * ${tokens.strokeWidthThick})`,
    marginInline: `calc(-1 * ${tokens.strokeWidthThick})`,
    paddingBlock: tokens.spacingVerticalS,
    paddingInline: tokens.spacingHorizontalL,
    backgroundColor: tokens.colorNeutralBackground3,
    borderBottomWidth: tokens.strokeWidthThin,
    borderBottomStyle: 'solid',
    borderBottomColor: tokens.colorNeutralStroke2,
  },
  bandLine: {
    display: 'block',
    lineHeight: tokens.lineHeightBase300,
  },
  bandStrong: {
    fontWeight: tokens.fontWeightSemibold,
  },
  layout: {
    display: 'grid',
    gridTemplateColumns: '204px minmax(0, 1fr)',
    gap: 0,
    flexGrow: 1,
    minHeight: 0,
    marginBlockStart: tokens.spacingVerticalM,
  },
  rail: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
    paddingInlineEnd: tokens.spacingHorizontalM,
    borderInlineEndWidth: tokens.strokeWidthThin,
    borderInlineEndStyle: 'solid',
    borderInlineEndColor: tokens.colorNeutralStroke2,
  },
  railStep: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: tokens.spacingHorizontalS,
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
  },
  railStepCurrent: {
    backgroundColor: tokens.colorNeutralBackground2,
  },
  bubble: {
    display: 'inline-flex',
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: '22px',
    height: '22px',
    borderRadius: '11px',
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke1),
    fontSize: tokens.fontSizeBase200,
    color: tokens.colorNeutralForeground2,
  },
  bubbleCurrent: {
    ...shorthands.border(tokens.strokeWidthThick, 'solid', tokens.colorBrandStroke1),
    color: tokens.colorBrandForeground1,
    fontWeight: tokens.fontWeightSemibold,
  },
  railLabel: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
    minWidth: 0,
  },
  pane: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalM,
    paddingInlineStart: tokens.spacingHorizontalL,
    minWidth: 0,
    maxHeight: '56vh',
    overflowY: 'auto',
  },
  field: {
    display: 'flex',
    flexDirection: 'column',
    gap: tokens.spacingVerticalXS,
  },
  note: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
    lineHeight: tokens.lineHeightBase200,
  },
  error: {
    color: tokens.colorPaletteRedForeground1,
    fontSize: tokens.fontSizeBase200,
  },
  optionStack: {
    display: 'flex',
    flexDirection: 'column',
    gap: '2px',
  },
  optionCaption: {
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase100,
  },
  noReason: {
    color: tokens.colorNeutralForeground2,
    fontSize: tokens.fontSizeBase200,
  },
  // The register's note is quoted, read-only and never member-facing (FR-83).
  registerNote: {
    padding: tokens.spacingVerticalS,
    borderRadius: tokens.borderRadiusMedium,
    backgroundColor: tokens.colorNeutralBackground2,
    ...shorthands.border(tokens.strokeWidthThin, 'solid', tokens.colorNeutralStroke2),
  },
  footHint: {
    marginInlineEnd: tokens.spacingHorizontalS,
    color: tokens.colorNeutralForeground3,
    fontSize: tokens.fontSizeBase200,
  },
  // The two-group foot (owner, 2026-12-16; mock 46's pattern as 31/32/59 draw
  // it): Close pinned left, a flexible spacer, then the hint and Previous · Next
  // at the right edge. DialogActions places itself in the body grid's right
  // columns, so the row is stretched across all of them to carry a left group.
  foot: {
    gridColumnStart: '1',
    gridColumnEnd: '-1',
    justifySelf: 'stretch',
    alignItems: 'center',
  },
  footSpacer: {
    flexGrow: 1,
  },
  placeholder: {
    color: tokens.colorNeutralForeground3,
  },
});

/**
 * The change-notice composer's shell and **Why** step (FR-83; drawings 31, 32,
 * 59, 72). Mounted per open: a fresh mount reads the saved session entry, so a
 * refresh restores the draft's id, step and entries rather than starting over.
 *
 * Why decides and routes and never acts. It states what changed, read from the
 * register (the band and the register's note), takes the one opaque sentence (or,
 * from scratch, the one body and the email subject), and carries exactly **one
 * door** - *Cancel this date…* - which runs the occurrence cancel with the typed
 * sentence as its note. **Next is unavailable until the date carries a cancelled
 * instance**, because a cancellation statement must not be sent for a date that
 * still stands.
 *
 * The draft write is this slice's only wire write: the same `draftId` on every
 * compose, and a refusal keeps the entries and lands on the field that owns it.
 *
 * **The frame.** This dialog composes Fluent's own `Dialog`/`DialogSurface`/
 * `DialogBody`/`DialogTitle`/`DialogContent`/`DialogActions`, not `DialogShell`
 * (P-3's shell, and why the departure). `DialogShell`'s actions row is one
 * right-flushed run - `actionsContent`, then its cancel and confirm buttons - and
 * cannot place its cancel verb at the left edge with a flexible spacer before a
 * second group. The owner's foot grammar (2026-12-16; mock 46's pattern, which
 * 31/32/59 draw as `Close … Previous Next`) is **two deliberate groups**: Close
 * pinned left, a spacer, then the step hint and Previous · Next at the right
 * edge, Next primary and rightmost. Fluent still owns focus management, Escape
 * and the ARIA wiring; the close is refused while a compose is in flight, as the
 * shell's `closeBlocked` did.
 */
export interface ComposeNoticeDialogProps {
  readonly open: boolean;
  /** The event read the band's date, time and venue come from. */
  readonly event: EventParentDetailItem;
  /** The plan read the split, the scheduled notice and Next's gate come from. */
  readonly plan: NotificationPlan;
  /** The UTC calendar date the notice is for. */
  readonly occurrenceDate: string;
  readonly onClose: () => void;
  /**
   * The date was cancelled from Why's door. The parent re-reads the plan and
   * reopens the dialog for the same date; the composer has already saved its
   * entries, so the sentence and the step come back.
   */
  readonly onDateCancelled: () => void;
}

export function ComposeNoticeDialog({
  open,
  event,
  plan,
  occurrenceDate,
  onClose,
  onDateCancelled,
}: ComposeNoticeDialogProps) {
  const styles = useStyles();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  const { formatDate, formatTime } = useDateTimeFormat();

  const restored = useMemo(
    () => readComposeDraft(window.sessionStorage, event.id, occurrenceDate),
    [event.id, occurrenceDate],
  );

  const [draftId] = useState<string>(() => restored?.draftId ?? newComposeDraftId());
  const [step, setStep] = useState<ComposeStep>(restored?.step ?? 'why');
  // The Content pager's page is restored with the step; Slice 2 renders it.
  const [page] = useState<NotificationChannel>(restored?.page ?? 'sms');
  /**
   * The officer's pick: a reason id, the scratch sentinel, or null for "not
   * chosen yet". Unpicked, the dialog starts **from a reason** - the first in
   * FR-83's order - and falls back to scratch when no reason is live (drawing 31
   * opens with a reason selected; drawing 72 has only scratch).
   */
  const [selection, setSelection] = useState<string | null>(() =>
    restored ? (restored.reasonId ?? SCRATCH_OPTION_VALUE) : null,
  );
  const [reason, setReason] = useState(restored?.reason ?? '');
  const [body, setBody] = useState(restored?.content?.body ?? '');
  const [subject, setSubject] = useState(restored?.content?.subject ?? '');
  const [title, setTitle] = useState(restored?.title ?? '');
  const [composed, setComposed] = useState<NotificationChangeDraftResult | null>(null);
  // A saved, composable entry means the restore below is about to issue its one
  // draft write; the foot's verbs stay disabled until it answers.
  const [composing, setComposing] = useState(
    () => restored !== null && hasComposableText(restored),
  );
  const [failure, setFailure] = useState<WriteFailure | null>(null);
  const [fieldErrors, setFieldErrors] = useState<{
    readonly reason?: string;
    readonly body?: string;
    readonly subject?: string;
  }>({});
  const [pendingSwitch, setPendingSwitch] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);

  const reasonsQuery = useQuery({
    queryKey: ['notification-change-reasons', baseUrl],
    queryFn: ({ signal }) => listChangeReasons(baseUrl, token, signal),
    enabled: Boolean(token),
  });

  // The plan page's own key: the band re-reads the live channel state at open
  // and shares the page's cache rather than issuing a second read.
  const suppressionsQuery = useQuery({
    queryKey: ['notification-suppressions', baseUrl, event.id],
    queryFn: ({ signal }) => listNotificationSuppressions(baseUrl, token, event.id, signal),
    enabled: Boolean(token),
  });

  const facts = useMemo(
    () =>
      composeDateFacts({
        plan,
        event,
        date: occurrenceDate,
        suppressions: suppressionsQuery.data?.suppressions ?? [],
        format: { date: formatDate, time: formatTime },
      }),
    [plan, event, occurrenceDate, suppressionsQuery.data?.suppressions, formatDate, formatTime],
  );

  const reasons = useMemo(() => reasonsQuery.data?.reasons ?? [], [reasonsQuery.data?.reasons]);
  const options = useMemo(
    () => reasonOptions(reasons, facts.stoppedKinds),
    [reasons, facts.stoppedKinds],
  );
  const autoReasonId = options.find((option) => option.reasonId !== null)?.reasonId ?? null;
  const activeReasonId =
    selection === null ? autoReasonId : selection === SCRATCH_OPTION_VALUE ? null : selection;
  const isScratch = activeReasonId === null;
  const selectedValue = selection ?? autoReasonId ?? SCRATCH_OPTION_VALUE;
  const selectedOption = options.find((option) => option.value === selectedValue);
  const dropdownValue =
    selectedOption?.label ??
    (isScratch ? SCRATCH_LABEL : 'A reason template that is no longer offered');
  // The read decides which mode the dialog starts in; rendering the scratch
  // fields while it is in flight would show one mode and then swap to the other.
  const awaitingReasons = selection === null && reasonsQuery.isPending;
  const noReasons = reasonsQuery.isSuccess && options.length === 1;
  const registerNote =
    plan.instances
      .find(
        (instance) =>
          instance.occurrenceDate === occurrenceDate && instance.cancellationReason?.trim(),
      )
      ?.cancellationReason?.trim() ?? null;

  const runCompose = useCallback(
    (input: NotificationChangeDraftInput) => composeNoticeDraft(baseUrl, token, event.id, input),
    [baseUrl, token, event.id],
  );

  const applyComposed = useCallback((result: NotificationChangeDraftResult) => {
    setComposed(result);
    setTitle(result.title);
    setFailure(null);
    setFieldErrors({});
  }, []);

  const applyRefusal = useCallback((error: unknown) => {
    const written = writeFailure(error, 'The notice could not be composed');
    const field = refusalField(written.code);
    setFailure(written);
    setFieldErrors(
      field === 'reason'
        ? { reason: written.message }
        : field === 'body'
          ? { body: written.message }
          : field === 'subject'
            ? { subject: written.message }
            : {},
    );
  }, []);

  // The draft survives a refresh: a restore keeps the entry's id and re-composes
  // so the etag and the render are this open's, then lands on the saved step.
  const restoreRan = useRef(false);
  useEffect(() => {
    if (restoreRan.current) return;
    restoreRan.current = true;
    sweepComposeDrafts(window.sessionStorage, utcToday());

    const saved = readComposeDraft(window.sessionStorage, event.id, occurrenceDate);
    if (!saved || !hasComposableText(saved)) return;

    runCompose(draftInputFromEntry(saved))
      .then(applyComposed)
      .catch((error: unknown) => {
        // A refusal keeps the restored entries and shows it on the offending
        // field, so the officer fixes the fact rather than losing the draft.
        setStep('why');
        applyRefusal(error);
      })
      .finally(() => setComposing(false));
  }, [applyComposed, applyRefusal, event.id, occurrenceDate, runCompose]);

  // One entry per (event, date), rewritten as the officer types. The document
  // and its etag stay out: a restore re-composes with the same id.
  useEffect(() => {
    saveComposeDraft(window.sessionStorage, event.id, {
      v: COMPOSE_DRAFT_VERSION,
      draftId,
      occurrenceDate,
      step,
      page,
      reasonId: activeReasonId,
      reason,
      title,
      content: activeReasonId === null ? { body, subject } : null,
      savedAt: new Date().toISOString(),
    });
  }, [draftId, event.id, occurrenceDate, step, page, activeReasonId, reason, body, subject, title]);

  function whyProblems(): {
    readonly reason?: string;
    readonly body?: string;
    readonly subject?: string;
  } {
    if (!isScratch) {
      const problem = reasonSentenceProblem(reason);
      return problem ? { reason: problem } : {};
    }
    const problems: { body?: string; subject?: string } = {};
    const bodyProblem = noticeBodyProblem(body);
    if (bodyProblem) problems.body = bodyProblem;
    const subjectProblem = emailSubjectProblem(subject);
    if (subjectProblem) problems.subject = subjectProblem;
    return problems;
  }

  function draftInputFromState(): NotificationChangeDraftInput {
    if (activeReasonId !== null) {
      return { draftId, occurrenceDate, reasonId: activeReasonId, reason: reason.trim() };
    }
    return {
      draftId,
      occurrenceDate,
      content: { body, email: { subject: subject.trim() } },
    };
  }

  /**
   * Leaving Why composes: the draft write answers the document the Content step
   * draws, and it is re-issued on every pass so a sentence typed after Back is
   * what the panes render. Next itself is gated on the date's cancelled fact.
   */
  async function leaveWhy(): Promise<void> {
    if (composing) return;
    if (!facts.cancelled) return;

    const problems = whyProblems();
    if (Object.keys(problems).length > 0) {
      setFieldErrors(problems);
      return;
    }

    setComposing(true);
    setFailure(null);
    try {
      applyComposed(await runCompose(draftInputFromState()));
      setStep('content');
    } catch (error) {
      applyRefusal(error);
    } finally {
      setComposing(false);
    }
  }

  function applySelection(value: string): void {
    setPendingSwitch(null);
    setFailure(null);
    setFieldErrors({});
    setComposed(null);
    setSelection(value);
    if (value === SCRATCH_OPTION_VALUE) {
      // The sentence is the assisted path's one text; the scratch fields take
      // over, and the confirmation said the typed text is not kept.
      setReason('');
    } else {
      setBody('');
      setSubject('');
    }
  }

  /**
   * Choosing a reason or scratch over typed text asks first (FR-83): the fields
   * the other mode owns are replaced, never silently merged.
   */
  function selectOption(value: string): void {
    if (value === selectedValue) return;
    const crossesMode = (value === SCRATCH_OPTION_VALUE) !== isScratch;
    const typed = isScratch
      ? body.trim().length > 0 || subject.trim().length > 0
      : reason.trim().length > 0;
    if (crossesMode && typed) {
      setPendingSwitch(value);
      return;
    }
    applySelection(value);
  }

  const bandFacts: Array<{ readonly text: string; readonly strong: boolean }> = [
    { text: facts.dateLabel, strong: false },
  ];
  if (facts.timeLabel) bandFacts.push({ text: facts.timeLabel, strong: false });
  if (facts.venue) bandFacts.push({ text: facts.venue, strong: false });
  const split = sentSplitText(facts);
  for (const part of split) bandFacts.push({ text: part, strong: true });
  if (facts.channelsOff.length > 0) {
    bandFacts.push({ text: facts.channelsOff.join(', '), strong: true });
  }
  if (facts.scheduledNotice) bandFacts.push({ text: SCHEDULED_NOTICE_TEXT, strong: true });

  const primaryLabel = step === 'review' ? 'Send' : 'Next';
  const primaryDisabled = composing || (step === 'why' ? !facts.cancelled : step === 'review');
  const footHint =
    step === 'why' && !facts.cancelled
      ? NEEDS_CANCELLATION
      : step === 'review'
        ? 'The send verb lands with the review slice.'
        : null;

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => {
        if (!data.open && !composing) onClose();
      }}
    >
      <DialogSurface aria-label={`Send a change notice - ${event.name}`}>
        <DialogBody>
          <DialogTitle>{`Send a change notice - ${event.name}`}</DialogTitle>
          <DialogContent className={styles.body}>
            <div className={styles.band}>
              <Text size={200} className={styles.bandLine}>
                {bandFacts.map((fact, index) => (
                  <Fragment key={`${fact.text}-${index}`}>
                    {index > 0 ? <span aria-hidden="true"> · </span> : null}
                    {fact.strong ? (
                      <b className={styles.bandStrong}>{fact.text}</b>
                    ) : (
                      <span>{fact.text}</span>
                    )}
                  </Fragment>
                ))}
              </Text>
            </div>

            <div className={styles.layout}>
              <nav className={styles.rail} aria-label="Compose steps">
                {COMPOSE_STEPS.map((entry, index) => {
                  const current = entry.id === step;
                  return (
                    <div
                      key={entry.id}
                      className={
                        current ? `${styles.railStep} ${styles.railStepCurrent}` : styles.railStep
                      }
                      aria-current={current ? 'step' : undefined}
                    >
                      <span
                        className={
                          current ? `${styles.bubble} ${styles.bubbleCurrent}` : styles.bubble
                        }
                        aria-hidden="true"
                      >
                        {index + 1}
                      </span>
                      <span className={styles.railLabel}>
                        <Text weight="semibold">{entry.label}</Text>
                        <Text size={200} className={styles.note}>
                          {entry.hint}
                        </Text>
                      </span>
                    </div>
                  );
                })}
              </nav>

              <div className={styles.pane}>
                {failure ? (
                  <MessageBar intent="error">
                    <MessageBarBody>
                      <MessageBarTitle>{failure.title}</MessageBarTitle>
                      {failure.message}
                    </MessageBarBody>
                  </MessageBar>
                ) : null}

                {composing && step === 'why' ? (
                  <Spinner size="tiny" label="Composing the notice…" />
                ) : null}

                {step === 'why' ? (
                  <>
                    <div className={styles.field}>
                      <Label>Reason template</Label>
                      <Dropdown
                        aria-label="Reason template"
                        value={dropdownValue}
                        selectedOptions={[selectedValue]}
                        disabled={reasonsQuery.isPending}
                        onOptionSelect={(_, data) => {
                          if (data.optionValue) selectOption(data.optionValue);
                        }}
                      >
                        {options.map((option) => (
                          <Option key={option.value} value={option.value} text={option.label}>
                            {option.caption ? (
                              <div className={styles.optionStack}>
                                <Text weight="semibold">{option.label}</Text>
                                <Text className={styles.optionCaption}>{option.caption}</Text>
                              </div>
                            ) : (
                              option.label
                            )}
                          </Option>
                        ))}
                      </Dropdown>
                      {reasonsQuery.isError ? (
                        <MessageBar intent="warning">
                          <MessageBarBody>
                            <MessageBarTitle>
                              The reason templates could not be read
                            </MessageBarTitle>
                            {reasonsQuery.error instanceof Error
                              ? reasonsQuery.error.message
                              : 'Check the API connection and try again.'}
                          </MessageBarBody>
                          <MessageBarActions
                            containerAction={
                              <Button
                                size="small"
                                appearance="transparent"
                                onClick={() => void reasonsQuery.refetch()}
                              >
                                Retry
                              </Button>
                            }
                          />
                        </MessageBar>
                      ) : null}
                      {isScratch && !awaitingReasons ? (
                        <Text size={200} className={styles.note}>
                          Switching back to a reason template asks first, because it replaces the
                          text below.
                        </Text>
                      ) : null}
                      {noReasons ? (
                        <Text className={styles.noReason}>{noReasonNotice(facts.dateLabel)}</Text>
                      ) : null}
                    </div>

                    {awaitingReasons ? (
                      <Spinner size="tiny" label="Reading the reason templates…" />
                    ) : isScratch ? (
                      <>
                        <div className={styles.field}>
                          <Label>Email subject</Label>
                          <Input
                            aria-label="Email subject"
                            value={subject}
                            maxLength={SUBJECT_MAX_LENGTH}
                            onChange={(_, data) => {
                              setSubject(data.value);
                              setFieldErrors((current) => ({ ...current, subject: undefined }));
                            }}
                          />
                          {fieldErrors.subject ? (
                            <Text className={styles.error}>{fieldErrors.subject}</Text>
                          ) : null}
                        </div>

                        <div className={styles.field}>
                          <Label>The notice</Label>
                          <Textarea
                            aria-label="The notice"
                            value={body}
                            rows={4}
                            maxLength={BODY_MAX_LENGTH}
                            resize="vertical"
                            onChange={(_, data) => {
                              setBody(data.value);
                              setFieldErrors((current) => ({ ...current, body: undefined }));
                            }}
                          />
                          {fieldErrors.body ? (
                            <Text className={styles.error}>{fieldErrors.body}</Text>
                          ) : null}
                          <Text size={200} className={styles.note}>
                            One body. SMS and the inbox send it verbatim; email adds the subject;
                            WhatsApp binds it into the approved template.
                          </Text>
                        </div>

                        <div className={styles.registerNote}>
                          <Text size={200}>
                            <b>From scratch</b> - no reason template. The one-body rule still
                            applies, and {'{{firstName}}'} is the only member value.
                          </Text>
                        </div>
                      </>
                    ) : (
                      <div className={styles.field}>
                        <Label>Reason for the change</Label>
                        <Textarea
                          aria-label="Reason for the change"
                          value={reason}
                          rows={3}
                          maxLength={SENTENCE_MAX_LENGTH}
                          resize="vertical"
                          onChange={(_, data) => {
                            setReason(data.value);
                            setFieldErrors((current) => ({ ...current, reason: undefined }));
                          }}
                        />
                        {fieldErrors.reason ? (
                          <Text className={styles.error}>{fieldErrors.reason}</Text>
                        ) : null}
                        <Text size={200} className={styles.note}>
                          {`Fills {{reason}} - the only free text the assisted path asks for.`}
                        </Text>
                      </div>
                    )}

                    {!facts.cancelled ? (
                      <div>
                        <Button appearance="subtle" onClick={() => setCancelOpen(true)}>
                          Cancel this date…
                        </Button>
                      </div>
                    ) : null}

                    {!isScratch && registerNote ? (
                      <div className={styles.registerNote}>
                        <Text size={200}>
                          <b>The register&apos;s note</b> - not sent: &ldquo;{registerNote}&rdquo;
                        </Text>
                      </div>
                    ) : null}
                  </>
                ) : step === 'content' ? (
                  <Text size={200} className={styles.placeholder}>
                    {`Content · ${COMPOSE_PAGE_LABELS[page]}. The channel pages and their takeover land in the next slice.`}
                  </Text>
                ) : (
                  <Text size={200} className={styles.placeholder}>
                    {`Review and send${composed ? ` · ${title}` : ''}. The counts, the timing and the send verb land in the next slice.`}
                  </Text>
                )}
              </div>
            </div>

            <ConfirmDialog
              open={pendingSwitch !== null}
              title="Replace the typed notice?"
              message={
                pendingSwitch === SCRATCH_OPTION_VALUE
                  ? 'Writing from scratch replaces the sentence you typed. The sentence is not kept.'
                  : 'Choosing a reason template replaces the notice you typed. The typed text is not kept.'
              }
              confirmLabel="Replace the text"
              cancelLabel="Keep typing"
              onConfirm={() => {
                if (pendingSwitch !== null) applySelection(pendingSwitch);
              }}
              onCancel={() => setPendingSwitch(null)}
            />

            {cancelOpen ? (
              <CancelOccurrenceDialog
                eventId={event.id}
                date={occurrenceDate}
                dateLabel={facts.dateLabel}
                initialNote={reason}
                onClose={() => setCancelOpen(false)}
                onCancelled={() => {
                  setCancelOpen(false);
                  onClose();
                  onDateCancelled();
                }}
              />
            ) : null}
          </DialogContent>

          <DialogActions className={styles.foot}>
            <Button appearance="secondary" onClick={onClose} disabled={composing}>
              Close
            </Button>
            <span className={styles.footSpacer} aria-hidden="true" />
            {footHint ? <Text className={styles.footHint}>{footHint}</Text> : null}
            <Button
              appearance="secondary"
              onClick={() => setStep(step === 'review' ? 'content' : 'why')}
              disabled={step === 'why' || composing}
            >
              Previous
            </Button>
            <Button
              appearance="primary"
              onClick={() => {
                if (step === 'why') void leaveWhy();
                else if (step === 'content') setStep('review');
              }}
              disabled={primaryDisabled}
            >
              {primaryLabel}
            </Button>
          </DialogActions>
        </DialogBody>
      </DialogSurface>
    </Dialog>
  );
}

/** A saved entry is composable once its mode has the one fact a compose needs. */
function hasComposableText(entry: ComposeDraftEntry): boolean {
  if (entry.reasonId !== null) return entry.reason.trim().length > 0;
  return (entry.content?.body ?? '').trim().length > 0;
}

/** The restore's draft write: same id, same facts, fresh document and etag. */
function draftInputFromEntry(entry: ComposeDraftEntry): NotificationChangeDraftInput {
  if (entry.reasonId !== null) {
    return {
      draftId: entry.draftId,
      occurrenceDate: entry.occurrenceDate,
      reasonId: entry.reasonId,
      reason: entry.reason.trim(),
    };
  }
  return {
    draftId: entry.draftId,
    occurrenceDate: entry.occurrenceDate,
    content: {
      body: entry.content?.body ?? '',
      email: { subject: (entry.content?.subject ?? '').trim() },
    },
  };
}
