import {
  CALL_OUTCOME_OPTIONS,
  STILL_IN_CHURCH_OPTIONS,
  createEmptyCallForm,
  validateCall,
} from '../../format/shepherding';
import {
  GENDER_OPTIONS,
  createEmptyMemberForm,
  genderLabel,
  utcToday,
  validateMemberForm,
  validateReachability,
  type MemberFormValues,
} from '../../format/member-form';
import type { Gender } from '../../api/members';
import type { CallFormValues } from '../../format/shepherding';

/**
 * Registry-owned guided-flow declarations (decision 19). Every field, label,
 * order, validator and summary row is declared here; the generic engine and
 * `GuidedFlowBlock` render them, and the model never authors any of it.
 *
 * Only capabilities with a built owning surface and ordinary fields are guided:
 * Add a New Member -> `MemberFormPage`, Log a Call -> `LogCallDialog`.
 */
export type FlowFieldControl = 'text' | 'date' | 'gender' | 'select' | 'contact' | 'textarea';

export interface FlowField {
  readonly key: string;
  readonly label: string;
  readonly control: FlowFieldControl;
  readonly required: boolean;
  readonly help?: string;
  readonly placeholder?: string;
  readonly options?: readonly { readonly value: string; readonly label: string }[];
}

export interface FlowStep {
  readonly id: string;
  readonly title: string;
  readonly fields: readonly FlowField[];
  /** Reach: Continue stays blocked until a contact or a guardian exists. */
  readonly contactOrGuardian?: boolean;
}

/** A draft value is a string; the declaration's prefill maps it to the owning form. */
export type FlowDraft = Readonly<Record<string, string>>;

export interface FlowSummaryRow {
  readonly label: string;
  readonly value: string;
}

export interface FlowDeclaration {
  readonly capabilityId: 'add-member' | 'log-a-call';
  readonly intro: string;
  readonly steps: readonly FlowStep[];
  readonly summaryTitle: string;
  readonly openLabel: string;
  /** The note under Open, per surface; never a member-form hint on Log a Call. */
  readonly summaryHint: string;
  /** The Quick Paste pre-step exists only where the capability declares a source. */
  readonly hasQuickPaste: boolean;
  initialDraft(): FlowDraft;
  validateStep(draft: FlowDraft, stepId: string, assignedOn?: string): Record<string, string>;
  summary(draft: FlowDraft, formatDate: (value: string) => string): readonly FlowSummaryRow[];
}

const genderOptions = GENDER_OPTIONS.map((option) => ({
  value: option.value,
  label: option.label,
}));

