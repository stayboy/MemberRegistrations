# Repo rules — MemberRegistrations

Working agreement for agents in this repository. These are rules, not suggestions. The detailed
procedure lives in the shared `orchestrator` skill (`~/.agents/skills/orchestrator/SKILL.md`); the repo
delta is `documents/agents/orchestrator-policy.md`. This file owns the non-negotiables.

## 1. Spec first

- `documents/specs/member-registrations-api.md` is the source of truth. Any behaviour change updates
  the spec **before** code.
- If code and spec disagree, stop and fix both in the same change. Never leave a decision only in a
  chat transcript.

## 2. Grill before building

- For a non-trivial feature, run the grilling interview: map the design tree, ask the whole frontier
  in one round (numbered questions, each with a recommendation and its cost), and wait for answers.
- **`grill-me` is the session trigger and the skill the seat loads.** The word in a session means run the `grill-flash`
  seat; the method is the `grilling` skill, which the plugin's one-line `grill-me` file wraps. **The seat is dispatched
  with an instruction to invoke `grill-me` before it writes the round** (owner, 2026-12-02): a brief that reproduces
  the round's format without loading the skill is a parent-written frontier, not a grill, and records itself under the
  rule below. **The owner rules (2026-11-24) that the round records the seat's frontier and
  the seat's answers.** A frontier the parent wrote and relayed is the owner answering directly under §2 - legal,
  but not a grill - so the round records it in `## Deviations` rather than labelling it a seat-run grill. The ruling
  followed a round that opened with the parent's own questions.
- **A grill round stays the seat's** (owner, 2026-11-30). Any grill vocabulary in the owner's message - `grill`,
  `grill-me`, `grill round`, "re-pose the questions" - is an instruction to run the `grill-flash` seat and to
  present **its** round. A fact the seat got wrong is corrected in a note beside the round, never by rewriting the
  round; a substitution is the 2026-11-24 case above and is recorded as the owner answering the parent directly.
- **Every open question is settled by a grill round** — a spec, a round or a design decision with
  behaviour or design consequence, not yet recorded as settled, is put to the numbered frontier with a
  recommendation and a cost per question; the agent must not settle it by a binary choice, a silent
  deferral or its own resolution. The owner may answer directly at any point (the grill is the default,
  not a gate), and an owner's binary answer is accepted and recorded in the spec; §17's auto-accept is
  the owner's standing consent, not the agent's own resolution. A trivial clarification is not an open
  question (owner, 2026-11-22).
- Do not write implementation code until the frontier is empty **and the owner has explicitly approved
  the amended spec**. Approval is a separate, explicit step. In an unattended round (§17) the end-of-round
  go-forward grill is auto-accepted, but the spec is still amended and recorded before any code.
- Record every settled decision in the spec, including the ones that were rejected.
- **A behavioural spec is reviewed by a separate higher-model session before the implementer builds
  against it, at every tier; the author's own reading never counts** (owner, 2026-11-05). Procedure:
  the canonical skill's Procedure step 1b. Reviewer model and the Tier 0 record:
  `documents/agents/orchestrator-policy.md`.
- After approval, a behavioural change to a spec needs re-approval. Typo, formatting and clarifying
  edits are allowed with a changelog line in the spec and a note in the ticket or round doc.

## 3. Execution modes

Use the tiered workflow in the shared `orchestrator` skill, narrowed by
`documents/agents/orchestrator-policy.md`. Record the tier in the round doc (Tier 0: in the commit
body).

- **Tier 0 (Solo)** — docs, config, or a contained change the owner explicitly places at Tier 0
  (trivial or no behaviour risk). A worker implements where there is code to write, and the worker-model
  seat reviews the change at Tier 0 too; the parent answers its findings, integrates, self-reviews and
  self-accepts, and the commit body is the record.
- **Tier 1 (Plan)** — a behavioural change. Approved spec + a worker implements + the parent accepts in
  writing.
