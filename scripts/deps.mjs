#!/usr/bin/env node
/**
 * Content-stamp guard in front of `npm ci`.
 *
 * A fresh worktree, or a tree whose lockfile moved, pays a full `npm ci` even when the session
 * already installed exactly the same dependency set. The stamp is the decision: hash six inputs,
 * and install only when the stamp disagrees, or when anything about it is uncertain.
 *
 * The six inputs, read verbatim and in this order: `package-lock.json`, `package.json`,
 * `ui/package.json`, `.nvmrc`, `.npmrc`, then the `node --version` and `npm --version` strings.
 * `.nvmrc` is the one file allowed to be absent; its literal `<absent>` takes part in the hash.
 *
 * Any doubt installs: a missing or corrupt stamp, an unreadable input, or a missing
 * `node_modules/.package-lock.json` all fall through to `npm ci --prefer-offline`.
 *
 * Usage:
 *   node scripts/deps.mjs           # install only when the stamp and node_modules disagree
 *   node scripts/deps.mjs --check   # report the decision, never install (exit 0 match, 1 mismatch)
 *   node scripts/deps.mjs --force   # install and restamp regardless
 */
import { Buffer } from 'node:buffer';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const stampPath = join(repoRoot, 'node_modules', '.install-stamp.json');
// npm's own record of what it installed; without it the stamp means nothing.
const workspaceLockPath = join(repoRoot, 'node_modules', '.package-lock.json');

/** The five file inputs, in the order the hash reads them. */
const INPUT_FILES = ['package-lock.json', 'package.json', 'ui/package.json', '.nvmrc', '.npmrc'];
/** `.nvmrc` may be absent; this literal is what its slot in the hash carries. */
const ABSENT = '<absent>';
const OPTIONAL_FILES = new Set(['.nvmrc']);

const USAGE = 'usage: node scripts/deps.mjs [--check | --force]';

/** One file's bytes plus the length recorded in the stamp's `inputs`. */
function readFileInput(relativePath) {
  const absolutePath = join(repoRoot, relativePath);
  if (!existsSync(absolutePath)) {
    if (OPTIONAL_FILES.has(relativePath)) {
      return { bytes: Buffer.from(ABSENT, 'utf8'), length: 'absent' };
    }
    return null;
  }
  try {
    const bytes = readFileSync(absolutePath);
    return { bytes, length: bytes.length };
  } catch {
    return null;
  }
}

/** stdout of a command, trimmed; `null` when the command failed or printed nothing. */
function readOutput(command, args, { shell = false } = {}) {
  const result = spawnSync(command, args, {
    cwd: repoRoot,
    encoding: 'utf8',
    shell,
  });
  if (result.error || result.status !== 0) return null;
  const output = String(result.stdout ?? '').trim();
  return output === '' ? null : output;
}

/**
 * The stamp for this tree right now, or `null` when an input cannot be read. The hash is the
 * concatenation of the six inputs with no separators, so a file's own bytes are what count.
 */
function computeStamp() {
  const files = INPUT_FILES.map((relativePath) => readFileInput(relativePath));
  // `node` describes the runtime actually executing the guard, which is the one npm ci uses.
  const node = readOutput(process.execPath, ['--version']);
  const npm = readOutput('npm --version', [], { shell: true });
  if (files.includes(null) || node === null || npm === null) return null;

  const hash = createHash('sha256')
    .update(Buffer.concat(files.map((file) => file.bytes)))
    .update(node, 'utf8')
    .update(npm, 'utf8')
    .digest('hex');

  const inputs = {};
  INPUT_FILES.forEach((relativePath, index) => {
    inputs[relativePath] = files[index].length;
  });
  inputs.node = node;
  inputs.npm = npm;
  return { hash, inputs };
}

/** The recorded stamp, or `null` when it is missing, unparseable or shapeless. */
function readStamp() {
  try {
    const parsed = JSON.parse(readFileSync(stampPath, 'utf8'));
    if (parsed && typeof parsed === 'object' && typeof parsed.hash === 'string') return parsed;
  } catch {
    // A missing or corrupt stamp is the install case, not an error.
  }
  return null;
}