export const ADD_MEMBER_FLOW: FlowDeclaration = {
  capabilityId: 'add-member',
  intro:
    'Let’s set up the new member. Only the required details are asked here; the rest stays in the member form.',
  summaryTitle: 'Ready to Open',
  openLabel: 'Open Member Form',
  summaryHint:
    'Opens the member form prefilled at Review; nothing is saved until you submit there.',
  hasQuickPaste: true,
  steps: [
    {
      id: 'identity',
      title: 'Identity',
      fields: [
        { key: 'firstName', label: 'First name', control: 'text', required: true },
        { key: 'lastName', label: 'Other names', control: 'text', required: true },
        {
          key: 'memberNo',
          label: 'Member number',
          control: 'text',
          required: true,
          help: '1-32 letters, digits, hyphens or underscores.',
        },
      ],
    },
    {
      id: 'personal',
      title: 'Personal',
      fields: [
        { key: 'dob', label: 'Date of birth', control: 'date', required: true },
        {
          key: 'gender',
          label: 'Gender',
          control: 'gender',
          required: true,
          options: genderOptions,
        },
        {
          key: 'placeOfResidence',
          label: 'Place of residence',
          control: 'text',
          required: true,
          placeholder: 'Tema',
        },
      ],
    },
    {
      id: 'reach',
      title: 'Reach',
      contactOrGuardian: true,
      fields: [
        { key: 'phone', label: 'Phone', control: 'contact', required: false },
        { key: 'email', label: 'Email', control: 'contact', required: false },
        { key: 'whatsapp', label: 'WhatsApp', control: 'contact', required: false },
        {
          key: 'guardianMemberNo',
          label: 'Guardian member number',
          control: 'text',
          required: false,
          help: 'Used only when no own contact is recorded.',
        },
      ],
    },
  ],
  initialDraft: () => ({
    firstName: '',
    lastName: '',
    memberNo: '',
    dob: '',
    gender: '',
    placeOfResidence: '',
    phone: '',
    email: '',
    whatsapp: '',
    guardianMemberNo: '',
    addressLine: '',
    joinedOn: '',
  }),
  validateStep: (draft, stepId) => {
    const form = asMemberForm(draft);
    const all = { ...validateMemberForm(form) };
    const keys =
      stepId === 'identity'
        ? ['memberNo', 'firstName', 'lastName']
        : stepId === 'personal'
          ? ['dob', 'gender', 'placeOfResidence']
          : stepId === 'reach'
            ? ['phone', 'email', 'whatsapp', 'guardianMemberNo']
            : [];
    const errors: Record<string, string> = {};
    for (const key of keys) {
      const message = all[key as keyof typeof all];
      if (message) errors[key] = message;
    }
    if (stepId === 'reach') {
      const reachability = validateReachability(form);
      if (reachability.guardianMemberNo) {
        errors.guardianMemberNo = 'Record a phone, email or WhatsApp number, or choose a guardian.';
      }
    }
    return errors;
  },
  summary: (draft, formatDate) => [
    {
      label: 'Name',
      value:
        [draft.firstName, draft.lastName].filter(Boolean).join(' ') +
        (draft.memberNo ? ` (${draft.memberNo})` : ''),
    },
    {
      label: 'Details',
      value: [
        draft.gender ? genderLabel(draft.gender as Gender) : '',
        draft.dob ? formatDate(draft.dob) : '',
      ]
        .filter(Boolean)
        .join(', '),
    },
    { label: 'Residence', value: draft.placeOfResidence },
    { label: 'Reach', value: reachSummary(draft) },
  ],
};

/** The Reach row: every contact is masked, never echoed. */
export function reachSummary(draft: FlowDraft): string {
  const parts: string[] = [];
  if (draft.phone?.trim()) parts.push('Phone added');
  if (draft.whatsapp?.trim()) parts.push('WhatsApp added');
  if (draft.email?.trim()) parts.push(maskEmail(draft.email));
  if (parts.length === 0 && draft.guardianMemberNo?.trim()) {
    parts.push(`Guardian ${draft.guardianMemberNo.trim()}`);
  }
  return parts.join(' · ') || 'None recorded';
}

function maskEmail(value: string): string {
  const [local, domain] = value.trim().split('@');
  if (!domain || !local) return 'Email added';
  return `${local.slice(0, 1)}***@${domain}`;
}

/** The add-member draft as the owning form's values, shared validators included. */
export function asMemberForm(draft: FlowDraft): MemberFormValues {
  return {
    ...createEmptyMemberForm(),
    memberNo: draft.memberNo ?? '',
    firstName: draft.firstName ?? '',
    lastName: draft.lastName ?? '',
    dob: draft.dob ?? '',
    gender: (draft.gender ?? '') as Gender | '',
    placeOfResidence: draft.placeOfResidence ?? '',
    addressLine: draft.addressLine ?? '',
    joinedOn: draft.joinedOn || createEmptyMemberForm().joinedOn,
    phone: draft.phone ?? '',
    email: draft.email ?? '',
    whatsapp: draft.whatsapp ?? '',
    guardianMemberNo: draft.guardianMemberNo ?? '',
  };
}

