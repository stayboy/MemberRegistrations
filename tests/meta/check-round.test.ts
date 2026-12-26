import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error -- the guard is plain ESM outside the type-checked src/ tree, so it has no types.
import * as guard from '../../scripts/check-round.mjs';

const {
  checkDocuments,
  isRoundDoc,
  parseNameOnly,
  stagedChangedPaths,
  manifestDependencyNames,
  resolveBaseRevision,
  newManifestDependencies,
  stagedRecordCandidates,
} = guard;

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

function read(path: string): string {
  return readFileSync(join(repoRoot, path), 'utf8');
}

interface CheckOptions {
  /** The injectable `documents/mock-claims/` listing R6 reads; omit to leave it unknown. */
  listCatalogues?: () => string[];
  /** The injectable git seam R8 reads: the new direct dependency names for a manifest. */
  readNewManifestDependencies?: (path: string) => string[] | null;
  /** R8's `--staged` extra record candidates, read from the tree outside the staged set. */
  listExtraRecordDocs?: () => string[];
}

type CheckDocuments = (
  files: string[],
  changedPaths: string[] | null,
  readText: (path: string) => string,
  options?: CheckOptions,
) => string[];

const check = checkDocuments as CheckDocuments;
const parse = parseNameOnly as (output: string | null | undefined) => string[];
const staged = stagedChangedPaths as (execGit: (args: string[]) => string) => string[];
type ExecGit = (args: string[]) => string;
const depNames = manifestDependencyNames as (content: string) => Set<string> | null;
const resolveBase = resolveBaseRevision as (execGit: ExecGit) => string | null;
const newDeps = newManifestDependencies as (
  path: string,
  options?: { execGit?: ExecGit; staged?: boolean; baseRevision?: string | null },
) => string[] | null;
const stagedCandidates = stagedRecordCandidates as (
  execGit: ExecGit,
  listUntracked?: (execGit: ExecGit) => string[],
) => string[];

const DOC = 'documents/rounds/fixture.md';
const GATE = 'gate-run 2026-11-11T09:00:00Z profile=full steps=12/12 lines=140 bytes=8192';
const PARENT = 'parent opencode/deepseek-v4.1-flash-free';
/** The header rows the guard requires, pinned here so a dropped row fails a test. */
const REQUIRED_ROWS = ['Status', 'Tier', 'Base', 'Review rounds', 'Gate runs in parent'];

interface DocOptions {
  tier?: string;
  /** `null` omits the row entirely. */
  implementer?: string | null;
  deviations?: string[];
  /** Header rows to omit by name, e.g. `['Base']`. */
  omitRows?: string[];
  /** The `## Review` body; `null` omits the section (R5). */
  review?: string[] | null;
  /** The `## Mock sign-off` body; omitted leaves the section out entirely (R6). */
  mockSignOff?: string[];
  /** The `## Mock parity` body; omitted leaves the section out entirely. */
  mockParity?: string | null;
  /**
   * The R9 confirmation lines. Omitted: a FreeMode doc gets both default lines, any other tier none.
   * Pass `[]` for a FreeMode doc with neither, or explicit lines to vary one.
   */
  freemodeConfirmations?: string[];
}

const FREEMODE_CONFIRMATIONS = [
  'Freemode worker confirmed by owner: yes 2026-12-14 (default model)',
  'Freemode reviewer accepted by owner: yes 2026-12-14 (opencode/model-a)',
];

/** A complete round doc: header rows, the gate-run signature and a `## Deviations` section. */
function roundDoc(options: DocOptions = {}): string {
  const {
    tier = '1',
    implementer = PARENT,
    deviations = [],
    omitRows = [],
    review = ['Seat: consistent'],
    mockSignOff = [],
    mockParity = null,
    freemodeConfirmations,
  } = options;
  const confirmations =
    freemodeConfirmations ?? (/^freemode/i.test(tier.trim()) ? FREEMODE_CONFIRMATIONS : []);
  const rows: Array<[string, string]> = [
    ['Status', 'OPEN'],
    ['Tier', tier],
    ['Base', 'abc1234'],
    ['Review rounds', '1'],
    ['Gate runs in parent', '0'],
  ];
  if (implementer !== null) rows.push(['Implementer', implementer]);
  const header = rows
    .filter(([name]) => !omitRows.includes(name))
    .map(([name, value]) => `| ${name} | ${value} |`);
  return [
    '# Round - fixture',
    '',
    ...header,
    '',
    '## Plan',
    '',
    'Fixture round.',
    '',
    ...confirmations.map((line) => `${line}\n`),
    '## Verification',
    '',
    GATE,
    '',
    ...(review === null ? [] : ['## Review', '', ...review, '']),
    '## Acceptance',
    '',
    'Met.',
    '',
    ...(mockSignOff.length === 0 ? [] : ['## Mock sign-off', '', ...mockSignOff, '']),
    ...(mockParity === null ? [] : ['## Mock parity', '', mockParity, '']),
    '## Deviations',
    '',
    ...(deviations.length === 0 ? ['- none'] : deviations),
    '',
  ].join('\n');
}

function checkText(text: string, changedPaths: string[] | null = null): string[] {
  return check([DOC], changedPaths, () => text);
}

// R6 fixtures: a catalogue binds a mock image to a state, and the doc cites both.
const CATALOGUE = 'documents/mock-claims/headcount.json';
const MOCK = 'mockups/headcount/14-headcount-not-live.png';
const COVERAGE = 'Mock coverage: claimed 4 · e2e-only 3 · deferred 1 · prose 1';
// A state may catalogue under a set whose name its image path never names: v2-events.json holds
// the notifications' 33 states while their images sit in mockups/notifications/.
const V2_EVENTS = 'documents/mock-claims/v2-events.json';
const NOTIFICATIONS_MOCK = 'mockups/notifications/38-notification-templates.png';

function catalogueText(coverage = 'signed'): string {
  return JSON.stringify(
    {
      set: 'headcount',
      states: {
        'not-live': {
          mock: { path: MOCK, sha256: 'a'.repeat(64) },
          baseline: null,
          coverage,
        },
      },
    },
    null,
    2,
  );
}

