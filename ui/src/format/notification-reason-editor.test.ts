import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/errors';
import type { NotificationChangeReason } from '../api/notification-change';
import {
  REASON_EDITOR_COPY,
  REASON_PLACEHOLDER_TAGS,
  REASON_SAMPLE_HEAD,
  REASON_SAMPLE_SENTENCE,
  REASON_STEP_LABELS,
  interpolateReasonSample,
  insertPlaceholderTag,
  reasonDraft,
  reasonDraftProblems,
  reasonEditorSteps,
  reasonEditorTitle,
  reasonFieldStep,
  reasonInboxCaption,
  reasonInput,
  reasonProblemStep,
  reasonRefusalField,
  reasonRefusalMessage,
  reasonReviewLines,
  reasonSmsCaption,
  reasonToggleEmail,
  reasonToggleWhatsapp,
} from './notification-reason-editor';

/**
 * The reason editor's rules (FR-83, AC-105; drawings 51–54, 75, 76): the fixed
 * sample, the channel toggles that decide which steps exist, the payload a save
 * sends, and the local rules that mirror the server's bounds.
 */

function reason(overrides: Partial<NotificationChangeReason> = {}): NotificationChangeReason {
  return {
    id: 'reason-weather',
    label: 'Cancellation - weather',
    about: 'date',
    content: {
      body: 'Sunday Service on {{occurrenceDate}} is cancelled. {{reason}} Grace Chapel.',
      email: { subject: 'Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}' },
      whatsapp: {
        template: 'service_cancelled_v1',
        parameterMap: { eventName: 1, occurrenceDate: 2, reason: 3 },
      },
    },
    usedInCount: 12,
    retiredAt: null,
    createdBy: 'A. Mensah',
    createdAt: '2026-11-01T09:00:00.000Z',
    updatedBy: 'A. Mensah',
    updatedAt: '2026-12-03T10:00:00.000Z',
    ...overrides,
  };
}

const BODY = 'Sunday Service on {{occurrenceDate}} is cancelled. {{reason}} Grace Chapel.';

describe('the reason editor’s fixed sample', () => {
  it('interpolates the sample values and substitutes the sentence last', () => {
    expect(interpolateReasonSample(BODY)).toBe(
      'Sunday Service on 29 Nov 2026 is cancelled. Roofing work is still under way, so the auditorium is not ready. Grace Chapel.',
    );
    expect(
      interpolateReasonSample('Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}'),
    ).toBe(
      'Cancelled: Sunday Service on 29 Nov 2026 - Roofing work is still under way, so the auditorium is not ready.',
    );
  });

  it('carries the grill’s own head and leaves an unknown name as written', () => {
    expect(REASON_SAMPLE_HEAD).toBe('Sunday Service · Sun 29 Nov 2026 · 09:00–11:00 · Auditorium');
    expect(interpolateReasonSample('{{fullName}} ({{memberNo}}) {{nickname}}')).toBe(
      'Ada Mensah (M-1001) {{nickname}}',
    );
    // The sentence is substituted last, so a brace inside it is never re-read.
    expect(interpolateReasonSample('{{reason}}', 'Kept {{eventName}} as written')).toBe(
      'Kept {{eventName}} as written',
    );
    expect(REASON_SAMPLE_SENTENCE).toBe(
      'Roofing work is still under way, so the auditorium is not ready.',
    );
  });

  it('measures the counts it captions, warning against the cap it is given', () => {
    expect(reasonSmsCaption(1)).toBe('Sample recipient · 1 segment');
    expect(reasonSmsCaption(2)).toBe('Sample recipient · 2 segments');
    expect(reasonSmsCaption(0)).toBe('Sample recipient');
    expect(reasonInboxCaption(1)).toBe('Sample recipient · 1 screen');
    expect(reasonInboxCaption(2)).toBe('Sample recipient · 2 screens');
    // AC-64 (observe-first, 2026-12-19): the SMS count warns against the cap;
    // the screen count still claims none.
    expect(reasonSmsCaption(4, 3)).toBe(
      'Sample recipient · 4 segments · the cap is 3 · over the cap',
    );
    expect(reasonSmsCaption(2, 3)).toBe('Sample recipient · 2 segments · the cap is 3');
    expect(reasonSmsCaption(4, undefined)).not.toMatch(/cap/i);
    expect(reasonInboxCaption(6)).not.toMatch(/cap/i);
  });

  it('offers the sixteen body names then the reason, in the drawings’ order', () => {
    expect(REASON_PLACEHOLDER_TAGS).toHaveLength(17);
    expect(REASON_PLACEHOLDER_TAGS[0]).toBe('firstName');
    expect(REASON_PLACEHOLDER_TAGS[16]).toBe('reason');
  });
});

