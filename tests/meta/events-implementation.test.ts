import { existsSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';

/**
 * The implementation ledger (`documents/parity/events-implementation.md`) answers a different question
 * from the catalogue: is the surface built, tested and working? `signed` only says the drawing is ready
 * to implement, so the two records must not be confused - and the ledger must not rot.
 *
 * This guard keeps three things true: every in-scope catalogued state has exactly one row, no row names
 * a state outside scope, and every named gating test exists and still contains its title.
 */
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LEDGER = join(repoRoot, 'documents', 'parity', 'events-implementation.md');
const CATALOGUE = join(repoRoot, 'documents', 'mock-claims', 'v2-events.json');
const SET_SOURCE = 'mockups/v2-events/';

interface State {
  readonly mock?: { readonly source?: string };
  readonly coverage?: string;
}

interface Row {
  readonly state: string;
  readonly surface: string;
  readonly test: string;
  readonly verdict: string;
}

function ledgerRows(text: string): Row[] {
  return text
    .split('\n')
    .filter((line) => /^\|\s*`[a-z0-9-]+`\s*\|/.test(line))
    .map((line) => {
      const cells = line.split('|').map((cell) => cell.trim());
      // Leading and trailing pipes produce empty first/last cells.
      const [, state, surface, test, verdict = ''] = cells;
      return {
        state: (state ?? '').replaceAll('`', ''),
        surface: surface ?? '',
        // The cells carry their file and title in code spans; strip them before resolving.
        test: (test ?? '').replaceAll('`', ''),
        verdict: verdict ?? '',
      };
    });
}

/** The states whose drawing source is a page in this set: the notifications and the unbuilt period
 * screens are out of scope, and are excluded by where their source lives. */
function inScopeStates(catalogue: unknown): string[] {
  const states = (catalogue as { states?: Record<string, State> }).states ?? {};
  return Object.entries(states)
    .filter(([, state]) => (state.mock?.source ?? '').startsWith(SET_SOURCE))
    .map(([name]) => name)
    .sort();
}

describe('the events implementation ledger', () => {
  const text = readFileSync(LEDGER, 'utf8');
  const catalogue = JSON.parse(readFileSync(CATALOGUE, 'utf8')) as unknown;
  const rows = ledgerRows(text);
  const scope = inScopeStates(catalogue);

  it('carries one row for every in-scope state, and none for anything else', () => {
    const named = rows.map((row) => row.state).sort();
    expect(named).toEqual(scope);
  });

  it('names an existing gating test that still contains its title', () => {
    const problems: string[] = [];
    for (const row of rows) {
      if (row.test === '-') continue;
      const [file, title] = row.test.split(' :: ').map((part) => part.trim());
      if (!file || !title) {
        problems.push(`${row.state}: the Gating test cell must read "<file> :: <title>" or "-"`);
        continue;
      }
      const absolute = join(repoRoot, file);
      if (!existsSync(absolute)) {
        problems.push(`${row.state}: ${file} does not exist`);
        continue;
      }
      if (!readFileSync(absolute, 'utf8').includes(title)) {
        problems.push(`${row.state}: ${file} has no title containing "${title}"`);
      }
    }
    expect(problems).toEqual([]);
  });

  it('states a verdict for every row, in the build/signed vocabulary', () => {
    const empty = rows.filter((row) => row.verdict.length < 10).map((row) => row.state);
    expect(empty, 'a row with no verdict is not a record').toEqual([]);
  });

  it('never calls the set done with an unimplemented row', () => {
    // `signed` means the drawing is ready to implement; this ledger is what says the code exists. A row
    // that says "not implemented" is allowed only with no gating test, and the doc must not carry an
    // open-work section - an open item is not a completed set.
    const wrong = rows
      .filter((row) => {
        const implemented = /^implemented\b/i.test(row.verdict);
        const notImplemented = /^not implemented\b/i.test(row.verdict);
        return implemented === notImplemented || (row.test === '-' && !notImplemented);
      })
      .map((row) => `${row.state}: ${row.verdict.slice(0, 60)}`);
    expect(wrong).toEqual([]);
    expect(text).not.toContain('## Open work');
  });
});
