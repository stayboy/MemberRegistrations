import { ApiError } from '../api/errors';
import type {
  ContactInput,
  ContactKind,
  Gender,
  MemberDetail,
  MemberDetailResult,
  MemberInput,
  MemberUpdateInput,
  PresbyterTitleOption,
  SubscribeProductInput,
} from '../api/members';
import type { PaymentMode } from '../api/welfare';

/**
 * Pure form helpers for the member create/edit screen. The constraints mirror
 * `createMemberSchema` and `dateStringSchema` so the browser rejects the same
 * input the API would reject, before a request is made (FR-24).
 */

export type MemberFormField =
  | 'memberNo'
  | 'firstName'
  | 'lastName'
  | 'maidenName'
  | 'alias'
  | 'dob'
  | 'gender'
  | 'placeOfResidence'
  | 'addressLine'
  | 'joinedOn'
  | 'weddingOn'
  | 'assemblyJoinedOn'
  | 'cameFrom'
  | 'movedOutOn'
  | 'movedToAssembly'
  | 'isPresbyter'
  | 'membershipCardNo'
  | 'titleCode'
  | 'titledOn'
  | 'guardianMemberNo'
  | 'shepherdMemberNo'
  | 'shepherdAssignedOn'
  | CreateContactField
  | 'ministries'
  | 'subscriptionProductCode'
  | 'subscriptionPaidBy';

export type MemberFormErrors = Partial<Record<MemberFormField, string>>;

/** Who pays for the one create-form subscription (FR-29a). */
export type SubscriptionPaidBy = 'member' | 'church';

/** The three optional contact fields the create form offers (FR-29a). */
export type CreateContactField = 'phone' | 'email' | 'whatsapp';

/**
 * The create form's contact fields in the order FR-29a fixes, each paired with
 * the API's contact kind: the label the operator reads and the kind the request
 * carries are one entry, so neither can drift.
 */
export const CREATE_CONTACT_FIELDS: readonly {
  readonly field: CreateContactField;
  readonly kind: ContactKind;
  readonly label: string;
}[] = [
  { field: 'phone', kind: 'phone', label: 'Phone' },
  { field: 'email', kind: 'email', label: 'Email' },
  { field: 'whatsapp', kind: 'whatsapp', label: 'WhatsApp' },
];

export interface MemberFormValues {
  readonly memberNo: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly maidenName: string;
  readonly alias: string;
  readonly dob: string;
  /**
   * 2026-12-19: an explicit choice, so `''` until the officer picks one. The
   * `undisclosed` default is retired from the create form; `undisclosed` stays a
   * selectable value.
   */
  readonly gender: Gender | '';
  readonly placeOfResidence: string;
  readonly addressLine: string;
  readonly joinedOn: string;
  /** Nullable wedding date; drives wedding-anniversary member-date notices. */
  readonly weddingOn: string;
  /**
   * FR-29 membership facts. `assemblyJoinedOn` has no input any more (MR-5) but stays in
   * the model so an edit leaves an existing value untouched; blank becomes `null`.
   */
  readonly assemblyJoinedOn: string;
  readonly cameFrom: string;
  readonly movedOutOn: string;
  readonly movedToAssembly: string;
  readonly isPresbyter: boolean;
  /** MR-6: the back-office card number; blank becomes `null`. */
  readonly membershipCardNo: string;
  /** MR-11: the presbyter office and the UTC date it began; cleared with the title. */
  readonly titleCode: string;
  readonly titledOn: string;
  /** Create only: the guardian that supplies reachability (MR-38). */
  readonly guardianMemberNo: string;
  /** Create only: the shepherd chosen before the member exists (MR-9). */
  readonly shepherdMemberNo: string;
  readonly shepherdAssignedOn: string;
  /** The three optional contact fields; the create form offers them, the edit form reads them. */
  readonly phone: string;
  readonly email: string;
  readonly whatsapp: string;
  /** Create only: FR-71's ministry codes, in the order the operator picked them. */
  readonly ministries: readonly string[];
  /** Create only: the one optional subscription (FR-29a); '' means none was chosen. */
  readonly subscriptionProductCode: string;
  /** Asked only for a product whose payment mode is `either`; '' means unchosen. */
  readonly subscriptionPaidBy: SubscriptionPaidBy | '';
}