/** A differently-named catalogue whose one state's mock.path is `path`, as v2-events does. */
function notificationsCatalogueText(path: string, coverage = 'signed'): string {
  return JSON.stringify(
    {
      set: 'v2-events',
      states: {
        '38-notification-templates': {
          mock: { path, sha256: 'b'.repeat(64) },
          baseline: null,
          coverage,
        },
      },
    },
    null,
    2,
  );
}

// The mobile catalogue is the protected documents/mock-claims/mobile.json, and mobile surface
// changes resolve only there.
const MOBILE_CATALOGUE = 'documents/mock-claims/mobile.json';
const MOBILE_MOCK = 'mockups/mobile/home-populated.png';

function mobileCatalogueText(coverage = 'signed', path = MOBILE_MOCK): string {
  return JSON.stringify(
    {
      set: 'mobile',
      states: {
        'home-populated': {
          mock: { path, sha256: 'c'.repeat(64) },
          baseline: 'home-populated-capture.png',
          coverage,
        },
      },
    },
    null,
    2,
  );
}

/** A check whose reader serves the round doc and the fixture catalogue, with an injectable listing. */
function checkSurface(
  text: string,
  files: Record<string, string> = { [CATALOGUE]: catalogueText() },
  changedPaths: string[] | null = ['ui/src/pages/headcount/HeadcountPage.tsx'],
  options: CheckOptions = {},
): string[] {
  return check(
    [DOC],
    changedPaths,
    (path) => {
      if (path === DOC) return text;
      if (path in files) return files[path];
      throw new Error(`missing ${path}`);
    },
    options,
  );
}

describe('check-round: the grill (R7)', () => {
  const withMode = (mode: string) =>
    roundDoc().replace('| Base | abc1234 |', `| Base | abc1234 |\n| Mode | ${mode} |`);
  const unattended = (body: string) =>
    `${withMode('unattended (auto-accept recommendations)')}\n${body}`;

  it('fails an unattended round with no grill section', () => {
    const failures = checkSurface(unattended('## Plan\n\nDo the thing.\n'), {}, null);
    expect(failures.join('\n')).toContain('"## Grill" section');
    expect(failures.join('\n')).toContain('R7');
  });

  it('fails a question that names no recommendation or no cost', () => {
    const failures = checkSurface(
      unattended('## Grill\n\n1. **Which shape?** Just do it.\n'),
      {},
      null,
    );
    expect(failures.join('\n')).toContain('names no recommendation');
    expect(failures.join('\n')).toContain('names no cost');
  });

  it('passes a question that names both, and does not apply to an attended round', () => {
    const good = unattended(
      '## Grill\n\n1. **Which shape?** Recommendation: the smallest. Cost: one more merge.\n',
    );
    expect(checkSurface(good, {}, null)).toEqual([]);
    expect(checkSurface(withMode('attended'), {}, null)).toEqual([]);
  });
});

