import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * The auto-signed sheet is a record, and it has been wrong twice: on 2026-11-15 it
 * was a stale snapshot, and on 2026-12-01 its table summed to 38 under a header
 * saying 36. This test makes the two mechanical halves of it true - the rows are
 * the catalogues' auto-signed states, and the header counts them - so the only
 * thing left to get right by hand is the prose, which must therefore assert no
 * count of its own.
 */
const SHEET = 'documents/parity/auto-signed-review.md';
const CLAIMS = 'documents/mock-claims';

function autoSignedStates(): string[] {
  const out: string[] = [];
  for (const file of readdirSync(CLAIMS).filter((name) => name.endsWith('.json'))) {
    const catalogue = JSON.parse(readFileSync(`${CLAIMS}/${file}`, 'utf8')) as {
      set?: string;
      states?: Record<string, { coverage?: string }>;
    };
    const set = catalogue.set ?? file.replace(/\.json$/, '');
    for (const [state, value] of Object.entries(catalogue.states ?? {})) {
      if (value.coverage === 'auto-signed') out.push(`${set}/${state}`);
    }
  }
  return out.sort();
}

function sheetRows(text: string): string[] {
  const rows: string[] = [];
  for (const match of text.matchAll(/^\|\s*`([a-z0-9-]+)\/([^`]+)`\s*\|/gm)) {
    rows.push(`${match[1]}/${match[2]}`);
  }
  return rows.sort();
}

describe('the auto-signed sheet', () => {
  const text = readFileSync(SHEET, 'utf8');

  it('lists exactly the catalogue states that are auto-signed', () => {
    expect(sheetRows(text)).toEqual(autoSignedStates());
  });

  it('counts its own rows in the header', () => {
    const declared = /\*\*(\d+) states\*\*/.exec(text);
    expect(declared, 'the header must state the row count').not.toBeNull();
    expect(Number(declared?.[1])).toBe(sheetRows(text).length);
  });
});