export const GENDER_OPTIONS: readonly { readonly value: Gender; readonly label: string }[] = [
  { value: 'male', label: 'Male' },
  { value: 'female', label: 'Female' },
  { value: 'other', label: 'Other' },
  { value: 'undisclosed', label: 'Undisclosed' },
];

export function genderLabel(gender: Gender): string {
  return GENDER_OPTIONS.find((option) => option.value === gender)?.label ?? 'Undisclosed';
}

const MEMBER_NO_PATTERN = /^[A-Za-z0-9][A-Za-z0-9_-]{0,31}$/;
const ISO_DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

/** Today as a UTC calendar date, the default the API applies to `joinedOn`. */
export function utcToday(now: Date = new Date()): string {
  const year = now.getUTCFullYear();
  const month = String(now.getUTCMonth() + 1).padStart(2, '0');
  const day = String(now.getUTCDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function parseCalendarDate(value: string): boolean {
  if (!ISO_DATE_PATTERN.test(value)) return false;

  const [year, month, day] = value.split('-').map(Number) as [number, number, number];
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
  );
}

function requiredText(value: string, label: string, max: number): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return `${label} is required.`;
  if (trimmed.length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
}

function optionalText(value: string, label: string, max: number): string | null {
  if (value.trim().length > max) return `${label} must be ${max} characters or fewer.`;
  return null;
}

function optionalDate(value: string, label: string): string | null {
  if (value.trim().length === 0) return null;
  return parseCalendarDate(value.trim())
    ? null
    : `${label} must be a real date in YYYY-MM-DD form.`;
}

/**
 * Mirrors the API's `contactInputSchema` and `normalizeContactValue`: an optional
 * value is at most 256 characters, an email has to look like one, and a phone or
 * WhatsApp value must carry 7 to 15 digits. Rejecting here keeps an obvious typo
 * out of the one atomic create request.
 */
function optionalContact(kind: ContactKind, value: string, label: string): string | null {
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > 256) return `${label} must be 256 characters or fewer.`;

  if (kind === 'email') {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed.toLowerCase())
      ? null
      : `${label} must be an email address.`;
  }

  const digits = trimmed.replace(/\D/g, '').replace(/^0+/, '');
  return digits.length >= 7 && digits.length <= 15
    ? null
    : `${label} must be a phone number with 7 to 15 digits.`;
}

