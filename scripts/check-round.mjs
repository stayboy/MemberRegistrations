#!/usr/bin/env node
// check-round — the round-doc gate. Modes:
//   (default)   the change set from `origin/main...HEAD` (two-ref fallback for a shallow clone)
//   --staged    `git diff --cached --name-only --diff-filter=ACM`, for the pre-commit hook
//   --files ... an explicit document list; there is no diff, so the path-derived rules (R4, R6, R8) skip
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ROUND_DIR = 'documents/rounds/';
const REQUIRED_ROWS = ['Status', 'Tier', 'Base', 'Review rounds', 'Gate runs in parent'];
// The runner emits exactly this shape; a placeholder or a hand-written line does not match.
const SIGNATURE_PATTERN =
  /^gate-run \d{4}-\d{2}-\d{2}T[\d:.]+Z profile=\S+ steps=\d+\/\d+ lines=\d+ bytes=\d+$/m;

// R1: a segment is "<role> <provider>/<model>" with an optional " (<scope>)".
const IMPLEMENTER_SEGMENT_PATTERN = /^(worker|parent)\s+[a-z0-9][a-z0-9._-]*\/\S+(?: \([^)]+\))?$/;
const IMPLEMENTER_ROW_PATTERN = /^\|\s*Implementer\s*\|([^\n]*)\|\s*$/m;
const TIER_ROW_PATTERN = /^\|\s*Tier\s*\|([^\n]*)\|\s*$/m;

// R2: "Tier 2 parent-authored: <reason>" or "FreeMode parent-authored: <reason>" (optionally
// bulleted) inside ## Deviations, with a real reason.
const PARENT_AUTHORED_PATTERN = /^(?:[-*]\s+)?(?:Tier 2|FreeMode) parent-authored:\s*(\S.*)$/;
const PARENT_AUTHORED_MIN_REASON = 20;
const TIER_VALUES = new Set([0, 1, 2]);
const FREE_MODE_PATTERN = /^FreeMode\b/i;

// R9: a FreeMode round opens only on two owner confirmations recorded under ## Seats: the worker line
// confirms the OpenCode default model (or names the presented provider/model chosen), and the reviewer
// line explicitly accepts the named current-session (or chosen) reviewer model. Both follow the
// probed-and-free presentation in AGENTS.md section 3; the gate proves the lines exist, and the
// reviewer's reading proves the presentation happened.
const FREEMODE_WORKER_CONFIRMATION_PATTERN =
  /^Freemode worker confirmed by owner: yes \d{4}-\d{2}-\d{2} \((?:default model|[a-z0-9][a-z0-9._-]*\/\S+)\)$/m;
const FREEMODE_REVIEWER_ACCEPTANCE_PATTERN =
  /^Freemode reviewer accepted by owner: yes \d{4}-\d{2}-\d{2} \([a-z0-9][a-z0-9._-]*\/\S+\)$/m;

