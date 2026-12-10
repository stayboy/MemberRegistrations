#!/usr/bin/env node
/**
 * licences - the licence snapshot and its drift check.
 *
 * AGENTS.md section 16 (the third-party-package rule) makes the lockfile the evidence for a
 * package's licence, and makes the *snapshot* the thing grandfathering is measured against: "a
 * package not on that snapshot is never grandfathered". This script derives that snapshot from
 * `package-lock.json` and compares it with the committed copy, so a licence that moves in the
 * lockfile is a red check rather than a silent fact.
 *
 * The derivation is deterministic and offline: it reads the lockfile and nothing else, so the same
 * lockfile always yields the same snapshot, and the check never reaches the network.
 *
 * Usage, from the repository root:
 *
 *     node scripts/licences.mjs record    # write documents/agents/licence-snapshot.json
 *     node scripts/licences.mjs check     # fail when the committed snapshot has drifted
 *
 * Both commands accept `--lockfile <path>`, `--snapshot <path>` and `--allowlist <path>`, so a
 * scratch copy of the lockfile can be checked against the committed snapshot without touching it.
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');

export const LOCKFILE_PATH = 'package-lock.json';
export const SNAPSHOT_PATH = join('documents', 'agents', 'licence-snapshot.json');
export const ALLOWLIST_PATH = join('documents', 'agents', 'licence-allowlist.json');

/**
 * The derivation: one row per lockfile package entry, sorted by path.
 *
 * - `path` is the lockfile key (`node_modules/x`, a nested `node_modules/a/node_modules/b`, or a
 *   workspace path such as `ui`), so a row names exactly one installed package.
 * - `licence` is the lockfile's SPDX field. An absent field is `null`, never an empty string, so
 *   "no licence declared" is distinguishable from a declared licence.
 * - `dev` mirrors the lockfile's own `dev` flag: npm sets it for a package reachable only through
 *   devDependencies. npm's `devOptional` entries are not marked dev here, because an optional
 *   edge can put them in a production install; treating them as shipped is the stricter read for a
 *   licence and is the safe direction.
 */
export function deriveEntries(lock) {
  const packages = lock?.packages ?? {};
  return Object.keys(packages)
    .filter((path) => path !== '')
    .sort()
    .map((path) => {
      const entry = packages[path];
      const licence = typeof entry?.license === 'string' ? entry.license.trim() : '';
      return {
        path,
        version: typeof entry?.version === 'string' ? entry.version : null,
        licence: licence === '' ? null : licence,
        dev: entry?.dev === true,
      };
    });
}

/** The whole snapshot document: the derived rows plus the provenance of the derivation. */
export function deriveSnapshot(lock) {
  return {
    generator: 'scripts/licences.mjs record',
    source: LOCKFILE_PATH,
    lockfileVersion: typeof lock?.lockfileVersion === 'number' ? lock.lockfileVersion : null,
    entries: deriveEntries(lock),
  };
}

/**
 * Compare a freshly derived snapshot with the committed one.
 *
 * `added` is a package the lockfile gained (the case the rule cares about: not on the snapshot, so
 * not grandfathered); `removed` is one it lost; the `*Changed` lists carry the paths whose licence,
 * version or shipped-ness moved.
 */
export function compareSnapshots(expected, actual) {
  const expectedByPath = new Map((expected?.entries ?? []).map((entry) => [entry.path, entry]));
  const actualByPath = new Map((actual?.entries ?? []).map((entry) => [entry.path, entry]));

  const added = [];
  const removed = [];
  const licenceChanged = [];
  const versionChanged = [];
  const devChanged = [];

  for (const [path, entry] of expectedByPath) {
    const other = actualByPath.get(path);
    if (other === undefined) {
      added.push(path);
      continue;
    }
    if (other.licence !== entry.licence) {
      licenceChanged.push({ path, from: other.licence, to: entry.licence });
    }
    if (other.version !== entry.version) {
      versionChanged.push({ path, from: other.version, to: entry.version });
    }
    if (other.dev !== entry.dev) {
      devChanged.push({ path, from: other.dev, to: entry.dev });
    }
  }
  for (const path of actualByPath.keys()) {
    if (!expectedByPath.has(path)) removed.push(path);
  }

  return { added, removed, licenceChanged, versionChanged, devChanged };
}

