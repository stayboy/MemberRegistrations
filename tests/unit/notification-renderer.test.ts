import { describe, expect, it } from 'vitest';
import {
  EMAIL_TEXT_VARIABLES,
  NOTIFICATION_BODY_VARIABLES,
  SMS_VARIABLES,
  assertKnownVariables,
  escapeHtml,
  resolvedValues,
  substituteHtml,
  substitutePlain,
  variablesIn,
  weekdayName,
  wholeDaysBetween,
  type NotificationValues,
} from '../../src/domain/notifications/variables.js';
import {
  emailDocumentText,
  inboxBody,
  inboxSource,
  paginateUssd,
  renderDerivedInbox,
  renderEmail,
  renderSms,
  renderUssd,
  renderWhatsApp,
  smsCapViolation,
  smsSegments,
  validateEmailDocument,
} from '../../src/domain/notifications/render.js';
import {
  SHORT_FLIER_TOKEN_LENGTH,
  flierLinks,
} from '../../src/domain/notifications/flier-links.js';
import {
  assertNoDuplicateInstants,
  assertSlots,
  resolveSlot,
  slotPositions,
  zonedWallClockToUtc,
} from '../../src/domain/notifications/plan.js';
import { isGsm7, septets } from '../../src/domain/gsm7.js';
import { ValidationError } from '../../src/errors/domain-errors.js';

const values: NotificationValues = {
  firstName: 'Ada',
  fullName: 'Ada Mensah',
  eventName: 'The Convention',
  eventDate: '2026-12-06',
  startTime: '09:00',
  endTime: '12:00',
  venue: 'The Auditorium',
  periodName: 'Communion Week',
  memberNo: 'M-1042',
  churchName: 'Grace Assembly',
  flierUrl: '/fliers/abc',
};

const facts = {
  startDate: '2026-12-06',
  endDate: '2026-12-08',
  startTime: '09:00',
  endTime: '12:00',
  timezone: 'Africa/Lagos',
  occurrences: [
    { date: '2026-12-06', startTime: '09:00', endTime: '12:00', status: 'scheduled' },
    { date: '2026-12-08', startTime: '09:00', endTime: '12:00', status: 'scheduled' },
  ],
};

describe('the closed variable set', () => {
  it('names every variable once and refuses an unknown one', () => {
    expect(NOTIFICATION_BODY_VARIABLES).toContain('firstName');
    expect(NOTIFICATION_BODY_VARIABLES).not.toContain('flierUrl');
    expect(variablesIn('{{firstName}} {{fullName}} {{firstName}}')).toEqual([
      'firstName',
      'fullName',
    ]);
    expect(() => assertKnownVariables('Hi {{surname}}')).toThrow(/unknown variable/);
    try {
      assertKnownVariables('Hi {{surname}}');
    } catch (error) {
      expect((error as ValidationError).code).toBe('unknown_variable');
    }
  });

  it('reserves {{flierUrl}} for the email text and SMS, never the USSD body', () => {
    expect(() => substitutePlain('poster {{flierUrl}}', values)).toThrow(/unknown variable/);
    expect(substitutePlain('poster {{flierUrl}}', values, EMAIL_TEXT_VARIABLES)).toBe(
      'poster /fliers/abc',
    );
    expect(substitutePlain('poster {{flierUrl}}', values, SMS_VARIABLES)).toBe(
      'poster /fliers/abc',
    );
    expect(() =>
      substitutePlain('poster {{flierUrl}}', values, NOTIFICATION_BODY_VARIABLES),
    ).toThrow(/unknown variable/);
  });

  it('renders a null empty, and falls back first name -> full name -> friend', () => {
    expect(substitutePlain('[{{venue}}]', { ...values, venue: null })).toBe('[]');
    expect(resolvedValues({ ...values, firstName: null }).firstName).toBe('Ada Mensah');
    expect(resolvedValues({ ...values, firstName: '  ', fullName: null }).firstName).toBe('friend');
    expect(resolvedValues({ ...values, firstName: null, fullName: null }).firstName).toBe('friend');
  });

  it('escapes a value for HTML and leaves it literal in plain text', () => {
    const hostile = { ...values, eventName: '<script>alert(1)</script> & "quoted"' };
    expect(escapeHtml('<b>')).toBe('&lt;b&gt;');
    expect(substituteHtml('{{eventName}}', hostile)).toBe(
      '&lt;script&gt;alert(1)&lt;/script&gt; &amp; &quot;quoted&quot;',
    );
    expect(substitutePlain('{{eventName}}', hostile)).toBe('<script>alert(1)</script> & "quoted"');
  });

  it('renders the positional date atoms', () => {
    const positional = {
      ...values,
      weekday: 'Sunday',
      occurrenceDate: '2026-12-06',
      eventEndDate: '2026-12-08',
    };
    expect(substitutePlain('{{weekday}} {{occurrenceDate}} {{eventEndDate}}', positional)).toBe(
      'Sunday 2026-12-06 2026-12-08',
    );
    expect(substitutePlain('[{{weekday}}]', { ...positional, weekday: null })).toBe('[]');
  });

  it('names the weekday and counts whole calendar days', () => {
    expect(weekdayName('2026-12-06')).toBe('Sunday');
    expect(weekdayName('2026-12-12')).toBe('Saturday');
    expect(weekdayName(null)).toBeNull();
    expect(weekdayName('not-a-date')).toBeNull();
    expect(wholeDaysBetween('2026-12-08', '2026-12-06')).toBe('2');
    expect(wholeDaysBetween('2026-12-06', '2026-12-06')).toBe('0');
    expect(wholeDaysBetween('2026-12-06', '2026-12-08')).toBe('-2');
    expect(wholeDaysBetween(null, '2026-12-06')).toBeNull();
    expect(wholeDaysBetween('2026-12-06', null)).toBeNull();
  });
});

