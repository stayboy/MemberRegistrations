import type { FlowDeclaration, FlowDraft } from './declarations';

/**
 * The deterministic guided-flow engine (AC-23): step editing, inline validation
 * from the declaration's shared validators, back, and the completed summary.
 * Progress is client state only (`Step X of Y`); no agent plan or reasoning
 * block exists.
 */
export type FlowStatus = 'active' | 'complete' | 'cancelled' | 'error';

export interface AssistantFlowState {
  readonly capabilityId: FlowDeclaration['capabilityId'];
  readonly stepIndex: number;
  readonly draft: FlowDraft;
  readonly status: FlowStatus;
  readonly errors: Readonly<Record<string, string>>;
}

export function startFlow(declaration: FlowDeclaration): AssistantFlowState {
  return {
    capabilityId: declaration.capabilityId,
    stepIndex: 0,
    draft: declaration.initialDraft(),
    status: 'active',
    errors: {},
  };
}

export function setFlowField(
  state: AssistantFlowState,
  key: string,
  value: string,
): AssistantFlowState {
  return {
    ...state,
    draft: { ...state.draft, [key]: value },
    errors: { ...state.errors, [key]: '' },
  };
}

export function flowStep(declaration: FlowDeclaration, state: AssistantFlowState) {
  return declaration.steps[Math.min(state.stepIndex, declaration.steps.length - 1)]!;
}

export function isFinalStep(declaration: FlowDeclaration, state: AssistantFlowState): boolean {
  return state.stepIndex >= declaration.steps.length - 1;
}

/** Continue: validate the current step, then advance or complete. */
export function advanceFlow(
  declaration: FlowDeclaration,
  state: AssistantFlowState,
  assignedOn?: string,
): AssistantFlowState {
  const step = flowStep(declaration, state);
  const errors = declaration.validateStep(state.draft, step.id, assignedOn);
  if (Object.keys(errors).length > 0) return { ...state, status: 'active', errors };
  if (isFinalStep(declaration, state)) {
    return { ...state, status: 'complete', errors: {} };
  }
  return { ...state, stepIndex: state.stepIndex + 1, errors: {} };
}

/** Back never validates; from the summary it returns to the last step. */
export function backFlow(state: AssistantFlowState, stepCount = 1): AssistantFlowState {
  if (state.status === 'complete') {
    return { ...state, status: 'active', stepIndex: Math.max(0, stepCount - 1), errors: {} };
  }
  return { ...state, stepIndex: Math.max(0, state.stepIndex - 1), errors: {} };
}

export function cancelFlowState(state: AssistantFlowState): AssistantFlowState {
  return { ...state, status: 'cancelled', errors: {} };
}

/** A client-side failure (for example a missing assignment read) marks the flow errored. */
export function failFlow(state: AssistantFlowState): AssistantFlowState {
  return { ...state, status: 'error' };
}

/** The Reach card's Continue rule: at least one contact or a guardian. */
export function hasReach(draft: FlowDraft): boolean {
  return ['phone', 'email', 'whatsapp', 'guardianMemberNo'].some(
    (key) => (draft[key] ?? '').trim().length > 0,
  );
}