/**
 * Split a licence expression into its top-level parts.
 *
 * `"(MIT OR GPL-3.0-or-later)"` is an OR of two parts; `"(MIT AND Zlib)"` is an AND of two. A
 * parenthesised part stays as written, so a nested expression is never silently flattened.
 */
export function parseLicenceExpression(licence) {
  const text = String(licence ?? '').trim();
  if (text === '') return { kind: 'simple', parts: [text] };

  const body = text.startsWith('(') && text.endsWith(')') ? text.slice(1, -1) : text;
  const parts = splitTopLevel(body, ' OR ');
  if (parts.length > 1) return { kind: 'or', parts };
  const conjuncts = splitTopLevel(body, ' AND ');
  if (conjuncts.length > 1) return { kind: 'and', parts: conjuncts };
  return { kind: 'simple', parts: [text] };
}

function splitTopLevel(text, separator) {
  const parts = [];
  let depth = 0;
  let start = 0;
  for (let index = 0; index < text.length; index += 1) {
    const character = text[index];
    if (character === '(') depth += 1;
    else if (character === ')') depth -= 1;
    else if (depth === 0 && text.startsWith(separator, index)) {
      parts.push(text.slice(start, index).trim());
      index += separator.length - 1;
      start = index + 1;
    }
  }
  parts.push(text.slice(start).trim());
  return parts.filter((part) => part !== '');
}

/** The part of a licence expression without its outer parentheses. */
function unwrap(part) {
  const text = String(part ?? '').trim();
  return text.startsWith('(') && text.endsWith(')') ? text.slice(1, -1).trim() : text;
}

/**
 * The baseline alternative of a dual licence: the first part that is a baseline id, in the order
 * the expression lists them. `null` when the expression offers no baseline alternative.
 */
export function electedAlternative(licence, allowlist) {
  const parsed = parseLicenceExpression(licence);
  if (parsed.kind !== 'or') return null;
  const baselineIds = allowlist?.baseline?.ids ?? [];
  for (const part of parsed.parts) {
    if (baselineIds.includes(unwrap(part))) return unwrap(part);
  }
  return null;
}

/**
 * Classify a licence string against the allowlist.
 *
 * - `baseline` - an attribution-only SPDX id in the allowlist's baseline set, matched exactly.
 * - `conditional` - a licence with tiers (today only MPL-2.0).
 * - `denied` - denied always, whatever the package does.
 * - `absent` - no licence declared; the default is deny.
 * - `exception` - everything else: a compound expression, a non-SPDX string, or an unknown id. An
 *   exception is only acceptable when the allowlist lists it, with the election recorded.
 *
 * The match is exact by design. A compound expression never resolves to a baseline id on its own:
 * AGENTS.md section 16 weighs a dual or a conjunction in prose and records the election, so the
 * expression is an exception whose disposition names the elected alternative.
 */
export function classifyLicence(licence, allowlist) {
  if (licence === null || licence === undefined || licence === '') return 'absent';
  const conditional = allowlist?.conditional ?? {};
  if (Object.prototype.hasOwnProperty.call(conditional, licence)) return 'conditional';
  if ((allowlist?.deniedAlways?.ids ?? []).includes(licence)) return 'denied';
  if ((allowlist?.baseline?.ids ?? []).includes(licence)) return 'baseline';
  return 'exception';
}

/** The allowlist's exception paths, as a set. */
export function exceptionPaths(allowlist) {
  return new Set((allowlist?.exceptions?.entries ?? []).map((entry) => entry.path));
}

/**
 * Audit a snapshot against the allowlist.
 *
 * - `unclassified` - a package whose licence is neither baseline, nor conditional, nor denied, nor
 *   listed as an exception. Such a package is not covered by the rule and must not be committed.
 * - `mismatchedExceptions` - an allowlist exception that no longer matches the snapshot (the
 *   package moved, changed version, changed licence, or is gone).
 */