describe('the palette’s insertion', () => {
  it('inserts at the caret and lands the caret after the tag', () => {
    const inserted = insertPlaceholderTag('Sunday Service is cancelled.', 'reason', 7, 7);
    expect(inserted.value).toBe('Sunday {{reason}}Service is cancelled.');
    expect(inserted.caret).toBe(7 + '{{reason}}'.length);
  });

  it('replaces a selection and clamps a caret outside the text', () => {
    expect(insertPlaceholderTag('Hello world', 'venue', 6, 11)).toEqual({
      value: 'Hello {{venue}}',
      caret: 6 + '{{venue}}'.length,
    });
    expect(insertPlaceholderTag('abc', 'venue', 99, 120)).toEqual({
      value: 'abc{{venue}}',
      caret: 3 + '{{venue}}'.length,
    });
    expect(insertPlaceholderTag('', 'venue', 0, 0).value).toBe('{{venue}}');
  });
});

describe('the editor’s steps', () => {
  it('draws Reason first and Review last, with a step only for a drafted channel', () => {
    expect(reasonEditorSteps({ emailDrafted: false, whatsappBound: false })).toEqual([
      'reason',
      'review',
    ]);
    expect(reasonEditorSteps({ emailDrafted: true, whatsappBound: false })).toEqual([
      'reason',
      'email',
      'review',
    ]);
    expect(reasonEditorSteps({ emailDrafted: false, whatsappBound: true })).toEqual([
      'reason',
      'whatsapp',
      'review',
    ]);
    expect(reasonEditorSteps({ emailDrafted: true, whatsappBound: true })).toEqual([
      'reason',
      'email',
      'whatsapp',
      'review',
    ]);
    expect(REASON_STEP_LABELS.review).toBe('Review');
  });

  it('removes a channel’s content when unticked and starts it empty when re-ticked', () => {
    const seeded = reasonDraft(reason());
    expect(seeded.subject).toBe('Cancelled: {{eventName}} on {{occurrenceDate}} - {{reason}}');
    expect(seeded.parameters).toEqual(['eventName', 'occurrenceDate', 'reason']);

    const unticked = reasonToggleEmail(seeded, false);
    expect(unticked.emailDrafted).toBe(false);
    expect(unticked.subject).toBe('');
    expect(unticked.emailBody).toBe('');

    const reticked = reasonToggleEmail(unticked, true);
    expect(reticked.emailDrafted).toBe(true);
    expect(reticked.subject).toBe('');

    const unbound = reasonToggleWhatsapp(reticked, false);
    expect(unbound.template).toBe('');
    expect(unbound.parameters).toEqual([]);
    expect(reasonToggleWhatsapp(unbound, true).template).toBe('');
  });
});

describe('the reason draft’s payload', () => {
  it('a create sends one label, its About and only the drafted channels', () => {
    const draft = {
      ...reasonDraft(null),
      label: '  Weather  ',
      about: 'date' as const,
      body: BODY,
    };
    expect(reasonInput(draft)).toEqual({
      label: 'Weather',
      about: 'date',
      content: { body: BODY },
    });
  });

  it('an email without the deviation sends the subject alone', () => {
    const draft = {
      ...reasonDraft(null),
      label: 'Weather',
      about: 'date' as const,
      body: BODY,
      emailDrafted: true,
      subject: ' Cancelled: {{reason}} ',
    };
    expect(reasonInput(draft).content).toEqual({
      body: BODY,
      email: { subject: 'Cancelled: {{reason}}' },
    });
  });

  it('the deviation sends the email body, and the binding its ordered map', () => {
    const draft = {
      ...reasonDraft(null),
      label: 'Weather',
      about: 'plan' as const,
      body: BODY,
      emailDrafted: true,
      subject: '{{reason}}',
      ownsEmailBody: true,
      emailBody: 'Sunday Service is cancelled. {{reason}} Reply if you need a lift.',
      whatsappBound: true,
      template: 'service_cancelled_v1',
      parameters: ['eventName', 'reason'],
    };
    expect(reasonInput(draft)).toEqual({
      label: 'Weather',
      about: 'plan',
      content: {
        body: BODY,
        email: {
          subject: '{{reason}}',
          body: 'Sunday Service is cancelled. {{reason}} Reply if you need a lift.',
        },
        whatsapp: {
          template: 'service_cancelled_v1',
          parameterMap: { eventName: 1, reason: 2 },
        },
      },
    });
  });

  it('an edit of a retired reason carries no retirement field', () => {
    const retired = reason({ retiredAt: '2026-10-09T10:00:00.000Z' });
    const draft = reasonDraft(retired);
    const input = reasonInput(draft);
    expect(Object.keys(input).sort()).toEqual(['about', 'content', 'label']);
    expect(draft).toMatchObject({
      label: 'Cancellation - weather',
      about: 'date',
      emailDrafted: true,
      ownsEmailBody: false,
      whatsappBound: true,
    });
  });
});

