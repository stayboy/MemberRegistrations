import { describe, expect, it } from 'vitest';
import { isGsm7 } from '../../src/domain/gsm7.js';
import { render, type UssdContext, type UssdServices } from '../../src/ussd/machine.js';
import { contextFor, sessionFor } from '../helpers/ussd-context.js';

const services = {} as UssdServices;

describe('USSD occurrence detail and activities.media', () => {
  it('renders the minimal occurrence detail with the conditional Media action', () => {
    const withMedia = render(
      'activities.event',
      contextFor('activities.event'),
      sessionFor(182),
      services,
    );
    expect(withMedia.text).toContain('1 Attendance summary');
    expect(withMedia.text).toContain('2 Give to an offering');
    expect(withMedia.text).toContain('3 Media');
    expect(withMedia.text).toContain('9 Back');
    expect(withMedia.text).not.toContain('Reminders');
    expect(withMedia.text).not.toContain('00 Main');
    expect(withMedia.text.length).toBeLessThanOrEqual(182);
    expect(isGsm7(withMedia.text)).toBe(true);

    const noMedia = render(
      'activities.event',
      { ...contextFor('activities.event'), activityMedia: [] },
      sessionFor(182),
      services,
    );
    expect(noMedia.text).not.toContain('3 Media');
    expect(noMedia.options.map((option) => option.key)).toEqual(['1', '2', '9']);
  });

  it('lists titles, types and the shortened host/path at 182, read-only with only 9 Back', () => {
    const rendered = render(
      'activities.media',
      contextFor('activities.media'),
      sessionFor(182),
      services,
    );
    expect(rendered.state).toBe('activities.media');
    expect(rendered.text).toBe(
      [
        'Media - Harvest Service',
        '9 Nov 2026 - 09:00',
        'Main Auditorium',
        '',
        'Order of service',
        'PDF - bit.ly/9c1e4a7b2d',
        'Watch the service live',
        'Link - bit.ly/4b7d2e9a0c',
        '9 Back',
      ].join('\n'),
    );
    expect(rendered.text).not.toContain('https://');
    expect(rendered.text).not.toContain('00 Main');
    expect(rendered.options.map((option) => option.key)).toEqual(['9']);
    expect(rendered.text.length).toBe(155);
    expect(isGsm7(rendered.text)).toBe(true);
  });

  it('pages one item at Nalo 120 with 0 More and drops the venue line', () => {
    const rendered = render(
      'activities.media',
      contextFor('activities.media'),
      sessionFor(120),
      services,
    );
    expect(rendered.text).toBe(
      [
        'Media - Harvest Service',
        '9 Nov 2026 - 09:00',
        '',
        'Order of service',
        'PDF - bit.ly/9c1e4a7b2d',
        '0 More',
        '9 Back',
      ].join('\n'),
    );
    expect(rendered.text.length).toBe(98);
    expect(isGsm7(rendered.text)).toBe(true);
    expect(rendered.options.map((option) => option.key)).toEqual(['0', '9']);
  });

  it('fits two items with a 19-character short host inside 182', () => {
    const context: UssdContext = {
      ...contextFor('activities.media'),
      activityMedia: [
        {
          id: 'm1',
          title: 'Order of service',
          kind: 'pdf',
          shortPath: 'abcdefghijklmnopqrs/9c1e4a7b2d',
        },
        {
          id: 'm2',
          title: 'Watch the service live',
          kind: 'link',
          shortPath: 'abcdefghijklmnopqrs/4b7d2e9a0c',
        },
      ],
    };
    const rendered = render('activities.media', context, sessionFor(182), services);
    expect(rendered.text.length).toBeLessThanOrEqual(182);
    expect(rendered.text).toContain('PDF - abcdefghijklmnopqrs/9c1e4a7b2d');
    expect(rendered.text).toContain('Link - abcdefghijklmnopqrs/4b7d2e9a0c');
    expect(rendered.text).toContain('Watch the service live');
    expect(isGsm7(rendered.text)).toBe(true);
  });

  it('falls back to Link by SMS only when the URL genuinely cannot fit, never truncating it', () => {
    const longPath =
      'abcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwxyzabcdefghijklmnopqrstuvwx/9c1e4a7b2d';
    const context: UssdContext = {
      ...contextFor('activities.media'),
      activity: {
        ...contextFor('activities.media').activity!,
        name: 'A very long event name over',
        venue: 'A very long venue name over',
      },
      activityMedia: [
        {
          id: 'm1',
          title: 'A very long media title over',
          kind: 'pdf',
          shortPath: longPath,
        },
      ],
    };
    const rendered = render('activities.media', context, sessionFor(120), services);
    expect(rendered.text.length).toBeLessThanOrEqual(120);
    expect(rendered.text).toContain('PDF - Link by SMS');
    expect(rendered.text).not.toContain(longPath.slice(0, 12));
    expect(isGsm7(rendered.text)).toBe(true);
  });
});