/** The client-side mirror of the API's create/update constraints. */
export function validateMemberForm(values: MemberFormValues): MemberFormErrors {
  const errors: MemberFormErrors = {};
  const memberNo = values.memberNo.trim();

  if (memberNo.length === 0) {
    errors.memberNo = 'Member number is required.';
  } else if (!MEMBER_NO_PATTERN.test(memberNo)) {
    errors.memberNo =
      'Member number must be 1-32 characters and contain only letters, digits, hyphens or underscores.';
  }

  const firstName = requiredText(values.firstName, 'First name', 100);
  if (firstName) errors.firstName = firstName;

  const lastName = requiredText(values.lastName, 'Other names', 100);
  if (lastName) errors.lastName = lastName;

  const maidenName = optionalText(values.maidenName, 'Maiden name', 100);
  if (maidenName) errors.maidenName = maidenName;

  const alias = optionalText(values.alias, 'Alias', 100);
  if (alias) errors.alias = alias;

  // 2026-12-19: date of birth, gender and place of residence are required on the
  // create contract and on both forms' save (API AC-41, UI AC-68, AC-MR47).
  const dobValue = values.dob.trim();
  if (dobValue.length === 0) {
    errors.dob = 'Date of birth is required.';
  } else if (!parseCalendarDate(dobValue)) {
    errors.dob = 'Enter a real date of birth.';
  } else if (dobValue > utcToday()) {
    errors.dob = 'Date of birth cannot be in the future.';
  }

  if (values.gender === '') errors.gender = 'Choose a gender.';

  const placeOfResidence = requiredText(values.placeOfResidence, 'Place of residence', 200);
  if (placeOfResidence) errors.placeOfResidence = placeOfResidence;

  const addressLine = optionalText(values.addressLine, 'Address line', 300);
  if (addressLine) errors.addressLine = addressLine;

  const joinedOn = optionalDate(values.joinedOn, 'Joined on');
  if (joinedOn) errors.joinedOn = joinedOn;

  const weddingOn = optionalDate(values.weddingOn, 'Wedding on');
  if (weddingOn) errors.weddingOn = weddingOn;

  const assemblyJoinedOn = optionalDate(values.assemblyJoinedOn, 'Assembly joined');
  if (assemblyJoinedOn) errors.assemblyJoinedOn = assemblyJoinedOn;

  const cameFrom = optionalText(values.cameFrom, 'Came from', 200);
  if (cameFrom) errors.cameFrom = cameFrom;

  const movedOutOn = optionalDate(values.movedOutOn, 'Moved out');
  if (movedOutOn) errors.movedOutOn = movedOutOn;

  const movedToAssembly = optionalText(values.movedToAssembly, 'Moved to', 200);
  if (movedToAssembly) errors.movedToAssembly = movedToAssembly;

  const membershipCardNo = optionalText(values.membershipCardNo, 'Membership card number', 32);
  if (membershipCardNo) errors.membershipCardNo = membershipCardNo;

  const titledOn = optionalDate(values.titledOn, 'Titled on');
  if (titledOn) {
    errors.titledOn = titledOn;
  } else if (values.titledOn.trim().length > 0) {
    // MR-11: the date is the office's, so it cannot stand without the office.
    if (values.titleCode.trim().length === 0) {
      errors.titledOn = 'Choose a presbyter title before the date it began.';
    } else if (values.titledOn.trim() > utcToday()) {
      errors.titledOn = 'Titled on cannot be in the future.';
    }
  }

  const shepherdAssignedOn = optionalDate(values.shepherdAssignedOn, 'Shepherd assigned on');
  if (shepherdAssignedOn) errors.shepherdAssignedOn = shepherdAssignedOn;

  for (const { field, kind, label } of CREATE_CONTACT_FIELDS) {
    const contact = optionalContact(kind, values[field], label);
    if (contact) errors[field] = contact;
  }

  return errors;
}

/**
 * MR-38: a create with neither an own contact nor a guardian is refused by the API
 * with `422 no_contact_or_guardian`, and AC-MR24 wants the guardian field named, so
 * the browser answers first. The edit form cannot remove a contact, so the rule is
 * the API's there.
 */
export function validateReachability(values: MemberFormValues): MemberFormErrors {
  const hasContact = CREATE_CONTACT_FIELDS.some(({ field }) => values[field].trim().length > 0);
  if (hasContact || values.guardianMemberNo.trim().length > 0) return {};
  return {
    guardianMemberNo: 'Record a phone, email or WhatsApp number, or choose a guardian.',
  };
}

/** The three content steps and the final Review (MR-48). */
export const MEMBER_FORM_STEP_IDS = ['person', 'church', 'relationships', 'review'] as const;
export type MemberFormStep = (typeof MEMBER_FORM_STEP_IDS)[number];

export const MEMBER_FORM_STEP_LABELS: Record<MemberFormStep, string> = {
  person: 'Person and contact',
  church: 'Church and involvement',
  relationships: 'Relationships',
  review: 'Review',
};

/** The fields each step owns; Review owns everything through `validateMemberForm`. */
const STEP_FIELDS: Record<'person' | 'church', readonly MemberFormField[]> = {
  person: [
    'memberNo',
    'firstName',
    'lastName',
    'maidenName',
    'alias',
    'dob',
    'gender',
    'placeOfResidence',
    'addressLine',
    'phone',
    'email',
    'whatsapp',
  ],
  church: [
    'joinedOn',
    'weddingOn',
    'cameFrom',
    'movedOutOn',
    'movedToAssembly',
    'membershipCardNo',
    'titleCode',
    'titledOn',
    'shepherdAssignedOn',
  ],
};