- **Tier 2 (Reviewed)** — multi-file behaviour, migrations, auth, wire contracts or risk. Tier 1 plus
  an independent code review (Standards + Spec). The code reviewer is
  `opencode/deepseek-v4.1-flash-free` — the free OpenCode serving of DeepSeek V4.1 Flash 1214 —
  whenever the worker did not run on the 1214 model; when it did, or when that rung fails (a probe or
  dispatch failure disables it for the day), the reviewer falls to the next `reviewer-pro` rung (in
  both windows the lead is `ollama-cloud/mistral-large-4`, owner, 2026-12-25; at peak
  `ollama-cloud/mimo-v2.6-pro`, then its cline-pass serving, follow it). Non-code reviews — spec
  reviews and §10a protected-text reviews — follow the same `reviewer-pro` ranking: both windows lead
  `mistral-large-4` (ollama-cloud), with peak taking the mimo chain behind it and off-peak the 1214
  rungs (owner, 2026-12-22 — retiring build `0813` for the ollama provider). In an attended round over
  budget the parent asks the owner whether the review runs on mistral-large-4 or the other leading
  candidate for that window before dispatch. The
  worker seat (`worker-flash`) runs on the 1214 build: the free OpenCode serving first in both
  windows (owner, 2026-12-21), then the window's paid 1214 serving, then
  `ollama-cloud/minimax-m3.1-flash` fallback in both windows.
- **FreeMode (owner, 2026-12-04; amended 2026-12-14)** — a named tier for the work the owner places in it: ordinary
  behaviour, a migration, a wire change or auth. The **worker** is the `freemode-worker` class
  (`documents/agents/seats.json`): unpinned, so a dispatch uses the OpenCode default model, and
  before the first dispatch of a round the parent presents the probed-and-free models (probed correct
  that day and free (zero catalogue cost, or the provider Free tier), grouped opencode, then ollama-cloud, then cline-pass, in
  that order) and the owner explicitly confirms the default or names a presented model — no
  confirmation, no dispatch. The **reviewer is the current session by default** — the parent, a
  different session from the worker and never the author of what it reviews — and at round open the
  owner explicitly accepts the named current-session model as reviewer, after the same
  probed-and-free presentation (the current-session model is the default proposal); it reviews
  **after every round** the worker does, against the approved spec. That review is
  **spec-conformance only**: it blocks on a contradiction with the spec, a failing gate, or a
  behavioural change with no test; style, robustness and polish are recorded as notes and do not
  block. **FreeMode never writes or reviews a spec, protected text or a grill round** (owner,
  2026-12-04): those keep `reviewer-pro` for a spec and a protected document and `grill-flash` for a
  grill, and work on one is not a FreeMode round. It is a tier, not a gate waiver: section 10a and
  section 17 are unchanged. The round doc records it as `| Tier | FreeMode |`.

A worker implements at every tier (owner, 2026-11-16), and at Tier 0 the worker-model seat also reviews the
change before the parent self-accepts; the parent integrates, runs the gates, writes the
round doc (the commit body at Tier 0) and accepts, and at Tier 2 the reviewer gate stays independent of the
worker (see the policy). In FreeMode the worker still implements and the current session reviews, at the
lighter standard the bullet above names.
If the tier is genuinely ambiguous, put it in the grill round; do
not guess. Tier 3 and a dedicated UI tester stay deferred; the V2 UI gate is the minimal check in
ticket 19.

## 3a. Parallel workers

Parallel work is **opt-in per round**, recorded on round-doc line 1 as `Workers: parallel (tracks: …)`
or `Workers: parallel (slices: …)`. Eligibility is mechanical: the work partitions into file-disjoint
tracks/slices with no shared symbols, wire contracts or call-chain seams; a coupled unit merges into
one. The parent owns git and every shared file (migrations run one at a time); a track that delivers a
shared file owns it and the other tracks must not touch it. Tracks must be similar-sized; an uneven
pair runs serially. Persistent worktree slots are mandatory for parallel tracks (a slot reuses its
install while the deps stamp matches — `node scripts/deps.mjs` — and a fresh slot pays one install).
Two building workers by default — the cap is a memory guard, so record the peak RSS; workers run
unit/API tests only, never a browser harness, and the parent's merged pass is the gate. Each round
verifies only its own track; the cross-track integration is a post-merge pass on `main`. Rules live in
`~/.agents/skills/orchestrator/references/parallel-workers.md`; incident evidence, once owner-accepted,
lives in `documents/lessons.md`.

- **A round that builds a UI and its API together follows `documents/agents/parallel-ui-api.md`** (owner,
  2026-11-22; `0813` review 2026-11-23). The committed OpenAPI snapshot is the seam: the contract merges first, a UI
  track branches only after it and builds against generated mocks, and a screen merges only when the endpoint it
  calls is implemented on `main` and passes conformance. A **frozen** contract qualifies this section's "no shared
  wire contracts"; an unfrozen one does not, and the tracks run serially.

## 4. Date and time

- Backend dates are **UTC calendar dates**. Every default and every "today" uses UTC.
- `series.timezone` is the only override, and only for deciding "today" for that series.
- Clients convert to local time. The API never returns timezone-shifted dates.