// R4: the Tier floor a changed path sets. Tier 2 wins over Tier 1 when both appear.
const TIER2_PATHS = [/^src\/db\/migrations\.ts$/, /^src\/schemas\//, /^src\/authn\//];
const TIER1_PATHS = [/^src\//, /^ui\/src\//, /^mobile\//];

// R6: a change under ui/src/ is a surface change, so the round doc must carry a resolving sign-off
// row and the catalogue's coverage line. R6 never reads a mock image: mocks are git-ignored today.
// A test or a test helper under ui/src is not a surface: it ships no rendered output, so requiring a
// mock sign-off for one would be a false positive that invites a fake row (owner, 2026-11-13).
const UI_SRC_PATTERN = /^ui\/src\//;
const UI_SRC_NON_SURFACE = [
  /^ui\/src\/test\//,
  /\.test\.tsx?$/,
  /\.dom\.test\.tsx$/,
  /\.stories\.tsx?$/,
];
// The mobile app renders from mobile/app/ (Expo Router routes) and mobile/src/
// (primitives, features, copy). Tests, test helpers, stories and the e2e capture/smoke
// harness ship no rendered output, so they are not surface changes.
const MOBILE_SURFACE_PATTERN = /^mobile\/(?:app|src)\//;
const MOBILE_SURFACE_NON_SURFACE = [
  /^mobile\/src\/test\//,
  /^mobile\/src\/e2e\//,
  /^mobile\/e2e\//,
  /\.test\.tsx?$/,
  /\.dom\.test\.tsx$/,
  /\.stories\.tsx?$/,
];
const CATALOGUE_DIR = 'documents/mock-claims/';
const MOCK_ROW_PATTERN = /mockups\/((?:[A-Za-z0-9._-]+\/)+[A-Za-z0-9._-]+\.png)/g;
const MOCK_COVERAGE_PATTERN =
  /^\s*(?:[-*]\s+)?Mock coverage: claimed \d+ .* e2e-only \d+ .* deferred \d+ .* prose \d+/m;
// The policy exempts Tier 0 and Tier 1 bug/copy-only rounds from mock parity ("Mock parity",
// `documents/agents/orchestrator-policy.md`). The guard cannot tell a copy round from a surface round,
// so the doc has to say so in its `## Mock parity` section; the claim is then the reviewer's to check,
// exactly as the Tier row is. Without this the exemption existed only in prose and every copy round
// failed R6 for a mock the policy does not ask it to have.
const COPY_EXEMPT_TIER = 1;
const GIT_STAGED_ARGS = ['diff', '--cached', '--name-only', '--diff-filter=ACM'];

// R8: introducing a direct dependency is a gated decision (AGENTS.md section 16). The tooth is a
// presence check only - it cannot score a package or read its licence before `npm ci` - so it
// requires a changed round doc to carry an Introduction heading naming every new direct name, and
// the manifest to move together with the single root lockfile that covers the `ui` workspace.
const MANIFEST_PATHS = ['package.json', 'ui/package.json', 'mobile/package.json'];
const LOCKFILE_PATH = 'package-lock.json';
const DEPENDENCY_FIELDS = ['dependencies', 'devDependencies'];
const INTRODUCTION_HEADING_PATTERN = /^#{1,6}\s+.*Introduction/im;

const PREFIX = 'check-round: ';

const defaultExecGit = (args) => execFileSync('git', args, { cwd: repoRoot, encoding: 'utf8' });

/** Split `git ... --name-only` output into paths; CRLF and blank lines are tolerated. */
export function parseNameOnly(output) {
  return String(output ?? '')
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);
}

/** The staged change set, for the pre-commit hook. `execGit` is injectable so tests never shell out. */
export function stagedChangedPaths(execGit = defaultExecGit) {
  return parseNameOnly(execGit(GIT_STAGED_ARGS));
}

function changedFiles() {
  const ranges = [
    ['diff', '--name-only', '--diff-filter=ACM', 'origin/main...HEAD'],
    // A shallow clone has no merge base, so fall back to the plain two-ref diff.
    ['diff', '--name-only', '--diff-filter=ACM', 'origin/main', 'HEAD'],
  ];
  let lastError;
  for (const args of ranges) {
    try {
      return parseNameOnly(defaultExecGit(args));
    } catch (error) {
      lastError = error;
    }
  }
  console.error(`check-round: could not compute the changed files (${ranges[0].join(' ')}):`);
  console.error(String(lastError?.stderr ?? lastError?.message).trim());
  process.exit(1);
}

function filesFromArgs(argv) {
  const index = argv.indexOf('--files');
  if (index === -1) return null;
  return argv.slice(index + 1).filter(Boolean);
}

/** The direct dependency names a manifest declares, or null when the content is not a manifest. */
export function manifestDependencyNames(content) {
  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch {
    return null;
  }
  if (parsed === null || typeof parsed !== 'object') return null;
  const names = new Set();
  for (const field of DEPENDENCY_FIELDS) {
    const deps = parsed[field];
    if (deps === null || typeof deps !== 'object') continue;
    for (const name of Object.keys(deps)) names.add(name);
  }
  return names;
}

/**
 * The revision the base blobs are read from. The change set diffs `origin/main...HEAD`, so
 * `origin/main` is the primary base; a checkout that has lost the remote ref can still name the
 * merge base that three-dot diff uses. When neither resolves, the name check skips rather than
 * fails: an unresolvable base is a broken checkout, not a package introduction.
 */
export function resolveBaseRevision(execGit = defaultExecGit) {
  try {
    if (execGit(['rev-parse', '--verify', '--quiet', 'origin/main']).trim() !== '')
      return 'origin/main';
  } catch {
    // fall through to the merge base
  }
  try {
    const mergeBase = execGit(['merge-base', 'origin/main', 'HEAD']).trim();
    if (mergeBase !== '') {
      execGit(['rev-parse', '--verify', '--quiet', mergeBase]);
      return mergeBase;
    }
  } catch {
    // no origin/main and no merge base: the caller skips
  }
  return null;
}

/**
 * The direct dependency names a manifest adds or promotes, comparing the change side to the base.
 * Default mode reads the `HEAD` blob and `--staged` the index blob (`:path`), so the pre-commit hook
 * judges what it is about to write, not the working tree. Returns null when the names cannot be
 * compared (no base revision, unreadable current manifest); a manifest absent from the base
 * contributes every current name, because a newly added manifest introduces them all.
 */
export function newManifestDependencies(manifestPath, options = {}) {
  const execGit = options.execGit ?? defaultExecGit;
  const staged = options.staged === true;
  const baseRevision = options.baseRevision ?? resolveBaseRevision(execGit);
  if (baseRevision === null) return null;
  let current;
  try {
    // Staged mode: the index. Default mode: the commit the change set ends at.
    current = execGit(['show', staged ? `:${manifestPath}` : `HEAD:${manifestPath}`]);
  } catch {
    return null;
  }
  const currentNames = manifestDependencyNames(current);
  if (currentNames === null) return null;
  let baseNames = new Set();
  try {
    const base = manifestDependencyNames(execGit(['show', `${baseRevision}:${manifestPath}`]));
    if (base !== null) baseNames = base;
  } catch {
    // The manifest did not exist at the base: every current name is new.
  }
  return [...currentNames].filter((name) => !baseNames.has(name)).sort();
}

/** The untracked round docs under documents/rounds/, as `git ls-files --others` reports them. */
function untrackedRoundDocs(execGit = defaultExecGit) {
  return parseNameOnly(execGit(['ls-files', '--others', '--exclude-standard', '--', ROUND_DIR]));
}

/**
 * R8 in `--staged` mode: the candidate Introduction records. The staged change set holds only what
 * this commit writes, so a record committed earlier on the branch is invisible to it and the hook
 * would fail every later manifest-touching commit. Add the round docs that differ from the resolved
 * base in the working tree, plus the untracked round docs under documents/rounds/ read from the
 * filesystem. A missing base revision leaves just the staged docs, and the name check skips anyway.
 */
export function stagedRecordCandidates(
  execGit = defaultExecGit,
  listUntracked = untrackedRoundDocs,
) {
  const baseRevision = resolveBaseRevision(execGit);
  if (baseRevision === null) return [];
  const candidates = new Set();
  try {
    const diff = execGit(['diff', '--name-only', baseRevision, '--', ROUND_DIR]);
    for (const path of parseNameOnly(diff)) {
      const normalised = path.replaceAll('\\', '/');
      if (normalised.endsWith('.md') && isRoundDoc(normalised)) candidates.add(normalised);
    }
  } catch {
    // An unreadable diff still leaves the untracked candidates.
  }
  try {
    for (const path of listUntracked(execGit)) {
      const normalised = path.replaceAll('\\', '/');
      if (normalised.endsWith('.md') && isRoundDoc(normalised)) candidates.add(normalised);
    }
  } catch {
    // No untracked listing is not a failure.
  }
  return [...candidates];
}

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Strips one optional surrounding Markdown code span. A span whose body contains its own
 * delimiter (as in "`a` ; `b`") is left alone, so per-segment spans survive the cell pass.
 */
function stripOneCodeSpan(value) {
  const text = value.trim();
  const match = /^(`+)([\s\S]*)\1$/.exec(text);
  if (!match) return text;
  return match[2].includes(match[1]) ? text : match[2].trim();
}

// README.md documents the shape and review-brief.md is the process brief; neither is a round doc.
// A **programme doc** is also not a round doc: `mvp-local.md` states the release's definition of done,
// it outlives the rounds that work against it, and it carries no signature, tier or seat. Treating it as
// a round doc made the definition uncorrectable while the product moved under it - which is exactly how
// a release can pass against a stale definition (owner, 2026-11-15). The notifications pair is programme
// material for the same reason: a build plan and a contract register outlive the rounds they map.
const PROGRAMME_DOCS = [
  `${ROUND_DIR}mvp-local.md`,
  `${ROUND_DIR}notifications-build-plan.md`,
  `${ROUND_DIR}notifications-contract-divergence.md`,
];

export function isRoundDoc(path) {
  if (!path.startsWith(ROUND_DIR)) return false;
  if (path === `${ROUND_DIR}README.md` || path === `${ROUND_DIR}review-brief.md`) return false;
  if (PROGRAMME_DOCS.includes(path)) return false;
  return /^[^/]+\.md$/.test(path.slice(ROUND_DIR.length));
}

function isCodePath(path) {
  return path.startsWith('src/') || path.startsWith('ui/src/') || path.startsWith('mobile/');
}

/**
 * The `Tier` row's cell and the number it leads with. The corpus writes `2 - Reviewed` and
 * `1 - Plan`, so only the leading integer is read. `FreeMode` is the named tier (AGENTS.md section 3):
 * it is carried as value 2 so it meets every Tier floor and keeps Tier 2's worker and seat rules.
 * The match is case-insensitive.
 */
function tierRow(text) {
  const match = TIER_ROW_PATTERN.exec(text);
  if (!match) return { present: false, value: null, freeMode: false, cell: '' };
  const cell = match[1].trim();
  if (FREE_MODE_PATTERN.test(cell)) return { present: true, value: 2, freeMode: true, cell };
  const value = /^(\d+)/.exec(cell);
  return { present: true, value: value === null ? null : Number(value[1]), freeMode: false, cell };
}

function tierLabel(tier) {
  return tier.freeMode ? 'FreeMode' : `Tier ${tier.value}`;
}

/** The lines under a top-level heading, stopping at the next one. */
function sectionLines(text, heading) {
  const lines = text.split(/\r?\n/);
  const pattern = new RegExp(`^##\\s+${heading}\\s*$`);
  const start = lines.findIndex((line) => pattern.test(line));
  if (start === -1) return [];
  const body = lines.slice(start + 1);
  const end = body.findIndex((line) => /^#{1,2}\s/.test(line));
  return end === -1 ? body : body.slice(0, end);
}

const deviationsLines = (text) => sectionLines(text, 'Deviations');

/**
 * R7: an unattended round opens with a grill round. The doc must carry a `## Grill` section holding at
 * least one numbered question, and each question must name its recommendation and its cost - the three
 * parts AGENTS.md section 2 requires. A round that took a decision nobody grilled fails here rather than
 * in a later review.
 */
function grillFailures(text, label, fail) {
  const section = sectionLines(text, 'Grill');
  if (section.length === 0) {
    fail(
      `${label}: an unattended round needs a "## Grill" section - the numbered frontier, each question with its recommendation and its cost (R7)`,
    );
    return;
  }
  const starts = section
    .map((line, index) => ({ line: line.trim(), index }))
    .filter((entry) => /^\d+\.\s+\S/.test(entry.line))
    .map((entry) => entry.index);
  if (starts.length === 0) {
    fail(`${label}: "## Grill" holds no numbered question (R7)`);
    return;
  }
  // A question runs from its number to the next one, so its recommendation and cost may sit on the
  // lines under it rather than on one very long line.
  for (const [position, start] of starts.entries()) {
    const end = position + 1 < starts.length ? starts[position + 1] : section.length;
    const block = section.slice(start, end).join(' ').replace(/\s+/g, ' ').trim();
    const number = /^(\d+)\./.exec(block)?.[1] ?? '?';
    if (!/recommend/i.test(block)) {
      fail(`${label}: grill question ${number} names no recommendation (R7)`);
    }
    if (!/cost/i.test(block)) {
      fail(`${label}: grill question ${number} names no cost (R7)`);
    }
  }
}

/** The reviewer's seat verdict (R5), the first `Seat:` line in `## Review`. */
function seatVerdict(text) {
  return (
    sectionLines(text, 'Review')
      .map((line) => line.trim())
      .find((line) => /^Seat:/i.test(line)) ?? null
  );
}

function hasParentAuthoredDeviation(text) {
  return deviationsLines(text).some((line) => {
    const match = PARENT_AUTHORED_PATTERN.exec(line.trim());
    return match !== null && match[1].trim().length >= PARENT_AUTHORED_MIN_REASON;
  });
}

/** The highest Tier floor the changed paths demand, naming the first path that sets it. */
function tierFloor(changedPaths) {
  let floor = null;
  for (const path of changedPaths) {
    if (TIER2_PATHS.some((pattern) => pattern.test(path))) return { tier: 2, path };
    if (floor === null && TIER1_PATHS.some((pattern) => pattern.test(path))) {
      floor = { tier: 1, path };
    }
  }
  return floor;
}

/**
 * The catalogue set names under documents/mock-claims/; [] when the directory does not exist. R6
 * treats every name as a match source for a sign-off row's path, because a state may live in one
 * catalogue while its image path sits under another set's folder.
 */
function catalogueNames() {
  try {
    return readdirSync(join(repoRoot, 'documents', 'mock-claims'))
      .filter((name) => name.endsWith('.json'))
      .map((name) => name.slice(0, -'.json'.length));
  } catch {
    return [];
  }
}

/** The `mockups/<set>/<state>.png` or `mockups/<set>/<group>/<state>.png` paths a `## Mock sign-off` row names, with that row's text. */
function mockSignOffRows(text) {
  const rows = [];
  for (const line of sectionLines(text, 'Mock sign-off')) {
    for (const match of line.matchAll(MOCK_ROW_PATTERN)) {
      rows.push({ path: `mockups/${match[1]}`, line });
    }
  }
  return rows;
}

/** A catalogue file as JSON, or null when it is missing or not an object. */
function readCatalogue(readText, file) {
  try {
    const parsed = JSON.parse(readText(file));
    return parsed !== null && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

/**
 * The first catalogue, in **sorted** `names` order, that holds a state whose `mock.path` is `path`
 * (normalised slashes) — null when none does. The names are walked sorted, so a path two catalogues
 * share resolves the same state however the listing orders them; a missing or unparsable catalogue
 * is skipped, not an error a row fails on: the match sources are whatever the listing returns.
 */
function resolveMockState(readText, names, path) {
  for (const name of [...names].sort()) {
    const catalogueFile = `${CATALOGUE_DIR}${name}.json`;
    const catalogue = readCatalogue(readText, catalogueFile);
    if (catalogue === null) continue;
    const states =
      catalogue.states !== null && typeof catalogue.states === 'object' ? catalogue.states : {};
    const hit = Object.entries(states).find(
      ([, state]) =>
        state !== null &&
        typeof state === 'object' &&
        typeof state.mock?.path === 'string' &&
        state.mock.path.replaceAll('\\', '/') === path,
    );
    if (hit !== undefined) return { catalogueFile, stateName: hit[0], state: hit[1] };
  }
  return null;
}

// R6 surfaces: the desktop UI resolves against any catalogue (a folder is a set name, not a
// catalogue name); the mobile app resolves against documents/mock-claims/mobile.json only.
const MOCK_SURFACES = {
  ui: {
    changeLabel: 'ui/src/',
    catalogue: null,
    rowPrefix: null,
  },
  mobile: {
    changeLabel: 'mobile/',
    catalogue: 'mobile',
    rowPrefix: 'mockups/mobile/',
  },
};

/**
 * R6: a round that changes ui/src/** or the mobile surface must carry a `## Mock sign-off` row
 * naming a mock image whose catalogue state is `signed`, plus the coverage line the generator
 * prints. The mock file is never read — mocks are git-ignored, so the row proves the sign-off and
 * the catalogue, not the pixels. For the UI the row does not have to resolve in the catalogue its
 * folder names: the folder is a set name, not a catalogue name (the notifications' states are
 * catalogued in v2-events.json while their images sit in mockups/notifications/), so every
 * catalogue the listing returns is searched for a state whose mock.path equals the row's path.
 * The mobile surface is scoped to mockups/mobile/ rows and documents/mock-claims/mobile.json.
 */
function checkMockSignOff(label, text, readText, listCatalogues, fail, surface = MOCK_SURFACES.ui) {
  const tier = tierRow(text);
  const declaredExempt = sectionLines(text, 'Mock parity').some(
    (line) => /\bexempt\b/i.test(line) && /copy[- ]only/i.test(line),
  );
  if (declaredExempt && tier.value !== null && tier.value <= COPY_EXEMPT_TIER) return;
  const catalogues = listCatalogues === null ? null : listCatalogues();
  if (surface.catalogue === null) {
    if (catalogues !== null && catalogues.length === 0) {
      fail(
        `${label}: the change touches ${surface.changeLabel} but ${CATALOGUE_DIR} holds no claim catalogue (R6: a surface change with no catalogue)`,
      );
      return;
    }
  } else {
    const listed = catalogues === null || catalogues.includes(surface.catalogue);
    const scopedCatalogue = listed
      ? readCatalogue(readText, `${CATALOGUE_DIR}${surface.catalogue}.json`)
      : null;
    if (scopedCatalogue === null) {
      fail(
        `${label}: the change touches ${surface.changeLabel} but ${CATALOGUE_DIR}${surface.catalogue}.json is missing or unreadable (R6: a mobile surface change requires the mobile catalogue)`,
      );
      return;
    }
  }
  if (sectionLines(text, 'Mock sign-off').length === 0) {
    fail(
      `${label}: a change under ${surface.changeLabel} needs a "## Mock sign-off" section with a row naming "mockups/<set>/<state>.png", the state marked "signed", plus the "Mock coverage:" line (R6)`,
    );
    return;
  }
  const rows = mockSignOffRows(text);
  if (rows.length === 0) {
    fail(`${label}: "## Mock sign-off" has no row naming "mockups/<set>/<state>.png" (R6)`);
  }
  const scopedRows =
    surface.rowPrefix === null
      ? rows
      : rows.filter((row) => row.path.startsWith(surface.rowPrefix));
  if (surface.rowPrefix !== null && rows.length > 0 && scopedRows.length === 0) {
    fail(`${label}: "## Mock sign-off" has no row naming "${surface.rowPrefix}<state>.png" (R6)`);
  }
  for (const row of scopedRows) {
    // The png's folder is a set name, not a catalogue name: v2-events.json catalogues the
    // notifications' states while their images sit in mockups/notifications/. The injected listing
    // is the match-source set, and the first catalogue to hold the path resolves the row; without
    // a listing (the readText-only test mode) the row's folder stays the one candidate, as before.
    const names =
      surface.catalogue !== null
        ? [surface.catalogue]
        : catalogues === null
          ? [row.path.split('/')[1]]
          : catalogues;
    const hit = resolveMockState(readText, names, row.path);
    if (hit === null) {
      fail(
        surface.catalogue !== null
          ? `${label}: no state in ${CATALOGUE_DIR}${surface.catalogue}.json has mock.path ${row.path} (R6: the row must resolve to a signed mobile catalogue state)`
          : `${label}: no catalogue in ${CATALOGUE_DIR} has a state whose mock.path is ${row.path} (R6: the row must resolve to a state in a catalogue)`,
      );
      continue;
    }
    // `auto-signed` satisfies R6 in unattended mode: the state names its basis and is listed for the
    // reviewer's second look (AGENTS.md section 17); `signed` stays owner-only.
    if (hit.state.coverage !== 'signed' && hit.state.coverage !== 'auto-signed') {
      fail(
        `${label}: state "${hit.stateName}" in ${hit.catalogueFile} is coverage "${hit.state.coverage}", not "signed" (R6)`,
      );
      continue;
    }
    if (!/\bsigned\b/i.test(row.line)) {
      fail(`${label}: the row for ${row.path} does not mark the state "signed" (R6)`);
    }
  }
  if (!MOCK_COVERAGE_PATTERN.test(text)) {
    fail(
      `${label}: missing the line "Mock coverage: claimed <n> · e2e-only <n> · deferred <n> · prose <n>" (R6; node scripts/round/mock-claims.mjs prints it)`,
    );
  }
}

/**
 * Pure check: the round docs selected by the change, the full changed-path list (null when there
 * is no diff, as in `--files` mode) and a reader. `options.listCatalogues` is the injectable
 * `documents/mock-claims/` listing R6 needs; `options.readNewManifestDependencies` is the injectable
 * git seam R8 uses to diff a manifest against its base; `options.listExtraRecordDocs` adds the
 * candidate Introduction records R8 reads outside the changed set in `--staged` mode. Returns the
 * failure lines, prefixed for the CLI.
 */
export function checkDocuments(files, changedPaths, readText, options = {}) {
  const failures = [];
  const fail = (message) => failures.push(`${PREFIX}${message}`);
  const listCatalogues =
    typeof options.listCatalogues === 'function' ? options.listCatalogues : null;
  const readNewManifestDependencies =
    typeof options.readNewManifestDependencies === 'function'
      ? options.readNewManifestDependencies
      : null;
  // R8 in `--staged` mode: round docs outside the staged set that may carry an earlier record.
  const listExtraRecordDocs =
    typeof options.listExtraRecordDocs === 'function' ? options.listExtraRecordDocs : null;
  // R6 applies only when the diff shows a surface change; `--files` mode has no diff to read.
  const touchesUiSrc =
    changedPaths !== null &&
    changedPaths.some(
      (path) => UI_SRC_PATTERN.test(path) && !UI_SRC_NON_SURFACE.some((skip) => skip.test(path)),
    );
  const touchesMobileSurface =
    changedPaths !== null &&
    changedPaths.some(
      (path) =>
        MOBILE_SURFACE_PATTERN.test(path) &&
        !MOBILE_SURFACE_NON_SURFACE.some((skip) => skip.test(path)),
    );

  // R3: code moved, so a round doc must have been selected. Only with a real changed-file list.
  if (changedPaths !== null && files.length === 0) {
    const code = changedPaths.filter(isCodePath);
    if (code.length > 0) {
      fail(
        `a round doc is required when the change touches src/**, ui/src/** or mobile/** (R3: selected none; touched ${code[0]}${code.length > 1 ? ` and ${code.length - 1} more` : ''})`,
      );
    }
  }

  // R4: the path-derived Tier floor, computed once. It applies to every selected doc.
  const floor = changedPaths === null ? null : tierFloor(changedPaths);
  // R8 reads the selected docs again after the loop; keep the text it already read.
  const docTexts = [];

  for (const file of files) {
    let text;
    try {
      text = readText(file);
    } catch {
      fail(`${file}: round doc not found`);
      continue;
    }
    docTexts.push({ file, text });

    for (const row of REQUIRED_ROWS) {
      const pattern = new RegExp(`^\\|\\s*${escapeRegExp(row)}\\s*\\|`, 'm');
      if (!pattern.test(text)) {
        fail(`${file}: missing round-doc header row "${row}"`);
      }
    }
    if (!SIGNATURE_PATTERN.test(text)) {
      fail(
        `${file}: missing a real gate-run signature line (expected "gate-run <ISO-8601> profile=<name> steps=<n>/<n> lines=<n> bytes=<n>")`,
      );
    }

    // R1: the Implementer row exists and every segment is "<role> <provider>/<model> (<scope>)".
    const implementerMatch = IMPLEMENTER_ROW_PATTERN.exec(text);
    let segments = [];
    if (!implementerMatch) {
      fail(
        `${file}: missing round-doc header row "Implementer" (R1: expected "parent|worker <provider>/<model> (<scope>)", segments separated by ";")`,
      );
    } else {
      // The README template wraps the whole cell in one code span; authors also backtick ids.
      const cell = stripOneCodeSpan(implementerMatch[1]);
      if (cell === '') {
        fail(
          `${file}: the Implementer row is empty (R1: expected "parent|worker <provider>/<model> (<scope>)")`,
        );
      }
      segments = cell === '' ? [] : cell.split(/\s*;\s*/).map(stripOneCodeSpan);
      for (const segment of segments) {
        if (!IMPLEMENTER_SEGMENT_PATTERN.test(segment)) {
          fail(
            `${file}: malformed Implementer segment "${segment}" (R1: each segment is "parent|worker <provider>/<model>" with an optional " (<scope>)")`,
          );
        }
      }
    }

    // R2: Tier 2 needs a worker segment, or a stated parent-authored deviation.
    const tier = tierRow(text);
    if (tier.present && tier.value === null) {
      fail(
        `${file}: the Tier row is "${tier.cell}", which has no leading number (R2: expected 0, 1, 2 or FreeMode)`,
      );
    }
    if (tier.value !== null && !TIER_VALUES.has(tier.value)) {
      fail(
        `${file}: the Tier row is "${tier.cell}", whose value ${tier.value} is not 0, 1 or 2 (R2: expected 0, 1, 2 or FreeMode)`,
      );
    }
    if (tier.value === 2) {
      const hasWorker = segments.some((segment) => segment.startsWith('worker '));
      if (!hasWorker && !hasParentAuthoredDeviation(text)) {
        fail(
          `${file}: ${tierLabel(tier)} needs a "worker <provider>/<model>" Implementer segment or a "## Deviations" line "Tier 2 parent-authored: <reason>" or "FreeMode parent-authored: <reason>" of at least ${PARENT_AUTHORED_MIN_REASON} characters (R2)`,
        );
      }
    }

    // R7: an unattended round names its grill. The Mode row is the corpus's own marker.
    const modeCell = /^\|\s*Mode\s*\|([^\n]*)\|\s*$/m.exec(text)?.[1] ?? '';
    if (/unattended/i.test(modeCell)) {
      grillFailures(text, file, fail);
    }

    // R5: a Tier 2 round records the reviewer's seat verdict in "## Review".
    if (tier.value === 2) {
      const seat = seatVerdict(text);
      if (seat === null) {
        fail(
          `${file}: ${tierLabel(tier)} needs a "Seat: consistent" line in "## Review" (R5: the reviewer's verdict on the Implementer row)`,
        );
      } else if (/contradicted/i.test(seat)) {
        fail(`${file}: the Seat line records "contradicted"; a contradicted seat is REWORK (R5)`);
      }
    }

    // R9: a FreeMode round carries both owner confirmations (worker default, reviewer acceptance).
    if (tier.freeMode) {
      if (!FREEMODE_WORKER_CONFIRMATION_PATTERN.test(text)) {
        fail(
          `${file}: FreeMode needs a "Freemode worker confirmed by owner: yes <YYYY-MM-DD> (default model|<provider>/<model>)" line (R9: confirmed at round open after the probed-and-free presentation)`,
        );
      }
      if (!FREEMODE_REVIEWER_ACCEPTANCE_PATTERN.test(text)) {
        fail(
          `${file}: FreeMode needs a "Freemode reviewer accepted by owner: yes <YYYY-MM-DD> (<provider>/<model>)" line (R9: the named current-session reviewer, explicitly accepted at round open)`,
        );
      }
    }

    // R4: the Tier row cannot sit below the floor its own change sets.
    if (floor !== null && tier.value !== null && tier.value < floor.tier) {
      fail(
        `${file}: Tier ${tier.value} is below the floor set by ${floor.path} (R4: Tier >= ${floor.tier} required)`,
      );
    }

    // R6: a surface change cites the mock it was signed against.
    if (touchesUiSrc) checkMockSignOff(file, text, readText, listCatalogues, fail);
    if (touchesMobileSurface)
      checkMockSignOff(file, text, readText, listCatalogues, fail, MOCK_SURFACES.mobile);
  }

  // R8: a manifest that moves a direct dependency name needs an introduction record, and the root
  // lockfile must move with it. Path-derived, so `--files` mode (changedPaths null) skips it; the
  // same skip applies when no reader is injected (the pure test seam) or when the base revision
  // cannot be resolved. A version-only change has no new names and never reaches the record check.
  if (changedPaths !== null) {
    const manifests = changedPaths.filter((path) => MANIFEST_PATHS.includes(path));
    if (manifests.length > 0) {
      if (!changedPaths.includes(LOCKFILE_PATH)) {
        fail(
          `${manifests.join(' and ')} moved but ${LOCKFILE_PATH} did not (R8: the manifest and the root lockfile land in the same commit)`,
        );
      }
      const newNames = [];
      if (readNewManifestDependencies !== null) {
        for (const manifest of manifests) {
          let names;
          try {
            names = readNewManifestDependencies(manifest);
          } catch {
            names = null;
          }
          if (!Array.isArray(names)) continue;
          for (const name of names) {
            if (!newNames.includes(name)) newNames.push(name);
          }
        }
      }
      if (newNames.length > 0) {
        // A record is a round doc whose heading contains "Introduction". One record must name every
        // new package as an exact substring: a suite glob ("@tiptap/*") is not the name. In
        // `--staged` mode the changed set holds only this commit, so add the candidate records the
        // caller discovered outside it (a record committed earlier on the branch, an untracked doc).
        const recordTexts = [...docTexts];
        if (listExtraRecordDocs !== null) {
          const seen = new Set(recordTexts.map(({ file }) => file));
          let extra = [];
          try {
            extra = listExtraRecordDocs() ?? [];
          } catch {
            // No candidate list is not a failure; the staged docs still stand.
          }
          for (const path of extra) {
            const normalised = path.replaceAll('\\', '/');
            if (seen.has(normalised)) continue;
            seen.add(normalised);
            try {
              recordTexts.push({ file: normalised, text: readText(normalised) });
            } catch {
              // A candidate that cannot be read simply does not satisfy the record.
            }
          }
        }
        const records = recordTexts.filter(({ text }) => INTRODUCTION_HEADING_PATTERN.test(text));
        const satisfied = records.some(({ text }) => newNames.every((name) => text.includes(name)));
        if (!satisfied) {
          const missing = newNames.filter(
            (name) => !records.some(({ text }) => text.includes(name)),
          );
          // If every name is named somewhere but no single record names them all, the record is split.
          const toReport = missing.length > 0 ? missing : newNames;
          for (const name of toReport) {
            fail(
              `new package "${name}" has no introduction record: a changed round doc needs a heading matching "Introduction" and must name it (R8; AGENTS.md section 16)`,
            );
          }
        }
      }
    }
  }

  return failures;
}

function run(argv) {
  const supplied = filesFromArgs(argv);
  const staged = argv.includes('--staged');
  // In `--files` mode the caller names the documents and there is no diff to consult.
  let changedPaths;
  if (supplied !== null) {
    changedPaths = null;
  } else if (staged) {
    try {
      changedPaths = stagedChangedPaths();
    } catch (error) {
      console.error(
        `check-round: could not compute the staged files (${GIT_STAGED_ARGS.join(' ')}):`,
      );
      console.error(String(error?.stderr ?? error?.message).trim());
      process.exit(1);
    }
  } else {
    changedPaths = changedFiles();
  }
  if (changedPaths !== null) changedPaths = changedPaths.map((path) => path.replaceAll('\\', '/'));
  const files = (supplied ?? changedPaths)
    .map((path) => path.replaceAll('\\', '/'))
    .filter((path) => path.endsWith('.md'))
    .filter(isRoundDoc);

  const failures = checkDocuments(
    files,
    changedPaths,
    (file) => readFileSync(join(repoRoot, file), 'utf8'),
    {
      listCatalogues: catalogueNames,
      // R8 reads the base blob per manifest; null means the names could not be compared, so it skips.
      readNewManifestDependencies: (manifest) => newManifestDependencies(manifest, { staged }),
      // The staged set holds only this commit; the hook also reads an earlier record from the tree.
      listExtraRecordDocs: staged ? () => stagedRecordCandidates() : null,
    },
  );

  if (failures.length > 0) {
    for (const failure of failures) console.error(failure);
    process.exit(1);
  }

  console.log(`check-round: ok (${files.length} round doc${files.length === 1 ? '' : 's'})`);
}

// Importing this module (the meta test does) must not run the guard.
// Windows paths are case-insensitive, so the entry point is compared the same way there.
const invokedDirectly =
  process.argv[1] !== undefined &&
  (process.platform === 'win32'
    ? resolve(process.argv[1]).toLowerCase() === fileURLToPath(import.meta.url).toLowerCase()
    : resolve(process.argv[1]) === fileURLToPath(import.meta.url));

if (invokedDirectly) run(process.argv.slice(2));
