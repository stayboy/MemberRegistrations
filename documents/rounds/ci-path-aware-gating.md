# Round - ci-path-aware-gating

|                        |                                                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "open the grill round for ci aware gating" (2026-12-17); grill seat writing the frontier                                                |
| Tier                   | 1 — pending grill (Q1 settles the tier and the scope)                                                                                                |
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

| Seat        | Picked (local) | Window   | Class         | Candidate probed                                   | Basis                                                                                                                                      |
| ----------- | -------------- | -------- | ------------- | -------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| grill-flash | 2026-12-17     | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | Free rung disabled for the day after two dispatch failures (usage limit, 2026-12-17); off-peak order puts the ollama rung first among paid |

## Grill

Pending the grill seat's round.

## Plan

Pending the grill answers.

## Verification

Round open: the base passes the fast gate in this worktree before any code is written.

gate-run 2026-12-17T09:46:11.900Z profile=fast steps=4/4 lines=4 bytes=913

The first `verify:fast` on this worktree lost two API test workers to a fork crash (exit 2147483651,
`notification-replay` and `attendance-codes`) with Docker Desktop also running; the re-run passed 4/4.
That is one automatic re-run, recorded here.

## Acceptance

Pending.

## Deviations

- The round opens on the owner's word "open the grill round for ci aware gating" (2026-12-17); the
  1214 review is input evidence, not a settled design.
