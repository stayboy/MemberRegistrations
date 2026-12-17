import { describe, expect, it } from 'vitest';
import { ApiError } from '../api/errors';
import { writeFailure } from './write-errors';

/**
 * FR-42g/AC-64: the banner is chosen by the problem+json `code`, not by the
 * message text. Two failures with the same status and different codes must not
 * be told the same thing, and an unknown code keeps the surface's own title.
 */
describe('writeFailure', () => {
  it('titles each event write code by its code, whatever the message says', () => {
    expect(
      writeFailure(new ApiError(409, 'Anything at all', { code: 'event_draft' }), 'Fallback'),
    ).toMatchObject({ title: 'The event is still a draft', message: 'Anything at all' });
    expect(
      writeFailure(new ApiError(409, 'Anything at all', { code: 'recurrence' }), 'Fallback'),
    ).toMatchObject({
      title: 'This event has no recurrence to change',
      message: 'Anything at all',
    });
    expect(
      writeFailure(new ApiError(409, 'Anything at all', { code: 'status' }), 'Fallback'),
    ).toMatchObject({ title: 'The API refused this status change', message: 'Anything at all' });
    expect(
      writeFailure(
        new ApiError(409, 'The event has history', { code: 'recurrence_locked' }),
        'Fallback',
      ),
    ).toMatchObject({ title: 'The schedule cannot change', message: 'The event has history' });
  });

  it('titles the Active offerings list’s two refusals by their codes', () => {
    expect(
      writeFailure(
        new ApiError(409, 'The event has ended', { code: 'event_not_active' }),
        'The offering was not attached',
      ),
    ).toMatchObject({
      title: 'The event does not accept offerings',
      message: 'The event has ended',
    });
    expect(
      writeFailure(
        new ApiError(409, 'Already attached', { code: 'offering_already_attached' }),
        'The offering was not attached',
      ),
    ).toMatchObject({ title: 'This offering is already attached', message: 'Already attached' });
  });

  it('titles the Mutes & blocks lift’s own refusals by their codes', () => {
    expect(
      writeFailure(
        new ApiError(409, 'The mute has already been lifted', { code: 'preference_not_live' }),
        'The preference was not lifted',
      ),
    ).toMatchObject({
      title: 'That preference has already ended',
      message: 'The mute has already been lifted',
    });
    expect(
      writeFailure(
        new ApiError(422, 'kinds narrow an event mute only', { code: 'invalid_mute_narrowing' }),
        'The preference was not saved',
      ),
    ).toMatchObject({
      title: 'Only an event mute can name which alerts',
      message: 'kinds narrow an event mute only',
    });
    expect(
      writeFailure(
        new ApiError(422, 'kinds must name at least one kind', { code: 'invalid_kinds' }),
        'The preference was not saved',
      ),
    ).toMatchObject({
      title: 'Choose at least one alert to mute',
      message: 'kinds must name at least one kind',
    });
  });

  it('titles the notification template save’s eight refusal codes', () => {
    const saveCodes: readonly [string, string][] = [
      ['body_not_allowed', 'This message cannot carry a change notice'],
      ['unknown_variable', 'A body uses a variable the message cannot fill'],
      ['template_empty', 'A message body is empty'],
      ['slot_override_invalid', 'A slot override does not match its slot'],
      ['inbox_without_sms', 'The inbox body needs an SMS body beside it'],
      ['unknown_target', 'That Applies-to target cannot be used yet'],
      ['template_revision_stale', 'The draft moved since you opened it'],
      ['if_match_required', 'This template needs a fresh read before saving'],
    ];
    for (const [code, title] of saveCodes) {
      expect(writeFailure(new ApiError(422, 'server detail', { code }), 'Fallback')).toEqual({
        title,
        message: 'server detail',
        code,
      });
    }
  });

  it('titles publish’s incompleteness refusals', () => {
    expect(writeFailure(new ApiError(422, 'no body', { code: 'no_content' }), 'Fallback')).toEqual({
      title: 'This template has no message to send',
      message: 'no body',
      code: 'no_content',
    });
    expect(
      writeFailure(new ApiError(422, 'no slots', { code: 'template_schedule_empty' }), 'Fallback'),
    ).toEqual({
      title: 'Add at least one slot before publishing',
      message: 'no slots',
      code: 'template_schedule_empty',
    });
  });

  it('titles the publish door’s six refusal codes and their repair pointers', () => {
    const titles: readonly [string, string][] = [
      ['no_matching_template', 'No matching template'],
      ['template_not_ready', 'No template is ready'],
      ['template_archived', 'The matching template is archived'],
      ['template_ambiguous', 'Several templates match this event'],
      ['acknowledgement_required', 'Type the count to confirm'],
      ['event_has_no_future_occurrence', 'No future occurrence to notify'],
    ];
    for (const [code, title] of titles) {
      expect(writeFailure(new ApiError(422, 'server detail', { code }), 'Fallback')).toMatchObject({
        title,
        message: 'server detail',
        code,
      });
    }

    // The three template failures repair on Templates; the event's own fact has
    // no other surface, so it names the cause without a destination (drawing 32).
    for (const code of ['no_matching_template', 'template_not_ready', 'template_archived']) {
      const failure = writeFailure(new ApiError(422, 'server detail', { code }), 'Fallback');
      expect(failure.repair).toMatchObject({
        label: 'Open templates',
        to: '/notifications/templates',
      });
    }
    const noOccurrence = writeFailure(
      new ApiError(422, 'server detail', { code: 'event_has_no_future_occurrence' }),
      'Fallback',
    );
    expect(noOccurrence.repair?.to).toBeUndefined();
    expect(noOccurrence.repair?.sentence).toMatch(/add a future date/);
  });

  it('titles the reason editor’s two refusal codes', () => {
    expect(
      writeFailure(
        new ApiError(422, 'The body must carry {{reason}}', {
          code: 'reason_placeholder_required',
        }),
        'The reason could not be saved',
      ),
    ).toEqual({
      title: 'The reason placeholder is required',
      message: 'The body must carry {{reason}}',
      code: 'reason_placeholder_required',
    });
    expect(
      writeFailure(
        new ApiError(422, 'about: must be one of date, announce', { code: 'about_invalid' }),
        'The reason could not be saved',
      ),
    ).toEqual({
      title: 'That About value is not recognised',
      message: 'about: must be one of date, announce',
      code: 'about_invalid',
    });
  });

  it('keeps the surface title for an uncoded or unrecognised failure', () => {
    expect(
      writeFailure(new ApiError(422, 'The date is invalid'), 'The date was not cancelled'),
    ).toEqual({ title: 'The date was not cancelled', message: 'The date is invalid' });
    expect(
      writeFailure(new ApiError(409, 'Conflict', { code: 'not_a_known_code' }), 'Fallback'),
    ).toMatchObject({ title: 'Fallback', message: 'Conflict', code: 'not_a_known_code' });
  });

  it('falls back to a connection sentence when the error carries no message', () => {
    expect(writeFailure(new Error('   '), 'Fallback')).toEqual({
      title: 'Fallback',
      message: 'Check the API connection and try again.',
    });
  });
});
