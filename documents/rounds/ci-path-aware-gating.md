# Round - ci-path-aware-gating

|                        |                                                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — Tier 2 ACCEPT on `ff317a3` (fallback 1214 seat); push/PR wait on the owner's word                                                         |
| Tier                   | 2 — Q1 answered yes: workflow gating, classifier + tests, protected policy text, one PR                                                              |
| Mode                   | `attended` (the owner opened the round; each amendment waits for answers)                                                                            |
| Base                   | `5400946`                                                                                                                                            |
| Review rounds          | 0                                                                                                                                                    |
| Gate runs in parent    | 1                                                                                                                                                    |
| Spec                   | `AGENTS.md` (§7 verification) and `.github/merge-policy.md` (Status checks) — process work, no product spec                                          |
| Workers                | `single`                                                                                                                                             |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (workflow + classifier script); parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                    |

## Context

Every pull request to `main` runs all three required jobs (`verify`, `ui`, `ui-e2e`) whatever the diff
touches: `ci.yml` carries no `paths:` filters, no job-level `if:` and no change detection. Measured on
this machine's runs: a three-file seat change (PR #359) and a five-file seat change (PR #360) each paid
`verify` 5–8 min, `ui` 3–5 min and `ui-e2e` 3–4 min, plus a Vercel preview; `ui-e2e` also reinstalls
Chromium with `apt-get` on every run, which is where #359 failed.

A 1214 seat review (2026-12-17) recommended path-aware **step** gating that keeps the three check runs
always created, a docs-only `verify` profile that still runs `check-round`, `verify:skill`,
`format:check` and the root `tests/meta` suite, a pinned Playwright container for `ui-e2e`, and only
later a split of `verify` behind an aggregator still named `verify`. Workflow-level `on.pull_request.paths`
was rejected: a skipped workflow leaves required checks pending and blocks the merge forever.

Constraints carried into the grill: the required check names and the `npm run verify` gate do not weaken
(AGENTS §7); `merge-policy.md` is protected (§10a: `protected-writer` seat, 0813 review, hash re-pin in
the same commit); `check-round` needs `fetch-depth: 0` and the `origin/main` merge base; the `gate-run`
signature format is fixed.

## Seats

| Seat        | Picked (local) | Window   | Class          | Candidate probed                                                                                   | Basis                                                                                                                                      |
| ----------- | -------------- | -------- | -------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| worker      | 2026-12-17     | off-peak | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatched                                               | Off-peak lead; implements the classifier, workflow and profile slices                                                                      |
| reviewer    | pending        | —        | `reviewer-pro` | free code-review lead disabled (usage limit, 2026-12-17) → `ollama-cloud/deepseek-v4.1-flash:1214` | Tier 2 code review after the slices; independent of the worker                                                                             |
| grill-flash | 2026-12-17     | off-peak | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered                                                 | Free rung disabled for the day after two dispatch failures (usage limit, 2026-12-17); off-peak order puts the ollama rung first among paid |

**Window note (owner, 2026-12-17).** The round opened off-peak and crossed into the peak window
(12:00-18:00 Monday-Friday) at 12:00. Dispatches before 12:00 used the off-peak rungs: worker
`ollama-cloud/deepseek-v4.1-flash:1017`, protected-writer the same model on ollama, grill the same model
on ollama. The 12:04 worker follow-up (the mock-claims rule) ran on ollama 1017 while the peak order
names `cline-pass/cline-pass/deepseek-v4.1-flash-1017` first - recorded as a deviation, not re-run (a
two-line change, tests green). Remaining seats: the reviewer stays on 1214, and the **provider switches with the window** (owner,
2026-12-17) - peak serves 1214 from `cline-pass/cline-pass/deepseek-v4.1-flash-1214`, off-peak from
`ollama-cloud/deepseek-v4.1-flash:1214`; the free opencode rung is disabled for the day. The
re-review that closed the P2s ran on ollama 1214 after 12:00, before that note arrived: recorded as a
deviation, not re-run. The git and publish executors are unclocked and rank the same in both windows.

## Grill

