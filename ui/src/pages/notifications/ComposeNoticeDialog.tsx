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
  getNotificationDefaults,
  whatsappTemplateAllowlist,
} from '../../api/notification-defaults';
import {
  composeNoticeDraft,
  listChangeReasons,
  sendChangeNotice,
  type NotificationChangeAuthoredContent,
  type NotificationChangeAuthoredEmail,
  type NotificationChangeDraftInput,
  type NotificationChangeDraftResult,
  type NotificationChangeResult,
  type NotificationChangeSendInput,
} from '../../api/notification-change';
import type { NotificationChannel } from '../../api/notification-templates';
import { previewNotificationTemplate } from '../../api/notification-templates';
import {
  listNotificationSuppressions,
  type NotificationPlan,
  type NotificationSuppression,
} from '../../api/notification-plans';
import { useSession } from '../../auth/SessionProvider';
import { ConfirmDialog } from '../../components/ConfirmDialog';
import { utcToday } from '../../format/member-form';
import { planNextSend } from '../../format/notification-plans';
import {
  COMPOSE_PAGE_ORDER,
  COMPOSE_STEPS,
  NEEDS_CANCELLATION,
  SCHEDULED_NOTICE_TEXT,
  SCRATCH_LABEL,
  SCRATCH_OPTION_VALUE,
  SENTENCE_MAX_LENGTH,
  SUBJECT_MAX_LENGTH,
  BODY_MAX_LENGTH,
  composeChannelState,
  composeDateFacts,
  emailSubjectProblem,
  noReasonNotice,
  noticeBodyProblem,
  noticeReachWarning,
  reasonOptions,
  reasonSentenceProblem,
  refusalField,
  sentSplitText,
  whatsappBindingProblem,
  withPlanAvailability,
  type ComposeChannelState,
  type ComposeStep,
  type ComposeTiming,
} from '../../format/notification-compose';
import {
  COMPOSE_DRAFT_VERSION,
  clearComposeDraft,
  newComposeDraftId,
  readComposeDraft,
  saveComposeDraft,
  sweepComposeDrafts,
  type ComposeDraftEntry,
} from '../../format/notification-compose-draft';
import { writeFailure, type WriteFailure } from '../../format/write-errors';
import { whatsappParameterNames } from '../../format/notification-whatsapp';
import { useDateTimeFormat } from '../../shell/DateTimeProvider';
import { CancelOccurrenceDialog } from '../CancelOccurrenceDialog';
import { ComposeContentStep } from './ComposeContentStep';
import { ComposeReviewStep } from './ComposeReviewStep';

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
  /**
   * A banner is a flex child of that capped, scrolling pane. Without this it is
   * shrunk below its own content once the pane overflows, and Fluent leaves the
   * bar's body `overflow: visible`, so the text spills over the step beneath it
   * (capture 73: the stale review). The pane scrolls; the banner keeps its height.
   */
  banner: {
    flexShrink: 0,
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
  /**
   * The notice sent. The parent refetches the plan and closes; the composer has
   * already cleared its session entry.
   */
  readonly onNoticeSent: (result: NotificationChangeResult) => void;
}

