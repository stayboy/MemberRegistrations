/**
 * The two live counters beside a slot's body (FR-57, AC-64). They mirror the
 * rules the server already applies: `smsSegments` follows
 * `src/domain/notifications/render.ts`, and `ussdScreens` follows
 * `paginateUssd` over the GSM 03.38 transliteration in `src/domain/gsm7.ts`.
 *
 * The pair is pinned by `tests/fixtures/notification-counters.json`, run by a
 * server test and by `notification-counters.test.ts` beside this file, because
 * the root suite and the UI workspace share no import path.
 */

/** The GSM 03.38 basic table: one septet per character. */
const GSM_BASIC: ReadonlySet<string> = new Set(
  [
    '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡',
    'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà',
  ].join(''),
);

/** The GSM 03.38 extension table: each character costs two septets. */
const GSM_EXTENSION: ReadonlySet<string> = new Set('^{}\\[~]|€');

/** A combining mark left behind by a canonical decomposition (`é` → `e` + mark). */
const COMBINING_MARK = /\p{M}/u;

/** Typographic punctuation and spacing that have a plain ASCII spelling. */
const PUNCTUATION: Record<string, string> = {
  '\u2018': "'",
  '\u2019': "'",
  '\u201A': "'",
  '\u201B': "'",
  '\u201C': '"',
  '\u201D': '"',
  '\u201E': '"',
  '\u201F': '"',
  '\u2012': '-',
  '\u2013': '-',
  '\u2014': '-',
  '\u2015': '-',
  '\u2212': '-',
  '\u2026': '...',
  '\u00B7': '-',
  '\u00A0': ' ',
  '\u2007': ' ',
  '\u202F': ' ',
};

/** Latin letters that need an explicit ASCII spelling rather than a fold. */
const LATIN: Record<string, string> = {
  Ð: 'D',
  ð: 'd',
  Þ: 'Th',
  þ: 'th',
  Đ: 'D',
  đ: 'd',
  Ħ: 'H',
  ħ: 'h',
  Ł: 'L',
  ł: 'l',
  Œ: 'OE',
  œ: 'oe',
  Ŋ: 'N',
  ŋ: 'n',
  ı: 'i',
};

/** Fold a value onto the basic table; anything still outside it becomes `?`. */
function toGsm7(value: string): string {
  let folded = '';
  for (const character of value.normalize('NFD')) {
    if (COMBINING_MARK.test(character)) continue;
    folded += PUNCTUATION[character] ?? LATIN[character] ?? character;
  }

  let result = '';
  for (const character of folded) {
    result += GSM_BASIC.has(character) ? character : '?';
  }
  return result;
}

/** The wire cost of a value in septets: basic one, extension two. */
function septets(value: string): number {
  let count = 0;
  for (const character of value) {
    count += GSM_EXTENSION.has(character) ? 2 : 1;
  }
  return count;
}

export interface NotificationSmsCount {
  readonly encoding: 'gsm7' | 'ucs2';
  readonly length: number;
  readonly segments: number;
}

/**
 * An SMS body's billing count: GSM-7 at 160 characters in one part and 153 in
 * each part of a longer one; UCS-2 at 70 and 67, with the length in UTF-16 code
 * units because that is what UCS-2 bills.
 */
export function smsSegments(text: string): NotificationSmsCount {
  const gsm7 = [...text].every(
    (character) => GSM_BASIC.has(character) || GSM_EXTENSION.has(character),
  );
  const length = gsm7 ? septets(text) : text.length;
  const single = gsm7 ? 160 : 70;
  const multi = gsm7 ? 153 : 67;
  const segments = length === 0 ? 0 : length <= single ? 1 : Math.ceil(length / multi);
  return { encoding: gsm7 ? 'gsm7' : 'ucs2', length, segments };
}

/** The Nalo adapter's per-screen budget; a longer body paginates. */
export const USSD_SCREEN_BUDGET = 120;
export const USSD_MORE_MARKER = '0 More';

function paginateUssd(body: string, budget: number): string[] {
  if (!Number.isInteger(budget) || budget < 9) {
    throw new RangeError('budget: must be an integer of at least 9');
  }
  let remaining = toGsm7(body).trim();
  if (remaining === '') return [''];
  const screens: string[] = [];
  while (septets(remaining) > budget) {
    const room = budget - septets(USSD_MORE_MARKER) - 1;
    let cut = 0;
    let used = 0;
    for (const character of remaining) {
      const cost = GSM_EXTENSION.has(character) ? 2 : 1;
      if (used + cost > room) break;
      used += cost;
      cut += 1;
    }
    const space = remaining.lastIndexOf(' ', cut);
    const at = space > 0 ? space : cut;
    const chunk = remaining.slice(0, at).trimEnd();
    remaining = remaining.slice(at).trimStart();
    screens.push(`${chunk}\n${USSD_MORE_MARKER}`);
  }
  screens.push(remaining);
  return screens;
}

/** How many USSD screens the inbox body paginates into at the adapter budget. */
export function ussdScreens(text: string, budget: number = USSD_SCREEN_BUDGET): number {
  return ussdScreenBodies(text, budget).length;
}

/** FR-57's measured count and whether it exceeds the church's `sms_max_segments`. */
export interface NotificationSmsCapCheck {
  readonly segments: number;
  readonly overCap: boolean;
}

/**
 * FR-57's cap comparison, the client parity of `smsCapViolation` in
 * `src/domain/notifications/render.ts`: the caller measures the body, the
 * comparison reads only the cap the defaults read carries. The caller owns the
 * words; an absent cap (the defaults read in flight) is never passed here.
 */
export function smsCapViolation(segments: number, cap: number): NotificationSmsCapCheck {
  return { segments, overCap: segments > cap };
}

/**
 * The screens themselves, at the adapter budget. `ussdScreens` counts them; a
 * caller that draws the handset's own screens (the reason editor's sample, which
 * has no server render to ask) needs the bodies, not just the count.
 */
export function ussdScreenBodies(text: string, budget: number = USSD_SCREEN_BUDGET): string[] {
  return paginateUssd(text, budget);
}