/** The handoff values the member form merges over `createEmptyMemberForm()`. */
export function toMemberPrefill(draft: FlowDraft): Partial<MemberFormValues> {
  return {
    memberNo: draft.memberNo ?? '',
    firstName: draft.firstName ?? '',
    lastName: draft.lastName ?? '',
    dob: draft.dob ?? '',
    gender: (draft.gender ?? '') as Gender | '',
    placeOfResidence: draft.placeOfResidence ?? '',
    phone: draft.phone ?? '',
    email: draft.email ?? '',
    whatsapp: draft.whatsapp ?? '',
    guardianMemberNo: draft.guardianMemberNo ?? '',
    ...(draft.addressLine ? { addressLine: draft.addressLine } : {}),
    ...(draft.joinedOn ? { joinedOn: draft.joinedOn } : {}),
  };
}

/** Log a Call: two cards, Call and Notes (decision 19), then the owning dialog. */
export const LOG_A_CALL_FLOW: FlowDeclaration = {
  capabilityId: 'log-a-call',
  intro: 'Log one call. The owning dialog reviews and submits; a correction is a new call.',
  summaryTitle: 'Ready to Log',
  openLabel: 'Open Log Call',
  summaryHint: 'Opens the log-call dialog prefilled; the dialog writes the append-only call.',
  hasQuickPaste: false,
  steps: [
    {
      id: 'call',
      title: 'Call',
      fields: [
        { key: 'calledOn', label: 'Called on', control: 'date', required: true },
        {
          key: 'outcome',
          label: 'Outcome',
          control: 'select',
          required: true,
          options: CALL_OUTCOME_OPTIONS,
        },
        {
          key: 'stillInChurch',
          label: 'Still in church',
          control: 'select',
          required: false,
          options: STILL_IN_CHURCH_OPTIONS,
          help: 'Required when the outcome is Reached.',
        },
      ],
    },
    {
      id: 'notes',
      title: 'Notes',
      fields: [
        { key: 'feedback', label: 'Feedback', control: 'textarea', required: false },
        { key: 'issue', label: 'Issue', control: 'textarea', required: false },
      ],
    },
  ],
  initialDraft: () => ({
    calledOn: utcToday(),
    outcome: '',
    stillInChurch: '',
    feedback: '',
    issue: '',
  }),
  validateStep: (draft, stepId, assignedOn) => {
    const values = {
      ...createEmptyCallForm(),
      calledOn: draft.calledOn ?? '',
      outcome: (draft.outcome ?? '') as CallFormValues['outcome'],
      stillInChurch: (draft.stillInChurch ?? '') as CallFormValues['stillInChurch'],
      feedback: draft.feedback ?? '',
      issue: draft.issue ?? '',
    };
    const all = validateCall(values, assignedOn ?? '');
    const keys =
      stepId === 'call' ? ['calledOn', 'outcome', 'stillInChurch'] : ['feedback', 'issue'];
    const errors: Record<string, string> = {};
    for (const key of keys) {
      const message = all[key as keyof typeof all];
      if (message) errors[key] = message;
    }
    return errors;
  },
  summary: (draft, formatDate) => {
    const notes = [draft.feedback, draft.issue].filter((value) => value?.trim()).length;
    return [
      { label: 'Called on', value: draft.calledOn ? formatDate(draft.calledOn) : '' },
      {
        label: 'Outcome',
        value: CALL_OUTCOME_OPTIONS.find((option) => option.value === draft.outcome)?.label ?? '',
      },
      {
        label: 'Notes',
        value: notes > 0 ? 'Notes added' : 'No notes',
      },
    ];
  },
};

export const FLOW_DECLARATIONS: readonly FlowDeclaration[] = [ADD_MEMBER_FLOW, LOG_A_CALL_FLOW];

export function flowFor(capabilityId: string): FlowDeclaration | null {
  return FLOW_DECLARATIONS.find((flow) => flow.capabilityId === capabilityId) ?? null;
}