describe('the email document', () => {
  it('accepts the closed node set and renders it with escaped text', () => {
    const document = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Hello {{firstName}}' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', marks: [{ type: 'bold' }], text: 'Bold' },
            { type: 'hardBreak' },
            { type: 'text', text: '<script>' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'One' }] }],
            },
          ],
        },
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              marks: [{ type: 'link', attrs: { href: 'https://example.org' } }],
              text: 'Link',
            },
          ],
        },
      ],
    };

    const rendered = renderEmail(
      { subject: '{{eventName}}', body: document, bodyText: '{{firstName}} {{flierUrl}}' },
      values,
      null,
      'events@example.org',
    );
    expect(rendered.subject).toBe('The Convention');
    expect(rendered.html).toContain('<h2 style="margin:18px 0 8px;font-size:20px">Hello Ada</h2>');
    expect(rendered.html).toContain('<strong>Bold</strong>');
    expect(rendered.html).toContain('&lt;script&gt;');
    expect(rendered.html).toContain('<ul style="margin:0 0 12px;padding-left:20px"><li>');
    expect(rendered.html).toContain('<a href="https://example.org">Link</a>');
    expect(rendered.html).toContain('Grace Assembly');
    expect(rendered.html).toContain('Manage alerts in USSD');
    expect(rendered.html).toContain('mailto:events@example.org');
    expect(rendered.text).toBe('Ada /fliers/abc');
  });

  const poster = {
    url: 'https://posters.example.test/fliers/abc',
    shortUrl: 'https://posters.example.test/f/abc',
    contentType: 'image/webp',
    token: 'abc',
  };

  it('draws {{flierImage}} alone in its paragraph as the absolute poster and attaches nothing', () => {
    const rendered = renderEmail(
      {
        subject: 'Poster',
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{flierImage}}' }] }],
        },
        bodyText: 'See {{flierUrl}}',
      },
      { ...values, flierUrl: poster.url },
      poster,
      null,
    );
    expect(rendered.html).toContain(`<img src="${poster.url}"`);
    expect(rendered.html).not.toContain('{{flierImage}}');
    // An email draws the poster through the body; it never attaches the file.
    expect('attachments' in rendered).toBe(false);
    expect(rendered.text).toContain(poster.url);
    expect(rendered.text).not.toMatch(/<img/i);
  });

  it('refuses {{flierImage}} beside other text with flier_variable_not_alone', () => {
    const render = (text: string): unknown =>
      renderEmail(
        {
          subject: 'Poster',
          body: {
            type: 'doc',
            content: [{ type: 'paragraph', content: [{ type: 'text', text }] }],
          },
          bodyText: text,
        },
        { ...values, flierUrl: poster.url },
        poster,
        null,
      );
    expect(() => render('See {{flierImage}} today')).toThrow(/alone in its paragraph/);
    try {
      render('See {{flierImage}} today');
    } catch (error) {
      expect((error as ValidationError).code).toBe('flier_variable_not_alone');
    }
  });

  it('renders a flierImage paragraph it cannot resolve as empty, never the literal token', () => {
    const rendered = renderEmail(
      {
        subject: 'Poster',
        body: {
          type: 'doc',
          content: [{ type: 'paragraph', content: [{ type: 'text', text: '{{flierImage}}' }] }],
        },
        bodyText: 'See {{flierUrl}}',
      },
      { ...values, flierUrl: null },
      null,
      null,
    );
    expect(rendered.html).not.toContain('{{flierImage}}');
    expect(rendered.html).not.toContain('<img');
    expect(rendered.text).toBe('See ');
  });

  it('refuses a node, a heading level and a link the editor does not offer', () => {
    expect(() => validateEmailDocument({ type: 'doc', content: [{ type: 'script' }] })).toThrow(
      /no `script` node/,
    );
    expect(() =>
      validateEmailDocument({
        type: 'doc',
        content: [{ type: 'heading', attrs: { level: 4 }, content: [] }],
      }),
    ).toThrow(/level 2 or 3/);
    expect(() =>
      validateEmailDocument({
        type: 'doc',
        content: [
          {
            type: 'paragraph',
            content: [
              {
                type: 'text',
                marks: [{ type: 'link', attrs: { href: 'javascript:alert(1)' } }],
                text: 'x',
              },
            ],
          },
        ],
      }),
    ).toThrow(/http\(s\), mailto or same-origin/);
  });

  it('refuses a string body as client HTML', () => {
    expect(() => validateEmailDocument('<p>hello</p>')).toThrow(/structured document/);
  });

  it('derives the plain-text alternative with breaks and variables intact', () => {
    const document = {
      type: 'doc',
      content: [
        {
          type: 'heading',
          attrs: { level: 2 },
          content: [{ type: 'text', text: 'Hello {{firstName}}' }],
        },
        {
          type: 'paragraph',
          content: [
            { type: 'text', text: 'Line one' },
            { type: 'hardBreak' },
            { type: 'text', text: 'Line two' },
          ],
        },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'One' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Two' }] }],
            },
          ],
        },
      ],
    };

    const text = emailDocumentText(document);
    expect(text).toBe('Hello {{firstName}}\n\nLine one\nLine two\n\nOne\nTwo');
    // The alternative is plain text: no markup and the variable is untouched.
    expect(text).not.toMatch(/<[a-z/]/i);
    expect(text).toContain('{{firstName}}');
  });

  it('derives an empty alternative from a body with no text', () => {
    expect(
      emailDocumentText({
        type: 'doc',
        content: [{ type: 'paragraph', content: [] }],
      }),
    ).toBe('');
  });

  it('generates a {{flierImage}} paragraph as the flierUrl value (FR-61)', () => {
    const text = emailDocumentText({
      type: 'doc',
      content: [
        { type: 'paragraph', content: [{ type: 'text', text: 'Our poster:' }] },
        { type: 'paragraph', content: [{ type: 'text', text: '{{flierImage}}' }] },
      ],
    });
    expect(text).toBe('Our poster:\n\n{{flierUrl}}');
    expect(text).not.toContain('{{flierImage}}');
  });
});