## 5. History is append-only

- Never hard-delete a record that has history. End or archive it instead.
- Shepherding calls have no update and no delete. Corrections are new calls.
- The single exception is member purge, which is PII erasure and must be documented as such.

## 6. Security and privacy

- API routes require the bearer token. Browser traffic goes through the session gateway (`/auth/*`,
  `/gateway/v1/*`), which runs in the same Express app and Vercel function as the API and rewrites
  internally to `/v1/*`; it alone holds the bearer.
- The browser holds only a short-lived, revocable session credential, sent as a bearer header and
  stored in `sessionStorage`, never the API bearer and never an auth cookie. The bearer must not appear
  in the bundle, `localStorage`, a URL, a log or a screenshot.
- Sessions, magic links and rate-limit counters live in Postgres; do not rely on per-instance memory.
- Magic links go through a `Mailer` port: Resend in production, console/no-op in development and tests.
  Only active officers seeded by CLI can sign in; there is no self-service or domain allowlist.
- Browser writes carry no `X-Actor-Id`; the gateway derives it from the authenticated officer and
  discards a client-supplied value. For direct server-to-server callers, `X-Actor-Id` remains audit
  attribution, not authentication.
- V2 has no per-officer authorization: every authenticated officer can read and write the whole
  register. Do not imply otherwise in the UI or docs.
- Personal-data responses send `Cache-Control: no-store`.

## 7. Verification

- `npm run verify:fast` = `format:check` + `lint` + `typecheck` + `test`.
- `npm run verify` = `verify:skill` + `verify:fast` + `build`; it is the full form of the required `verify` check.
- CI creates the three required checks (`verify`, `ui`, `ui-e2e`) for every pull request and runs the
  full `verify` profile for any change that is not docs-only; the UI jobs run in full only when the diff
  touches a `ui/**` path or a shared input. A docs-only change — the allowlist in
  `scripts/ci/classify-lanes.mjs` — runs the `docs` profile of `scripts/verify.mjs` instead
  (`verify:skill`, `check-round`, `format:check` and `tests/meta`, ending in a `gate-run … profile=docs`
  line); a change touching no `ui/**` path and no shared input runs the UI jobs as no-ops. The
  shared-input list lives in the same module, and edits to either list need the owner's word before
  merge. The `changes` job cannot fail: it writes full defaults before detection, a detection error
  keeps them, and a gated step reads a missing output as full. A missing or failing classifier, an
  unknown path, or an unresolvable merge base means the full run for all three jobs. A no-op job still
  runs, skips only its heavy steps and reports its required check green. A push to `main` always runs
  everything. `verify` remains required; a skipped _job_ is not an option, because a skipped
  job leaves its required check pending and blocks the merge.
- `npm run verify:skill` checks the installed orchestrator skill (files, hashes, seat ids) and this
  repo's pointer; in CI only the pointer is checked.
- `npm run smoke` builds and exercises the compiled server against PGlite. Run it for migrations,
  auth, wire-contract or cross-cutting changes.
- `.githooks/pre-commit` runs `verify:precommit` — `check-round`, `format:check`, `lint` and `typecheck`; install
  it with `npm run hooks:install`. The suite and the build are CI's full `verify` gate;
  the ruleset makes the `verify` check required, and a docs-only pull request satisfies it through
  the `docs` profile; `smoke` remains a manual gate for migrations, auth, wire-contract and
  cross-cutting changes. The hook can be bypassed with `--no-verify`; this file remains the primary
  rule.

Durable process rules live in `documents/lessons.md`; `npm run verify` and `verify:fast` print a bounded per-step summary and write full logs to `.gates/`.

## 8. Tests

- Every behavioural change gets a test that fails before it and passes after it.
- A test command that runs zero tests is a failure, never a pass.
- When a suite is flaky: read the total, isolate the failing test, then re-run it. **Two automatic re-runs
  per round in total; a third failure parks the round** (owner, 2026-11-15): the round doc records the two
  attempts, the failing test and the totals, and the round does not continue until the owner or the next
  round resolves it. A third attempt is evidence the failure is not flake.
- Tests assert external behaviour — responses, persisted rows, computed counts — not internals.

## 9. Commit, push, PR merge

- Spec approval does **not** authorise a commit. Each of commit, push, PR and merge needs its own
  explicit owner instruction — except that "merge" invoked while the work is uncommitted authorises
  the whole chain (commit → push → PR → wait for the checks → squash merge → pull), and "go
  unattended" pre-authorises those four for that round, or for every round up to the milestone it names
  (§17). Every action outside the round still
  needs its own instruction. Verb definitions: `.github/merge-policy.md` (Verb glossary).