/**
 * MR-48: `Next` validates only the step it leaves, and `Review` validates every
 * step. The reachability rule belongs to the Relationships step, where the caller
 * composes it because only a create enforces it.
 */
export function validateMemberStep(
  step: Exclude<MemberFormStep, 'relationships'>,
  values: MemberFormValues,
): MemberFormErrors {
  const all = validateMemberForm(values);
  if (step === 'review') return all;

  const errors: MemberFormErrors = {};
  for (const field of STEP_FIELDS[step]) {
    if (all[field]) errors[field] = all[field];
  }
  return errors;
}

/** MR-12: the picker offers the active titles the selected gender allows. */
export function titleOptionsForGender(
  titles: readonly PresbyterTitleOption[],
  gender: Gender | '',
): PresbyterTitleOption[] {
  return titles.filter(
    (title) =>
      title.active && (title.genderRestriction === null || title.genderRestriction === gender),
  );
}

/** MR-13: a held title the edited gender no longer allows is cleared, with a note. */
export function titleForbiddenByGender(
  titles: readonly PresbyterTitleOption[],
  titleCode: string,
  gender: Gender | '',
): PresbyterTitleOption | null {
  const trimmed = titleCode.trim();
  if (trimmed.length === 0) return null;
  const title = titles.find((option) => option.code === trimmed);
  if (!title) return null;
  return title.genderRestriction !== null && title.genderRestriction !== gender ? title : null;
}

/** A fresh add-mode form; `joinedOn` defaults to today in UTC. */
export function createEmptyMemberForm(joinedOn: string = utcToday()): MemberFormValues {
  return {
    memberNo: '',
    firstName: '',
    lastName: '',
    maidenName: '',
    alias: '',
    dob: '',
    gender: '',
    placeOfResidence: '',
    addressLine: '',
    joinedOn,
    weddingOn: '',
    assemblyJoinedOn: '',
    cameFrom: '',
    movedOutOn: '',
    movedToAssembly: '',
    isPresbyter: false,
    membershipCardNo: '',
    titleCode: '',
    titledOn: '',
    guardianMemberNo: '',
    shepherdMemberNo: '',
    // MR-9: the assignment defaults to today in UTC.
    shepherdAssignedOn: joinedOn,
    phone: '',
    email: '',
    whatsapp: '',
    ministries: [],
    subscriptionProductCode: '',
    subscriptionPaidBy: '',
  };
}

/**
 * Prefills edit mode from the detail DTO (FR-25). The three contact fields stay
 * blank: contacts are managed through the record's own dialog (FR-29), never by
 * an update body. Ministries, the guardian and the shepherd are immediate
 * mutations on edit, so they stay empty here too.
 */
export function fromMemberDetail(member: MemberDetail): MemberFormValues {
  return {
    memberNo: member.memberNo,
    firstName: member.firstName,
    lastName: member.lastName,
    maidenName: member.maidenName ?? '',
    alias: member.alias ?? '',
    dob: member.dob ?? '',
    gender: member.gender,
    placeOfResidence: member.placeOfResidence ?? '',
    addressLine: member.addressLine ?? '',
    joinedOn: member.joinedOn ?? '',
    weddingOn: member.weddingOn ?? '',
    assemblyJoinedOn: member.assemblyJoinedOn ?? '',
    cameFrom: member.cameFrom ?? '',
    movedOutOn: member.movedOutOn ?? '',
    movedToAssembly: member.movedToAssembly ?? '',
    isPresbyter: member.isPresbyter,
    membershipCardNo: member.membershipCardNo ?? '',
    titleCode: member.title?.code ?? '',
    titledOn: member.title?.titledOn ?? '',
    guardianMemberNo: member.guardian?.memberNo ?? '',
    shepherdMemberNo: member.shepherd?.memberNo ?? '',
    shepherdAssignedOn: member.shepherd?.assignedOn ?? '',
    phone: '',
    email: '',
    whatsapp: '',
    ministries: [],
    subscriptionProductCode: '',
    subscriptionPaidBy: '',
  };
}