describe('check-round: what counts as a round doc', () => {
  it('does not treat the programme doc as a round doc, so the definition of done stays correctable', () => {
    // A programme doc has no signature, tier or seat; requiring them made the release's own
    // definition uncorrectable while the product moved under it (owner, 2026-11-15).
    expect(isRoundDoc('documents/rounds/mvp-local.md')).toBe(false);
    expect(isRoundDoc('documents/rounds/README.md')).toBe(false);
    expect(isRoundDoc('documents/rounds/review-brief.md')).toBe(false);
  });

  it('does not treat the notifications programme pair as round docs', () => {
    // The build plan maps gates to rounds and the register names the contract gap; both outlive
    // the rounds they describe and carry neither a signature nor a tier.
    expect(isRoundDoc('documents/rounds/notifications-build-plan.md')).toBe(false);
    expect(isRoundDoc('documents/rounds/notifications-contract-divergence.md')).toBe(false);
  });

  it('still counts a real round doc, so its gates keep applying', () => {
    expect(isRoundDoc('documents/rounds/r2-session-headcount.md')).toBe(true);
  });
});
describe('check-round: the Implementer row (R1)', () => {
  it('accepts a Tier 2 doc with a worker segment', () => {
    const text = roundDoc({
      tier: '2',
      implementer:
        'parent opencode/deepseek-v4.1-flash-free (protected text); worker ollama-cloud/deepseek-v4.1-flash:1017 (guard + test)',
    });
    expect(checkText(text)).toEqual([]);
  });

  it('accepts a Tier 1 doc with a parent segment and no scope', () => {
    expect(checkText(roundDoc({ tier: '1', implementer: PARENT }))).toEqual([]);
  });

  it('accepts the README template cell, which wraps every segment in one code span', () => {
    const implementer =
      '`parent opencode/deepseek-v4.1-flash-free (protected text); worker ollama-cloud/deepseek-v4.1-flash:1017 (guard + test)`';
    expect(checkText(roundDoc({ tier: '2', implementer }))).toEqual([]);
  });

  it('accepts a cell that backticks each segment, and still finds the worker for R2', () => {
    const implementer =
      '`parent opencode/deepseek-v4.1-flash-free` ; `worker ollama-cloud/deepseek-v4.1-flash:1017 (guard + test)`';
    // Tier 2 also proves the worker segment survived the per-segment strip.
    expect(checkText(roundDoc({ tier: '2', implementer }))).toEqual([]);
  });

  it('rejects a backticked segment whose content is malformed', () => {
    const failures = checkText(roundDoc({ implementer: '`worker deepseek-v4.1-flash`' }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('malformed Implementer segment "worker deepseek-v4.1-flash"');
  });

  it('rejects a cell whose role is not parent or worker', () => {
    const failures = checkText(roundDoc({ implementer: 'reviewer opencode/model-a' }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatch(/^check-round: documents\/rounds\/fixture\.md: /);
    expect(failures[0]).toContain('reviewer opencode/model-a');
    expect(failures[0]).toContain('R1');
  });

  it('rejects a segment with no provider/model', () => {
    const failures = checkText(roundDoc({ implementer: 'worker deepseek-v4.1-flash' }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('worker deepseek-v4.1-flash');
    expect(failures[0]).toContain('malformed Implementer segment');
  });

  it('rejects a missing Implementer row', () => {
    const failures = checkText(roundDoc({ implementer: null }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatch(/^check-round: documents\/rounds\/fixture\.md: /);
    expect(failures[0]).toContain('"Implementer"');
  });

  it('rejects an empty Implementer cell', () => {
    const failures = checkText(roundDoc({ implementer: '  ' }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('Implementer row is empty');
  });
});

describe('check-round: Tier 2 needs a builder who is not the parent (R2)', () => {
  it('rejects a Tier 2 doc with no worker segment and no deviation', () => {
    const failures = checkText(roundDoc({ tier: '2', implementer: PARENT }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatch(/^check-round: documents\/rounds\/fixture\.md: /);
    expect(failures[0]).toContain('Tier 2');
    expect(failures[0]).toContain('worker');
    expect(failures[0]).toContain('Tier 2 parent-authored:');
    expect(failures[0]).toContain('R2');
  });

  it('accepts a Tier 2 doc with a long enough parent-authored deviation', () => {
    const text = roundDoc({
      tier: '2',
      implementer: PARENT,
      deviations: ['Tier 2 parent-authored: a reason long enough'],
    });
    expect(checkText(text)).toEqual([]);
  });

  it('accepts a bulleted parent-authored deviation', () => {
    const text = roundDoc({
      tier: '2',
      implementer: PARENT,
      deviations: ['- Tier 2 parent-authored: a reason long enough'],
    });
    expect(checkText(text)).toEqual([]);
  });

  it('rejects a parent-authored deviation shorter than 20 characters', () => {
    const text = roundDoc({
      tier: '2',
      implementer: PARENT,
      deviations: ['Tier 2 parent-authored: too short'],
    });
    const failures = checkText(text);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('R2');
  });

  it('reads the leading number of a suffixed Tier cell', () => {
    const failures = checkText(roundDoc({ tier: '2 - Reviewed', implementer: PARENT }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('R2');
  });

  it('rejects a Tier cell with no leading number', () => {
    const failures = checkText(roundDoc({ tier: 'TBD', implementer: PARENT }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('no leading number');
    expect(failures[0]).toContain('R2');
  });

  it('rejects a Tier value outside 0, 1 and 2', () => {
    const failures = checkText(roundDoc({ tier: '3', implementer: PARENT }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatch(/^check-round: documents\/rounds\/fixture\.md: /);
    expect(failures[0]).toContain('is not 0, 1 or 2');
    expect(failures[0]).toContain('R2');
  });

  it('rejects an out-of-range Tier value in a suffixed cell too', () => {
    const failures = checkText(roundDoc({ tier: '4 - Round of four', implementer: PARENT }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('is not 0, 1 or 2');
  });

  it('ignores a parent-authored line outside ## Deviations', () => {
    const text = roundDoc({ tier: '2', implementer: PARENT }).replace(
      'Fixture round.',
      'Tier 2 parent-authored: a reason long enough to count',
    );
    const failures = checkText(text);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('R2');
  });

  it('accepts FreeMode with a worker segment and the default Review', () => {
    expect(
      checkText(
        roundDoc({
          tier: 'FreeMode',
          implementer: 'parent opencode/model-a; worker opencode/hy4-flash-free',
        }),
      ),
    ).toEqual([]);
  });

  it('rejects FreeMode with only a parent and no deviation', () => {
    const failures = checkText(roundDoc({ tier: 'FreeMode', implementer: PARENT }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('FreeMode needs');
    expect(failures[0]).toContain('R2');
  });

  it('accepts a FreeMode parent-authored deviation', () => {
    const text = roundDoc({
      tier: 'FreeMode',
      implementer: PARENT,
      deviations: ['FreeMode parent-authored: a reason long enough'],
    });
    expect(checkText(text)).toEqual([]);
  });

  it('accepts FreeMode against a Tier 2 path floor', () => {
    const text = roundDoc({
      tier: 'FreeMode',
      implementer: 'parent opencode/model-a; worker opencode/hy4-flash-free',
    });
    expect(checkText(text, ['src/db/migrations.ts'])).toEqual([]);
  });

  it('accepts lower-case freemode (case-insensitive)', () => {
    expect(
      checkText(
        roundDoc({
          tier: 'freemode',
          implementer: 'parent opencode/model-a; worker opencode/hy4-flash-free',
        }),
      ),
    ).toEqual([]);
  });

  it('rejects a FreeMode round with neither R9 confirmation', () => {
    const failures = checkText(
      roundDoc({
        tier: 'FreeMode',
        implementer: 'parent opencode/model-a; worker opencode/hy4-flash-free',
        freemodeConfirmations: [],
      }),
    );
    expect(failures).toHaveLength(2);
    expect(failures[0]).toContain('worker confirmed by owner');
    expect(failures[0]).toContain('R9');
    expect(failures[1]).toContain('reviewer accepted by owner');
    expect(failures[1]).toContain('R9');
  });

  it('rejects a FreeMode round missing only the reviewer acceptance', () => {
    const failures = checkText(
      roundDoc({
        tier: 'FreeMode',
        implementer: 'parent opencode/model-a; worker opencode/hy4-flash-free',
        freemodeConfirmations: [FREEMODE_CONFIRMATIONS[0]],
      }),
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('reviewer accepted by owner');
  });

  it('accepts a named worker model instead of the default', () => {
    expect(
      checkText(
        roundDoc({
          tier: 'FreeMode',
          implementer: 'parent opencode/model-a; worker ollama-cloud/beam',
          freemodeConfirmations: [
            'Freemode worker confirmed by owner: yes 2026-12-14 (ollama-cloud/beam)',
            'Freemode reviewer accepted by owner: yes 2026-12-14 (opencode/muse-ember-1.1-free)',
          ],
        }),
      ),
    ).toEqual([]);
  });

  it('rejects an R9 line without the owner yes and a date', () => {
    const failures = checkText(
      roundDoc({
        tier: 'FreeMode',
        implementer: 'parent opencode/model-a; worker opencode/hy4-flash-free',
        freemodeConfirmations: [
          'Freemode worker confirmed by owner: (default model)',
          FREEMODE_CONFIRMATIONS[1],
        ],
      }),
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('worker confirmed by owner');
  });
});

describe('check-round: a round doc is required for code (R3)', () => {
  it('fails when the change touches ui/src and no round doc is selected', () => {
    const failures = check([], ['ui/src/x.ts'], () => '');
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain(
      'a round doc is required when the change touches src/**, ui/src/** or mobile/**',
    );
    expect(failures[0]).toContain('ui/src/x.ts');
    expect(failures[0]).toContain('R3');
  });

  it('fails when the change touches src and no round doc is selected', () => {
    const failures = check([], ['src/app.ts'], () => '');
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('src/app.ts');
  });

  it('fails when the change touches mobile and no round doc is selected', () => {
    const failures = check([], ['mobile/src/features/give/GiveScreen.tsx'], () => '');
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain(
      'a round doc is required when the change touches src/**, ui/src/** or mobile/**',
    );
    expect(failures[0]).toContain('mobile/src/features/give/GiveScreen.tsx');
    expect(failures[0]).toContain('R3');
  });

  it('counts mobile/package.json as code too', () => {
    const failures = check([], ['mobile/package.json'], () => '');
    expect(failures.some((line) => line.includes('mobile/package.json'))).toBe(true);
  });

  it('passes a docs-only change with no round doc', () => {
    expect(check([], ['documents/specs/member-registrations-api.md'], () => '')).toEqual([]);
  });
});

describe('check-round: the path-derived Tier floor (R4)', () => {
  it('requires Tier 2 for src/db/migrations.ts', () => {
    const failures = checkText(roundDoc({ tier: '1', implementer: PARENT }), [
      'src/db/migrations.ts',
    ]);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('src/db/migrations.ts');
    expect(failures[0]).toContain('Tier >= 2');
    expect(failures[0]).toContain('R4');
  });

  it('requires Tier 2 for src/schemas/** and src/authn/**', () => {
    for (const path of ['src/schemas/member.ts', 'src/authn/session.ts']) {
      const failures = checkText(roundDoc({ tier: '1', implementer: PARENT }), [path]);
      expect(failures, path).toHaveLength(1);
      expect(failures[0], path).toContain(path);
    }
  });

  it('requires Tier 1 for other src/** paths', () => {
    const failures = checkText(roundDoc({ tier: '0', implementer: PARENT }), ['src/app.ts']);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('src/app.ts');
    expect(failures[0]).toContain('Tier >= 1');
  });

  it('requires Tier 1 for ui/src/** paths', () => {
    const failures = checkText(roundDoc({ tier: '0', implementer: PARENT }), [
      'ui/src/pages/Headcount.tsx',
    ]);
    expect(failures.some((failure) => failure.includes('ui/src/pages/Headcount.tsx'))).toBe(true);
    expect(failures.some((failure) => failure.includes('Tier >= 1'))).toBe(true);
  });

  it('requires Tier 1 for mobile/** paths', () => {
    for (const path of [
      'mobile/app/(tabs)/index.tsx',
      'mobile/src/features/give/GiveScreen.tsx',
      'mobile/package.json',
    ]) {
      const failures = checkText(roundDoc({ tier: '0', implementer: PARENT }), [path]);
      expect(
        failures.some((failure) => failure.includes(path)),
        path,
      ).toBe(true);
      expect(
        failures.some((failure) => failure.includes('Tier >= 1')),
        path,
      ).toBe(true);
    }
  });

  it('keeps the Tier 2 triggers when a mobile path is also present', () => {
    const failures = checkText(roundDoc({ tier: '1', implementer: PARENT }), [
      'mobile/src/features/give/GiveScreen.tsx',
      'src/authn/session.ts',
    ]);
    expect(failures.some((failure) => failure.includes('src/authn/session.ts'))).toBe(true);
    expect(failures.some((failure) => failure.includes('Tier >= 2'))).toBe(true);
  });

  it('reads a suffixed Tier cell for the floor', () => {
    const failures = checkText(roundDoc({ tier: '0 - Solo (process/docs)', implementer: PARENT }), [
      'src/app.ts',
    ]);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('Tier >= 1');
  });

  it('accepts a doc that meets the floor', () => {
    const text = roundDoc({
      tier: '2',
      implementer: 'parent opencode/model-a; worker ollama-cloud/model-b',
    });
    expect(checkText(text, ['src/db/migrations.ts'])).toEqual([]);
  });

  it('is not applied in --files mode, where there is no diff', () => {
    expect(checkText(roundDoc({ tier: '0', implementer: PARENT }), null)).toEqual([]);
  });
});

describe('check-round: the required header rows', () => {
  it('fails a doc that is missing a required row', () => {
    const failures = checkText(roundDoc({ omitRows: ['Base'] }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toMatch(/^check-round: documents\/rounds\/fixture\.md: /);
    expect(failures[0]).toContain('missing round-doc header row "Base"');
  });

  it('names every required row it is missing', () => {
    const failures = checkText(roundDoc({ omitRows: ['Base', 'Review rounds'] }));
    expect(failures).toHaveLength(2);
    expect(failures.join('\n')).toContain('"Base"');
    expect(failures.join('\n')).toContain('"Review rounds"');
  });

  it('names each of the five required rows when it is the one omitted', () => {
    for (const row of REQUIRED_ROWS) {
      const failures = checkText(roundDoc({ omitRows: [row] }));
      expect(failures, row).toHaveLength(1);
      expect(failures[0], row).toContain(`missing round-doc header row "${row}"`);
    }
  });
});

describe('check-round: the reviewer seat verdict (R5)', () => {
  it('accepts a Tier 2 doc whose review records a consistent seat', () => {
    const text = roundDoc({
      tier: '2',
      implementer: 'parent opencode/model-a; worker ollama-cloud/model-b',
      review: ['Standards: PASS', 'Seat: consistent'],
    });
    expect(checkText(text)).toEqual([]);
  });

  it('rejects a Tier 2 doc with no Review section', () => {
    const failures = checkText(
      roundDoc({
        tier: '2',
        implementer: 'parent opencode/model-a; worker ollama-cloud/model-b',
        review: null,
      }),
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('Seat: consistent');
    expect(failures[0]).toContain('R5');
  });

  it('rejects a Review section with no Seat line', () => {
    const failures = checkText(
      roundDoc({
        tier: '2',
        implementer: 'parent opencode/model-a; worker ollama-cloud/model-b',
        review: ['Standards: PASS', 'Verdict: ACCEPTED'],
      }),
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('R5');
  });

  it('rejects a contradicted seat', () => {
    const failures = checkText(
      roundDoc({
        tier: '2',
        implementer: 'parent opencode/model-a; worker ollama-cloud/model-b',
        review: ['Seat: contradicted'],
      }),
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('contradicted');
    expect(failures[0]).toContain('REWORK');
  });

  it('does not apply below Tier 2', () => {
    expect(checkText(roundDoc({ tier: '1', review: null }))).toEqual([]);
  });

  it('requires a Seat verdict for FreeMode', () => {
    const failures = checkText(
      roundDoc({
        tier: 'FreeMode',
        implementer: 'parent opencode/model-a; worker ollama-cloud/model-b',
        review: null,
      }),
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('FreeMode needs a "Seat: consistent"');
    expect(failures[0]).toContain('R5');
  });
});

describe('check-round: the mock sign-off (R6)', () => {
  const SIGNED_ROW = `| ${MOCK} | not-live | signed |`;

  it('accepts a signed row that resolves to a signed catalogue state, plus the coverage line', () => {
    expect(checkSurface(roundDoc({ mockSignOff: [SIGNED_ROW, '', COVERAGE] }))).toEqual([]);
  });

  it('fails a ui/src change with no "## Mock sign-off" section', () => {
    const failures = checkSurface(roundDoc());
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('## Mock sign-off');
    expect(failures[0]).toContain('R6');
  });

  it('does not treat a test or test helper under ui/src as a surface change', () => {
    const doc = roundDoc({ mockSignOff: ['n/a — no visual surface'] });
    for (const path of [
      'ui/src/components/MemberPicker.dom.test.tsx',
      'ui/src/format/member-form.test.ts',
      'ui/src/test/render.tsx',
    ]) {
      expect(checkSurface(doc, {}, [path]), path).toEqual([]);
    }
  });

  it('fails when the row names a state whose coverage is "target"', () => {
    const failures = checkSurface(roundDoc({ mockSignOff: [SIGNED_ROW, COVERAGE] }), {
      [CATALOGUE]: catalogueText('target'),
    });
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('coverage "target", not "signed"');
    expect(failures[0]).toContain('R6');
  });

  it('fails when the coverage line is missing', () => {
    const failures = checkSurface(roundDoc({ mockSignOff: [SIGNED_ROW] }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('Mock coverage: claimed');
    expect(failures[0]).toContain('R6');
  });

  it('fails a surface change when no claim catalogue exists anywhere', () => {
    const failures = checkSurface(roundDoc(), {}, undefined, { listCatalogues: () => [] });
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('a surface change with no catalogue');
    expect(failures[0]).toContain('R6');
  });

  it('fails a row whose only candidate catalogue is missing when no listing is injected', () => {
    // Without a listing the row's folder is the sole candidate; unable to serve it, no catalogue
    // resolves the row, so the failure is the no-catalogue one.
    const failures = checkSurface(roundDoc({ mockSignOff: [SIGNED_ROW, COVERAGE] }), {});
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain(
      'no catalogue in documents/mock-claims/ has a state whose mock.path is',
    );
    expect(failures[0]).toContain(MOCK);
    expect(failures[0]).toContain('R6');
  });

  it('fails a section whose only rows name no mock image', () => {
    const failures = checkSurface(
      roundDoc({ mockSignOff: ['| not-live | signed |', '', COVERAGE] }),
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('has no row naming "mockups/<set>/<state>.png"');
    expect(failures[0]).toContain('R6');
  });

  it('fails a row whose png is not any state mock.path in any catalogue', () => {
    const row = '| mockups/headcount/99-unknown-state.png | not-live | signed |';
    const failures = checkSurface(roundDoc({ mockSignOff: [row, COVERAGE] }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain(
      'no catalogue in documents/mock-claims/ has a state whose mock.path is mockups/headcount/99-unknown-state.png',
    );
    expect(failures[0]).toContain('R6');
  });

  it('resolves a row through a differently-named catalogue whose state carries the mock.path', () => {
    // The notifications' states are catalogued in v2-events.json while their images sit in
    // mockups/notifications/, and the row's folder names no catalogue at all: the search walks the
    // injected listing, passes headcount's non-matching state over and resolves in v2-events.
    const row = `| ${NOTIFICATIONS_MOCK} | not-live | signed |`;
    const failures = checkSurface(
      roundDoc({ mockSignOff: [row, COVERAGE] }),
      {
        [CATALOGUE]: catalogueText(),
        [V2_EVENTS]: notificationsCatalogueText(NOTIFICATIONS_MOCK),
      },
      undefined,
      { listCatalogues: () => ['headcount', 'v2-events'] },
    );
    expect(failures).toEqual([]);
  });

  it('resolves a row under a group subfolder (mockups/<set>/<group>/<state>.png)', () => {
    // Grouping convention (owner, 2026-12-21): reminders live in mockups/ussd/reminders/.
    const nested = 'mockups/ussd/reminders/63-event-reminders.png';
    const row = `| ${nested} | not-live | signed |`;
    const failures = checkSurface(
      roundDoc({ mockSignOff: [row, COVERAGE] }),
      { [V2_EVENTS]: notificationsCatalogueText(nested) },
      undefined,
      { listCatalogues: () => ['v2-events'] },
    );
    expect(failures).toEqual([]);
  });

  it('walks the listing sorted, so a shared path resolves the same way in any listing order', () => {
    // Two catalogues claim the same image and differ in coverage; the worse one
    // carries the later name, which the injected listing happens to name first.
    // Sorted iteration answers from the sorted-first catalogue, so the listing's
    // order cannot flip the verdict.
    const row = `| ${MOCK} | not-live | signed |`;
    const files = {
      'documents/mock-claims/aa-events.json': catalogueText('signed'),
      'documents/mock-claims/zz-events.json': catalogueText('target'),
    };
    const failures = checkSurface(roundDoc({ mockSignOff: [row, COVERAGE] }), files, undefined, {
      listCatalogues: () => ['zz-events', 'aa-events'],
    });
    expect(failures).toEqual([]);
  });

  it('fails a row naming a path no catalogue carries, naming the path', () => {
    const row = '| mockups/notifications/99-unknown-state.png | not-live | signed |';
    const failures = checkSurface(
      roundDoc({ mockSignOff: [row, COVERAGE] }),
      { [V2_EVENTS]: notificationsCatalogueText(NOTIFICATIONS_MOCK) },
      undefined,
      { listCatalogues: () => ['v2-events'] },
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain(
      'no catalogue in documents/mock-claims/ has a state whose mock.path is mockups/notifications/99-unknown-state.png',
    );
    expect(failures[0]).toContain('R6');
  });

  it('fails a row that does not mark its state "signed"', () => {
    const row = `| ${MOCK} | not-live | verified |`;
    const failures = checkSurface(roundDoc({ mockSignOff: [row, COVERAGE] }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('does not mark the state "signed"');
    expect(failures[0]).toContain('R6');
  });

  it('does not apply to a change that only touches src/', () => {
    expect(checkSurface(roundDoc(), undefined, ['src/app.ts'])).toEqual([]);
  });

  it('skips a Tier 1 copy-only round that declares the policy exemption', () => {
    const doc = roundDoc({
      mockSignOff: [
        'n/a - Tier 1 copy-only round: the policy exempts it from mock parity, and the drawings that',
        'show the changed copy were re-cut to it and rest at `target` for the owner.',
      ],
      mockParity:
        'exempt - Tier 1 copy-only (documents/agents/orchestrator-policy.md, Mock parity)',
    });
    expect(checkSurface(doc)).toEqual([]);
  });

  it('still applies at Tier 2, where the policy grants no exemption', () => {
    const doc = roundDoc({
      tier: '2',
      review: ['Seat: consistent'],
      mockSignOff: ['n/a - declared exempt'],
      mockParity: 'exempt - Tier 1 copy-only',
    });
    const failures = checkSurface(doc);
    expect(failures.some((line) => line.includes('R6'))).toBe(true);
  });

  it('still applies to a Tier 1 round that does not declare the exemption', () => {
    const failures = checkSurface(roundDoc({ mockSignOff: ['n/a - declared exempt'] }));
    expect(failures.length).toBeGreaterThan(0);
    expect(failures.every((line) => line.includes('R6'))).toBe(true);
  });

  it('does not apply in --files mode, where there is no diff', () => {
    expect(checkSurface(roundDoc(), undefined, null)).toEqual([]);
  });
});

describe('check-round: the mobile mock sign-off (R6)', () => {
  const SIGNED_ROW = `| ${MOBILE_MOCK} | home-populated | signed |`;
  const MOBILE_SURFACE = 'mobile/src/features/give/GiveScreen.tsx';

  function checkMobileSurface(
    text: string,
    files: Record<string, string> = { [MOBILE_CATALOGUE]: mobileCatalogueText() },
    changedPaths: string[] | null = [MOBILE_SURFACE],
    options: CheckOptions = {},
  ): string[] {
    return check(
      [DOC],
      changedPaths,
      (path) => {
        if (path === DOC) return text;
        if (path in files) return files[path];
        throw new Error(`missing ${path}`);
      },
      options,
    );
  }

  it('accepts a signed mobile row resolving in mobile.json plus the coverage line', () => {
    expect(checkMobileSurface(roundDoc({ mockSignOff: [SIGNED_ROW, '', COVERAGE] }))).toEqual([]);
  });

  it('requires the sign-off for a mobile/app route too', () => {
    expect(
      checkMobileSurface(roundDoc({ mockSignOff: [SIGNED_ROW, '', COVERAGE] }), undefined, [
        'mobile/app/(tabs)/index.tsx',
      ]),
    ).toEqual([]);
  });

  it('fails a mobile surface change with no "## Mock sign-off" section', () => {
    const failures = checkMobileSurface(roundDoc());
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('## Mock sign-off');
    expect(failures[0]).toContain('mobile/');
    expect(failures[0]).toContain('R6');
  });

  it('fails when the mobile catalogue is missing', () => {
    const failures = checkMobileSurface(roundDoc({ mockSignOff: [SIGNED_ROW, COVERAGE] }), {
      [CATALOGUE]: catalogueText(),
    });
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('documents/mock-claims/mobile.json');
    expect(failures[0]).toContain('R6');
  });

  it('fails when the mobile state coverage is "target"', () => {
    const failures = checkMobileSurface(roundDoc({ mockSignOff: [SIGNED_ROW, COVERAGE] }), {
      [MOBILE_CATALOGUE]: mobileCatalogueText('target'),
    });
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('coverage "target", not "signed"');
    expect(failures[0]).toContain('R6');
  });

  it('fails a mobile row that does not resolve in mobile.json even when another catalogue carries the path', () => {
    const failures = checkMobileSurface(
      roundDoc({ mockSignOff: [SIGNED_ROW, COVERAGE] }),
      {
        [CATALOGUE]: notificationsCatalogueText(MOBILE_MOCK),
        [MOBILE_CATALOGUE]: mobileCatalogueText('signed', 'mockups/mobile/other-state.png'),
      },
      undefined,
      { listCatalogues: () => ['headcount', 'mobile'] },
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('no state in documents/mock-claims/mobile.json has mock.path');
    expect(failures[0]).toContain(MOBILE_MOCK);
    expect(failures[0]).toContain('R6');
  });

  it('fails a mobile section whose only row names a non-mobile mock image', () => {
    const row = `| ${MOCK} | not-live | signed |`;
    const failures = checkMobileSurface(roundDoc({ mockSignOff: [row, COVERAGE] }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('has no row naming "mockups/mobile/<state>.png"');
    expect(failures[0]).toContain('R6');
  });

  it('fails when the coverage line is missing', () => {
    const failures = checkMobileSurface(roundDoc({ mockSignOff: [SIGNED_ROW] }));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('Mock coverage: claimed');
    expect(failures[0]).toContain('R6');
  });

  it('does not treat mobile tests, test helpers, stories or the e2e harness as surface changes', () => {
    const doc = roundDoc({ mockSignOff: ['n/a — no visual surface'] });
    for (const path of [
      'mobile/src/features/give/GiveScreen.test.tsx',
      'mobile/src/test/render.tsx',
      'mobile/src/features/give/GiveScreen.stories.tsx',
      'mobile/src/e2e/give-flow.ts',
      'mobile/e2e/baseline/README.md',
      'mobile/eslint.config.js',
    ]) {
      expect(checkMobileSurface(doc, {}, [path]), path).toEqual([]);
    }
  });

  it('does not apply to a change that only touches src/', () => {
    expect(
      checkMobileSurface(roundDoc(), { [MOBILE_CATALOGUE]: mobileCatalogueText() }, ['src/app.ts']),
    ).toEqual([]);
  });

  it('does not apply in --files mode, where there is no diff', () => {
    expect(checkMobileSurface(roundDoc({ mockSignOff: ['n/a'] }), undefined, null)).toEqual([]);
  });
});

describe('check-round: the package introduction tooth (R8)', () => {
  const MANIFEST = 'package.json';
  const LOCK = 'package-lock.json';
  const introduction = (body: string) =>
    roundDoc().replace('## Plan', `## Introduction\n\n${body}\n\n## Plan`);

  function checkManifests(
    text: string,
    names: string[],
    changedPaths: string[] = [MANIFEST, LOCK],
  ): string[] {
    return check([DOC], changedPaths, () => text, {
      readNewManifestDependencies: (path) => (path === MANIFEST ? names : []),
    });
  }

  it('fails a new direct name with no introduction record, naming the package', () => {
    const failures = checkManifests(roundDoc(), ['left-pad']);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('new package "left-pad"');
    expect(failures[0]).toContain('R8');
  });

  it('passes when a changed round doc carries an Introduction heading naming the package', () => {
    expect(
      checkManifests(introduction('| left-pad@1.3.0 | MIT | owner, 2026-12-10 |'), ['left-pad']),
    ).toEqual([]);
  });

  it('fails when the Introduction heading exists but the package is unmentioned', () => {
    const failures = checkManifests(introduction('| lodash@4 | MIT | owner |'), ['left-pad']);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('"left-pad"');
  });

  it('does not accept a suite glob as the specific package name', () => {
    const failures = checkManifests(introduction('| @tiptap/* | MIT | owner |'), ['@tiptap/react']);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('"@tiptap/react"');
  });

  it('accepts any heading level whose text contains "Introduction"', () => {
    const text = introduction('left-pad is approved.').replace(
      '## Introduction',
      '### Package introduction',
    );
    expect(checkManifests(text, ['left-pad'])).toEqual([]);
  });

  it('never fires on a version-only change', () => {
    expect(checkManifests(roundDoc(), [])).toEqual([]);
  });

  it('fails a manifest change that leaves the root lockfile behind, naming it', () => {
    const failures = checkManifests(roundDoc(), [], [MANIFEST]);
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('package-lock.json');
    expect(failures[0]).toContain('R8');
  });

  it('requires the lockfile even when the manifest only bumps a version', () => {
    const failures = checkManifests(roundDoc(), [], [MANIFEST]);
    expect(failures.some((line) => line.includes('package-lock.json'))).toBe(true);
  });

  it('fires for ui/package.json too', () => {
    const failures = check([DOC], ['ui/package.json', LOCK], () => roundDoc(), {
      readNewManifestDependencies: () => ['react'],
    });
    expect(failures.some((line) => line.includes('"react"'))).toBe(true);
  });

  it('fires for mobile/package.json too', () => {
    const failures = check([DOC], ['mobile/package.json', LOCK], () => roundDoc(), {
      readNewManifestDependencies: () => ['expo'],
    });
    expect(failures.some((line) => line.includes('"expo"'))).toBe(true);
  });

  it('requires the lockfile when mobile/package.json moves alone', () => {
    const failures = check([DOC], ['mobile/package.json'], () => roundDoc(), {
      readNewManifestDependencies: () => [],
    });
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('mobile/package.json');
    expect(failures[0]).toContain('package-lock.json');
    expect(failures[0]).toContain('R8');
  });

  it('is skipped in --files mode, where there is no diff', () => {
    let consulted = false;
    const failures = check([DOC], null, () => roundDoc(), {
      readNewManifestDependencies: () => {
        consulted = true;
        return ['left-pad'];
      },
    });
    expect(failures).toEqual([]);
    expect(consulted).toBe(false);
  });

  // The pre-commit flaw: the staged set holds only this commit, so an earlier committed record
  // must still count. It is served through the extra-record seam, read from the tree.
  it('passes a staged manifest-only change when an earlier committed, now unstaged record names the package', () => {
    const COMMITTED = 'documents/rounds/committed.md';
    const failures = check(
      [],
      [MANIFEST, LOCK],
      (path) => {
        if (path === COMMITTED) return introduction('| left-pad@1 | MIT | owner |');
        throw new Error(`missing ${path}`);
      },
      {
        readNewManifestDependencies: () => ['left-pad'],
        listExtraRecordDocs: () => [COMMITTED],
      },
    );
    expect(failures).toEqual([]);
  });

  it('fails the same setup when the earlier committed record does not name the package', () => {
    const COMMITTED = 'documents/rounds/committed.md';
    const failures = check(
      [],
      [MANIFEST, LOCK],
      (path) => {
        if (path === COMMITTED) return roundDoc();
        throw new Error(`missing ${path}`);
      },
      {
        readNewManifestDependencies: () => ['left-pad'],
        listExtraRecordDocs: () => [COMMITTED],
      },
    );
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('new package "left-pad"');
  });

  it('is silent when the change set carries no manifest', () => {
    expect(
      check([DOC], ['src/app.ts', LOCK], () => roundDoc(), {
        readNewManifestDependencies: () => ['left-pad'],
      }),
    ).toEqual([]);
  });

  it('still requires the lockfile when both manifests move', () => {
    const failures = check([DOC], ['package.json', 'ui/package.json'], () => roundDoc(), {
      readNewManifestDependencies: () => [],
    });
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('package-lock.json');
  });
});

describe('check-round: reading a manifest against its base (R8 seam)', () => {
  const MANIFEST = 'package.json';

  it('unions dependencies and devDependencies only', () => {
    const names = depNames(
      JSON.stringify({
        dependencies: { a: '1', b: '2' },
        devDependencies: { c: '3', a: '4' },
        peerDependencies: { d: '5' },
      }),
    );
    expect(names).not.toBeNull();
    expect([...(names as Set<string>)].sort()).toEqual(['a', 'b', 'c']);
  });

  it('returns null for content that is not a manifest', () => {
    expect(depNames('not json')).toBeNull();
  });

  it('prefers origin/main, then the merge base, then skips', () => {
    expect(resolveBase(() => 'abc123\n')).toBe('origin/main');
    const fallback = resolveBase((args) => {
      const key = args.join(' ');
      if (key === 'rev-parse --verify --quiet origin/main') throw new Error('no origin/main');
      if (key === 'merge-base origin/main HEAD') return 'abc123\n';
      return 'abc123\n';
    });
    expect(fallback).toBe('abc123');
    expect(
      resolveBase(() => {
        throw new Error('no git');
      }),
    ).toBeNull();
  });

  it('diffs the HEAD blob in default mode and the index blob in --staged mode', () => {
    const calls: string[][] = [];
    const execGit: ExecGit = (args) => {
      calls.push(args);
      if (args[1] === 'HEAD:package.json')
        return JSON.stringify({ dependencies: { a: '1', b: '2' } });
      if (args[1] === ':package.json') return JSON.stringify({ dependencies: { a: '1', c: '3' } });
      if (args[1] === 'origin/main:package.json')
        return JSON.stringify({ dependencies: { a: '0' } });
      throw new Error(`unexpected ${args.join(' ')}`);
    };
    expect(newDeps(MANIFEST, { execGit, baseRevision: 'origin/main' })).toEqual(['b']);
    expect(newDeps(MANIFEST, { execGit, staged: true, baseRevision: 'origin/main' })).toEqual([
      'c',
    ]);
    expect(calls.some((args) => args[1] === ':package.json')).toBe(true);
    expect(calls.some((args) => args[1] === 'HEAD:package.json')).toBe(true);
  });

  it('treats a manifest absent from the base as introducing every name', () => {
    const execGit: ExecGit = (args) => {
      if (args[1] === 'HEAD:package.json') return JSON.stringify({ dependencies: { a: '1' } });
      throw new Error('missing base blob');
    };
    expect(newDeps(MANIFEST, { execGit, baseRevision: 'origin/main' })).toEqual(['a']);
  });

  it('reports a version bump as no new names', () => {
    const execGit: ExecGit = (args) => {
      if (args[1] === 'HEAD:package.json') return JSON.stringify({ dependencies: { a: '2' } });
      if (args[1] === 'origin/main:package.json')
        return JSON.stringify({ dependencies: { a: '1' } });
      throw new Error(`unexpected ${args.join(' ')}`);
    };
    expect(newDeps(MANIFEST, { execGit, baseRevision: 'origin/main' })).toEqual([]);
  });

  it('skips when no base revision resolves', () => {
    expect(
      newDeps(MANIFEST, {
        execGit: () => {
          throw new Error('no git');
        },
      }),
    ).toBeNull();
  });

  it('skips a staged manifest the index does not hold', () => {
    const execGit: ExecGit = (args) => {
      if (args[0] === 'rev-parse') return 'deadbee\n';
      if (args[1] === ':package.json') throw new Error('not in index');
      throw new Error(`unexpected ${args.join(' ')}`);
    };
    expect(newDeps(MANIFEST, { execGit, staged: true })).toBeNull();
  });
});

describe('check-round: staged record candidates (R8 seam)', () => {
  it('unions base-diffed round docs with untracked round docs, dropping non-round docs', () => {
    const calls: string[][] = [];
    const paths = stagedCandidates(
      (args) => {
        calls.push(args);
        const key = args.join(' ');
        if (key === 'rev-parse --verify --quiet origin/main') return 'deadbee\n';
        if (key === 'diff --name-only origin/main -- documents/rounds/')
          return 'documents/rounds/committed.md\r\ndocuments/rounds/README.md\r\n';
        throw new Error(`unexpected ${key}`);
      },
      () => ['documents/rounds/untracked.md', 'documents/rounds/mvp-local.md'],
    );
    expect(paths.sort()).toEqual([
      'documents/rounds/committed.md',
      'documents/rounds/untracked.md',
    ]);
    expect(calls).toContainEqual(['diff', '--name-only', 'origin/main', '--', 'documents/rounds/']);
  });

  it('returns no candidates when no base revision resolves', () => {
    expect(
      stagedCandidates(() => {
        throw new Error('no git');
      }),
    ).toEqual([]);
  });

  it('still returns untracked candidates when the diff fails', () => {
    const paths = stagedCandidates(
      (args) => {
        const key = args.join(' ');
        if (key === 'rev-parse --verify --quiet origin/main') return 'deadbee\n';
        throw new Error('diff failed');
      },
      () => ['documents/rounds/untracked.md'],
    );
    expect(paths).toEqual(['documents/rounds/untracked.md']);
  });
});

describe('check-round: the precommit wiring', () => {
  it('runs check-round with --staged in the precommit profile', () => {
    // Neither script exports its table, and importing verify.mjs would run it, so the pin is
    // textual — the same style as the git-executor seat test.
    expect(read('scripts/verify.mjs')).toContain(
      "precommit: ['check-round', 'format', 'lint', 'typecheck'],",
    );
    expect(read('scripts/gates.mjs')).toContain(
      "return ['npm', ['run', 'check-round', '--', '--staged']];",
    );
  });
});

describe('check-round: --staged reads the index', () => {
  it('asks git for the staged name-only list', () => {
    const calls: string[][] = [];
    const paths = staged((args) => {
      calls.push(args);
      return 'documents/rounds/fixture.md\r\nui/src/pages/headcount/HeadcountPage.tsx\r\n';
    });
    expect(paths).toEqual([
      'documents/rounds/fixture.md',
      'ui/src/pages/headcount/HeadcountPage.tsx',
    ]);
    expect(calls).toEqual([['diff', '--cached', '--name-only', '--diff-filter=ACM']]);
  });

  it('tolerates blank lines, CRLF and surrounding spaces', () => {
    expect(parse('src/app.ts\r\n\n  ui/src/x.tsx  \n')).toEqual(['src/app.ts', 'ui/src/x.tsx']);
  });

  it('feeds the staged list into R6 exactly as the diff mode does', () => {
    const stagedPaths = staged(() => 'ui/src/pages/x.tsx\ndocuments/rounds/fixture.md\n');
    const failures = check([DOC], stagedPaths, (path) => {
      if (path === DOC) return roundDoc();
      throw new Error(`missing ${path}`);
    });
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('## Mock sign-off');
  });
});

describe('check-round: the existing contract still holds', () => {
  it('reports a selected round doc that does not exist', () => {
    const failures = check([DOC], null, () => {
      throw new Error('missing');
    });
    expect(failures).toEqual([`check-round: ${DOC}: round doc not found`]);
  });

  it('still reports a missing gate-run signature', () => {
    const failures = checkText(roundDoc().replace(GATE, 'gate-run pending'));
    expect(failures).toHaveLength(1);
    expect(failures[0]).toContain('gate-run');
  });
});
