import { DEFAULT_DATE_TIME_PREFERENCE, formatCalendarDate } from '../../format/datetime';
import { GENDER_OPTIONS, genderLabel } from '../../format/member-form';
import type { Gender } from '../../api/members';
import { reachSummary, type FlowDraft } from './declarations';
import { contactValueIn } from '../palette';

/**
 * The deterministic Quick Paste parser (AC-23). It reads labelled lines from one
 * member's pasted details, warns about lines it does not use without echoing
 * their values, and refuses a multi-member paste with a pointer at the member
 * import. It never calls a model and never writes.
 */
export interface QuickPasteResult {
  readonly draft: FlowDraft;
  readonly warnings: readonly string[];
  readonly matchedLabels: readonly string[];
  /** Present when the paste cannot start a one-member flow. */
  readonly refusal?: string;
}

const LABELS: Record<string, string> = {
  'first name': 'firstName',
  'other names': 'lastName',
  'last name': 'lastName',
  'member number': 'memberNo',
  'member no': 'memberNo',
  'date of birth': 'dob',
  dob: 'dob',
  gender: 'gender',
  'place of residence': 'placeOfResidence',
  residence: 'placeOfResidence',
  phone: 'phone',
  'phone number': 'phone',
  email: 'email',
  'email address': 'email',
  whatsapp: 'whatsapp',
  'whatsapp number': 'whatsapp',
  'guardian member number': 'guardianMemberNo',
  guardian: 'guardianMemberNo',
  'address line': 'addressLine',
  address: 'addressLine',
  'joined on': 'joinedOn',
};

function normaliseDate(value: string): string | null {
  const iso = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (iso) {
    const parsed = new Date(Date.UTC(Number(iso[1]), Number(iso[2]) - 1, Number(iso[3])));
    return parsed.toISOString().slice(0, 10) === value.trim() ? value.trim() : null;
  }
  const dmy = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(value.trim());
  if (!dmy) return null;
  const day = Number(dmy[1]);
  const month = Number(dmy[2]);
  const year = Number(dmy[3]);
  const parsed = new Date(Date.UTC(year, month - 1, day));
  return parsed.getUTCFullYear() === year &&
    parsed.getUTCMonth() === month - 1 &&
    parsed.getUTCDate() === day
    ? `${year}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`
    : null;
}

function normaliseGender(value: string): string | null {
  return (
    GENDER_OPTIONS.find(
      (option) =>
        option.value === value.trim().toLowerCase() ||
        option.label.toLowerCase() === value.trim().toLowerCase(),
    )?.value ?? null
  );
}

export function parseQuickPaste(text: string): QuickPasteResult {
  const draft: Record<string, string> = {};
  const warnings: string[] = [];
  const matchedLabels: string[] = [];
  let firstNames = 0;
  let memberNumbers = 0;

  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    const separator = line.indexOf(':');
    if (separator < 0) {
      warnings.push('Not used: a line without a label.');
      continue;
    }
    const label = line.slice(0, separator).trim().toLowerCase();
    const value = line.slice(separator + 1).trim();
    const key = LABELS[label];
    if (!key) {
      const labelShown = contactValueIn(label)
        ? 'a contact-like label'
        : line.slice(0, separator).trim();
      warnings.push(`Not used: ${labelShown} (not a member field).`);
      continue;
    }
    if (!value) continue;
    if (label === 'first name') firstNames += 1;
    if (key === 'memberNo') memberNumbers += 1;

    if (key === 'dob' || key === 'joinedOn') {
      const date = normaliseDate(value);
      if (!date) {
        warnings.push(`Not used: ${line.slice(0, separator).trim()} (not a real date).`);
        continue;
      }
      draft[key] = date;
    } else if (key === 'gender') {
      const gender = normaliseGender(value);
      if (!gender) {
        warnings.push('Not used: Gender (not a member option).');
        continue;
      }
      draft[key] = gender;
    } else {
      draft[key] = value;
    }
    matchedLabels.push(label);
  }

  // One member per flow: a repeated first name or member number is a list.
  if (firstNames > 1 || memberNumbers > 1) {
    return {
      draft,
      warnings,
      matchedLabels,
      refusal:
        'This looks like more than one member. Paste one member at a time; use the member import for a list.',
    };
  }

  return { draft, warnings, matchedLabels };
}

/** The per-declared-field rows the proposal edits, grouped as mock 19 groups them. */
export function proposalFields(draft: FlowDraft): {
  key: string;
  label: string;
  value: string;
  group: string;
}[] {
  return [
    { key: 'firstName', label: 'First name', value: draft.firstName ?? '', group: 'Name' },
    { key: 'lastName', label: 'Other names', value: draft.lastName ?? '', group: 'Name' },
    { key: 'memberNo', label: 'Member number', value: draft.memberNo ?? '', group: 'Name' },
    { key: 'dob', label: 'Date of birth', value: draft.dob ?? '', group: 'Details' },
    { key: 'gender', label: 'Gender', value: draft.gender ?? '', group: 'Details' },
    {
      key: 'placeOfResidence',
      label: 'Place of residence',
      value: draft.placeOfResidence ?? '',
      group: 'Residence',
    },
    { key: 'phone', label: 'Phone', value: draft.phone ?? '', group: 'Reach' },
    { key: 'email', label: 'Email', value: draft.email ?? '', group: 'Reach' },
    { key: 'whatsapp', label: 'WhatsApp', value: draft.whatsapp ?? '', group: 'Reach' },
    {
      key: 'guardianMemberNo',
      label: 'Guardian member number',
      value: draft.guardianMemberNo ?? '',
      group: 'Reach',
    },
    { key: 'addressLine', label: 'Address line', value: draft.addressLine ?? '', group: 'Other' },
    { key: 'joinedOn', label: 'Joined on', value: draft.joinedOn ?? '', group: 'Other' },
  ];
}

/** The proposal's four rows, with contacts masked. */
export function proposalRows(draft: FlowDraft): { key: string; label: string; value: string }[] {
  const details = [
    draft.gender ? genderLabel(draft.gender as Gender) : '',
    draft.dob ? formatCalendarDate(draft.dob, DEFAULT_DATE_TIME_PREFERENCE) : '',
  ]
    .filter(Boolean)
    .join(', ');
  return [
    {
      key: 'name',
      label: 'Name',
      value: `${[draft.firstName, draft.lastName].filter(Boolean).join(' ')}${
        draft.memberNo ? ` (${draft.memberNo})` : ''
      }`,
    },
    { key: 'details', label: 'Details', value: details },
    { key: 'residence', label: 'Residence', value: draft.placeOfResidence ?? '' },
    { key: 'reach', label: 'Reach', value: reachSummary(draft) },
  ];
}