/**
 * The create body's `contacts[]` (FR-29a): one row per entered value in the
 * section's own order, and no row for a blank field.
 */
export function toContactInputs(values: MemberFormValues): ContactInput[] {
  const rows: ContactInput[] = [];

  for (const { field, kind } of CREATE_CONTACT_FIELDS) {
    const value = values[field].trim();
    if (value.length > 0) rows.push({ kind, value });
  }

  return rows;
}

/**
 * The create body: optional blanks become `null`, which the API treats as an
 * explicit clear rather than an omission. Contacts and ministries ride the same
 * request (FR-29a, FR-71) and each key is absent entirely when nothing was entered.
 * The subscription never rides this body: the create contract carries none, so the
 * form follows the create with `POST …/subscriptions` (FR-29a).
 */
export function toCreatePayload(values: MemberFormValues): MemberInput {
  if (values.gender === '') {
    throw new Error('Choose a gender before submitting the member form.');
  }

  const payload: MemberInput = {
    memberNo: values.memberNo.trim(),
    firstName: values.firstName.trim(),
    lastName: values.lastName.trim(),
    maidenName: blankToNull(values.maidenName),
    alias: blankToNull(values.alias),
    dob: blankToNull(values.dob),
    gender: values.gender,
    placeOfResidence: blankToNull(values.placeOfResidence),
    addressLine: blankToNull(values.addressLine),
    joinedOn: blankToNull(values.joinedOn),
    weddingOn: blankToNull(values.weddingOn),
    assemblyJoinedOn: blankToNull(values.assemblyJoinedOn),
    cameFrom: blankToNull(values.cameFrom),
    movedOutOn: blankToNull(values.movedOutOn),
    movedToAssembly: blankToNull(values.movedToAssembly),
    isPresbyter: values.isPresbyter,
    membershipCardNo: blankToNull(values.membershipCardNo),
    titleCode: blankToNull(values.titleCode),
    titledOn: blankToNull(values.titledOn),
    guardianMemberNo: blankToNull(values.guardianMemberNo),
  };

  const contacts = toContactInputs(values);
  const withContacts = contacts.length > 0 ? { ...payload, contacts } : payload;
  const ministries = values.ministries.filter((code) => code.trim().length > 0);
  return ministries.length > 0 ? { ...withContacts, ministries } : withContacts;
}

/** The create form's one optional shepherd assignment (MR-9), or null when none was chosen. */
export function toShepherdInput(
  values: MemberFormValues,
): { officerMemberNo: string; assignedOn: string } | null {
  const officerMemberNo = values.shepherdMemberNo.trim();
  if (officerMemberNo.length === 0) return null;
  return {
    officerMemberNo,
    assignedOn: values.shepherdAssignedOn.trim() || utcToday(),
  };
}

/**
 * The create form's one optional subscription (FR-29a), or `null` when no product
 * was chosen. `paidBy` is sent only when asked, because the API resolves it for a
 * `member` or `church` product. Coverage is not offered here: a just-created member
 * has no relationships yet, and `coveredMemberNos` is optional to the route.
 */
export function toSubscriptionInput(values: MemberFormValues): SubscribeProductInput | null {
  const productCode = values.subscriptionProductCode.trim();
  if (productCode.length === 0) return null;
  return values.subscriptionPaidBy
    ? { productCode, paidBy: values.subscriptionPaidBy }
    : { productCode };
}

/**
 * A product whose payment mode is `either` needs the payer named; the API rejects
 * the body without it (`subscribeProductSchema` parses `paidBy` as optional, but the
 * repository requires it for `either`). A `member` or `church` product resolves it.
 */
export function subscriptionPayerError(
  paymentMode: PaymentMode | null,
  paidBy: MemberFormValues['subscriptionPaidBy'],
): string | null {
  if (paymentMode !== 'either') return null;
  return paidBy === '' ? 'Choose who pays for this product.' : null;
}