- The **git-executor** seat (`.opencode/agents/git-executor.md`; class `git-executor`, a free provider
  first and the metered one last, mapped in `documents/agents/seats.json`) may execute the command on a
  brief that quotes the owner's verb; the parent keeps the decision and verifies every result. The seat
  never infers consent, runs one verb per brief, and parks when unavailable. Its verbs are `branch`, `commit`,
  `push`, `pr`, `merge`, `sync`, `tag` and `restore`; `restore` is the narrow undo
  (`git checkout <revision> -- <paths>`), used only to undo the parent's own **uncommitted** edit, with the
  revision, the exact paths and the reason stated - never a bare pathspec, never a glob, never a discard the
  owner has not seen. The round doc declares
  `Verbs this round needs:` so the owner's go names them, and every write names its actor in the round
  doc's per-write table. The budget, its default, the retry, the probe and the ranking are
  `documents/agents/orchestrator-policy.md`'s; the model ids are
  `documents/agents/seats.json`'s.
- **Branch before you edit.** A round cuts its branch and commits its round doc before anything else is written;
  the doc is the one path the branch rule already allows to be dirty. A round that parks commits its work, or
  names its dirty paths and the branch their lineage lives on, and the next round starts from a clean tree.
- **A round opens in its own isolated worktree.** A round works in its own tree from `main` (or the round's
  declared base) — a fresh worktree for the round or the session's persistent slot re-pointed to the round's
  branch (the `slot` verb) — and every read, write, gate run and git command of that round runs inside it; the
  shared checkout belongs to another session and is never the round's tree, nor its evidence. The parent does
  not read from the shared checkout either — a concurrent session switches its branches, so a read there is a
  torn read, not a fact. The round doc records the worktree and branch, and the round asserts before dispatch
  that no second worktree has that branch checked out (owner, 2026-12-14).
- **Copy the brief's fields from the preflight.** A brief's `branch:`, `tree:` and `files:` come from
  `npm run round:preflight` (or `node scripts/round/git-preflight.mjs`), never from memory: a stale hash is a
  refusal, and a fabricated one is worse.
- **`publish` is a seat, and it runs on clean `main` after the merge.** Dispatch the
  `publish-executor` seat (`.opencode/agents/publish-executor.md`; class `publish-executor` in
  `documents/agents/seats.json`) with a brief quoting the owner’s `publish`. It rebuilds the
  Compose stack from `main` (`docker compose build`, then `docker compose up -d`), runs its
  migrations and reports each service’s health and the local URLs. It refuses unless the merge
  chain has finished, `HEAD` is `main` at the merged commit and `git status --porcelain` is empty.
  It never commits, pushes, opens a PR or deploys to Vercel, never stages, stashes or discards the
  tree, and takes no `git-executor` brief, so draws nothing from `git-seat-budget:`. Only the owner
  dispatches it, and `go unattended` never pre-authorises it.
- Before committing, show the change set (`git status --short` + `git diff --stat`) unless the owner
  already named it.
- `main` is protected in process: work on `feat/`, `fix/` or `chore/` branches, open a PR, wait for
  the `verify`, `ui` and `ui-e2e` checks, then squash merge and delete the branch.
  `.githooks/pre-push` blocks direct pushes to `main` locally; `--no-verify` is a deliberate bypass,
  not a workflow.
- Never push directly to `main`, force-push, merge with a red/required check, merge a blocked PR, or
  use `--admin` to bypass the ruleset. Fix forward through a PR.
- Full policy: `.github/merge-policy.md`.

## 10. Round docs, lessons and backlog

- Tier 1–2 work gets one `documents/rounds/<slug>.md` with `## Plan`, `## Verification` and
  `## Acceptance`; see `documents/rounds/README.md`. It is committed but ephemeral.
- Every round doc carries a `## Cost ledger` (R10) — one row per seat dispatch, six fields,
  dispatches per finished task per seat class; the shape, denominator table and three-round
  baseline live in `documents/rounds/README.md` ("Cost ledger"). A seat dispatch is a dispatch,
  never a billable action.
- Durable lessons go to `documents/lessons.md`, newest first; its Admission governs what a proposal must
  carry. Propose an entry in the reply and write it only when the owner accepts it.
- Deferred work goes to `documents/backlog.md`. Never silently descope.