describe('WhatsApp', () => {
  it('orders the parameters by slot and keeps the URL out of the body', () => {
    const rendered = renderWhatsApp(
      { templateName: 'event_announce', parameterMap: { eventName: 2, firstName: 1 } },
      values,
      {
        url: 'https://posters.example.test/fliers/abc',
        shortUrl: 'https://posters.example.test/f/abc',
        contentType: 'image/png',
        token: 'abc',
      },
    );
    expect(rendered.parameters).toEqual([
      { name: 'firstName', slot: 1, value: 'Ada' },
      { name: 'eventName', slot: 2, value: 'The Convention' },
    ]);
    expect(rendered.body).toBe('Ada · The Convention');
    expect(rendered.headerMediaUrl).toBe('https://posters.example.test/fliers/abc');
    expect(rendered.body).not.toContain('/fliers/');
  });

  it('refuses a gapped slot map and an unknown variable name', () => {
    expect(() =>
      renderWhatsApp(
        { templateName: 't', parameterMap: { firstName: 1, eventName: 3 } },
        values,
        null,
      ),
    ).toThrow(/1\.\.n/);
    expect(() =>
      renderWhatsApp({ templateName: 't', parameterMap: { surname: 1 } }, values, null),
    ).toThrow(/unknown variable/);
  });
});

