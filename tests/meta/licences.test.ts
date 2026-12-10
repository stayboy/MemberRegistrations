import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
// @ts-expect-error -- the guard is plain ESM outside the type-checked src/ tree, so it has no types.
import * as licences from '../../scripts/licences.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

interface SnapshotEntry {
  path: string;
  version: string | null;
  licence: string | null;
  dev: boolean;
}

interface Snapshot {
  generator: string;
  source: string;
  lockfileVersion: number | null;
  entries: SnapshotEntry[];
}

interface AllowlistException {
  path: string;
  version: string | null;
  licence: string | null;
  disposition: string;
}

interface Allowlist {
  baseline: { ids: string[]; notes?: Record<string, string> };
  conditional: Record<string, { tiers?: { condition: string; disposition: string }[] }>;
  deniedAlways: { ids: string[] };
  exceptions: { entries: AllowlistException[] };
}

interface FieldChange {
  path: string;
  from: string | null | boolean;
  to: string | null | boolean;
}

interface Drift {
  added: string[];
  removed: string[];
  licenceChanged: FieldChange[];
  versionChanged: FieldChange[];
  devChanged: FieldChange[];
}

interface Mismatch {
  path: string;
  reason: string;
}

interface Audit {
  unclassified: string[];
  denied: string[];
  mismatchedExceptions: Mismatch[];
}

interface ParsedExpression {
  kind: 'simple' | 'or' | 'and';
  parts: string[];
}

// The script is plain ESM outside the type-checked src/ tree, so its exports are typed here.
const deriveSnapshot = licences.deriveSnapshot as (lock: unknown) => Snapshot;
const compareSnapshots = licences.compareSnapshots as (
  expected: Snapshot,
  actual: Snapshot,
) => Drift;
const classifyLicence = licences.classifyLicence as (
  licence: string | null,
  allowlist: Allowlist,
) => 'baseline' | 'conditional' | 'denied' | 'absent' | 'exception';
const electedAlternative = licences.electedAlternative as (
  licence: string,
  allowlist: Allowlist,
) => string | null;
const parseLicenceExpression = licences.parseLicenceExpression as (
  licence: string,
) => ParsedExpression;
const exceptionPaths = licences.exceptionPaths as (allowlist: Allowlist) => Set<string>;
const auditSnapshot = licences.auditSnapshot as (snapshot: Snapshot, allowlist: Allowlist) => Audit;

function readJson<T>(relative: string): T {
  return JSON.parse(readFileSync(join(repoRoot, relative), 'utf8')) as T;
}

const lock = readJson<{ lockfileVersion: number; packages: Record<string, unknown> }>(
  'package-lock.json',
);
const snapshot = readJson<Snapshot>('documents/agents/licence-snapshot.json');
const allowlist = readJson<Allowlist>('documents/agents/licence-allowlist.json');

const rootManifest = readJson<{
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}>('package.json');
const uiManifest = readJson<{
  dependencies?: Record<string, string>;
  devDependencies?: Record<string, string>;
}>('ui/package.json');

/** The lockfile path a direct dependency resolves to: `node_modules/<name>` in the root tree. */
function lockPathFor(name: string): string {
  return `node_modules/${name}`;
}

function entryFor(name: string): SnapshotEntry | undefined {
  return snapshot.entries.find((entry) => entry.path === lockPathFor(name));
}

