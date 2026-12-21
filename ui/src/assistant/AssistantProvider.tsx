import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useQueryClient } from '@tanstack/react-query';
import { useSession } from '../auth/SessionProvider';
import { listMembers, type MemberSummary } from '../api/members';
import type { CallFormValues } from '../format/shepherding';
import { MEMBER_FORM_STEP_LABELS, utcToday } from '../format/member-form';
import { capabilityById, type AssistantCapability } from './capabilities';
import type { AssistantCapabilityId } from './capability-ids';
import { choiceBlock, proposalBlock, textBlock, type AssistantBlock } from './blocks';
import { matchPalette, contactValueIn } from './palette';
import { routeDescriptor, routePatternForPath } from './routes';
import { selectSidebarWorkflows, type SidebarSelection } from './selector';
import type { AssistantPageContext } from './types';
import { usePagePublishedContext } from './page-context';
import { useAssistantHandoff } from './handoff';
import {
  ADD_MEMBER_FLOW,
  LOG_A_CALL_FLOW,
  flowFor,
  toMemberPrefill,
  type FlowDraft,
} from './flow/declarations';
import {
  advanceFlow,
  backFlow,
  failFlow,
  setFlowField as setFlowFieldState,
  startFlow,
  type AssistantFlowState,
} from './flow/engine';
import { parseQuickPaste, proposalFields, proposalRows } from './flow/paste';
import { getMemberShepherding } from '../api/members';

export interface AssistantLogCallDialog {
  readonly assignmentId: string;
  readonly memberName: string;
  readonly assignedOn: string;
  readonly initial: Partial<CallFormValues>;
}

interface AssistantContextValue {
  readonly enabled: boolean;
  readonly open: boolean;
  readonly blocks: readonly AssistantBlock[];
  readonly flow: AssistantFlowState | null;
  /** Add a New Member's Quick Paste pre-step is open; Step 1 is not yet shown. */
  readonly pasteStage: boolean;
  /** Increments each time the pre-step opens, so a stale paste text is never reused. */
  readonly pasteToken: number;
  readonly proposal: ReturnType<typeof proposalBlock> | null;
  readonly selectedCapabilityId: string | null;
  readonly sidebar: SidebarSelection;
  readonly pageContext: AssistantPageContext | null;
  readonly routePattern: string | null;
  readonly contactGuard: string | null;
  readonly memberSearch: {
    readonly loading: boolean;
    readonly items: readonly MemberSummary[];
    readonly error: string | null;
  };
  readonly logCallDialog: AssistantLogCallDialog | null;
  readonly announcement: string;
  readonly composerFocusNonce: number;
  openPanel(): void;
  closePanel(): void;
  runCapability(id: string): void;
  submitComposer(text: string): void;
  quickPaste(text: string): void;
  /** Quick Paste's Start Fresh: begin Step 1 with an empty draft. */
  startFreshPaste(): void;
  acceptProposal(): void;
  dismissProposal(): void;
  updateProposalField(key: string, value: string): void;
  dropProposalField(key: string): void;
  setFlowField(key: string, value: string): void;
  advanceActiveFlow(): void;
  backActiveFlow(): void;
  cancelActiveFlow(): void;
  openFlowSurface(): 'opened' | 'failed';
  retryActiveFlow(): void;
  editFlowAnswers(): void;
  closeContactGuard(): void;
  closeLogCall(): void;
  logCallLogged(): void;
  openMember(memberNo: string): void;
  registerLauncher(element: HTMLElement | null): void;
  focusComposer(): void;
}

const AssistantContext = createContext<AssistantContextValue | null>(null);

export function useAssistant(): AssistantContextValue {
  const value = useContext(AssistantContext);
  if (!value) throw new Error('useAssistant must be used inside AssistantProvider');
  return value;
}

/** The live route answer, including the placeholder/dev/unbuilt refusal (AC-20). */
function pageExplanation(routePattern: string | null): string {
  const descriptor = routeDescriptor(routePattern);
  if (!descriptor) {
    return 'This page is not in the assistant’s built route directory, so it has no page explanation.';
  }
  if (
    descriptor.pageKind === 'placeholder' ||
    descriptor.pageKind === 'dev' ||
    descriptor.pageKind === 'unbuilt'
  ) {
    return `${descriptor.label} is not available yet. No assistant action is offered for it.`;
  }
  return `This is ${descriptor.label}. ${descriptor.purpose}`;
}