describe('SMS encoding and segments', () => {
  it('renders {{flierUrl}} as the absolute short link and refuses the image name', () => {
    const short = 'https://posters.example.test/f/0123456789abcdef';
    expect(renderSms('Poster: {{flierUrl}}', { ...values, flierUrl: short }).body).toBe(
      `Poster: ${short}`,
    );
    expect(() => renderSms('Poster: {{flierImage}}', values)).toThrow(/unknown variable/);
  });

  it('counts GSM-7 at 160 for one segment and 153 for a multipart one', () => {
    expect(smsSegments('a'.repeat(160))).toMatchObject({ encoding: 'gsm7', segments: 1 });
    expect(smsSegments('a'.repeat(161))).toMatchObject({ encoding: 'gsm7', segments: 2 });
    expect(smsSegments('a'.repeat(306))).toMatchObject({ segments: 2 });
    expect(smsSegments('a'.repeat(307))).toMatchObject({ segments: 3 });
  });

  it('counts a GSM extension character as two', () => {
    expect(smsSegments('€'.repeat(80))).toMatchObject({ encoding: 'gsm7', length: 160 });
  });

  it('reports the measured count and whether it exceeds the church cap', () => {
    expect(smsCapViolation('a'.repeat(306), values, 2)).toEqual({
      segments: 2,
      overCap: false,
    });
    expect(smsCapViolation('a'.repeat(307), values, 2)).toEqual({
      segments: 3,
      overCap: true,
    });
    // The body is rendered before it is measured: a variable's value counts.
    expect(smsCapViolation('{{firstName}}', { ...values, firstName: 'a'.repeat(307) }, 3)).toEqual({
      segments: 3,
      overCap: false,
    });
  });

  it('switches to UCS-2 at 70/67 for one emoji', () => {
    expect(smsSegments('🎉')).toMatchObject({ encoding: 'ucs2', length: 2, segments: 1 });
    expect(smsSegments('a'.repeat(69) + '🎉')).toMatchObject({ encoding: 'ucs2', segments: 2 });
  });

  it('substitutes the variables before it counts', () => {
    const rendered = renderSms('{{firstName}}, {{eventName}}', values);
    expect(rendered.body).toBe('Ada, The Convention');
    expect(rendered.segments).toBe(1);
  });
});

describe('USSD pagination', () => {
  it('keeps every screen inside the budget and marks the continuation', () => {
    const body = Array.from({ length: 60 }, () => 'word').join(' ');
    const screens = paginateUssd(body, 120);
    expect(screens.length).toBeGreaterThan(1);
    for (const screen of screens) expect(screen.length).toBeLessThanOrEqual(120);
    for (const screen of screens.slice(0, -1)) expect(screen).toMatch(/\n0 More$/);
    expect(screens.at(-1)).not.toContain('0 More');
    const reconstructed = screens
      .map((screen) => screen.replace(/\n0 More$/, ''))
      .join(' ')
      .replaceAll(/\s+/g, ' ')
      .trim();
    expect(reconstructed).toBe(body);
  });

  it('hard-splits a token longer than a screen rather than dropping it', () => {
    const screens = paginateUssd('x'.repeat(400), 120);
    expect(screens.every((screen) => screen.length <= 120)).toBe(true);
    expect(screens.join('').replaceAll('0 More', '').replaceAll(/\s/g, '')).toBe('x'.repeat(400));
  });

  it('returns one screen for a short body and refuses an impossible budget', () => {
    expect(paginateUssd('short', 120)).toEqual(['short']);
    expect(() => paginateUssd('x', 8)).toThrow(/at least 9/);
  });

  it('renders a body through the renderer', () => {
    expect(renderUssd('{{eventName}}', values, 120)).toEqual({
      body: 'The Convention',
      screens: ['The Convention'],
      budget: 120,
    });
  });
});

describe('the inbox body', () => {
  it('names the SMS body it inherits as derived, and a stored ussd body as authored', () => {
    expect(inboxSource({ sms: { bodyText: 'The SMS body' } })).toEqual({
      text: 'The SMS body',
      derived: true,
    });
    expect(
      inboxSource({ sms: { bodyText: 'The SMS body' }, ussd: { bodyText: 'The inbox body' } }),
    ).toEqual({ text: 'The inbox body', derived: false });
    expect(inboxSource({})).toBeNull();
  });

  it('prefers a customised ussd body over the SMS body it inherits', () => {
    expect(
      inboxBody({ sms: { bodyText: 'The SMS body' }, ussd: { bodyText: 'The inbox body' } }),
    ).toBe('The inbox body');
  });

  it('inherits the SMS body when the slot stores no ussd body', () => {
    expect(inboxBody({ sms: { bodyText: 'The SMS body' } })).toBe('The SMS body');
  });

  it('returns null when the slot carries neither body', () => {
    expect(inboxBody({})).toBeNull();
    expect(inboxBody(undefined)).toBeNull();
    expect(inboxBody(null)).toBeNull();
  });

  it('renders a derived inbox body with the short flier link, and an authored one without', () => {
    const short = 'https://posters.example.test/f/0123456789abcdef';
    expect(renderDerivedInbox('Poster: {{flierUrl}}', { ...values, flierUrl: short }).body).toBe(
      `Poster: ${short}`,
    );
    expect(() => renderUssd('Poster: {{flierUrl}}', values)).toThrow(/unknown variable/);
  });
});

