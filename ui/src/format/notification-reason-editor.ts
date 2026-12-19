import { ApiError, problemCode } from '../api/errors';
import type {
  NotificationChangeReason,
  NotificationChangeReasonAbout,
  NotificationChangeReasonContent,
  NotificationChangeReasonInput,
} from '../api/notification-change';
import { REASON_ABOUT_LABELS } from './notification-reasons';
import { BODY_MAX_LENGTH, SUBJECT_MAX_LENGTH } from './notification-compose';
import { smsCapViolation } from './notification-counters';
import { NOTIFICATION_BODY_VARIABLE_NAMES } from './notification-variables';

/**
 * The reason editor's own vocabulary (FR-83, AC-105; drawings 51–54, 75, 76).
 *
 * The editor holds **no event**: the previews beneath its fields are a **fixed
 * labelled sample** - the sentence, the event's values and “Sample recipient” are
 * the grill's, client-side and identical on every reason. Nothing here calls a
 * server render and nothing here carries a member's data (AC-105, grill Q4).
 *
 * The draft, its local validation and the wire payload live here so the dialog
 * draws and the tests assert the same rules; the dialog owns no spelling of its
 * own.
 */

/** The sample's values, exactly as the grill settled them (Q4). */
export const REASON_SAMPLE_VALUES: Readonly<Record<string, string>> = {
  eventName: 'Sunday Service',
  occurrenceDate: '29 Nov 2026',
  eventDate: '29 Nov 2026',
  eventEndDate: '29 Nov 2026',
  weekday: 'Sun',
  startTime: '09:00',
  endTime: '11:00',
  venue: 'Auditorium',
  churchName: 'Grace Chapel',
  firstName: 'Ada',
  fullName: 'Ada Mensah',
  memberNo: 'M-1001',
  daysToGo: '1',
  reminderNumber: '1',
  reminderCount: '1',
  periodName: '',
};

/** The sample's one sentence, substituted into `{{reason}}` last (AC-105). */
export const REASON_SAMPLE_SENTENCE =
  'Roofing work is still under way, so the auditorium is not ready.';

/** The sample recipient every preview is labelled with (AC-105). */
export const REASON_SAMPLE_RECIPIENT = 'Sample recipient';

/** The labelled sample's head, as drawing 51 draws it. */
export const REASON_SAMPLE_HEAD = 'Sunday Service · Sun 29 Nov 2026 · 09:00–11:00 · Auditorium';

/** The head's leading badge. */
export const REASON_SAMPLE_LABEL = 'Sample';

const ATOM_PATTERN = /\{\{([A-Za-z]+)\}\}/g;

/**
 * Render one template through the fixed sample. Known atoms take the sample's
 * value, `{{reason}}` is substituted **last** with the sample sentence, and an
 * unknown `{{name}}` is left exactly as written - the editor never guesses.
 */
export function interpolateReasonSample(
  template: string,
  sentence: string = REASON_SAMPLE_SENTENCE,
): string {
  return template
    .replace(ATOM_PATTERN, (whole, name: string) =>
      name === 'reason' || !Object.hasOwn(REASON_SAMPLE_VALUES, name)
        ? whole
        : REASON_SAMPLE_VALUES[name]!,
    )
    .split('{{reason}}')
    .join(sentence);
}

/** `Sample recipient · 1 segment · the cap is 3`; warns over the cap (FR-57). */
export function reasonSmsCaption(segments: number, cap?: number): string {
  if (segments === 0) return REASON_SAMPLE_RECIPIENT;
  const base = `${REASON_SAMPLE_RECIPIENT} · ${segments} segment${segments === 1 ? '' : 's'}`;
  if (cap === undefined) return base;
  return `${base} · the cap is ${cap}${smsCapViolation(segments, cap).overCap ? ' · over the cap' : ''}`;
}

/** `Sample recipient · 2 screens`; measured, never capped (AC-105). */
export function reasonInboxCaption(screens: number): string {
  return screens > 0
    ? `${REASON_SAMPLE_RECIPIENT} · ${screens} screen${screens === 1 ? '' : 's'}`
    : REASON_SAMPLE_RECIPIENT;
}

/** The email card's foot: the shell and signature are the server's (drawing 52). */
export const REASON_EMAIL_FOOT =
  'Sent to Sample recipient · reply-to the office · the shell and signature are injected';

/** The email card's signature line, from the sample's church name (drawing 52). */
export const REASON_EMAIL_SIGNATURE = 'Grace Chapel · the church office';

/**
 * The palette's tags, in the drawing's own order: the sixteen body names, then
 * the reason's sentence. Both channels' palettes offer the same set; each is
 * scoped to its own field (grill Q4, owner 2026-12-17: one click inserts at the
 * cursor).
 */