/** The reply copy per capability; deterministic, no model and no member PII. */
function replyFor(capability: AssistantCapability, context: AssistantPageContext | null): string {
  switch (capability.id) {
    case 'verify-membership':
      return `${context?.displayLabel ?? 'This member'} has a contact that is not yet proven. Verification sends a code to an owned contact; the member enters it on the acceptance page, and the proof is recorded on that contact. Start the send from the member’s Actions menu → Verify membership. No code is shown here.`;
    case 'revoke-verification':
      return 'The confirmation withdraws every contact proof and the officer confirmation for this member. It opens the member’s own dialog; nothing is withdrawn from here.';
    case 'assign-shepherd':
      return 'The assign-shepherd dialog holds the officer and the assignment date. This resolves the current assignment first and opens that dialog; the dialog writes.';
    case 'archive-member':
      return 'Archiving ends the record without erasing it; the confirmation names the member and keeps the history. The member’s own dialog completes it.';
    case 'restore-member':
      return 'Restoring returns an archived member to the register. The confirmation opens from the member record; nothing changes until it is confirmed.';
    case 'manage-contacts':
      return 'The contacts dialog owns every add, edit and remove. Changing a contact clears its verification proof, so a proof is never stale.';
    case 'add-subscription':
      return 'Subscriptions live on the member’s Welfare & Services tab. Open the record and use Add subscription there; the tab owns the form.';
    case 'edit-member':
      return 'The edit form owns the save. It requires the member number, both names, date of birth, gender and place of residence.';
    case 'find-member':
      return 'Type a name or member number in the composer and I will search the register. I return at most three matches.';
    case 'find-by-contact':
      return 'The contact lookup opens in its own dialog. The value stays in memory there and is never shown in this transcript.';
    case 'find-archived-member':
      return 'Search the archived records by name or member number on the Archived page.';
    case 'help-complete-form':
      return 'Only these are required: member number, first name and other names, date of birth, an explicit gender choice, and place of residence. A member with no own contact also needs a guardian.';
    case 'explain-guardian':
      return 'A member with no own phone, email or WhatsApp value needs a guardian, so the record stays reachable. Choose the guardian on the Relationships step; the form validates it.';
    case 'save-and-open-member':
      return 'Save creates the member and opens the record. I never submit the form for you; Save is the only commit.';
    case 'explain-archive-purge':
      return 'Archiving keeps the record and its history and can be reversed. Purge erases the person’s data and cannot be reversed; it needs the member number typed in its own dialog.';
    case 'change-date-format':
      return 'The date and time format is a preference on Settings; open Date and time there.';
    case 'change-appearance':
      return 'Appearance and theme are preferences on Settings; open Appearance there.';
    case 'sign-out':
      return 'Sign out from the account menu in the top bar. Nothing signs you out from here.';
    case 'member-notifications':
      return 'The member’s notification drawer opens on Inbox; it is read-only.';
    case 'what-is-not-built-yet':
      return 'This page or action is not available yet. No assistant action is offered for it.';
    case 'what-is-this-page':
      return 'This page belongs to the register. Ask for one of its suggested workflows and I will explain or open it.';
    case 'explain-page-actions':
      return 'The page’s actions are the ones listed in the sidebar block. Each one opens or explains its own surface; none writes from here.';
    case 'find-related-page':
      return 'Use the section menu to reach the related page; I only navigate to pages that are built.';
    default:
      return capability.purpose;
  }
}