## 10a. Governing documents are review-gated

`AGENTS.md`, `documents/agents/orchestrator-policy.md`, `documents/agents/component-first.md`,
`documents/lessons.md`, `documents/rounds/README.md`, `.github/merge-policy.md`, every markdown file under
`.opencode/skills/`, every `documents/mock-claims/*.json` mock-claim catalogue (owner, 2026-11-22),
`documents/agents/parallel-ui-api.md` (owner, 2026-11-24), `ui/e2e/baseline/README.md` (owner,
2026-12-15), and every markdown file in the canonical orchestrator skill
(`~/.agents/skills/orchestrator/`) are **protected**: a change lands only after the
reviewer seat has reviewed the exact text — `reviewer-pro` ranks `mistral-large-4` (ollama-cloud) first
in both peak and off-peak (owner, 2026-12-25, after the blind A/B): at peak `mimo-v2.6-pro` (ollama-cloud,
then its cline-pass serving) follows; off-peak the 1214 rungs follow (owner, 2026-12-22, retiring build
`0813`). In an attended round over budget the parent asks the owner to choose mistral-large-4 or the
other leading candidate for that window before dispatching, and no answer parks the dispatch. A rung
that fails after it starts is disabled for that day and the next rung serves. When no provider answers
with the first seat — credit exhaustion, HTTP 429 and timeouts count as unavailable; a registry listing
does not — a fallback review states its basis in `fallbackReason`.

The record is `documents/agents/protected-doc-reviews.json` — one entry per file with `path`, `sha256`
(of the exact reviewed text: line endings normalised to LF, trailing whitespace trimmed, a leading BOM
dropped), `reviewedBy`, `model`, `build`, `reason` (what changes, why it goes in now, what was
rejected), optional `fallbackReason`, `verdict`, `attestation` and `at`.
`tests/meta/protected-doc-review.test.ts` recomputes each hash and fails when the text moved after the
review, the reviewer is not the first choice, a fallback lacks a reason, an entry is orphaned, a
protected file is missing, or the protected set loses its entry point. **Edit → review → re-record**,
and the amended document, its record entry and any guard change land in **one commit**; there is no
trivial-edit bypass, and an unavailable reviewer parks the change. A write to one of these files goes through the `protected-writer` seat, never the parent (see `documents/agents/orchestrator-policy.md`).

The hash is a tripwire, not a signature: it cannot catch a document and its record being edited
together. The review is the control for that — a human reading the diff sees an unexplained hash
change next to a plausible-looking edit, and the recorded reason is the claim that must hold up.

## 11. Style

- TypeScript strict, ESM; Zod schemas are the contract and OpenAPI is generated from them.
- Parameterised SQL behind repository methods; never interpolate values into SQL.
- Match the existing structure and naming; keep routes thin and invariants with their data.

## 12. Data access and the ORM boundary

- The `Db` port (`query`, `exec`, `transaction`) is the transaction seam and the only access path for
  the attendance, occurrence and import engine. Those queries stay raw SQL.
- Drizzle is the chosen ORM for CRUD repositories only. Ticket 02 wires the schema and both drivers as
  the smoke; wider adoption is gated by the Series trial and gate (tickets 03–04). Construction lives
  in `src/db/schema.ts`, `src/db/orm.ts`, `src/db/pglite.ts` and `src/db/pg.ts`; query building stays
  inside `src/repos/`, never in routes, domain, Zod schemas or `src/db/sql.ts`.
- Migrations stay embedded SQL owned by the tracked runner. Drizzle Kit does not own migrations; a
  drift check asserts the ORM schema and the SQL migrations agree.
- Values are bound parameters; never interpolate them into `sql.raw`.
- Repositories map unique, foreign-key and check failures to the existing domain errors. No ORM error
  reaches a route or the problem+json handler.
- Both drivers — `pg` on Neon and PGlite in tests — must pass the same repository tests. A change that
  only works on one is a failure.
- Reverting the ORM must not require a schema change. If a ticket cannot meet that, it is not a
  CRUD-only change.

## 13. Deliberately not adopted

Full Tier 3 and a dedicated UI tester (the V2 gate is the minimal Playwright/axe/live-vs-mock check in
ticket 19), and GitHub issue/triage labels. Revisit when the condition that excluded them changes; do not
reintroduce them silently.

## 14. Mockups

- Visual mockups live in `mockups/` at the repository root, and that folder is **tracked in the
  repository** (owner, 2026-12-23: no longer git-ignored; checked in to origin). A mock is a
  versioned review artifact: cite its repo path and link it from the index `documents/mock-links.md`.