export const REASON_PLACEHOLDER_TAGS: readonly string[] = [
  ...NOTIFICATION_BODY_VARIABLE_NAMES,
  'reason',
];

/** A field the palette can write into, and the local validation's own keys. */
export type ReasonField =
  'label' | 'about' | 'body' | 'subject' | 'emailBody' | 'template' | 'parameters';

export interface PlaceholderInsert {
  readonly value: string;
  /** Where the caret lands: after the inserted tag. */
  readonly caret: number;
}

/**
 * Insert one `{{tag}}` at the caret, replacing a selection. A tag typed in the
 * middle of a word is still inserted verbatim: the officer sees it and can undo
 * it, and the palette never reflows the body around it.
 */
export function insertPlaceholderTag(
  value: string,
  tag: string,
  start: number,
  end: number,
): PlaceholderInsert {
  const tagText = `{{${tag}}}`;
  const from = Math.max(0, Math.min(start, value.length));
  const to = Math.max(from, Math.min(end, value.length));
  return {
    value: `${value.slice(0, from)}${tagText}${value.slice(to)}`,
    caret: from + tagText.length,
  };
}

/** The editor's steps, in rail order; a channel step exists only while drafted. */
export type ReasonEditorStep = 'reason' | 'email' | 'whatsapp' | 'review';

export const REASON_STEP_LABELS: Readonly<Record<ReasonEditorStep, string>> = {
  reason: 'Reason',
  email: 'Email',
  whatsapp: 'WhatsApp',
  review: 'Review',
};

export const REASON_STEP_HINTS: Readonly<Record<ReasonEditorStep, string>> = {
  reason: 'label, About, one body',
  email: 'subject, inherited body',
  whatsapp: 'approved template',
  review: 'saving does not send',
};

/** The steps the rail draws: Reason first, Review last, channels only while drafted. */
export function reasonEditorSteps(draft: {
  readonly emailDrafted: boolean;
  readonly whatsappBound: boolean;
}): readonly ReasonEditorStep[] {
  return [
    'reason',
    ...(draft.emailDrafted ? (['email'] as const) : []),
    ...(draft.whatsappBound ? (['whatsapp'] as const) : []),
    'review',
  ];
}

/** The About values in the drawing's order, with the officer's own words. */
export const REASON_ABOUT_ORDER: readonly NotificationChangeReasonAbout[] = [
  'date',
  'announce',
  'reminder',
  'starts',
  'last',
  'plan',
];

/** The body's cap is the reason schema's; the email body's is the email's. */
export const REASON_LABEL_MAX_LENGTH = 120;
export const REASON_EMAIL_BODY_MAX_LENGTH = 8000;

export interface ReasonDraft {
  readonly label: string;
  readonly about: NotificationChangeReasonAbout | '';
  readonly body: string;
  /** **Also draft email** (AC-105): the step appears only while this is ticked. */
  readonly emailDrafted: boolean;
  readonly subject: string;
  /** **Write a different body for email**: unticked, the shared body renders. */
  readonly ownsEmailBody: boolean;
  readonly emailBody: string;
  /** **Bind a WhatsApp template**: the step appears only while this is ticked. */
  readonly whatsappBound: boolean;
  readonly template: string;
  /** The ordered parameter names; the wire map is derived from their order. */
  readonly parameters: readonly string[];
}

/** A fresh draft: a create starts empty, an edit starts on the row's content. */
export function reasonDraft(reason: NotificationChangeReason | null): ReasonDraft {
  if (!reason) {
    return {
      label: '',
      about: '',
      body: '',
      emailDrafted: false,
      subject: '',
      ownsEmailBody: false,
      emailBody: '',
      whatsappBound: false,
      template: '',
      parameters: [],
    };
  }
  const email = reason.content.email;
  const whatsapp = reason.content.whatsapp;
  return {
    label: reason.label,
    about: reason.about,
    body: reason.content.body,
    emailDrafted: email !== undefined,
    subject: email?.subject ?? '',
    ownsEmailBody: email?.body !== undefined,
    emailBody: email?.body ?? '',
    whatsappBound: whatsapp !== undefined,
    template: whatsapp?.template ?? '',
    parameters: whatsapp
      ? Object.entries(whatsapp.parameterMap)
          .sort(([, left], [, right]) => left - right)
          .map(([name]) => name)
      : [],
  };
}

/**
 * Ticking a channel opens its step **empty**; unticking removes the step and
 * saves nothing for that channel, re-ticking starts it empty again (AC-105).
 */