/** The field error for the subscription draft, empty when no product was chosen. */
export function validateSubscriptionDraft(
  values: MemberFormValues,
  paymentMode: PaymentMode | null,
): MemberFormErrors {
  if (values.subscriptionProductCode.trim().length === 0) return {};
  const message = subscriptionPayerError(paymentMode, values.subscriptionPaidBy);
  return message ? { subscriptionPaidBy: message } : {};
}

/**
 * The edit body sends only changed fields, so an untouched form never bumps the
 * row version and unrelated concurrent edits are not clobbered.
 */
export function toUpdatePayload(
  values: MemberFormValues,
  original: MemberFormValues,
): MemberUpdateInput {
  const next = toCreatePayload(values);
  const base = toCreatePayload({ ...original, memberNo: next.memberNo });
  const payload: MemberUpdateInput = {};

  if (next.firstName !== base.firstName) payload.firstName = next.firstName;
  if (next.lastName !== base.lastName) payload.lastName = next.lastName;
  if (next.maidenName !== base.maidenName) payload.maidenName = next.maidenName;
  if (next.alias !== base.alias) payload.alias = next.alias;
  if (next.dob !== base.dob) payload.dob = next.dob;
  if (next.gender !== base.gender) payload.gender = next.gender;
  if (next.placeOfResidence !== base.placeOfResidence) {
    payload.placeOfResidence = next.placeOfResidence;
  }
  if (next.addressLine !== base.addressLine) payload.addressLine = next.addressLine;
  if (next.joinedOn !== base.joinedOn) payload.joinedOn = next.joinedOn;
  if (next.weddingOn !== base.weddingOn) payload.weddingOn = next.weddingOn;
  if (next.assemblyJoinedOn !== base.assemblyJoinedOn) {
    payload.assemblyJoinedOn = next.assemblyJoinedOn;
  }
  if (next.cameFrom !== base.cameFrom) payload.cameFrom = next.cameFrom;
  if (next.movedOutOn !== base.movedOutOn) payload.movedOutOn = next.movedOutOn;
  if (next.movedToAssembly !== base.movedToAssembly) {
    payload.movedToAssembly = next.movedToAssembly;
  }
  if (next.isPresbyter !== base.isPresbyter) payload.isPresbyter = next.isPresbyter;
  if (next.membershipCardNo !== base.membershipCardNo) {
    payload.membershipCardNo = next.membershipCardNo;
  }

  // MR-11/MR-13: a cleared title clears its date server-side, so only the title rides the
  // body then. A changed title that is kept carries the date too when the date moved, so a
  // title and a date edited together are not silently split.
  if (next.titleCode !== base.titleCode) {
    payload.titleCode = next.titleCode;
    if ((next.titleCode ?? '').trim().length > 0 && next.titledOn !== base.titledOn) {
      payload.titledOn = next.titledOn;
    }
  } else if (next.titledOn !== base.titledOn) {
    payload.titledOn = next.titledOn;
  }

  return payload;
}

/** The kept edit re-applied to the freshly loaded record (FR-26). */
export interface KeptMemberForm {
  readonly values: MemberFormValues;
  /** The freshly read ETag; `null` only when the gateway did not expose it. */
  readonly etag: string | null;
}

/**
 * Copy-after-reload for a lost-update conflict: the server's latest detail
 * supplies the ETag, the immutable member number and every field the operator
 * did not touch, while the kept values win for the editable fields. The result
 * is always a complete form, so no field is left undefined.
 */
