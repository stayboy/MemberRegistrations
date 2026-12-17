#!/usr/bin/env node
// Decides which CI lanes a pull request's diff requires.
//
// Two rules, both fail-safe:
//   - `docs` is an allowlist: only a diff made entirely of documentation may run
//     the light `docs` profile. Every unlisted path is a full run, so a mistake
//     costs minutes, never coverage.
//   - `ui` is a denylist of one direction: only a `ui/**` path or a shared input
//     can prove the UI lanes unnecessary; an empty or unreadable diff runs them.
//
// The CLI prints the two job outputs for `$GITHUB_OUTPUT`. It never fails: a push
// run, a missing `origin/main`, a shallow clone, a git failure or an unparsable
// diff all print the full-run defaults, because a missing output must never skip
// a required lane.
import { execFileSync } from 'node:child_process';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..', '..');

const FULL_RUN = Object.freeze({ docs: false, ui: true });

/** Git names paths with forward slashes; a leading `./` is noise. */
function normalizePath(path) {
  return String(path).trim().replaceAll('\\', '/').replace(/^\.\//, '');
}

/**
 * Documentation paths. `documents/**` is documentation as a rule, with one
 * deliberate exception: the `documents/mock-claims/*.json` catalogues are
 * protected, test-backed data that the e2e harness pins
 * (`ui/e2e/shell.spec.ts`), so they are a full run, not docs.
 */
function isDocsPath(path) {
  if (!path.includes('/')) return path.endsWith('.md');
  if (path.startsWith('documents/')) return !path.startsWith('documents/mock-claims/');
  if (path.startsWith('.opencode/')) return path.endsWith('.md');
  if (path.startsWith('.github/')) return path.endsWith('.md');
  return false;
}

/** Inputs a UI consumer can break without a single `ui/**` file changing. */
function isSharedInput(path) {
  if (path === 'package.json' || path === 'package-lock.json' || path === '.nvmrc') return true;
  if (!path.includes('/') && path.startsWith('tsconfig') && path.endsWith('.json')) return true;
  return path.startsWith('.github/workflows/');
}

function isUiPath(path) {
  return path.startsWith('ui/') || isSharedInput(path);
}

/**
 * Map a list of changed paths to the lanes that must run.
 * An empty list is a full run (`docs: false`, `ui: true`).
 */
export function classifyLanes(paths) {
  const normalized = (Array.isArray(paths) ? paths : []).map(normalizePath).filter(Boolean);
  if (normalized.length === 0) return { ...FULL_RUN };
  return {
    docs: normalized.every(isDocsPath),
    ui: normalized.some(isUiPath),
  };
}

const defaultExecGit = (args) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' });

/** The three-dot diff from the merge base, matching `check-round`'s notion of "this change". */
function diffPaths(execGit = defaultExecGit) {
  const base = execGit(['merge-base', 'origin/main', 'HEAD']).trim();
  if (!base) throw new Error('git merge-base produced no revision');
  return execGit(['diff', '--name-only', `${base}...HEAD`])
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

function emit(lanes, write) {
  write(`docs=${lanes.docs}\n`);
  write(`ui=${lanes.ui}\n`);
}

/**
 * The CLI seam: one entry point for the workflow and the tests. It always
 * writes exactly the two output lines and never throws.
 */
export function runCli({
  env = process.env,
  execGit = defaultExecGit,
  write = (chunk) => process.stdout.write(chunk),
} = {}) {
  let lanes = FULL_RUN;
  // A push to `main` is the post-merge proof: it always runs everything.
  if (env.GITHUB_EVENT_NAME === 'pull_request') {
    try {
      lanes = classifyLanes(diffPaths(execGit));
    } catch {
      // Missing `origin/main`, a shallow clone, a git failure or a bad diff all
      // mean the full run: detection must not be able to skip a lane.
      lanes = FULL_RUN;
    }
  }
  emit(lanes, write);
  return { docs: lanes.docs, ui: lanes.ui };
}

const invokedDirectly =
  process.argv[1] !== undefined &&
  pathToFileURL(resolve(process.argv[1])).href ===
    pathToFileURL(fileURLToPath(import.meta.url)).href;

if (invokedDirectly) runCli();