export function reasonToggleEmail(draft: ReasonDraft, drafted: boolean): ReasonDraft {
  if (drafted === draft.emailDrafted) return draft;
  return {
    ...draft,
    emailDrafted: drafted,
    subject: '',
    ownsEmailBody: false,
    emailBody: '',
  };
}

export function reasonToggleWhatsapp(draft: ReasonDraft, bound: boolean): ReasonDraft {
  if (bound === draft.whatsappBound) return draft;
  return { ...draft, whatsappBound: bound, template: '', parameters: [] };
}

/** The email body the email renders: the officer's own, or the shared body. */
export function reasonEmailBodyText(draft: ReasonDraft): string {
  return draft.ownsEmailBody ? draft.emailBody : draft.body;
}

/** The names a WhatsApp parameter may carry: the reason's sentence, and the sixteen. */
export function reasonParameterOptions(): readonly string[] {
  return REASON_PLACEHOLDER_TAGS;
}

/** Each name's 1-based slot, closing the gaps a removal leaves. */
export function reasonParameterMap(names: readonly string[]): Record<string, number> {
  const map: Record<string, number> = {};
  names.forEach((name, index) => {
    map[name] = index + 1;
  });
  return map;
}

export interface ReasonDraftErrors {
  readonly label?: string;
  readonly about?: string;
  readonly body?: string;
  readonly subject?: string;
  readonly emailBody?: string;
  readonly template?: string;
  readonly parameters?: string;
}

const REASON_PLACEHOLDER = '{{reason}}';

/**
 * The local rules, mirroring the server's bounds: a label trimmed 1–120, an
 * About picked, a body carrying `{{reason}}`, an email subject carrying it too,
 * a deviation body non-empty at the email's own cap, and a bound template with
 * at least one ordered parameter (Q8). No segment or screen cap is claimed.
 */
export function reasonDraftProblems(draft: ReasonDraft): ReasonDraftErrors {
  const errors: { -readonly [K in keyof ReasonDraftErrors]: string } = {};

  const label = draft.label.trim();
  if (label.length === 0) errors.label = 'A label is required.';
  else if (label.length > REASON_LABEL_MAX_LENGTH)
    errors.label = `The label is ${label.length} characters; the cap is ${REASON_LABEL_MAX_LENGTH}.`;

  if (draft.about === '') errors.about = 'Choose what the reason is about.';

  if (draft.body.trim().length === 0) errors.body = 'Write the body.';
  else if (!draft.body.includes(REASON_PLACEHOLDER))
    errors.body = `The body must carry ${REASON_PLACEHOLDER}.`;
  else if (draft.body.length > BODY_MAX_LENGTH)
    errors.body = `The body is ${draft.body.length} characters; the cap is ${BODY_MAX_LENGTH}.`;

  if (draft.emailDrafted) {
    const subject = draft.subject.trim();
    if (subject.length === 0) errors.subject = 'An email subject is required.';
    else if (!draft.subject.includes(REASON_PLACEHOLDER))
      errors.subject = `The email subject must carry ${REASON_PLACEHOLDER}.`;
    else if (subject.length > SUBJECT_MAX_LENGTH)
      errors.subject = `The subject is ${subject.length} characters; the cap is ${SUBJECT_MAX_LENGTH}.`;

    if (draft.ownsEmailBody) {
      if (draft.emailBody.trim().length === 0) errors.emailBody = 'Write the email body.';
      else if (draft.emailBody.length > REASON_EMAIL_BODY_MAX_LENGTH)
        errors.emailBody = `The email body is ${draft.emailBody.length} characters; the cap is ${REASON_EMAIL_BODY_MAX_LENGTH}.`;
    }
  }

  if (draft.whatsappBound) {
    if (draft.template.trim().length === 0) errors.template = 'Choose an approved template.';
    if (draft.parameters.length === 0)
      errors.parameters = 'Add at least one parameter; the template fills them in order.';
  }

  return errors;
}

/** The step a field is drawn on, so a refusal lands where it can be repaired. */
export function reasonFieldStep(field: ReasonField): ReasonEditorStep {
  switch (field) {
    case 'subject':
    case 'emailBody':
      return 'email';
    case 'template':
    case 'parameters':
      return 'whatsapp';
    default:
      return 'reason';
  }
}

/** The step the first local problem is drawn on; null when the draft is clean. */
export function reasonProblemStep(errors: ReasonDraftErrors): ReasonEditorStep | null {
  const order: readonly ReasonField[] = [
    'label',
    'about',
    'body',
    'subject',
    'emailBody',
    'template',
    'parameters',
  ];
  const first = order.find((field) => errors[field] !== undefined);
  return first ? reasonFieldStep(first) : null;
}

/**
 * The write: one label, its About, and the channel-complete content. A channel
 * whose toggle is unticked contributes **nothing** - an unticked email sends no
 * subject, and an unticked binding sends no template, so the saved row matches
 * the steps the officer saw.
 */