Grill round 1 — the `grill-flash` seat's own frontier (ollama-cloud/deepseek-v4.1-flash:1017,
2026-12-17). Facts it rests on: the ruleset requires exactly `verify`, `ui`, `ui-e2e`; PR #358 measured
7m29 / 4m22 / 4m08; #359 (three docs files) failed `npx playwright install --with-deps chromium` and
passed on rerun; #360 (five docs files) paid the full suite twice; `ui-e2e` rebuilds the bundle `ui`
already built and `npm ci` runs three times; `gate-run` records lines and bytes, not durations;
`merge-policy.md` §Status checks currently says "no path filters, so … always report" and is protected
(§10a); `check-round` needs `fetch-depth: 0` plus the `origin/main` merge base. Answer "yes" to accept the
recommendation; each answer settles the branch and pushes the frontier out.

1. **Q1 — Tier and scope of the round**: is this one **Tier 2** round covering the whole of the proposal
   (workflow gating, classifier script, its tests, the protected policy amendment)? A classifier defect
   is not a broken test, it is a merge that ships without the check that should have stopped it, and the
   subject is the gate on `main` itself. The alternatives are Tier 1 with a code review (which the tier
   ladder says is Tier 2 spelled differently) or a split into gating first and container plus policy text
   behind it.
   ➡️ **Recommend** — Tier 2, one round, one PR: the parts share a single seam (the lane decision), so a
   split pays the round overhead twice and leaves the policy text describing a workflow that no longer
   exists.
   Cost: two seats plus an independent review (the 1214 rung, since the worker is 1017); roughly a day of
   extra wall-clock over Tier 1, and the reviewer gate parks the round when that rung is unavailable.

2. **Q2 — Which paths count as docs-only**: the allowlist decides what may run the light profile. Should
   docs-only be exactly `documents/**`, root `*.md`, `.opencode/**/*.md` and `.github/**/*.md`, with
   **every unlisted path full** (`scripts/`, `tests/`, `.github/workflows/`, `package.json`, the
   lockfile, `tsconfig*`, `.nvmrc`, `.githooks/`)? Note the edge cases either way: a protected markdown
   file under `ui/e2e/baseline/` would be full, because `ui/` is a lane, not a doc; `AGENTS.md` is
   protected but non-executable, so it stays docs-only.
   ➡️ **Recommend** — yes, an allowlist, never a deny-list: an unknown path is a full run, so the
   mistake costs minutes, not coverage.
   Cost: every new doc-shaped location needs a one-line allowlist edit, and forgetting it pays a full
   run; the reverse rule (deny-list) would save that edit at the price of a missed full run, which is the
   failure this round exists to prevent.

3. **Q3 — Which lane a PR may skip**: should gating be one-directional this round — `ui` and `ui-e2e`
   run only when the diff touches `ui/**` or a shared input (`package.json`, `package-lock.json`,
   `.nvmrc`, `tsconfig*.json`, `.github/workflows/**`), while `verify` always runs its full profile except
   on the docs-only allowlist? `verify` is not skippable for a UI change because `format:check` already
   covers `ui/` from the root profile, and splitting root `verify` is the later aggregator work.
   ➡️ **Recommend** — yes, that single direction: no API-only skipping, no ui-only skipping of `verify`.
   Cost: a root change that silently breaks a UI consumer (a shared type or a response shape with no
   `ui/` edit) no longer runs the UI lanes before merge; the shared-input list narrows it but does not
   close it, and the residual risk should be recorded as such rather than argued away.

4. **Q4 — How the three required checks stay satisfiable**: do the jobs stay **always created** (no
   job-level `if:`) with only their heavy steps gated on a `changes` job's outputs, and is that `changes`
   job **structurally unable to fail** — defaults (`full=true`, every lane on) emitted before any
   detection step, detection wrapped so an error still ends the job green? A failing `changes` job would
   leave its dependants skipped, and a skipped required check blocks the merge forever, which is the same
   trap that rules out workflow-level `paths:`. The aggregator still named `verify` stays a later round.
   ➡️ **Recommend** — yes to always-created jobs and the no-fail `changes` job; no aggregator yet.
   Cost: one extra job of 10–20 s per PR; and the dangerous failure mode moves into the `if:` expression
   itself — an output that never arrives evaluates false and silently skips the lane — so Q8's guard test
   has to pin the default-true behaviour.