export function auditSnapshot(snapshot, allowlist) {
  const listed = exceptionPaths(allowlist);
  const unclassified = [];
  const denied = [];

  for (const entry of snapshot?.entries ?? []) {
    const classification = classifyLicence(entry.licence, allowlist);
    if (classification === 'baseline' || classification === 'conditional') continue;
    if (classification === 'denied') {
      denied.push(entry.path);
      continue;
    }
    if (classification === 'absent' || listed.has(entry.path)) continue;
    unclassified.push(entry.path);
  }

  const byPath = new Map((snapshot?.entries ?? []).map((entry) => [entry.path, entry]));
  const mismatchedExceptions = [];
  for (const exception of allowlist?.exceptions?.entries ?? []) {
    const entry = byPath.get(exception.path);
    if (entry === undefined) {
      mismatchedExceptions.push({ path: exception.path, reason: 'not in the snapshot' });
      continue;
    }
    if (entry.version !== exception.version) {
      mismatchedExceptions.push({
        path: exception.path,
        reason: `version ${exception.version} -> ${entry.version}`,
      });
    }
    if (entry.licence !== exception.licence) {
      mismatchedExceptions.push({
        path: exception.path,
        reason: `licence ${JSON.stringify(exception.licence)} -> ${JSON.stringify(entry.licence)}`,
      });
    }
  }

  return { unclassified: unclassified.sort(), denied: denied.sort(), mismatchedExceptions };
}

/** The one-line summary both commands print. */
export function summarise(snapshot, allowlist) {
  const entries = snapshot?.entries ?? [];
  const counts = { baseline: 0, conditional: 0, absent: 0, denied: 0, exception: 0 };
  for (const entry of entries) {
    counts[classifyLicence(entry.licence, allowlist)] += 1;
  }
  const audit = auditSnapshot(snapshot, allowlist);
  const nonBaseline = entries.length - counts.baseline;
  return (
    `licences: ${entries.length} entries, ${counts.absent} with no licence, ` +
    `${nonBaseline} non-baseline (${counts.conditional} MPL-2.0, ${counts.exception} exception, ` +
    `${counts.absent} no licence), ${audit.unclassified.length} unclassified`
  );
}

function readJson(path) {
  return JSON.parse(readFileSync(path, 'utf8'));
}

/**
 * Write the snapshot in the repository's Prettier format, so the committed bytes are the bytes.
 *
 * Prettier is imported lazily: the derivation and comparison functions are pure and must be
 * importable without `node_modules`, which is what the meta test needs.
 */
async function writeSnapshot(target, snapshot) {
  const { default: prettier } = await import('prettier');
  const config = (await prettier.resolveConfig(target)) ?? {};
  const formatted = await prettier.format(JSON.stringify(snapshot, null, 2), {
    ...config,
    parser: 'json',
  });
  writeFileSync(target, formatted);
}

function parseArgs(argv) {
  const options = { command: null, lockfile: null, snapshot: null, allowlist: null };
  const flags = { '--lockfile': 'lockfile', '--snapshot': 'snapshot', '--allowlist': 'allowlist' };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    const [flag, inline] = argument.split('=');
    if (flags[flag]) {
      const value = inline ?? argv[index + 1];
      if (inline === undefined) index += 1;
      if (value === undefined) throw new Error(`${flag} needs a path`);
      options[flags[flag]] = value;
      continue;
    }
    if (argument.startsWith('-')) throw new Error(`unknown option ${argument}`);
    if (options.command === null) options.command = argument;
    else throw new Error(`unexpected argument ${argument}`);
  }
  return options;
}