describe('licence snapshot', () => {
  it('derives the committed snapshot from the lockfile', () => {
    const derived = deriveSnapshot(lock);
    expect(derived.entries.length).toBeGreaterThan(0);
    expect(derived.source).toBe('package-lock.json');

    const drift = compareSnapshots(derived, snapshot);
    expect(drift.added, `packages added since the snapshot: ${drift.added.join(', ')}`).toEqual([]);
    expect(
      drift.removed,
      `packages removed since the snapshot: ${drift.removed.join(', ')}`,
    ).toEqual([]);
    expect(
      drift.licenceChanged.map((change) => change.path),
      `licences changed since the snapshot: ${drift.licenceChanged
        .map((change) => `${change.path} (${change.from} -> ${change.to})`)
        .join(', ')}`,
    ).toEqual([]);
    expect(
      drift.versionChanged.map((change) => change.path),
      `versions changed since the snapshot: ${drift.versionChanged
        .map((change) => `${change.path} (${change.from} -> ${change.to})`)
        .join(', ')}`,
    ).toEqual([]);
    expect(
      drift.devChanged.map((change) => change.path),
      `shipped-ness changed since the snapshot: ${drift.devChanged
        .map((change) => `${change.path} (${change.from} -> ${change.to})`)
        .join(', ')}`,
    ).toEqual([]);

    expect(derived.entries).toEqual(snapshot.entries);
  });

  it('records an absent licence as null, never as an empty string', () => {
    for (const entry of snapshot.entries) {
      expect(entry.licence === null || entry.licence.length > 0).toBe(true);
      expect(entry.licence === '').toBe(false);
    }
  });

  it('sorts the entries by path, so the file is deterministic', () => {
    const paths = snapshot.entries.map((entry) => entry.path);
    expect(paths).toEqual([...paths].sort());
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe('licence classification', () => {
  it('classifies every entry as baseline, conditional, denied or an exception', () => {
    const audit = auditSnapshot(snapshot, allowlist);
    expect(audit.unclassified, `unclassified packages: ${audit.unclassified.join(', ')}`).toEqual(
      [],
    );
    expect(
      audit.denied,
      `packages under a denied-always licence: ${audit.denied.join(', ')}`,
    ).toEqual([]);
  });

  it('lists every exception the classifier cannot call baseline or MPL-2.0', () => {
    const listed = exceptionPaths(allowlist);
    const required = snapshot.entries
      .filter((entry) => {
        const classification = classifyLicence(entry.licence, allowlist);
        return classification !== 'baseline' && classification !== 'conditional';
      })
      .map((entry) => entry.path);

    expect(
      required.filter((path) => !listed.has(path)),
      `packages the allowlist does not list: ${required
        .filter((path) => !listed.has(path))
        .join(', ')}`,
    ).toEqual([]);
    expect(
      [...listed].filter((path) => !required.includes(path)),
      `allowlist exceptions with no package behind them: ${[...listed]
        .filter((path) => !required.includes(path))
        .join(', ')}`,
    ).toEqual([]);
  });

  it('matches each allowlist exception against the snapshot', () => {
    const audit = auditSnapshot(snapshot, allowlist);
    expect(
      audit.mismatchedExceptions.map((mismatch) => `${mismatch.path}: ${mismatch.reason}`),
    ).toEqual([]);
  });

  it('gives every exception a disposition that says what a new introduction would owe', () => {
    for (const exception of allowlist.exceptions.entries) {
      expect(exception.disposition.length).toBeGreaterThan(20);
      expect(exception.disposition.toLowerCase()).toContain('grandfathered');
      expect(exception.disposition.toLowerCase()).toMatch(/would owe|owes/);
    }
  });

  it('lists every baseline id it names, and says why an unused one is there', () => {
    const used = new Set<string>();
    for (const entry of snapshot.entries) {
      if (entry.licence === null) continue;
      if (allowlist.baseline.ids.includes(entry.licence)) {
        used.add(entry.licence);
        continue;
      }
      for (const part of parseLicenceExpression(entry.licence).parts) {
        const candidate = part.replace(/^\(|\)$/g, '').trim();
        if (allowlist.baseline.ids.includes(candidate)) used.add(candidate);
      }
    }
    const notes = allowlist.baseline.notes ?? {};
    for (const id of allowlist.baseline.ids) {
      expect(
        used.has(id) || (notes[id] ?? '').length > 0,
        `${id} is listed as baseline but neither used nor noted`,
      ).toBe(true);
    }
  });

  it('denies always the licences AGENTS.md section 16 names', () => {
    for (const id of [
      'AGPL-1.0-only',
      'AGPL-3.0-only',
      'AGPL-3.0-or-later',
      'SSPL-1.0',
      'BUSL-1.1',
    ]) {
      expect(allowlist.deniedAlways.ids).toContain(id);
      expect(classifyLicence(id, allowlist)).toBe('denied');
    }
  });

  it('keeps MPL-2.0 conditional, with the adopted tiers', () => {
    expect(classifyLicence('MPL-2.0', allowlist)).toBe('conditional');
    const tiers = allowlist.conditional['MPL-2.0'].tiers ?? [];
    expect(tiers).toHaveLength(3);
    expect(tiers.map((tier) => tier.condition)).toEqual([
      'dev-only and unmodified',
      'shipped and unmodified',
      'modified',
    ]);
    expect(tiers.map((tier) => tier.disposition)).toEqual([
      'allowed',
      'allowed only with a generated third-party notices file',
      'denied',
    ]);
  });

  it('keeps the allowlist currentTree note true of the snapshot', () => {
    const mpl = snapshot.entries.filter((entry) => entry.licence === 'MPL-2.0');
    expect(mpl.length).toBeGreaterThan(0);
    const shipped = mpl.filter((entry) => !entry.dev).map((entry) => entry.path);
    expect(
      shipped,
      `MPL-2.0 packages that are not dev-only, so the allowlist's note is stale: ${shipped.join(', ')}`,
    ).toEqual([]);
  });
});

describe('licence expressions', () => {
  it('parses a top-level OR into its alternatives', () => {
    const parsed = parseLicenceExpression('(MIT OR GPL-3.0-or-later)');
    expect(parsed.kind).toBe('or');
    expect(parsed.parts).toEqual(['MIT', 'GPL-3.0-or-later']);
  });

  it('parses a top-level AND into its conjuncts', () => {
    const parsed = parseLicenceExpression('(MIT AND Zlib)');
    expect(parsed.kind).toBe('and');
    expect(parsed.parts).toEqual(['MIT', 'Zlib']);
  });

  it('elects the baseline alternative of a dual licence', () => {
    expect(electedAlternative('(MIT OR GPL-3.0-or-later)', allowlist)).toBe('MIT');
    expect(electedAlternative('(MIT OR CC0-1.0)', allowlist)).toBe('MIT');
    expect(electedAlternative('(GPL-3.0-or-later OR MIT)', allowlist)).toBe('MIT');
    expect(electedAlternative('(GPL-3.0-or-later OR AGPL-3.0-or-later)', allowlist)).toBe(null);
  });

  it('never lets a compound expression match the baseline by accident', () => {
    expect(classifyLicence('(MIT OR GPL-3.0-or-later)', allowlist)).toBe('exception');
    expect(classifyLicence('(MIT AND Zlib)', allowlist)).toBe('exception');
    expect(classifyLicence('MIT/X11', allowlist)).toBe('exception');
    expect(classifyLicence('CC-BY-4.0', allowlist)).toBe('exception');
    expect(classifyLicence('MIT', allowlist)).toBe('baseline');
    expect(classifyLicence(null, allowlist)).toBe('absent');
  });
});

describe('direct dependencies', () => {
  const direct = [
    ...Object.keys(rootManifest.dependencies ?? {}),
    ...Object.keys(rootManifest.devDependencies ?? {}),
    ...Object.keys(uiManifest.dependencies ?? {}),
    ...Object.keys(uiManifest.devDependencies ?? {}),
  ];

  it('finds every direct dependency in the snapshot', () => {
    const missing = direct.filter((name) => entryFor(name) === undefined);
    expect(missing, `direct dependencies missing from the snapshot: ${missing.join(', ')}`).toEqual(
      [],
    );
  });

  it('classifies every direct dependency and denies none of them', () => {
    const listed = exceptionPaths(allowlist);
    for (const name of direct) {
      const entry = entryFor(name);
      expect(entry, `${name} is missing from the snapshot`).toBeDefined();
      const classification = classifyLicence(entry?.licence ?? null, allowlist);
      expect(classification, `${name} (${entry?.licence}) is ${classification}`).not.toBe('denied');
      expect(classification, `${name} (${entry?.licence}) is ${classification}`).not.toBe('absent');
      expect(
        classification === 'baseline' ||
          classification === 'conditional' ||
          listed.has(entry?.path ?? ''),
        `${name} (${entry?.licence}) is ${classification} and is not in the allowlist`,
      ).toBe(true);
    }
  });
});

describe('the absent-licence set', () => {
  it('is exactly the exception-listed paths', () => {
    const absent = snapshot.entries
      .filter((entry) => entry.licence === null)
      .map((entry) => entry.path)
      .sort();
    const listed = allowlist.exceptions.entries
      .filter((exception) => exception.licence === null)
      .map((exception) => exception.path)
      .sort();
    expect(absent, 'absent-licence packages not listed as exceptions').toEqual(listed);
    expect(absent.length).toBeGreaterThan(0);
  });
});