export function mergeKeptValues(
  latest: MemberDetailResult,
  kept: Partial<MemberFormValues>,
): KeptMemberForm {
  const base = fromMemberDetail(latest.member);

  return {
    values: {
      memberNo: base.memberNo,
      firstName: kept.firstName ?? base.firstName,
      lastName: kept.lastName ?? base.lastName,
      maidenName: kept.maidenName ?? base.maidenName,
      alias: kept.alias ?? base.alias,
      dob: kept.dob ?? base.dob,
      gender: kept.gender ?? base.gender,
      placeOfResidence: kept.placeOfResidence ?? base.placeOfResidence,
      addressLine: kept.addressLine ?? base.addressLine,
      joinedOn: kept.joinedOn ?? base.joinedOn,
      weddingOn: kept.weddingOn ?? base.weddingOn,
      assemblyJoinedOn: kept.assemblyJoinedOn ?? base.assemblyJoinedOn,
      cameFrom: kept.cameFrom ?? base.cameFrom,
      movedOutOn: kept.movedOutOn ?? base.movedOutOn,
      movedToAssembly: kept.movedToAssembly ?? base.movedToAssembly,
      isPresbyter: kept.isPresbyter ?? base.isPresbyter,
      membershipCardNo: kept.membershipCardNo ?? base.membershipCardNo,
      titleCode: kept.titleCode ?? base.titleCode,
      titledOn: kept.titledOn ?? base.titledOn,
      guardianMemberNo: kept.guardianMemberNo ?? base.guardianMemberNo,
      shepherdMemberNo: kept.shepherdMemberNo ?? base.shepherdMemberNo,
      shepherdAssignedOn: kept.shepherdAssignedOn ?? base.shepherdAssignedOn,
      phone: kept.phone ?? base.phone,
      email: kept.email ?? base.email,
      whatsapp: kept.whatsapp ?? base.whatsapp,
      ministries: kept.ministries ?? base.ministries,
      subscriptionProductCode: kept.subscriptionProductCode ?? base.subscriptionProductCode,
      subscriptionPaidBy: kept.subscriptionPaidBy ?? base.subscriptionPaidBy,
    },
    etag: latest.etag,
  };
}

export function isConflictError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 409;
}

/**
 * The update route uses the same `conflict` code for a stale `If-Match` and for
 * business rules such as clearing a presbyter who still shepherds. Only the
 * former is a lost-update conflict.
 */
export function isStaleConflictError(error: unknown): boolean {
  return isConflictError(error) && /etag|modified since/i.test((error as ApiError).message);
}

export function isNotFoundError(error: unknown): boolean {
  return error instanceof ApiError && error.status === 404;
}

/**
 * A `409` on create is the duplicate-member-number signal, so the message
 * belongs on the member-number field rather than a generic banner (AC-13).
 */
export function memberNoConflictMessage(error: unknown): string | null {
  if (!isConflictError(error)) return null;
  const detail = (error as ApiError).message.trim();
  return detail || 'A member with this member number already exists.';
}

/**
 * The API's own normalisation (`normalizeContactValue`), so a quoted value in a
 * 409 finds its field - and, in the contacts dialog, its owner among the rows the
 * `contact` filter returned (FR-78, AC-54).
 */
export function contactValueKey(kind: ContactKind, value: string): string {
  const trimmed = value.trim();
  if (kind === 'email') return trimmed.toLowerCase();
  return trimmed.replace(/\D/g, '').replace(/^0+/, '');
}

/**
 * The create is atomic, so a contact value that already belongs to another
 * member fails the whole request with a `409` naming the value (FR-29a). That
 * message belongs against the field it names; every other entered value stays
 * in the form, because nothing was created and nothing is reset. A `409` that
 * names no entered contact is the member-number duplicate, handled by
 * `memberNoConflictMessage`.
 */
export function contactConflictErrors(
  error: unknown,
  values: MemberFormValues,
): MemberFormErrors | null {
  if (!isConflictError(error)) return null;
  const detail = (error as ApiError).message.trim();
  const quoted = /"([^"]+)"/.exec(detail)?.[1];
  if (!quoted) return null;

  const hit = CREATE_CONTACT_FIELDS.find(({ field, kind }) => {
    const entered = values[field].trim();
    return entered.length > 0 && contactValueKey(kind, entered) === contactValueKey(kind, quoted);
  });
  if (!hit) return null;

  const errors: MemberFormErrors = {};
  errors[hit.field] = detail;
  return errors;
}