export function AssistantProvider({
  children,
  enabled,
  sidebarOrder,
}: {
  children: ReactNode;
  enabled: boolean;
  /** The R3 seam over the curated order (R4 persists it per route). */
  sidebarOrder?: Readonly<Record<string, readonly string[]>>;
}) {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const { baseUrl, session } = useSession();
  const token = session?.token ?? '';
  const published = usePagePublishedContext();
  const handoff = useAssistantHandoff();

  const [open, setOpen] = useState(false);
  const [blocks, setBlocks] = useState<readonly AssistantBlock[]>([]);
  const [flow, setFlow] = useState<AssistantFlowState | null>(null);
  const [proposal, setProposal] = useState<ReturnType<typeof proposalBlock> | null>(null);
  const [pasteStage, setPasteStage] = useState(false);
  const [pasteToken, setPasteToken] = useState(0);
  const [selectedCapabilityId, setSelectedCapabilityId] = useState<string | null>(null);
  const [contactGuard, setContactGuard] = useState<string | null>(null);
  const [memberSearch, setMemberSearch] = useState<{
    loading: boolean;
    items: readonly MemberSummary[];
    error: string | null;
  }>({ loading: false, items: [], error: null });
  const [logCallDialog, setLogCallDialog] = useState<AssistantLogCallDialog | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const [composerFocusNonce, setComposerFocusNonce] = useState(0);
  const launcherRef = useRef<HTMLElement | null>(null);
  const searchSeq = useRef(0);
  const flowRef = useRef<AssistantFlowState | null>(null);
  const pasteStageRef = useRef(false);
  useEffect(() => {
    flowRef.current = flow;
    pasteStageRef.current = pasteStage;
  }, [flow, pasteStage]);
  // The resolved assignment for the direct-mounted LogCallDialog.
  const logAssignmentId = useRef<string | null>(null);
  const logAssignmentOn = useRef<string | null>(null);

  const routePattern = routePatternForPath(location.pathname);
  const pageContext = published?.context ?? null;
  const sidebar = useMemo(
    () =>
      selectSidebarWorkflows({
        routePattern: routePattern ?? '',
        context: pageContext,
        orderOverride: routePattern ? sidebarOrder?.[routePattern] : undefined,
      }),
    [routePattern, pageContext, sidebarOrder],
  );

  const append = useCallback((block: AssistantBlock) => {
    setBlocks((current) => [...current, block]);
  }, []);

  const say = useCallback(
    (text: string) => {
      append(textBlock('assistant', text));
      setAnnouncement(text);
    },
    [append],
  );

  const closePanel = useCallback(() => {
    searchSeq.current += 1;
    setOpen(false);
    setBlocks([]);
    setFlow(null);
    setProposal(null);
    setPasteStage(false);
    setSelectedCapabilityId(null);
    setContactGuard(null);
    setMemberSearch({ loading: false, items: [], error: null });
    setLogCallDialog(null);
    setAnnouncement('');
    // AC-17: closing clears the transcript and the draft; the launcher gets focus.
    launcherRef.current?.focus();
  }, []);

  const openPanel = useCallback(() => {
    setOpen(true);
    setComposerFocusNonce((nonce) => nonce + 1);
  }, []);

  const focusComposer = useCallback(() => {
    setComposerFocusNonce((nonce) => nonce + 1);
  }, []);

  const cancelActiveFlow = useCallback(() => {
    setPasteStage(false);
    setProposal(null);
    setFlow(null);
    say('Flow cancelled. Nothing was saved.');
  }, [say]);

  // A route change keeps the transcript but cancels an active flow (AC-17).
  const pathname = location.pathname;
  const previousPath = useRef(pathname);
  useEffect(() => {
    if (previousPath.current === pathname) return;
    previousPath.current = pathname;
    if (flowRef.current?.status === 'active' || pasteStageRef.current) {
      setFlow(null);
      setPasteStage(false);
      setProposal(null);
      setBlocks((current) => [
        ...current,
        textBlock('assistant', 'Flow cancelled. Nothing was saved.'),
      ]);
      setAnnouncement('Flow cancelled. Nothing was saved.');
    }
  }, [pathname]);

  const startGuidedFlow = useCallback(
    (declaration: typeof ADD_MEMBER_FLOW | typeof LOG_A_CALL_FLOW) => {
      setPasteStage(false);
      setProposal(null);
      setFlow(startFlow(declaration));
      setSelectedCapabilityId(declaration.capabilityId);
      say(declaration.intro);
      setComposerFocusNonce((nonce) => nonce + 1);
    },
    [say],
  );

  const openSurface = useCallback(
    (capability: AssistantCapability) => {
      append(textBlock('assistant', replyFor(capability, pageContext)));
      const surfaceId = capability.surfaceId;
      const opener = surfaceId ? published?.openers[surfaceId] : undefined;
      if (opener) {
        opener(focusComposer);
        setAnnouncement(`${capability.label} opened.`);
        return;
      }
      // No owning surface on this page: say where the action lives instead of faking one.
      say(
        'That action’s own surface is not on this page. Open the member record and use its Actions menu.',
      );
    },
    [append, focusComposer, published, pageContext, say],
  );

  const resolveLogCall = useCallback(
    async (context: AssistantPageContext) => {
      if (!context.memberNo || !token) {
        setFlow(failFlow(startFlow(LOG_A_CALL_FLOW)));
        say('The member record is not loaded yet, so the call cannot start.');
        return;
      }
      try {
        const shepherding = await getMemberShepherding(baseUrl, token, context.memberNo);
        if (!shepherding.shepherd) {
          say('This member has no shepherd assigned, so a call cannot be logged yet.');
          append(choiceBlock([{ capabilityId: 'assign-shepherd', label: 'Assign Shepherd' }]));
          setAnnouncement('Assign Shepherd is available.');
          return;
        }
        logAssignmentId.current = shepherding.shepherd.assignmentId;
        logAssignmentOn.current = shepherding.shepherd.assignedOn;
        startGuidedFlow(LOG_A_CALL_FLOW);
        setAnnouncement('Log a Call started.');
      } catch {
        setFlow(failFlow(startFlow(LOG_A_CALL_FLOW)));
        say('The current assignment could not be read. The call was not started.');
      }
    },
    [append, baseUrl, token, say, startGuidedFlow],
  );

  const runCapability = useCallback(
    (id: string) => {
      const capability = capabilityById(id);
      if (!capability) return;
      setOpen(true);
      append(textBlock('officer', capability.preprompt));
      if (flow?.status === 'active' || pasteStage) {
        // One active flow at a time: a new suggestion offers finish or cancel.
        say(
          'A flow is active. Finish it or choose Cancel Flow first; the open card keeps your answers.',
        );
        return;
      }
      setSelectedCapabilityId(capability.id);

      if (capability.unavailable) {
        say(`${capability.label} is not available yet.`);
        setComposerFocusNonce((nonce) => nonce + 1);
        return;
      }
      if (capability.id === 'add-member') {
        // Quick Paste is the pre-step: no Step 1 card until the officer accepts
        // the proposal or chooses Start Fresh (decision 19/26, mock 19).
        setPasteStage(true);
        setPasteToken((token) => token + 1);
        setFlow(null);
        setProposal(null);
        setComposerFocusNonce((nonce) => nonce + 1);
        return;
      }
      if (capability.id === 'log-a-call') {
        if (!pageContext) {
          say('This member’s record is still loading.');
          return;
        }
        void resolveLogCall(pageContext);
        return;
      }
      if (capability.id === 'find-by-contact') {
        setContactGuard('');
        say(replyFor(capability, pageContext));
        return;
      }
      if (capability.tier === 'high' || capability.kind === 'open-surface') {
        if (capability.surfaceId) {
          openSurface(capability);
          return;
        }
      }
      if (capability.kind === 'navigate') {
        if (capability.id === 'edit-member' && pageContext?.memberNo) {
          navigate(`/members/${encodeURIComponent(pageContext.memberNo)}/edit`);
          say('The edit form is open. It saves from its own Save button.');
          return;
        }
        say(replyFor(capability, pageContext));
        setComposerFocusNonce((nonce) => nonce + 1);
        return;
      }
      if (capability.kind === 'read') {
        say(replyFor(capability, pageContext));
        setComposerFocusNonce((nonce) => nonce + 1);
        return;
      }
      // explain
      if (capability.id === 'help-complete-form') {
        const step = new URLSearchParams(location.search).get('step') as
          keyof typeof MEMBER_FORM_STEP_LABELS | null;
        const label =
          step && MEMBER_FORM_STEP_LABELS[step]
            ? MEMBER_FORM_STEP_LABELS[step]
            : 'Person and contact';
        say(
          `The active step is ${label}. Required here: member number, first name and other names, date of birth, gender and place of residence; a member with no own contact also needs a guardian.`,
        );
        setComposerFocusNonce((nonce) => nonce + 1);
        return;
      }
      say(
        capability.id === 'what-is-this-page'
          ? pageExplanation(routePattern)
          : replyFor(capability, pageContext),
      );
      setComposerFocusNonce((nonce) => nonce + 1);
      if (capability.id === 'verify-membership') {
        append(
          textBlock('assistant', 'This explains the workflow only; nothing is sent from here.'),
        );
      }
    },
    [
      append,
      flow,
      pasteStage,
      navigate,
      openSurface,
      pageContext,
      resolveLogCall,
      routePattern,
      say,
      location.search,
    ],
  );

  const searchMembers = useCallback(
    async (query: string) => {
      if (!token) return;
      searchSeq.current += 1;
      const seq = searchSeq.current;
      setMemberSearch({ loading: true, items: [], error: null });
      try {
        const page = await listMembers(baseUrl, token, { q: query, limit: 3 });
        if (seq !== searchSeq.current) return;
        setMemberSearch({ loading: false, items: page.items.slice(0, 3), error: null });
        setAnnouncement(
          page.items.length === 0 ? 'No member matches that search.' : 'Members found.',
        );
      } catch (error) {
        if (seq !== searchSeq.current) return;
        setMemberSearch({
          loading: false,
          items: [],
          error: error instanceof Error && error.message ? error.message : 'The search failed.',
        });
      }
    },
    [baseUrl, token],
  );

  const submitComposer = useCallback(
    (text: string) => {
      const value = text.trim();
      if (!value) return;
      setOpen(true);
      const contact = contactValueIn(value);
      // The contact guard runs before the value could enter the transcript: the
      // officer bubble names the intent, never the value.
      append(textBlock('officer', contact ? 'Find a member by a contact value.' : value));
      setMemberSearch({ loading: false, items: [], error: null });

      // Inside an active flow (including Quick Paste) the composer is workflow-scoped.
      // `What Is This Page?` is the page-scope escape; every other capability is refused
      // until the officer finishes or cancels.
      if (flow?.status === 'active' || pasteStage) {
        const activeMatch = matchPalette({ text: value, routePattern, context: pageContext });
        if (
          activeMatch.kind === 'capability' &&
          activeMatch.capability.id === 'what-is-this-page'
        ) {
          say(pageExplanation(routePattern));
          setAnnouncement(pageExplanation(routePattern));
          return;
        }
        say('A flow is active. Finish or cancel it first; the fields on the card are the answers.');
        return;
      }

      const result = matchPalette({ text: value, routePattern, context: pageContext });
      switch (result.kind) {
        case 'contact':
          setContactGuard(result.value);
          say(
            'That looks like a contact value. It opens the contact lookup and is not shown here.',
          );
          return;
        case 'capability':
          runCapability(result.capability.id);
          return;
        case 'choices':
          append(
            choiceBlock(
              result.capabilities.map((capability) => ({
                capabilityId: capability.id as AssistantCapabilityId,
                label: capability.label,
              })),
            ),
          );
          setAnnouncement('Choose one of the matching workflows.');
          return;
        case 'member-search':
          void searchMembers(result.query);
          return;
        case 'refusal':
          say(result.message);
          return;
      }
    },
    [append, flow, pasteStage, pageContext, routePattern, runCapability, say, searchMembers],
  );

  const quickPaste = useCallback(
    (text: string) => {
      const parsed = parseQuickPaste(text);
      if (parsed.refusal) {
        say(parsed.refusal);
        return;
      }
      const draft = { ...ADD_MEMBER_FLOW.initialDraft(), ...parsed.draft } as FlowDraft;
      setProposal(
        proposalBlock({
          fields: proposalFields(draft),
          summary: proposalRows(draft),
          warnings: parsed.warnings,
        }),
      );
      setAnnouncement('Details found. Review before continuing.');
    },
    [say],
  );

  const acceptProposal = useCallback(() => {
    if (!proposal) return;
    // Every kept per-field row is applied; a dropped row is absent, so its draft
    // value stays empty. The officer confirms before the flow starts.
    const applied: FlowDraft = { ...ADD_MEMBER_FLOW.initialDraft() };
    const mutable = applied as Record<string, string>;
    for (const field of proposal.fields) mutable[field.key] = field.value;
    setProposal(null);
    setPasteStage(false);
    setFlow({ ...startFlow(ADD_MEMBER_FLOW), draft: applied });
    setSelectedCapabilityId('add-member');
    say(ADD_MEMBER_FLOW.intro);
    setAnnouncement('Details accepted.');
  }, [proposal, say]);

  const startFreshPaste = useCallback(() => {
    // Start Fresh begins Step 1 with an empty draft; nothing from the paste rides.
    setPasteStage(false);
    setProposal(null);
    setFlow(startFlow(ADD_MEMBER_FLOW));
    setSelectedCapabilityId('add-member');
    say(ADD_MEMBER_FLOW.intro);
    setAnnouncement('Add a New Member started.');
  }, [say]);

  const dismissProposal = useCallback(() => {
    setProposal(null);
    setAnnouncement('Details discarded.');
  }, []);

  const updateProposalField = useCallback((key: string, value: string) => {
    setProposal((current) =>
      current
        ? {
            ...current,
            fields: current.fields.map((field) =>
              field.key === key ? { ...field, value } : field,
            ),
          }
        : current,
    );
  }, []);

  const dropProposalField = useCallback((key: string) => {
    setProposal((current) =>
      current
        ? { ...current, fields: current.fields.filter((field) => field.key !== key) }
        : current,
    );
  }, []);

  const setFlowField = useCallback((key: string, value: string) => {
    setFlow((current) => (current ? setFlowFieldState(current, key, value) : current));
  }, []);

  const advanceActiveFlow = useCallback(() => {
    const declaration = flow ? flowFor(flow.capabilityId) : null;
    if (!flow || !declaration) return;
    const assignedOn =
      flow.capabilityId === 'log-a-call' ? (logAssignmentOn.current ?? undefined) : undefined;
    const next = advanceFlow(declaration, flow, assignedOn);
    setFlow(next);
    if (Object.keys(next.errors).length > 0) {
      setAnnouncement('Check the highlighted fields before continuing.');
      return;
    }
    if (next.status === 'complete') {
      setAnnouncement('All steps done.');
      return;
    }
    if (next.stepIndex !== flow.stepIndex) {
      const title = declaration.steps[next.stepIndex]?.title ?? '';
      setAnnouncement(`Step ${next.stepIndex + 1} of ${declaration.steps.length}: ${title}`);
    }
  }, [flow]);

  const backActiveFlow = useCallback(() => {
    if (!flow) return;
    const declaration = flowFor(flow.capabilityId);
    const next = backFlow(flow, declaration?.steps.length ?? 1);
    setFlow(next);
    const title = declaration?.steps[next.stepIndex]?.title ?? '';
    setAnnouncement(`Step ${next.stepIndex + 1} of ${declaration?.steps.length ?? 1}: ${title}`);
  }, [flow]);

  const editFlowAnswers = useCallback(() => {
    if (!flow) return;
    const declaration = flowFor(flow.capabilityId);
    setFlow({ ...flow, status: 'active', stepIndex: 0, errors: {} });
    const title = declaration?.steps[0]?.title ?? '';
    setAnnouncement(`Step 1 of ${declaration?.steps.length ?? 1}: ${title}`);
  }, [flow]);

  const retryActiveFlow = useCallback(() => {
    if (!flow) return;
    if (flow.capabilityId === 'log-a-call') {
      setFlow(null);
      if (pageContext) void resolveLogCall(pageContext);
      return;
    }
    const declaration = flowFor(flow.capabilityId);
    if (declaration) startGuidedFlow(declaration);
  }, [flow, pageContext, resolveLogCall, startGuidedFlow]);

  const openFlowSurface = useCallback((): 'opened' | 'failed' => {
    if (!flow) return 'failed';
    const declaration = flowFor(flow.capabilityId);
    if (!declaration) return 'failed';
    try {
      if (declaration.capabilityId === 'add-member') {
        const values = toMemberPrefill(flow.draft) as Readonly<Record<string, string>>;
        handoff.begin('add-member', values);
        navigate('/members/new?step=review');
        setFlow(null);
        say(
          'The member form is open prefilled at Review. Nothing is saved until you submit there.',
        );
        return 'opened';
      }
      if (!pageContext?.memberNo || !logAssignmentId.current) {
        say(
          'The member record or its assignment is not available, so the log-call dialog cannot open.',
        );
        return 'failed';
      }
      // Resolve the assignment again only to name the dialog's identity; the flow
      // already resolved it when it started.
      setLogCallDialog({
        assignmentId: logAssignmentId.current,
        memberName: pageContext.displayLabel ?? 'This member',
        assignedOn: logAssignmentOn.current ?? utcToday(),
        initial: {
          calledOn: flow.draft.calledOn ?? '',
          outcome: (flow.draft.outcome ?? '') as CallFormValues['outcome'],
          stillInChurch: (flow.draft.stillInChurch ?? '') as CallFormValues['stillInChurch'],
          feedback: flow.draft.feedback ?? '',
          issue: flow.draft.issue ?? '',
        },
      });
      setAnnouncement('The log-call dialog is open.');
      return 'opened';
    } catch {
      // The panel owns the inline failure copy; no second sentence in the thread.
      return 'failed';
    }
  }, [flow, handoff, navigate, pageContext, say]);

  // Keep the assignment ids captured when the flow starts.
  useEffect(() => {
    if (flow?.capabilityId !== 'log-a-call' || !pageContext?.memberNo || !token) return;
    let active = true;
    void getMemberShepherding(baseUrl, token, pageContext.memberNo)
      .then((shepherding) => {
        if (!active) return;
        logAssignmentId.current = shepherding.shepherd?.assignmentId ?? null;
        logAssignmentOn.current = shepherding.shepherd?.assignedOn ?? null;
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [flow?.capabilityId, pageContext?.memberNo, baseUrl, token]);

  const openMember = useCallback(
    (memberNo: string) => {
      navigate(`/members/${encodeURIComponent(memberNo)}`);
    },
    [navigate],
  );

  const value = useMemo<AssistantContextValue>(
    () => ({
      enabled,
      open,
      blocks,
      flow,
      pasteStage,
      pasteToken,
      proposal,
      selectedCapabilityId,
      sidebar,
      pageContext,
      routePattern,
      contactGuard,
      memberSearch,
      logCallDialog,
      announcement,
      composerFocusNonce,
      openPanel,
      closePanel,
      runCapability,
      submitComposer,
      quickPaste,
      startFreshPaste,
      acceptProposal,
      dismissProposal,
      updateProposalField,
      dropProposalField,
      setFlowField,
      advanceActiveFlow,
      backActiveFlow,
      editFlowAnswers,
      retryActiveFlow,
      cancelActiveFlow,
      openFlowSurface,
      closeContactGuard: () => setContactGuard(null),
      closeLogCall: () => {
        setLogCallDialog(null);
        setAnnouncement('The call dialog closed.');
        focusComposer();
      },
      logCallLogged: () => {
        void queryClient.invalidateQueries({ queryKey: ['member', baseUrl] });
        void queryClient.invalidateQueries({ queryKey: ['shepherding', baseUrl] });
        setLogCallDialog(null);
        setFlow(null);
        say('The call was logged.');
        focusComposer();
      },
      openMember,
      registerLauncher: (element) => {
        launcherRef.current = element;
      },
      focusComposer,
    }),
    [
      enabled,
      open,
      blocks,
      flow,
      pasteStage,
      pasteToken,
      proposal,
      selectedCapabilityId,
      sidebar,
      pageContext,
      routePattern,
      contactGuard,
      memberSearch,
      logCallDialog,
      announcement,
      composerFocusNonce,
      openPanel,
      closePanel,
      runCapability,
      submitComposer,
      quickPaste,
      startFreshPaste,
      acceptProposal,
      dismissProposal,
      updateProposalField,
      dropProposalField,
      setFlowField,
      advanceActiveFlow,
      backActiveFlow,
      editFlowAnswers,
      retryActiveFlow,
      cancelActiveFlow,
      openFlowSurface,
      openMember,
      focusComposer,
      queryClient,
      baseUrl,
      say,
    ],
  );

  return <AssistantContext.Provider value={value}>{children}</AssistantContext.Provider>;
}