- To build or refresh one, follow `.opencode/skills/mock-build/SKILL.md`: one live image per state, the
  complete shell, numbers that describe the rows, a 1:1 comparison against the archived previous version,
  and a signed catalogue entry.
- **A signature request names the directory.** Whenever a mock is put to the owner for signing, the request
  states the **folder that holds the image** (mockups/<set>/, absolute when the session works in a worktree), as
  well as the state, its hash and what changed. A signature is given against a file the owner can open; an image
  the owner cannot locate is not a signature (owner, 2026-11-25).
- `documents/mock-links.md` is the repo index of mock links: GitHub links to the mocks cut in rounds
  and to the catalogued mock states, kept updated when mocks are cut or re-cut.
- The durable record is the spec and the round doc. Regenerate a mock locally when a screen changes;
  `documents/` must not hold mock images.
- Do not put real member data, contact values, bearer tokens or session credentials into a mock or its
  screenshots.

## 15. Component-first reuse (UI)

- In `ui/`, extract a component at the **second** call site; never speculatively. A design- or
  spec-named surface is extracted after the grill and the mock's states. A single call site stays
  inline.
- Compose Fluent UI primitives; do not wrap one to restyle it. Cross-page components live in
  `ui/src/components/`; page-local ones in `ui/src/pages/`.
- A component that fetches data or owns state is a **feature** component (a dialog or a route); a
  presentational component takes props and callbacks only.
- Full policy: `documents/agents/component-first.md`. Procedure: `.opencode/skills/component-first/SKILL.md`.

## 16. Fluent UI first, and the React baseline

- **A Fluent UI component is the first choice, before any raw element.** Reach for the v9 equivalent
  first: `Button`, `Input`, `Textarea`, `Dropdown`/`Combobox`, `Checkbox`/`Switch`/`Radio`,
  `Table`, `Dialog`, `Tooltip`, `Badge`, `Spinner`, `MessageBar`, `Card`, `Divider`, `Text`. A
  hand-rolled `<button>`, `<input>`, `<select>`, `<table>` or `<dialog>` is a defect when Fluent has an
  equivalent; if it genuinely has none, the round doc records why.
- **The Fluent component comes before a rewrite, at every level.** When Fluent provides the control, start
  from it and shape it through its own props, slots, variants and `makeStyles`. A bespoke re-implementation
  of a control Fluent already provides — a hand-built menu, combobox, dialog, table or popover — is a
  defect in the same way a raw element is, and it is a **blocking (P1) review finding**, not a taste note:
  it silently forks the behaviour the library gets right, including focus management, keyboard handling and
  ARIA wiring. Replacing a Fluent component with a rewrite must be argued in the round doc: name the Fluent
  component you tried and cite the limitation that ruled it out — a documented gap with its link, or a
  reproducible blocker. "It was awkward to customise" is not a limitation, and "it did not look right" is
  appearance, which belongs in props, slots and tokens rather than in a rewrite. A mock may hand-draw a
  control to show a look; production code may not.
- **Semantic elements are not controls.** `main`, `section`, `nav`, `form`, real headings, and lists
  stay HTML where semantics require them, styled with `makeStyles` and tokens; use Fluent `Label` for a
  form label. Heading levels are an accessibility contract, not a styling choice. The one other
  exception is an error-boundary fallback: it must not depend on the component tree that just failed.
- **One component library.** Fluent UI v9 is the only one. Never add a second, and never wrap a Fluent
  primitive merely to restyle it (§15).