/** Which inputs moved, in the stamp's own key order; empty when nothing did. */
function describeDifference(before, after) {
  if (!before || typeof before !== 'object') return '';
  const changed = [];
  for (const key of Object.keys(after)) {
    const then = before[key];
    if (then === undefined) changed.push(`${key}: new`);
    else if (String(then) !== String(after[key])) changed.push(`${key}: ${then} -> ${after[key]}`);
  }
  for (const key of Object.keys(before)) {
    if (!(key in after)) changed.push(`${key}: gone`);
  }
  return changed.length === 0 ? '' : ` (${changed.join(', ')})`;
}

/** The three conditions that allow a skip; `reason` explains every other outcome. */
function compare(stamp, computed) {
  if (!stamp)
    return { skip: false, reason: 'node_modules/.install-stamp.json is missing or unreadable' };
  if (!existsSync(workspaceLockPath)) {
    return { skip: false, reason: 'node_modules/.package-lock.json is missing' };
  }
  if (stamp.hash !== computed.hash) {
    return {
      skip: false,
      reason: 'the input hash differs',
      detail: describeDifference(stamp.inputs, computed.inputs),
    };
  }
  return { skip: true, reason: 'the stamp and node_modules agree' };
}

/** Run `npm ci --prefer-offline`; return its exit code (never throws). */
function install(reason) {
  console.log(`deps: installing (${reason}) — npm ci --prefer-offline`);
  const started = process.hrtime.bigint();
  const result = spawnSync('npm ci --prefer-offline', {
    cwd: repoRoot,
    shell: true,
    stdio: 'inherit',
  });
  const seconds = Number(process.hrtime.bigint() - started) / 1e9;
  const duration = `${seconds.toFixed(1)}s`;
  if (result.error || result.status !== 0) {
    const code = result.status ?? 1;
    console.error(`deps: npm ci failed after ${duration} (exit ${code}); no stamp written`);
    return code;
  }
  console.log(`deps: npm ci finished in ${duration}`);
  return 0;
}

function writeStamp(computed) {
  mkdirSync(dirname(stampPath), { recursive: true });
  writeFileSync(stampPath, `${JSON.stringify(computed, null, 2)}\n`, 'utf8');
}

function parseFlags(argv) {
  const flags = { check: false, force: false };
  for (const arg of argv) {
    if (arg === '--check') flags.check = true;
    else if (arg === '--force') flags.force = true;
    else return { error: `unknown argument: ${arg}` };
  }
  if (flags.check && flags.force) return { error: '--check and --force cannot be combined' };
  return { flags };
}

function main() {
  const parsed = parseFlags(process.argv.slice(2));
  if (parsed.error) {
    console.error(parsed.error);
    console.error(USAGE);
    return 1;
  }
  const { flags } = parsed;

  const computed = computeStamp();
  if (!computed) {
    if (flags.check) {
      console.log('deps: mismatch — an input could not be read, so node_modules cannot be trusted');
      return 1;
    }
    const code = install('an input could not be read');
    if (code === 0) console.log('deps: no stamp written — an input could not be read on this run');
    return code;
  }

  const verdict = compare(readStamp(), computed);

  if (flags.check) {
    if (verdict.skip) {
      console.log(`deps: match — node_modules is installed from stamp ${computed.hash}`);
      return 0;
    }
    console.log(`deps: mismatch — ${verdict.reason}${verdict.detail ?? ''}`);
    return 1;
  }

  if (verdict.skip && !flags.force) {
    console.log(`deps: skip — node_modules matches stamp ${computed.hash}`);
    return 0;
  }

  const reason = flags.force ? 'forced' : `${verdict.reason}${verdict.detail ?? ''}`;
  const code = install(reason);
  if (code !== 0) return code;
  writeStamp(computed);
  console.log(`deps: stamp ${computed.hash} written`);
  return 0;
}

process.exit(main());