export function reasonInput(draft: ReasonDraft): NotificationChangeReasonInput {
  const content: {
    body: string;
    email?: { subject: string; body?: string };
    whatsapp?: { template: string; parameterMap: Record<string, number> };
  } = { body: draft.body };

  if (draft.emailDrafted) {
    content.email = {
      subject: draft.subject.trim(),
      ...(draft.ownsEmailBody ? { body: draft.emailBody } : {}),
    };
  }
  if (draft.whatsappBound) {
    content.whatsapp = {
      template: draft.template,
      parameterMap: reasonParameterMap(draft.parameters),
    };
  }

  return {
    label: draft.label.trim(),
    about: draft.about as NotificationChangeReasonAbout,
    content: content as NotificationChangeReasonContent,
  };
}

/** The dialog's title: create names nothing, edit names the row (drawing 51). */
export function reasonEditorTitle(
  mode: 'new' | 'edit',
  reason: NotificationChangeReason | null,
): string {
  return mode === 'edit' && reason ? `Edit reason — ${reason.label}` : 'New reason';
}

/**
 * The field a save's refusal lands on, where the server names one. The
 * placeholder refusal's detail says which field lacks `{{reason}}`; a code with
 * no field stays on the dialog's banner rather than guessing.
 */
export function reasonRefusalField(error: unknown): ReasonField | null {
  const code = problemCode(error);
  if (code === 'about_invalid') return 'about';
  if (code !== 'reason_placeholder_required') return null;
  const detail =
    error instanceof ApiError && typeof error.problem?.detail === 'string'
      ? error.problem.detail
      : error instanceof Error
        ? error.message
        : '';
  return /subject/i.test(detail) ? 'subject' : 'body';
}

/** The inline sentence a refusal marks its field with. */
export function reasonRefusalMessage(field: ReasonField): string {
  if (field === 'subject') return `The email subject must carry ${REASON_PLACEHOLDER}.`;
  if (field === 'about') return 'That About value is not recognised. Choose one of the six.';
  return `The body must carry ${REASON_PLACEHOLDER}.`;
}

/** The copy the editor draws, kept beside the rules so a test asserts one spelling. */
export const REASON_EDITOR_COPY = {
  aboutNote:
    'What the sentence is about. It orders the reasons in the composer and warns at Review; it never filters, and the register never confirms it.',
  bodyNote: `The body must carry ${REASON_PLACEHOLDER}. Saving without it answers 422 reason_placeholder_required.`,
  inheritNote: 'SMS and Inbox inherit this body.',
  emailToggle: 'Also draft email',
  whatsappToggle: 'Bind a WhatsApp template',
  paletteLabel: 'Insert a placeholder',
  emailDeviation: 'Write a different body for email',
  emailDeviationNote:
    'When unticked, email renders the reason body under this subject. Ticking it reveals an email-only body with a reset back to the inherited text.',
  emailReset: 'Reset to the inherited text',
  emailBodyNote: `The email body is free text; the subject must carry ${REASON_PLACEHOLDER}.`,
  whatsappNote:
    'WhatsApp cannot take free text: the template owns the wording, and these values fill it. A template retired at the provider is refused at send time with a named reason.',
  parameterEmpty: 'Choose an approved template and add at least one parameter.',
  savingNote:
    'Saving does not send. The reason is a drafting template: a notice uses it when an officer picks it, and the notice stores the text it sends, so a later edit never rewrites history.',
  retiredNote:
    'A retired reason is not offered in the composer and still reads on every notice that used it.',
  saveLabel: 'Save reason',
  savePendingLabel: 'Saving…',
} as const;

/** The Review step's field lines, in the order drawing 54 draws them. */
export interface ReasonReviewLine {
  readonly label: string;
  readonly value: string;
}

export function reasonReviewLines(draft: ReasonDraft): readonly ReasonReviewLine[] {
  const lines: ReasonReviewLine[] = [
    { label: 'Label', value: draft.label },
    {
      label: 'About',
      value: draft.about === '' ? '' : REASON_ABOUT_LABELS[draft.about],
    },
    { label: 'Body', value: draft.body },
  ];
  if (draft.emailDrafted) {
    lines.push({ label: 'Email subject', value: draft.subject });
    if (draft.ownsEmailBody) lines.push({ label: 'Email body', value: draft.emailBody });
  }
  if (draft.whatsappBound) {
    lines.push({
      label: 'WhatsApp',
      value:
        draft.template === '' && draft.parameters.length === 0
          ? ''
          : `${draft.template} · ${draft.parameters.join(', ')}`,
    });
  }
  return lines;
}