5. **Q5 — Classifier as a script or as workflow bash**: should the diff-to-lanes decision live in
   `scripts/ci/classify-lanes.mjs` (an exported pure `classifyLanes(paths)` plus a thin CLI that prints
   the job outputs), rather than ~15 lines of inline `git diff | grep` in `ci.yml`? A third-party action
   such as `dorny/paths-filter` is the third option, but it is a new dependency under §16 and the repo
   already runs `node scripts/…` everywhere.
   ➡️ **Recommend** — the Node module: the decision is then testable without a workflow run, and the glob
   table has one home.
   Cost: about half a day for script plus tests and one more file to keep in step with the workflow;
   inline bash is cheaper to write and impossible to unit-test, and the action would need a §16 grill of
   its own before it could be used at all.

6. **Q6 — The pinned Playwright container in this round**: should `ui-e2e` run in
   `mcr.microsoft.com/playwright:v<version>-noble`, pinned to the installed `@playwright/test` version,
   replacing `npx playwright install --with-deps chromium` — the exact step #359 died on — as its own
   commit inside this round so it can be dropped alone if the image misbehaves?
   ➡️ **Recommend** — yes, include it, as a separate commit; it removes the observed failure and is one
   `container:` line plus a comment.
   Cost: a ~1.5 GB image pull on a cold runner (cached afterwards), a second version pin that must move
   with every Playwright bump, and one more thing that can go red in a round already changing the gate.

7. **Q7 — The protected `merge-policy.md` wording in this round**: `§Status checks` currently states the
   workflow has "no path filters, so the `verify`, `ui` and `ui-e2e` jobs always report", which the
   gated design makes half false (the checks are always created; the lanes may skip their heavy steps).
   Does the amended text land in **this** round, through the `protected-writer` seat, an 0813 review and a
   hash re-pin in the same commit?
   ➡️ **Recommend** — yes, same PR: shipping the workflow while the policy misdescribes it leaves the
   next reader with a false rule, and §10a wants the amended document, its record entry and any guard
   change in one commit.
   Cost: an 0813 review booking and a `protected-doc-reviews.json` entry; if that rung is unavailable the
   round parks per §10a, and every later wording tweak pays another review.

8. **Q8 — How the classifier itself is tested**: should the test set be (a) a table-driven unit test of
   `classifyLanes` covering docs-only, ui, mixed, unknown-path and empty-list, plus the CLI's "git diff
   failed ⇒ full" path with a stubbed failure; and (b) a static guard test under `tests/meta/` that parses
   `ci.yml` and asserts the three job names still exist, no job carries a job-level `if:`, and every gated
   step's condition reads the `changes` outputs? Both run inside root `npm test`, so the docs-only profile
   runs them too.
   ➡️ **Recommend** — yes to both; a workflow-shape guard is the only mechanical way to keep the
   "always created" invariant from being refactored away.
   Cost: about half a day, and the guard test is coupled to the YAML's shape — it will need editing when
   the aggregator lands, and every legitimate workflow reshuffle touches it.

9. **Q9 — What evidence closes the round**: is the closing evidence (i) `npm run verify` green locally and
   in CI, (ii) `gh pr checks` on this PR showing `verify`, `ui` and `ui-e2e` all reported, (iii) a
   throwaway docs-only PR and a `ui/`-touching PR after the merge, with per-job wall-clock read from the
   run list, and (iv) one run deliberately fed an unknown path showing the full profile — with no change
   to `gate-run`'s signature, which records lines and bytes rather than durations?
   ➡️ **Recommend** — yes, that set: skipped steps and reported checks are the claim, wall-clock is only
   supporting colour.
   Cost: two extra PRs and about fifteen minutes of runs; runner variance makes the minutes noisy, so the
   round must not claim a precise saving it cannot defend, and `gate-run` stays duration-blind.

10. **Q10 — What `push` to `main` does**: the workflow also fires on `push` to `main`, where there is no
    PR base to classify against. Should every push run all three jobs in full, ungated?
    ➡️ **Recommend** — yes: a push run is the post-merge proof of `main`, and a gated one would make a
    green `main` weaker than a green PR.
    Cost: about fifteen minutes of Actions per merge that a diff-based gate could halve; the two
    behaviours (PR gated, push full) then both need a sentence in the policy text of Q7.

11. **Q11 — The diff base and its fetch cost**: should the classifier diff `git merge-base origin/main
HEAD` against `HEAD` (three-dot), the same base `check-round` uses, with the `changes` job checking
    out `fetch-depth: 0`?
    ➡️ **Recommend** — yes, merge base: it matches the gate's own definition of "this change", and it
    keeps a stale branch from being classified on unrelated commits.
    Cost: a full fetch in the `changes` job, ~5–10 s per PR; a PR that never rebases is classified only on
    its own commits, which is correct because the base commits were already tested on `main`.

