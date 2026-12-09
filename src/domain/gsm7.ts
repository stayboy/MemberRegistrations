/**
 * The GSM 03.38 alphabet, and the transliteration that keeps USSD on it.
 *
 * A USSD frame is 160 octets of user data. Under the **basic** table that is 182
 * characters; a character outside it sends the whole frame as UCS-2, where the
 * same octets hold only 80. Every frame is therefore composed in the basic table,
 * one character per septet, and a dynamic value is transliterated at the
 * composition boundary before it is measured.
 */

/** The GSM 03.38 basic table: one septet per character. */
export const GSM_BASIC: ReadonlySet<string> = new Set(
  [
    '@£$¥èéùìòÇ\nØø\rÅåΔ_ΦΓΛΩΠΨΣΘΞÆæßÉ !"#¤%&\'()*+,-./0123456789:;<=>?¡',
    'ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÑÜ§¿abcdefghijklmnopqrstuvwxyzäöñüà',
  ].join(''),
);

/**
 * The separator between two values on a line: a hyphen between two spaces.
 * It lives here, beside the alphabet, so a screen that joins values with it
 * cannot drift back onto a glyph the basic table does not carry.
 */
export const SEPARATOR = ' - ';

/** The GSM 03.38 extension table: each character costs two septets. */
export const GSM_EXTENSION: ReadonlySet<string> = new Set('^{}\\[~]|€');

/** A combining mark left behind by a canonical decomposition (`é` → `e` + mark). */
const COMBINING_MARK = /\p{M}/u;

/** Typographic punctuation and spacing that have a plain ASCII spelling. */
const PUNCTUATION: Record<string, string> = {
  '\u2018': "'", // left single quotation mark
  '\u2019': "'", // right single quotation mark
  '\u201A': "'", // single low-9 quotation mark
  '\u201B': "'", // single high-reversed-9 quotation mark
  '\u201C': '"', // left double quotation mark
  '\u201D': '"', // right double quotation mark
  '\u201E': '"', // double low-9 quotation mark
  '\u201F': '"', // double high-reversed-9 quotation mark
  '\u2012': '-', // figure dash
  '\u2013': '-', // en dash
  '\u2014': '-', // em dash
  '\u2015': '-', // horizontal bar
  '\u2212': '-', // minus sign
  '\u2026': '...', // horizontal ellipsis
  '\u00B7': '-', // middle dot, the retired display separator
  '\u00A0': ' ', // no-break space
  '\u2007': ' ', // figure space
  '\u202F': ' ', // narrow no-break space
};

/**
 * Latin letters that do not decompose into a base letter plus a combining mark
 * and so need an explicit ASCII spelling. Letters already in the basic table
 * (`Ø`, `Æ`, `ß`, …) are left for the table check below.
 */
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

/**
 * Transliterate a value to the **basic** GSM 03.38 table: diacritics are folded
 * to ASCII, typographic punctuation is mapped to its plain spelling, and
 * anything still outside the basic table becomes `?`. The result is idempotent.
 */
export function toGsm7(value: string): string {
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

/** Whether every character is in the basic table (the extension table is excluded). */
export function isGsm7(value: string): boolean {
  for (const character of value) {
    if (!GSM_BASIC.has(character)) return false;
  }
  return true;
}

/**
 * The wire cost of a value in septets: a basic character is one, an extension
 * character two. Callers transliterate first, so the usual count is one per
 * character; an extension character is still counted at its true cost.
 */
export function septets(value: string): number {
  let count = 0;
  for (const character of value) {
    count += GSM_EXTENSION.has(character) ? 2 : 1;
  }
  return count;
}
