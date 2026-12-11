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
    ).toEqual({ title: 'The event is still a draft', message: 'Anything at all' });
    expect(
      writeFailure(new ApiError(409, 'Anything at all', { code: 'recurrence' }), 'Fallback'),
    ).toEqual({ title: 'This event has no recurrence to change', message: 'Anything at all' });
    expect(
      writeFailure(new ApiError(409, 'Anything at all', { code: 'status' }), 'Fallback'),
    ).toEqual({ title: 'The API refused this status change', message: 'Anything at all' });
    expect(
      writeFailure(
        new ApiError(409, 'The event has history', { code: 'recurrence_locked' }),
        'Fallback',
      ),
    ).toEqual({ title: 'The schedule cannot change', message: 'The event has history' });
  });

  it('titles the Active offerings list’s two refusals by their codes', () => {
    expect(
      writeFailure(
        new ApiError(409, 'The event has ended', { code: 'event_not_active' }),
        'The offering was not attached',
      ),
    ).toEqual({ title: 'The event does not accept offerings', message: 'The event has ended' });
    expect(
      writeFailure(
        new ApiError(409, 'Already attached', { code: 'offering_already_attached' }),
        'The offering was not attached',
      ),
    ).toEqual({ title: 'This offering is already attached', message: 'Already attached' });
  });

  it('titles the Mutes & blocks lift’s own refusals by their codes', () => {
    expect(
      writeFailure(
        new ApiError(409, 'The mute has already been lifted', { code: 'preference_not_live' }),
        'The preference was not lifted',
      ),
    ).toEqual({
      title: 'That preference has already ended',
      message: 'The mute has already been lifted',
    });
    expect(
      writeFailure(
        new ApiError(422, 'kinds narrow an event mute only', { code: 'invalid_mute_narrowing' }),
        'The preference was not saved',
      ),
    ).toEqual({
      title: 'Only an event mute can name which alerts',
      message: 'kinds narrow an event mute only',
    });
    expect(
      writeFailure(
        new ApiError(422, 'kinds must name at least one kind', { code: 'invalid_kinds' }),
        'The preference was not saved',
      ),
    ).toEqual({
      title: 'Choose at least one alert to mute',
      message: 'kinds must name at least one kind',
    });
  });

  it('keeps the surface title for an uncoded or unrecognised failure', () => {
    expect(
      writeFailure(new ApiError(422, 'The date is invalid'), 'The date was not cancelled'),
    ).toEqual({ title: 'The date was not cancelled', message: 'The date is invalid' });
    expect(
      writeFailure(new ApiError(409, 'Conflict', { code: 'not_a_known_code' }), 'Fallback'),
    ).toEqual({ title: 'Fallback', message: 'Conflict' });
  });

  it('falls back to a connection sentence when the error carries no message', () => {
    expect(writeFailure(new Error('   '), 'Fallback')).toEqual({
      title: 'Fallback',
      message: 'Check the API connection and try again.',
    });
  });
});