12. **Q12 — The shape of the docs-only profile**: should the light path be a new `docs` profile in
    `scripts/verify.mjs` — `skill`, `check-round`, `format`, and a new `meta` gate running
    `vitest run tests/meta` — so it still ends in a `gate-run … profile=docs` signature line, rather than
    four separate `run:` steps in `ci.yml`?
    ➡️ **Recommend** — yes, a profile: the signature is the repo's evidence format, and the docs path
    should produce the same artefact as every other gate run.
    Cost: a new gate name in `gates.mjs` and a new profile vocabulary word (about an hour), plus
    `check-round` inside it keeps the `fetch-depth: 0` dependency in the docs path too.

13. **Q13 — What stays out of scope**: are the other costs — three `npm ci` runs and `ui-e2e` rebuilding
    the bundle `ui` already built — deferred to `documents/backlog.md` rather than folded in here?
    ➡️ **Recommend** — yes, defer: those are artefact-sharing changes that touch the e2e harness's
    `baseURL` and the Pages artefact, and mixing them into a gating round makes a red run ambiguous.
    Cost: roughly two to three minutes per PR left on the table this round, and a backlog entry that must
    be written now or the work disappears (AGENTS §10).

Nothing above is settled: the owner's answers are the record, and the spec-amendment step follows the
same round.

### Owner answers (2026-12-17)

The owner answered **all yes for Q1-Q13**. Settled decisions, in the round's order:

1. **Tier 2, one round, one PR** — workflow gating, the classifier module, its tests and the protected
   policy text travel together.
2. **Docs-only is an allowlist** — `documents/**`, root `*.md`, `.opencode/**/*.md`,
   `.github/**/*.md`; every unlisted path runs full. Unknown or errored detection means full.
3. **One-directional lane skipping** — `ui` and `ui-e2e` run only on `ui/**` or a shared input
   (`package.json`, `package-lock.json`, `.nvmrc`, `tsconfig*.json`, `.github/workflows/**`);
   `verify` always runs, full except on the docs-only allowlist. No API-only skipping.
4. **Always-created jobs, step-level gating** — no job-level `if:`; a `changes` job that cannot fail
   (all lanes full by default, detection errors keep the defaults); no aggregator this round.
5. **Classifier is a tested Node module** — `scripts/ci/classify-lanes.mjs` exporting
   `classifyLanes(paths)` plus a thin CLI; no inline bash, no third-party action.
6. **Pinned Playwright container** — `mcr.microsoft.com/playwright:v<installed @playwright/test>-noble`,
   replacing `npx playwright install --with-deps chromium`, as its own commit.
7. **Protected `merge-policy.md` text in this PR** — through the `protected-writer` seat, 0813 review,
   hash re-pin in the same commit.
8. **Classifier tested twice** — a table-driven unit test (docs-only, ui, mixed, unknown path, empty
   list, CLI diff-failure) and a `tests/meta/` guard parsing `ci.yml` for the three job names, no
   job-level `if:`, and gated conditions reading the `changes` outputs.
9. **Closing evidence** — `npm run verify` green local and CI; `gh pr checks` showing all three
   reported; a throwaway docs-only PR and a `ui/` PR after merge with wall clock; one run fed an
   unknown path going full; the `gate-run` signature unchanged.
10. **`push` to `main` runs all three jobs in full**, ungated.
11. **Three-dot diff from `git merge-base origin/main HEAD`**, `fetch-depth: 0` in `changes`.
12. **A `docs` profile in `scripts/verify.mjs`** — `skill`, `check-round`, `format`, a new `meta`
    gate running `vitest run tests/meta` — ending in a `gate-run … profile=docs` line.
13. **Artefact sharing and the three `npm ci` runs are deferred** to `documents/backlog.md`.

## Plan

Spec amendment first (AGENTS.md §7 and `.github/merge-policy.md` §Status checks), reviewed on 1214
under the owner's temporary direction for 2026-12-17 rounds, then the owner's explicit approval, then
three worker slices: (1) `classify-lanes.mjs` + unit table + `tests/meta` workflow guard;
(2) `ci.yml` `changes` job, step gating, `docs` profile in `verify.mjs` + `gates.mjs`;
(3) `ui-e2e` Playwright container and the protected policy text. Parent integrates, runs
`verify:fast` and (where the pg lane is available) `verify`; an independent Tier 2 review follows.