- **Introducing a third-party package is a gated decision.** A new direct dependency — runtime or
  dev, in the root or `ui/` workspace, including promoting a transitive dependency to direct; a
  git, path or `file:` dependency, an npm `overrides` entry or patch file, a server-side runtime
  import of a package the manifests do not list, and third-party code arriving without a manifest
  entry (a vendored copy of a library in the tree, a CDN script or stylesheet) count as the same
  introduction. Each lands only when all of these are recorded in the round doc: **(1) the features
  requested**, each with the purpose it serves, listed as the job to be done, not as a product name,
  and each tagged **critical** or not before any score — a critical tag traces to a spec/AC id or
  names the defect that leaves an AC unmet, and a round holds no more critical tags than it names AC
  ids; **(2) a score per feature for every candidate** — the proposed package, each credible
  alternative, and the no-new-dependency option
  costed in engineer-days with a task list — with weights and critical tags fixed before scores are
  given, fit scored 0-3 per feature, the proposed package's weighted total strictly greater than
  every alternative's and its score on no critical feature below any alternative's (a tie on a
  critical feature is recorded with the evidence both satisfy the AC and does not block; a deficit
  does), a tie or lower total blocking the introduction, and a feature that does not fit its purpose
  scoring 0 for every candidate; **(3) a grill round (or the owner's direct answer, §2) on generated
  licence evidence** — lockfile SPDX first, cross-checked against the installed package, dual
  licences elected and recorded, an absent licence field printed as no licence declared and denied,
  the candidate's subtree enumerated with licence and dev flags, classified against
  `documents/agents/licence-allowlist.json`, with provenance and the duties actually asked of us —
  always returning a verdict line, with prose licence weighing required on exception
  (non-allowlisted, dual, absent, commercial edition or feature wall, or a suite whose members
  differ) and the match of each feature to its purpose weighed beside it; **(4) the owner's explicit
  approval naming the package**, its major-version line, workspace(s) and, for a suite, the set
  boundary as one introduction: approval of the feature is not approval of the package, a minor bump
  that adds an extension, peer or optional dependency or moves `engines` is recorded for the
  reviewer, a different package, new major line, licence change, removed-then-re-added package, or a
  new package name with a non-allowlisted licence entering the lockfile needs the owner's word again
  (a patch or minor bump inside an approved line otherwise does not), and transitive dependencies
  ride along only while the subtree scan stays clean; **(5)** where the route is a manifest, the
  lockfile lands in the same commit as the manifest.
  **Lanes scale the evidence, never the gates:** Lane A — shipped or
  server-executed, full evidence. Lane B — build/test-only, proved confined by three recorded lines
  (no import edge from shipped source, no name or distinctive string in any built artefact, no
  install script in its lockfile entry), a one-line purpose and a three-column matrix (proposed, one
  credible peer or the status quo, build in-house); an edge appearing, an artefact hit, promotion to
  `dependencies`, an install script appearing, licence drift, or a runtime resolution reclassifies
  it to Lane A under a new approval. **MPL-2.0 is conditional** (see the allowlist file): dev-only
  and unmodified allowed, shipped and unmodified only with a generated third-party notices file,
  modified files denied; AGPL, SSPL, BUSL and undeclared licences are denied always. A server-side
  call to a third-party service is named in the grill as the data-processor question it is (§6).
  Copied snippets carry a light record (source and SPDX id, or unknown reviewed and accepted) and
  are not mechanically checkable; a whole vendored file, or any file with a licence header, is an
  introduction. Meeting these gates does not waive the one-component-library bar above
  (`documents/agents/component-first.md` defines its subject): a UI package must clear both. Packages
  on the licence snapshot taken when this rule's machinery lands are grandfathered — a package not on
  that snapshot is never grandfathered — and at each lockfile-moving gate the parent records new
  package names and changed licence fields from the lockfile diff, with a licence audit at each
  milestone. Every introduction carries a one-line exit note (who owns the stored format, how many
  import sites, whether a fork is viable). An introduction is never Tier 0 alone: Tier 1 at Lane B,
  Tier 2 when it ships runtime code or carries a licence outside the
  `licence-allowlist.json` baseline.
- **React correctness is `react.dev`'s Rules of React** (`https://react.dev/reference/rules`). The
  Rules of Hooks are enforced mechanically by `eslint-plugin-react-hooks`, already configured in the UI
  workspace, and Strict Mode is enabled; purity and immutability are review obligations. When a rule and
  a habit disagree, the rule wins; when the docs and a blog post disagree, the docs win.
- **Look for an existing skill before inventing a pattern.** The repo's own `.opencode/skills/` and the
  installed skills come first - they are this repo's procedure. The installed specialist skills live under
  `~/.agents/skills/<name>/SKILL.md`; list that directory rather than searching for file names, because a
  skill's folder _is_ its name. Matt Pocock's plugin puts **`to-spec`** there (turn the current conversation
  into a spec, no interview, then publish it) and **`grill-me`** (a one-line wrapper that calls the
  `grilling` skill). `to-spec` publishes to a project issue tracker; this repo has none (AGENTS §13), so its
  spec lands in `documents/specs/`. For anything they do not cover, start
  the catalogue search at the GitHub `awesome-copilot` skills index
  (`https://github.com/github/awesome-copilot/blob/main/docs/README.skills.md`), then
  `https://github.com/microsoft/skills` for first-party Microsoft guidance. If one covers the task, use
  or install it; if none does, say so and propose the approach. Never substitute an unlisted source
  silently.

## 17. Unattended rounds (owner, 2026-11-04)

- **Standing unattended to a milestone (owner, 2026-11-15).** "Go unattended" authorises every round that
  follows until the milestone the instruction names - each round's grill, its worker, and its
  commit/push/PR/merge - with the recommendations auto-accepted. This **supersedes "for that round only"** in
  section 9 and in the merge policy's Verb glossary; both name the milestone in the same change. A hard gate
  still parks unless the instruction names **that round and that gate**: a migration, a wire-contract change,
  auth, security, tenant isolation, or deleting a public route.
- **Auto-signed mocks (owner, 2026-11-15).** In unattended mode a refreshed mock may carry an
  **`auto-signed`** coverage so the round can close. It is a third value beside `signed` and `target`: it
  records `by: "unattended"` with the basis, and `signed` keeps its owner-only meaning, which is what the
  policy and the mock-build skill define. The catalogue states it, R6 accepts it, and the round doc lists
  every auto-signed state with its hash. When the unattended work ends the reviewer inspects that list; a
  state it rejects drops to `target` and is re-cut, and the milestone is not called done until the list is
  reviewed. It applies **only to a `target`**, is **never the status quo** - the resting state is `signed`
  by the owner - and it **never rewrites a state the owner signed**: a refresh voids that signature through
  `target` first, and only the owner restores it. When the unattended work ends every auto-signed state
  becomes `signed` or drops to `target`.
- **The completion report says what a reader would notice** (owner, 2026-11-15): the `git show --stat`
  required below, plus one line per file group in product terms - "the roster header gained a verb", "the
  baseline images changed" - because a stat line cannot show that a mock lost its bucket breakdown.
- **Standing instruction.** The go-forward `grill-me` round runs when the owner accepts that the next
  round may begin, not automatically at the closing bell; when it runs, its recommendations are accepted
  automatically, so the next round starts without a second wait. The owner may still run a round
  attended by saying so. The consent is this rule, never the owner's silence.
- **Grill-me seat (owner, 2026-11-07).** Every `grill-me` session runs on the `grill-flash` class
  (mapping: `documents/agents/seats.json`) — `opencode/deepseek-v4.1-flash-free` — the free OpenCode
  serving of DeepSeek V4.1 Flash 1214 — first in both periods (owner, 2026-12-15), with the paid window
  order behind it (peak: cline-pass first among the paid; off-peak: ollama-cloud first among the paid); a
  rung that fails a probe or dispatch is disabled for the day and the next rung serves. Peak moves
  **the grill-me, reviewer and worker classes**; every
  other class is unclocked (owner, 2026-11-13).
- **Worker seat (owner, 2026-11-13).** The implementer — at every tier since 2026-11-16 — runs on the
  `worker-flash` class (mapping: `documents/agents/seats.json`) and, since 2026-12-21, on the 1214
  build: the free OpenCode 1214 serving first in both windows, then the window's paid 1214 serving
  (cline-pass at peak, 12:00-18:00 local on Monday to Friday; ollama-cloud off-peak and all weekend),
  then `ollama-cloud/minimax-m3.1-flash` fallback in both windows. An explicit owner override for a
  round beats the ranking, and the round doc records it.
  The parent integrates, runs the gates and commits; it does not author the implementation at any tier.
- **The grill still happens.** An unattended round asks the whole frontier in one numbered round with a
  recommendation per question. Every accepted decision is written into the owning **spec** (§1) and
  recorded in the round doc as `Mode: unattended (auto-accept recommendations)`; the completion report
  repeats them as a table. A decision must never live only in the round doc.
- **What auto-accept does not cover.** A migration, a wire-contract change, security or auth, tenant
  isolation, or deleting a public route still parks for the owner unless they pre-authorised **that
  specific round by name**. "Go unattended" is not that authorisation: it covers the round's mechanics
  and its commit/push/PR/merge, not those gates.
- **The gates are unchanged.** Tier, plan review, spec review, the worker/reviewer split, tests and the
  PR flow all still run. "Unattended" is a modifier on a round, never a tier and never a reason to skip a
  check. The owner cannot see the change set before the commit, so the completion report carries it
  instead (`git show --stat` per commit); §9's "show before committing" applies to attended rounds.
- **Pre-authorisation.** The owner may also pre-authorise a named round's hard gate in advance (for
  example "unattended, and the migration is approved"). That must name the round and the gate.
- `documents/rounds/README.md` owns the round-doc shape; this section owns when the mode applies.