async function run(argv) {
  const options = parseArgs(argv);
  if (options.command === null) {
    throw new Error('usage: node scripts/licences.mjs <record|check>');
  }
  if (options.command !== 'record' && options.command !== 'check') {
    throw new Error(`unknown command ${options.command}: expected record or check`);
  }

  const lockfilePath = resolve(repoRoot, options.lockfile ?? LOCKFILE_PATH);
  const snapshotPath = resolve(repoRoot, options.snapshot ?? SNAPSHOT_PATH);
  const allowlistPath = resolve(repoRoot, options.allowlist ?? ALLOWLIST_PATH);

  const lock = readJson(lockfilePath);
  const allowlist = readJson(allowlistPath);
  const derived = deriveSnapshot(lock);

  if (options.command === 'record') {
    await writeSnapshot(snapshotPath, derived);
    console.log(`licences: wrote ${snapshotPath}`);
    console.log(summarise(derived, allowlist));
    const audit = auditSnapshot(derived, allowlist);
    if (audit.unclassified.length > 0) {
      console.error('licences: unclassified packages (the allowlist must classify them):');
      for (const path of audit.unclassified) console.error(`  ${path}`);
    }
    return;
  }

  const committed = readJson(snapshotPath);
  const drift = compareSnapshots(derived, committed);
  const audit = auditSnapshot(derived, allowlist);
  const failed =
    drift.added.length > 0 ||
    drift.removed.length > 0 ||
    drift.licenceChanged.length > 0 ||
    drift.versionChanged.length > 0 ||
    drift.devChanged.length > 0 ||
    audit.unclassified.length > 0 ||
    audit.denied.length > 0 ||
    audit.mismatchedExceptions.length > 0;

  if (drift.added.length > 0) {
    console.error(`licences: ${drift.added.length} package(s) added since the snapshot:`);
    for (const path of drift.added) console.error(`  + ${path}`);
  }
  if (drift.removed.length > 0) {
    console.error(`licences: ${drift.removed.length} package(s) removed since the snapshot:`);
    for (const path of drift.removed) console.error(`  - ${path}`);
  }
  if (drift.licenceChanged.length > 0) {
    console.error(
      `licences: ${drift.licenceChanged.length} licence(s) changed since the snapshot:`,
    );
    for (const change of drift.licenceChanged) {
      console.error(`  ~ ${change.path}: ${change.from} -> ${change.to}`);
    }
  }
  if (drift.versionChanged.length > 0) {
    console.error(
      `licences: ${drift.versionChanged.length} version(s) changed since the snapshot:`,
    );
    for (const change of drift.versionChanged) {
      console.error(`  ~ ${change.path}: ${change.from} -> ${change.to}`);
    }
  }
  if (drift.devChanged.length > 0) {
    console.error(`licences: ${drift.devChanged.length} package(s) changed shipped-ness:`);
    for (const change of drift.devChanged) {
      console.error(`  ~ ${change.path}: dev ${change.from} -> ${change.to}`);
    }
  }
  if (audit.unclassified.length > 0) {
    console.error(`licences: ${audit.unclassified.length} unclassified package(s):`);
    for (const path of audit.unclassified) console.error(`  ? ${path}`);
  }
  if (audit.denied.length > 0) {
    console.error(`licences: ${audit.denied.length} package(s) under a denied-always licence:`);
    for (const path of audit.denied) console.error(`  ! ${path}`);
  }
  if (audit.mismatchedExceptions.length > 0) {
    console.error('licences: allowlist exceptions that no longer match the snapshot:');
    for (const mismatch of audit.mismatchedExceptions) {
      console.error(`  ~ ${mismatch.path}: ${mismatch.reason}`);
    }
  }

  console.log(summarise(derived, allowlist));
  if (failed) {
    console.error('licences: the snapshot has drifted; run `npm run licences:record`');
    process.exitCode = 1;
    return;
  }
  console.log('licences: the snapshot matches the lockfile');
}

// Importing this module (the meta test does) must not run the CLI. Windows paths are
// case-insensitive, so the entry point is compared the same way there.
const invokedDirectly =
  process.argv[1] !== undefined &&
  (process.platform === 'win32'
    ? resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()
    : resolve(process.argv[1]) === fileURLToPath(import.meta.url));

if (invokedDirectly) {
  try {
    await run(process.argv.slice(2));
  } catch (error) {
    console.error(`licences: ${error instanceof Error ? error.message : String(error)}`);
    process.exit(1);
  }
}
