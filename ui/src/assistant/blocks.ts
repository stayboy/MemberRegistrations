import type { AssistantCapabilityId } from './capability-ids';

/**
 * The typed, closed client block model (decision 20). Every block carries an
 * identity, a kind, a role and a per-kind lifecycle; the renderer is a closed
 * switch over `kind`. There is no model-authored HTML, label or handler.
 */
export interface AssistantBlockBase {
  readonly id: string;
  readonly kind: AssistantBlock['kind'];
  readonly role: 'officer' | 'assistant';
}

export type AssistantTextStatus = 'complete';

export interface AssistantTextBlock extends AssistantBlockBase {
  readonly kind: 'text';
  readonly role: 'officer' | 'assistant';
  readonly status: AssistantTextStatus;
  readonly text: string;
}

export interface AssistantChoiceBlock extends AssistantBlockBase {
  readonly kind: 'choice';
  readonly role: 'assistant';
  readonly status: 'complete';
  readonly options: readonly {
    readonly capabilityId: AssistantCapabilityId;
    readonly label: string;
  }[];
}

export type ProposalStatus = 'proposed' | 'accepted' | 'dismissed';

export interface AssistantProposalField {
  readonly key: string;
  readonly label: string;
  readonly value: string;
  /** The mock's four summary groups: Name, Details, Residence, Reach, Other. */
  readonly group?: string;
}

export interface AssistantProposalSummaryRow {
  readonly label: string;
  readonly value: string;
}

export interface AssistantProposalBlock extends AssistantBlockBase {
  readonly kind: 'proposal';
  readonly role: 'assistant';
  readonly status: ProposalStatus;
  readonly source: 'quick-paste' | 'model';
  readonly title: string;
  /** Per-declared-field rows: each is editable and droppable (AC-23). */
  readonly fields: readonly AssistantProposalField[];
  /** The masked four-row review the signed mock 19 shows. */
  readonly summary: readonly AssistantProposalSummaryRow[];
  readonly warnings: readonly string[];
}

export type AssistantBlock = AssistantTextBlock | AssistantChoiceBlock | AssistantProposalBlock;

let blockSeq = 0;

export function nextBlockId(prefix: string): string {
  blockSeq += 1;
  return `${prefix}-${blockSeq}`;
}

export function textBlock(role: 'officer' | 'assistant', text: string): AssistantTextBlock {
  return { id: nextBlockId(role), kind: 'text', role, status: 'complete', text };
}

export function choiceBlock(
  options: readonly { capabilityId: AssistantCapabilityId; label: string }[],
): AssistantChoiceBlock {
  return {
    id: nextBlockId('choice'),
    kind: 'choice',
    role: 'assistant',
    status: 'complete',
    options,
  };
}

export function proposalBlock({
  fields,
  summary,
  warnings,
  title = 'Review before continuing',
}: {
  readonly fields: readonly AssistantProposalField[];
  readonly summary: readonly { label: string; value: string }[];
  readonly warnings: readonly string[];
  readonly title?: string;
}): AssistantProposalBlock {
  return {
    id: nextBlockId('proposal'),
    kind: 'proposal',
    role: 'assistant',
    status: 'proposed',
    source: 'quick-paste',
    title,
    fields,
    summary,
    warnings,
  };
}