export function ComposeNoticeDialog({
  open,
  event,
  plan,
  occurrenceDate,
  onClose,
  onDateCancelled,
  onNoticeSent,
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
  // The Content pager's page, restored with the step.
  const [page, setPage] = useState<NotificationChannel>(restored?.page ?? 'sms');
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
  /**
   * The draft's authored overrides, in the draft write's own shape: the shared
   * SMS + inbox body, the email's subject and deviating body, the WhatsApp
   * binding. From scratch the Why step fills the body and subject; from a reason
   * it stays empty until a channel is taken over on Content.
   */
  const [content, setContent] = useState<NotificationChangeAuthoredContent>(
    restored?.content ?? {},
  );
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
    readonly whatsapp?: string;
  }>({});
  const [pendingSwitch, setPendingSwitch] = useState<string | null>(null);
  const [cancelOpen, setCancelOpen] = useState(false);
  // The send: its timing, its in-flight state, and the two refusal surfaces -
  // a stale review (the refreshed draft held, not yet adopted) and a send that
  // the foot's banner names.
  const [timing, setTiming] = useState<ComposeTiming>('now');
  const [sending, setSending] = useState(false);
  const [stale, setStale] = useState<NotificationChangeDraftResult | null>(null);
  const [sendFailure, setSendFailure] = useState<WriteFailure | null>(null);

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

  // The WhatsApp page's allowlist: the church's approved template names.
  const defaultsQuery = useQuery({
    queryKey: ['notification-defaults', baseUrl],
    queryFn: ({ signal }) => getNotificationDefaults(baseUrl, token, signal),
    enabled: Boolean(token),
  });

  // The plan's reach, read at compose time from the **frozen** revision - the
  // page's own key, so an open from the page shares its cache (FR-83, Q2).
  const countsQuery = useQuery({
    queryKey: [
      'notification-frozen-preview',
      baseUrl,
      plan.template?.id,
      plan.template?.revision,
      event.id,
    ],
    queryFn: ({ signal }) =>
      previewNotificationTemplate(baseUrl, token, plan.template!.id, {
        sampleEventId: event.id,
        revision: plan.template!.revision,
        signal,
      }),
    enabled: Boolean(token) && Boolean(plan.template),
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

  // Each channel page's live control (the inbox is never suppressed - it is not
  // a delivery channel) and its state marker (FR-83; drawings 56, 58).
  const liveSuppressions = suppressionsQuery.data?.suppressions ?? [];
  const suppressionByChannel: Readonly<
    Record<NotificationChannel, NotificationSuppression | null>
  > = {
    sms: channelSuppression('sms'),
    ussd: null,
    email: channelSuppression('email'),
    whatsapp: channelSuppression('whatsapp'),
  };
  const scratchOwn = activeReasonId === null;
  const states: Readonly<Record<NotificationChannel, ComposeChannelState>> = {
    sms: composeChannelState({
      suppressed: suppressionByChannel.sms !== null,
      own: scratchOwn || content.body !== undefined,
    }),
    ussd: composeChannelState({
      suppressed: false,
      own: scratchOwn || content.body !== undefined,
    }),
    email: composeChannelState({
      suppressed: suppressionByChannel.email !== null,
      own: scratchOwn || content.email !== undefined,
    }),
    whatsapp: composeChannelState({
      suppressed: suppressionByChannel.whatsapp !== null,
      own: scratchOwn || content.whatsapp !== undefined,
    }),
  };
  const dateLine = [facts.dateLabel, facts.timeLabel, facts.venue].filter(Boolean).join(' · ');

  // The Review's own facts: the reason's `about` (the reach warning), the plan's
  // next send (the `with_plan` timing) and the page-held counts.
  const activeReason = reasons.find((candidate) => candidate.id === activeReasonId) ?? null;
  const reviewWarning = noticeReachWarning(activeReason?.about ?? null, facts.dateLabel);
  const nextSend = planNextSend(plan.instances);
  const occurrenceRow = event.occurrences.find((candidate) => candidate.date === occurrenceDate);
  const withPlan = withPlanAvailability({
    nextSendAt: nextSend?.sendAt ?? null,
    occurrenceDate,
    startTime: occurrenceRow?.startTime ?? event.startTime,
    timeZone: event.timezone,
  });
  const reviewCounts = countsQuery.data?.counts ?? null;
  // A plan whose next send has already reached this date's start cannot be
  // chosen; a `with_plan` pick made before that read landed falls back to now.
  if (timing === 'with_plan' && !withPlan.available) setTiming('now');

  function channelSuppression(
    channel: Exclude<NotificationChannel, 'ussd'>,
  ): NotificationSuppression | null {
    return (
      liveSuppressions.find(
        (suppression) =>
          suppression.revokedAt === null &&
          suppression.axis === 'channel' &&
          suppression.channel === channel,
      ) ?? null
    );
  }

  const runCompose = useCallback(
    (input: NotificationChangeDraftInput) => composeNoticeDraft(baseUrl, token, event.id, input),
    [baseUrl, token, event.id],
  );

  const runSend = useCallback(
    (input: NotificationChangeSendInput) => sendChangeNotice(baseUrl, token, event.id, input),
    [baseUrl, token, event.id],
  );

  /**
   * Every fresh compose is the step's own read, so the two send surfaces that a
   * stale review raised go with it: a re-compose after Back must not keep a
   * banner about an etag the step no longer holds (FR-83). `reviewAgain` adopts
   * a held refresh through here too, which is why it clears rather than adopts
   * the older result.
   */
  const applyComposed = useCallback((result: NotificationChangeDraftResult) => {
    setComposed(result);
    setTitle(result.title);
    setFailure(null);
    setFieldErrors({});
    setStale(null);
    setSendFailure(null);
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
            : field === 'whatsapp'
              ? { whatsapp: written.message }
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
      content: payloadFromContent(content) ?? null,
      savedAt: new Date().toISOString(),
    });
  }, [draftId, event.id, occurrenceDate, step, page, activeReasonId, reason, content, title]);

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
    const bodyProblem = noticeBodyProblem(content.body ?? '');
    if (bodyProblem) problems.body = bodyProblem;
    const subjectProblem = emailSubjectProblem(content.email?.subject ?? '');
    if (subjectProblem) problems.subject = subjectProblem;
    return problems;
  }

  /**
   * The Content step's own checks, made before the draft write so the officer
   * sees the fault on the field rather than the API's 422: the shared body, the
   * email subject, and a binding that names a template but no parameter.
   */
  function contentProblems(): {
    readonly body?: string;
    readonly subject?: string;
    readonly whatsapp?: string;
  } {
    const problems: { body?: string; subject?: string; whatsapp?: string } = {};
    if (content.body !== undefined) {
      const bodyProblem = noticeBodyProblem(content.body);
      if (bodyProblem) problems.body = bodyProblem;
    }
    if (content.email) {
      const subjectProblem = emailSubjectProblem(content.email.subject);
      if (subjectProblem) problems.subject = subjectProblem;
    }
    if (content.whatsapp) {
      const named = whatsappParameterNames(content.whatsapp.parameterMap).length;
      const bindingProblem = whatsappBindingProblem(content.whatsapp.template, named);
      if (bindingProblem) problems.whatsapp = bindingProblem;
    }
    return problems;
  }

  function draftInputFromState(): NotificationChangeDraftInput {
    const authored = payloadFromContent(content);
    if (activeReasonId !== null) {
      return {
        draftId,
        occurrenceDate,
        reasonId: activeReasonId,
        reason: reason.trim(),
        ...(authored ? { content: authored } : {}),
      };
    }
    return { draftId, occurrenceDate, content: authored ?? {} };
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
    // The fields the other mode owns are replaced, never merged: the scratch
    // draft's own body and subject go with its mode (FR-83's confirmation).
    setContent({});
    if (value === SCRATCH_OPTION_VALUE) setReason('');
  }

  /**
   * **Write this channel myself** (FR-83; drawing 58): the channel's *document*
   * text becomes the draft's own words, so a later reason edit cannot reach it.
   * The document is the one the send carries - `{{atoms}}` still unrendered -
   * and the `sample` beside it is interpolated for the first audience member;
   * copying the sample would seed one real member's first name, full name and
   * member number into a notice every member receives. SMS and the inbox share
   * one body, so either takeover writes that body and both pages read it as `own`.
   */
  function takeover(channel: NotificationChannel): void {
    if (!composed) return;
    setFailure(null);
    setFieldErrors({});

    if (channel === 'sms' || channel === 'ussd') {
      setContent((current) => ({ ...current, body: composed.document.sms.text }));
      return;
    }
    if (channel === 'email') {
      setContent((current) => ({
        ...current,
        email: { subject: composed.document.email.subject, body: composed.document.email.text },
      }));
      return;
    }
    // WhatsApp's binding is a template name and its ordered map, never prose:
    // the reason's own binding if it had one, otherwise an empty picker.
    const reasonBinding = reasons.find((candidate) => candidate.id === activeReasonId)?.content
      .whatsapp;
    setContent((current) => ({
      ...current,
      whatsapp: current.whatsapp ?? reasonBinding ?? { template: '', parameterMap: {} },
    }));
  }

  /** One field's edit clears the error it was showing; the draft keeps the rest. */
  function editContent(
    change: (current: NotificationChangeAuthoredContent) => NotificationChangeAuthoredContent,
  ): void {
    setContent(change);
    setFieldErrors((current) => ({
      ...current,
      body: undefined,
      subject: undefined,
      whatsapp: undefined,
    }));
  }

  /**
   * A Content step's forward verb - the pane's Next channel or the foot's Next -
   * checks the fields, re-issues the draft write with the same `draftId`, and only
   * then moves. A refusal stays on the page with the banner and the field.
   */
  async function composeAndMove(move: () => void): Promise<void> {
    if (composing) return;

    const problems = contentProblems();
    if (Object.keys(problems).length > 0) {
      setFieldErrors((current) => ({ ...current, ...problems }));
      if (problems.body) setPage('sms');
      else if (problems.subject) setPage('email');
      else if (problems.whatsapp) setPage('whatsapp');
      return;
    }

    setComposing(true);
    setFailure(null);
    try {
      applyComposed(await runCompose(draftInputFromState()));
      move();
    } catch (error) {
      applyRefusal(error);
    } finally {
      setComposing(false);
    }
  }

  /** The pager's forward walk: the next channel, or Review and send on the last. */
  function nextChannel(): void {
    void composeAndMove(() => {
      const at = COMPOSE_PAGE_ORDER.indexOf(page);
      const next = COMPOSE_PAGE_ORDER[at + 1];
      if (next) setPage(next);
      else setStep('review');
    });
  }

  /** The foot's Next on Content keeps the step verbs' meaning: enter Review. */
  function leaveContent(): void {
    void composeAndMove(() => setStep('review'));
  }

  /**
   * The send body: the draft id (its idempotency key), the etag the approved
   * facts answered, the **document the draft write returned** carried back
   * verbatim, and the timing. A stale review sends the words the officer read
   * with the **refreshed** etag the re-compose answered.
   */
  function sendInput(): NotificationChangeSendInput | null {
    if (!composed) return null;
    return {
      draftId,
      composeEtag: stale?.composeEtag ?? composed.composeEtag,
      occurrenceDate,
      ...(activeReasonId !== null ? { reasonId: activeReasonId, reason: reason.trim() } : {}),
      title: composed.title,
      document: composed.document,
      timing,
    };
  }

  /** `POST …/change` (FR-19, FR-83); success clears the entry and signals the parent. */
  async function send(): Promise<void> {
    if (sending) return;
    const input = sendInput();
    if (!input) return;

    setSending(true);
    setSendFailure(null);
    try {
      const result = await runSend(input);
      // The send is the only act that clears the client draft (FR-83).
      clearComposeDraft(window.sessionStorage, event.id, occurrenceDate);
      onNoticeSent(result);
      onClose();
    } catch (error) {
      await handleSendRefusal(error);
    } finally {
      setSending(false);
    }
  }

  /**
   * A refused send (the grill's mapping): a stale review re-composes the same
   * draft id and **holds** the refreshed result - the earlier draft stays on
   * screen, and the officer either sends it again (a second press, never an
   * automatic one) or presses **Review again** to adopt the refresh. A `422`
   * goes to the step and field that own it; the rest stay on Review's banner.
   */
  async function handleSendRefusal(error: unknown): Promise<void> {
    const written = writeFailure(error, 'The notice could not be sent');
    if (written.code === 'compose_stale') {
      try {
        setStale(await runCompose(draftInputFromState()));
        setFailure(null);
        setSendFailure(null);
      } catch (refreshError) {
        // The draft can no longer be composed: the officer must fix the field.
        const again = writeFailure(refreshError, 'The notice could not be composed again');
        setStale(null);
        routeToField(again);
      }
      return;
    }

    const field = refusalField(written.code);
    if (field === 'reason' || field === 'body' || field === 'whatsapp') {
      routeToField(written);
      return;
    }
    setSendFailure(written);
  }

  /** Show a refusal on the step and the field that own it. */
  function routeToField(written: WriteFailure): void {
    const field = refusalField(written.code);
    setFailure(written);
    if (field === 'reason') {
      setStep('why');
      setFieldErrors({ reason: written.message });
      return;
    }
    if (field === 'body') {
      setStep('content');
      setPage('sms');
      setFieldErrors({ body: written.message });
      return;
    }
    if (field === 'whatsapp') {
      setStep('content');
      setPage('whatsapp');
      setFieldErrors({ whatsapp: written.message });
      return;
    }
    setSendFailure(written);
  }

  /** Adopt the refreshed draft a stale review held, then send it deliberately. */
  function reviewAgain(): void {
    if (!stale) return;
    // `applyComposed` clears the held refresh with the banner it raised; the
    // explicit clear keeps the intent readable beside it.
    applyComposed(stale);
    setStale(null);
  }

  /**
   * Choosing a reason or scratch over typed text asks first (FR-83): *a switch
   * to a reason MUST ask before it replaces typed text*. `applySelection`
   * replaces the mode's own fields and drops every authored override, so the
   * question is asked whenever the pick would lose text the officer wrote - the
   * sentence when leaving a reason for scratch, and the taken-over body, email
   * or WhatsApp binding on any switch (a channel taken over counts as typed text
   * whether the switch crosses modes or not).
   */
  function selectOption(value: string): void {
    if (value === selectedValue) return;
    const losesAuthored =
      (content.body ?? '').trim().length > 0 ||
      (content.email?.subject ?? '').trim().length > 0 ||
      (content.email?.body ?? '').trim().length > 0 ||
      (content.whatsapp?.template ?? '').trim().length > 0 ||
      Object.keys(content.whatsapp?.parameterMap ?? {}).length > 0;
    const losesSentence = !isScratch && value === SCRATCH_OPTION_VALUE && reason.trim().length > 0;
    if (losesAuthored || losesSentence) {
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

  const primaryLabel = step === 'review' ? (stale ? 'Review again' : 'Send notice') : 'Next';
  const primaryDisabled =
    sending ||
    composing ||
    (step === 'why' ? !facts.cancelled : step === 'review' ? !composed : false);
  const footHint = step === 'why' && !facts.cancelled ? NEEDS_CANCELLATION : null;

  function primaryAction(): void {
    if (step === 'why') void leaveWhy();
    else if (step === 'content') leaveContent();
    else if (stale) reviewAgain();
    else void send();
  }

  return (
    <Dialog
      open={open}
      onOpenChange={(_, data) => {
        if (!data.open && !composing && !sending) onClose();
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
                  <MessageBar intent="error" className={styles.banner}>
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
                        <MessageBar intent="warning" className={styles.banner}>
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
                            value={content.email?.subject ?? ''}
                            maxLength={SUBJECT_MAX_LENGTH}
                            onChange={(_, data) => {
                              editContent((current) => ({
                                ...current,
                                email: {
                                  ...(current.email ?? { subject: '' }),
                                  subject: data.value,
                                },
                              }));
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
                            value={content.body ?? ''}
                            rows={4}
                            maxLength={BODY_MAX_LENGTH}
                            resize="vertical"
                            onChange={(_, data) => {
                              editContent((current) => ({ ...current, body: data.value }));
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
                  composed ? (
                    <ComposeContentStep
                      page={page}
                      sample={composed.sample}
                      dateLine={dateLine}
                      states={states}
                      suppressions={suppressionByChannel}
                      content={content}
                      whatsappAllowlist={whatsappTemplateAllowlist(defaultsQuery.data)}
                      includeReasonParameter={activeReasonId !== null}
                      smsMaxSegments={defaultsQuery.data?.smsMaxSegments}
                      fieldErrors={fieldErrors}
                      busy={composing}
                      onPageChange={setPage}
                      onNextChannel={nextChannel}
                      onTakeover={takeover}
                      onBodyChange={(text) => {
                        editContent((current) => ({ ...current, body: text }));
                      }}
                      onSubjectChange={(text) => {
                        editContent((current) => ({
                          ...current,
                          email: { ...(current.email ?? { subject: '' }), subject: text },
                        }));
                      }}
                      onEmailBodyChange={(text) => {
                        editContent((current) => ({
                          ...current,
                          email:
                            text === ''
                              ? { subject: current.email?.subject ?? '' }
                              : { subject: current.email?.subject ?? '', body: text },
                        }));
                      }}
                      onWhatsappChange={(binding) => {
                        editContent((current) => ({ ...current, whatsapp: binding }));
                      }}
                    />
                  ) : (
                    <Spinner size="tiny" label="Composing the notice…" />
                  )
                ) : step === 'review' ? (
                  <>
                    {stale ? (
                      <MessageBar intent="info" className={styles.banner}>
                        <MessageBarBody>
                          <MessageBarTitle>This review is stale</MessageBarTitle>
                          The draft changed after this step read it — what is counted below is the
                          earlier draft. <b>Review again</b> adopts the refreshed draft; sending
                          again reads the changed facts afresh.
                        </MessageBarBody>
                      </MessageBar>
                    ) : null}

                    {composed ? (
                      <ComposeReviewStep
                        sample={composed.sample}
                        states={states}
                        counts={reviewCounts}
                        suppressions={suppressionByChannel}
                        warning={reviewWarning}
                        smsMaxSegments={defaultsQuery.data?.smsMaxSegments}
                        timing={timing}
                        nextSendAt={nextSend?.sendAt ?? null}
                        withPlan={withPlan}
                        onTimingChange={setTiming}
                      />
                    ) : (
                      <Spinner size="tiny" label="Composing the notice…" />
                    )}

                    {sendFailure ? (
                      <MessageBar intent="error" className={styles.banner}>
                        <MessageBarBody>
                          <MessageBarTitle>{sendFailure.title}</MessageBarTitle>
                          {sendFailure.message}
                        </MessageBarBody>
                        {sendFailure.code === 'notice_conflict' ? (
                          <MessageBarActions
                            containerAction={
                              <Button
                                size="small"
                                appearance="transparent"
                                onClick={() => void send()}
                              >
                                Try again
                              </Button>
                            }
                          />
                        ) : null}
                      </MessageBar>
                    ) : null}
                  </>
                ) : null}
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
                planInForce={plan.status === 'in_force'}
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
            <Button appearance="secondary" onClick={onClose} disabled={composing || sending}>
              Close
            </Button>
            <span className={styles.footSpacer} aria-hidden="true" />
            {footHint ? <Text className={styles.footHint}>{footHint}</Text> : null}
            <Button
              appearance="secondary"
              onClick={() => setStep(step === 'review' ? 'content' : 'why')}
              disabled={step === 'why' || composing || sending}
            >
              Previous
            </Button>
            {step === 'review' && stale ? (
              <Button appearance="secondary" onClick={() => void send()} disabled={sending}>
                Send notice
              </Button>
            ) : null}
            <Button appearance="primary" onClick={primaryAction} disabled={primaryDisabled}>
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

/**
 * The content the draft write carries: the same shape the entry stores, scrubbed
 * of the facts a write cannot accept - a blank subject is not sent (the server
 * falls back to the title), and a WhatsApp binding with no template is dropped
 * (an untaken picker is not a binding). `undefined` when nothing is authored, so
 * a reason-only notice sends no `content` at all.
 */
function payloadFromContent(
  content: NotificationChangeAuthoredContent,
): NotificationChangeAuthoredContent | undefined {
  const authored: {
    body?: string;
    email?: NotificationChangeAuthoredEmail;
    whatsapp?: { template: string; parameterMap: Record<string, number> };
  } = {};

  if (content.body !== undefined) authored.body = content.body;
  if (content.email && content.email.subject.trim().length > 0) {
    authored.email =
      content.email.body !== undefined
        ? { subject: content.email.subject.trim(), body: content.email.body }
        : { subject: content.email.subject.trim() };
  }
  if (content.whatsapp && content.whatsapp.template.trim().length > 0) {
    authored.whatsapp = {
      template: content.whatsapp.template.trim(),
      parameterMap: { ...content.whatsapp.parameterMap },
    };
  }

  return Object.keys(authored).length > 0 ? authored : undefined;
}

/** The restore's draft write: same id, same facts, fresh document and etag. */
function draftInputFromEntry(entry: ComposeDraftEntry): NotificationChangeDraftInput {
  const authored = entry.content ? payloadFromContent(entry.content) : undefined;
  if (entry.reasonId !== null) {
    return {
      draftId: entry.draftId,
      occurrenceDate: entry.occurrenceDate,
      reasonId: entry.reasonId,
      reason: entry.reason.trim(),
      ...(authored ? { content: authored } : {}),
    };
  }
  return {
    draftId: entry.draftId,
    occurrenceDate: entry.occurrenceDate,
    content: authored ?? {},
  };
}