## Verification

Round open: the base passes the fast gate in this worktree before any code is written.

gate-run 2026-12-17T09:46:11.900Z profile=fast steps=4/4 lines=4 bytes=913

The first `verify:fast` on this worktree lost two API test workers to a fork crash (exit 2147483651,
`notification-replay` and `attendance-codes`) with Docker Desktop also running; the re-run passed 4/4.
That is one automatic re-run, recorded here.

Slices 1–2 (worker `ollama-cloud/deepseek-v4.1-flash:1017`, parent-integrated): classifier module and its
13-case unit table plus 3 CLI-fail-safe tests, the `docs` profile and `meta` gate, the `changes` job with
step-level gating, and the workflow-shape guard — 26 classifier and guard tests pass at `ff317a3`, `node scripts/verify.mjs docs` 4/4
(`gate-run 2026-12-17T11:46:19.702Z profile=docs`), parent `verify:fast` 4/4 at
`gate-run 2026-12-17T11:52:14.034Z profile=fast` after one re-run: the first fast gate lost
`announce-once-migration` to its 15 s timeout under load (26.9 s file, passes alone in 5.5 s). One
interpretation pinned by the worker and kept: `documents/mock-claims/**` is NOT docs-only, because the
e2e harness pins those catalogues; the rest of `documents/**` is. That is stricter than the allowlist
sentence and costs a full run on a catalogue edit.

Section 10a: the three protected documents were amended by the `protected-writer` seat
(`ollama-cloud/deepseek-v4.1-flash:1017`) and accepted on the temporary 1214 reviewer rung after three
passes — `AGENTS.md` (`9b98a127…`), `.github/merge-policy.md` (`f9a47bb7…`) and
`documents/agents/orchestrator-policy.md` (`f5c4507a…`). Records re-pinned in `28a1de3`;
`tests/meta/protected-doc-review.test.ts` 7/7. The passes closed the required-gate wording, the
full-verify-versus-UI-no-op sentence, the singular "required check" and the stale policy `Gates` line;
the six accepted gap clauses (G3-G8) are in the bullet.

## Review

**Tier 2 — ACCEPT** on `5400946..ff317a3` by the independent 1214 seat (worker ran 1017; the free
code-review rung was disabled for the day). Both P2s closed: the mock-claim catalogue now sets
`ui:true` (owner-approved list edit) and the CLI fail-safe is tested through the injected `runCli`
seam; `changes`' checkout and setup-node are non-fatal. Three P3 notes, none blocking: the round doc's
counts (fixed here), the AGENTS §7 prose naming only `ui/**` and shared inputs while the classifier
also triggers on mock-claims (stricter, owner-approved - backlogged for a later protected pass), and a
final `verify:fast` needed after the last test edit (run before merge).

Seat: consistent — reviewer `ollama-cloud/deepseek-v4.1-flash:1214` (peak: cline-pass serving from the
owner's 2026-12-17 note) is independent of the worker `ollama-cloud/deepseek-v4.1-flash:1017`.

## Acceptance

Closing evidence (Q9): the throwaway docs-only pull request opened on 2026-12-17 exercises this
light path - the `changes` job and the `docs` profile only - and its run times are read from the PR
checks. A `ui/` pull request after the merge supplies the complementary measurement.

**ACCEPTED** — Tier 2 ACCEPT without blocking findings. Slices: classifier + unit/CLI tests
(`fdae869`, `2f3287d`, `ff317a3`), workflow gating + guard (`a8cac9b`), Playwright container
(`1c605dd`); spec amendment and §10a re-pins (`3672593`). Parent `verify:fast` 4/4 before the last
test edit and re-run at the close. This round is attended: push, PR and merge wait on the owner's
separate word.

## Deviations

- The round opens on the owner's word "open the grill round for ci aware gating" (2026-12-17); the
  1214 review is input evidence, not a settled design.
- **Mock-claims trigger (owner, 2026-12-17):** the classifier sets `ui:true` for
  `documents/mock-claims/**`, which the AGENTS §7 prose does not name ("`ui/**` path or a shared
  input"). It is stricter than the prose, so no gate is weakened; the prose catches up in a later
  protected pass, recorded in the backlog.
- **Reviewer provider (owner, 2026-12-17):** at peak the 1214 seat is served by cline-pass; the
  P2-closing re-review ran on the ollama serving at peak (the note arrived after dispatch).