describe('USSD body pagination stays in basic GSM-7', () => {
  const corpus: NotificationValues[] = [
    {
      ...values,
      eventName: 'Résurrection — Église du Seigneur',
      venue: 'Accra · Ghana',
      periodName: 'Communion…Week',
    },
    {
      ...values,
      eventName: 'Cœur de la Mission – “Espoir”',
      venue: 'Côte d’Ivoire',
      periodName: 'Pâques',
    },
    {
      ...values,
      eventName: '🎉 Celebration ①②③',
      venue: 'Beyoncé Hall',
      periodName: 'Noël',
    },
  ];

  it('transliterates a non-ASCII corpus before it is measured', () => {
    for (const fixture of corpus) {
      const bodyText = '{{eventName}} - {{venue}} - {{periodName}}. '.repeat(6);
      const rendered = renderUssd(bodyText, fixture, 120);

      expect(isGsm7(rendered.body), rendered.body).toBe(true);
      expect(rendered.screens.length).toBeGreaterThan(1);
      for (const screen of rendered.screens) {
        expect(isGsm7(screen), screen).toBe(true);
        expect(septets(screen), screen).toBeLessThanOrEqual(120);
      }
    }
  });
});

describe('the public flier links (N-9)', () => {
  it('builds the absolute long form and the 16-hex short form from one base', () => {
    const token = '0123456789abcdef'.repeat(4);
    expect(flierLinks('https://register.example.test', token)).toEqual({
      url: `https://register.example.test/fliers/${token}`,
      shortUrl: `https://register.example.test/f/${token.slice(0, SHORT_FLIER_TOKEN_LENGTH)}`,
    });
    expect(SHORT_FLIER_TOKEN_LENGTH).toBe(16);
    expect(flierLinks('https://register.example.test/', token).url).toBe(
      `https://register.example.test/fliers/${token}`,
    );
  });
});

describe('slot resolution and the revision rule', () => {
  it('reads a wall clock in the event timezone as a UTC instant', () => {
    // Africa/Lagos is UTC+1 all year.
    expect(zonedWallClockToUtc('2026-12-06', '09:00', 'Africa/Lagos').toISOString()).toBe(
      '2026-12-06T08:00:00.000Z',
    );
  });

  it('repeats an occurrence-anchored slot per occurrence and skips a cancelled one', () => {
    const withCancelled = {
      ...facts,
      occurrences: [
        ...facts.occurrences,
        { date: '2026-12-07', startTime: '09:00', endTime: '12:00', status: 'cancelled' },
      ],
    };
    const resolved = resolveSlot(
      { kind: 'starts', anchor: 'occurrence_start', offsetMinutes: 0, sortOrder: 0 },
      withCancelled,
      new Date('2026-11-25T00:00:00Z'),
    );
    expect(resolved.map((entry) => entry.occurrenceDate)).toEqual(['2026-12-06', '2026-12-08']);
    expect(resolved[0]!.instant.toISOString()).toBe('2026-12-06T08:00:00.000Z');
  });

  it('finds a duplicate instant per occurrence', () => {
    const base = {
      kind: 'starts' as const,
      anchor: 'occurrence_start' as const,
      offsetMinutes: 0,
    };
    const resolved = [
      ...resolveSlot({ ...base, sortOrder: 0 }, facts, new Date()),
      ...resolveSlot({ ...base, sortOrder: 1 }, facts, new Date()),
    ];
    expect(() => assertNoDuplicateInstants(resolved)).toThrow(/duplicate|both resolve/);
  });

  it('numbers a slot within its kind and gives the kind its total', () => {
    expect(
      slotPositions([
        { kind: 'reminder' },
        { kind: 'announce' },
        { kind: 'reminder' },
        { kind: 'reminder' },
      ]),
    ).toEqual([
      { positionInKind: 1, kindCount: 3 },
      { positionInKind: 1, kindCount: 1 },
      { positionInKind: 2, kindCount: 3 },
      { positionInKind: 3, kindCount: 3 },
    ]);
  });

  it('refuses a slot set with no slots', () => {
    expect(() => assertSlots([], facts, new Date())).toThrow(/between 1 and 20/);
  });
});