describe('the editor’s local rules', () => {
  const valid = {
    ...reasonDraft(null),
    label: 'Cancellation - weather',
    about: 'date' as const,
    body: BODY,
  };

  it('accepts a complete reason with both channels unticked', () => {
    expect(reasonDraftProblems(valid)).toEqual({});
  });

  it('names each missing field on its own step', () => {
    const empty = reasonDraftProblems(reasonDraft(null));
    expect(empty.label).toBe('A label is required.');
    expect(empty.about).toBe('Choose what the reason is about.');
    expect(empty.body).toBe('Write the body.');
    expect(reasonProblemStep(empty)).toBe('reason');

    const noPlaceholder = reasonDraftProblems({ ...valid, body: 'Sunday Service is cancelled.' });
    expect(noPlaceholder.body).toBe('The body must carry {{reason}}.');

    const email = reasonDraftProblems({ ...valid, emailDrafted: true, subject: '' });
    expect(email.subject).toBe('An email subject is required.');
    expect(reasonProblemStep(email)).toBe('email');

    const emailNoReason = reasonDraftProblems({
      ...valid,
      emailDrafted: true,
      subject: 'A cancellation',
    });
    expect(emailNoReason.subject).toBe('The email subject must carry {{reason}}.');

    const deviation = reasonDraftProblems({
      ...valid,
      emailDrafted: true,
      subject: '{{reason}}',
      ownsEmailBody: true,
      emailBody: '   ',
    });
    expect(deviation.emailBody).toBe('Write the email body.');
    // The deviation body is free text; only the server's cap applies.
    expect(
      reasonDraftProblems({
        ...valid,
        emailDrafted: true,
        subject: '{{reason}}',
        ownsEmailBody: true,
        emailBody: 'No placeholder here.',
      }),
    ).toEqual({});
  });

  it('caps the label, the body and the email body at the server’s sizes', () => {
    expect(reasonDraftProblems({ ...valid, label: 'a'.repeat(121) }).label).toBe(
      'The label is 121 characters; the cap is 120.',
    );
    expect(reasonDraftProblems({ ...valid, label: 'a'.repeat(120) }).label).toBeUndefined();
    expect(reasonDraftProblems({ ...valid, body: `${'a'.repeat(4000)}{{reason}}` }).body).toBe(
      'The body is 4010 characters; the cap is 4000.',
    );
    expect(
      reasonDraftProblems({
        ...valid,
        emailDrafted: true,
        subject: '{{reason}}',
        ownsEmailBody: true,
        emailBody: 'a'.repeat(8001),
      }).emailBody,
    ).toBe('The email body is 8001 characters; the cap is 8000.');
  });

  it('requires a template and one parameter when the WhatsApp step is bound', () => {
    const bound = reasonDraftProblems({ ...valid, whatsappBound: true, template: '' });
    expect(bound.template).toBe('Choose an approved template.');
    expect(bound.parameters).toBe('Add at least one parameter; the template fills them in order.');
    expect(reasonProblemStep(bound)).toBe('whatsapp');
    expect(
      reasonDraftProblems({
        ...valid,
        whatsappBound: true,
        template: 'service_cancelled_v1',
        parameters: ['reason'],
      }),
    ).toEqual({});
  });
});

describe('a save’s refusal', () => {
  it('lands on the field the server names', () => {
    const bodyRefusal = new ApiError(422, 'The body must carry {{reason}}', {
      code: 'reason_placeholder_required',
      detail: 'The body must carry {{reason}}',
    });
    expect(reasonRefusalField(bodyRefusal)).toBe('body');
    expect(reasonRefusalMessage('body')).toBe('The body must carry {{reason}}.');

    const subjectRefusal = new ApiError(422, 'The email subject must carry {{reason}}', {
      code: 'reason_placeholder_required',
      detail: 'The email subject must carry {{reason}}',
    });
    expect(reasonRefusalField(subjectRefusal)).toBe('subject');
    expect(reasonFieldStep('subject')).toBe('email');

    const aboutRefusal = new ApiError(422, 'about: must be one of', { code: 'about_invalid' });
    expect(reasonRefusalField(aboutRefusal)).toBe('about');
    expect(reasonRefusalField(new ApiError(422, 'other', { code: 'validation_error' }))).toBeNull();
    expect(reasonRefusalField(new Error('transport'))).toBeNull();
  });
});

describe('the dialog’s copy', () => {
  it('titles a create and an edit, naming the row', () => {
    expect(reasonEditorTitle('new', null)).toBe('New reason');
    expect(reasonEditorTitle('edit', reason())).toBe('Edit reason — Cancellation - weather');
  });

  it('draws the review’s lines in the drawing’s order', () => {
    const draft = reasonDraft(reason());
    expect(reasonReviewLines(draft).map((line) => line.label)).toEqual([
      'Label',
      'About',
      'Body',
      'Email subject',
      'WhatsApp',
    ]);
    expect(reasonReviewLines(draft)[1]!.value).toBe('One date');
    expect(reasonReviewLines(draft)[4]!.value).toBe(
      'service_cancelled_v1 · eventName, occurrenceDate, reason',
    );
    expect(reasonReviewLines(draft)[3]!.value).toContain('{{reason}}');
  });

  it('carries the retired note and no un-retire wording', () => {
    expect(REASON_EDITOR_COPY.retiredNote).toBe(
      'A retired reason is not offered in the composer and still reads on every notice that used it.',
    );
    expect(REASON_EDITOR_COPY.savingNote).toMatch(/^Saving does not send\./);
  });
});
