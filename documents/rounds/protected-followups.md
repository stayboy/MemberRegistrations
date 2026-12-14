# Round — protected-followups (slot verb, §9/§3a wording, lessons entry)

|                        |                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED - texts applied, two §10a passes ACCEPT; awaiting the owner merge word                                                            |
| Base                   | `5107d99`                                                                                                                                |
| Tier                   | 1 — process documents only; no application behaviour change                                                                              |
| Mode                   | `attended` (deps-guard grill Q4/Q5/Q10 settled the texts' substance; owner all-yes 2026-12-14)                                           |
| Worktree               | `protected-followups` (this session) — round opens in its own isolated worktree per AGENTS §9; sole checkout                             |
| Review rounds          | 1 (deps-guard grill) + two §10a passes (window seat ACCEPT, outside-window re-review ACCEPT clean)                                       |
| Gate runs in parent    | 1                                                                                                                                        |
| Spec                   | none changed — governing-document text only (`.github/merge-policy.md`, `AGENTS.md`, `documents/lessons.md`)                             |
| Workers                | `single`                                                                                                                                 |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (protected-writer pen); parent opencode/muse-ember-1.1-free (records, integration) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                  |

## Seats

| Seat     | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                                             |
| -------- | -------------- | ------ | ------------------ | ------------------------------------------------ | --------------------------------------------------------------------------------- |
| writer   | `2026-12-14`   | in     | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | §10a: protected writes go through the protected-writer seat                       |
| reviewer | `2026-12-14`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | outside-window pin for the re-review of record; first pass ran on the window seat |

## Why this round exists

Three pieces were deliberately deferred from the PRs that introduced their neighbours, because each
lives in a §10a-protected file: #335 added the §9 isolation bullet, #336 added `scripts/deps.mjs`, and
both round docs recorded these follow-ups. Without them the guard's benefit is unreachable in bounds:
slot reuse has no verb, §9's "cuts a dedicated worktree" reads against reuse, §3a still says a fresh
slot pays a full install, and no lesson tells the next agent the stamp decides.

## Texts to insert (exact; the protected-writer pen applies them verbatim)

### 1. `.github/merge-policy.md` — `slot` verb row, after `sync`

> | `slot` | Re-point the session's persistent worktree slot to a round branch: `git -C <slot> fetch`, then `git -C <slot> switch -C <branch> <base>` and clear stale build output (`dist/`, `ui/dist/`, `coverage/`, `.gates/`), so the slot's install is reused while its deps stamp matches (`node scripts/deps.mjs`). It runs only in the session's own slot, never the shared checkout, and only on a clean slot tree (a dirty parked round is reconciled first, never discarded). Never merges, never pushes. |

### 2. `AGENTS.md` §9 — first sentence of the isolated-worktree bullet

Replace "A round cuts a dedicated git worktree from `main` (or the round's declared base) and every
read, write, gate run and git command of that round runs inside it; the" with:

> A round works in its own tree from `main` (or the round's declared base) — a fresh worktree for the
> round or the session's persistent slot re-pointed to the round's branch (the `slot` verb) — and every
> read, write, gate run and git command of that round runs inside it; the

### 3. `AGENTS.md` §3a — parenthetical

Replace "(a fresh slot pays a full install)" with:

> (a slot reuses its install while the deps stamp matches — `node scripts/deps.mjs` — and a fresh slot
> pays one install)

### 4. `documents/lessons.md` — new newest entry (before the 2026-11-30 entry)

> ## 2026-12-14 - A reused slot keeps its install; a content stamp decides, not a clock
>
> **Rule.** A reused session slot runs `node scripts/deps.mjs` at round open: it skips the install only
> when the six-input stamp (`package-lock.json`, `package.json`, `ui/package.json`, `.nvmrc`, `.npmrc`,
> node/npm versions) matches and `node_modules/.package-lock.json` exists; any doubt installs
> (`npm ci --prefer-offline`) and restamps. A fresh worktree still pays one install (the 2026-11-04
> entry stands for fresh trees).
>
> **Evidence.** deps-guard round, 2026-12-14: first run on an empty tree installed and stamped in
> 218.8 s; the second run skipped in 809 ms; a one-byte `package.json` change flipped `--check` to
> exit 1 naming the input; a corrupt stamp installed and restamped. Owner acceptance: the deps-guard
> grill ("all yes", 2026-12-14) and this round.
>
> **Trigger.** Opening a round in a reused slot, or a module-not-found failure right after a branch
> switch — check the stamp (`node scripts/deps.mjs --check`) before assuming the code is wrong;
> recovery is removing `node_modules` and `ui/node_modules`, then `npm ci --prefer-offline`.

### Lessons Admission checks (step 1, shown with the proposal)

- **Home:** no governing file owns the slot-install decision today — §3a owns slots generally and the
  2026-11-04 lesson owns fresh-tree installs; this entry complements both rather than duplicating a home.
- **Truth:** every claim is measured (218.8 s install / 809 ms skip / one-byte mismatch / corrupt-stamp
  reinstall, deps-guard round, this session reproduced the skip at 808 ms).
- **Durability:** a future round judges differently (stamp decides at slot open vs always-install), and
  the rule survives a package-manager swap as a concept (content decides, not a clock) even though the
  stamp file/format would change. Verdict: **entry**. Owner acceptance: this round's opening direction.

## Plan

1. Protected-writer pen applies texts 1-4 verbatim (formatting/wrapping per each file's style).
2. Reviewer-pro reviews each file's exact bytes; record entries for all three paths replaced.
3. Doc + records land in one commit; `protected-doc-review` + `check-round` green; PR on the owner's word.

## Deviations

- **Deps installed via the guard itself:** this worktree's first `node scripts/deps.mjs` run is its baseline install (no stamp existed), exercising the install path the follow-ups govern.
- **Reviewer timing correction.** The first §10a pass ran on the window seat but completed after 18:00; rather than carry an overrun `fallbackReason`, the substantive P3s (slot branch-ahead refusal, parent-run clause, §3a scope, lessons restamp accuracy, acceptance ledger line) were taken into the texts by the writer and re-reviewed under the outside-window pin (`deepseek-v4-pro:0813`, ACCEPT with no findings). The first pass also stands as the lessons Admission step-2 durability review.

## Review

Two §10a passes on exact bytes. Pass 1 (window seat `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, completed after the window): ACCEPT with P3s — the `switch -C` branch-ahead hazard argued into the text, the parent-run exclusion unstated, §3a's mandate unscoped, the lessons restamp claim false in the unreadable-input branch, and the acceptance home/ledger and step-2 record missing. Those amendments were taken by the protected-writer, and pass 2 (`ollama-cloud/deepseek-v4-pro:0813`, outside-window pin) re-reviewed the amended texts: **ACCEPT with no findings** (hashes `eccffafe…` / `16b015c5…` / `ed9a9873…` recompute; table reflow is padding only). Pass 1 also stands as the lessons entry's Admission step-2 durability review.

Seat: consistent — ran as `ollama-cloud/deepseek-v4-pro:0813` (outside-window pin), independent of the protected-writer; no fallbackReason needed.

## Verification

- Baseline on `5107d99` before any protected edits: `verify:fast` 3/4 — four load-sensitive failures (`notification-plan-materialisation` coarse-cadence, two `announce-once-migration` cases, `event-audiences-migration`), isolated together **19/19 pass**. CI `verify` is the witness.
- Protected guard after records written: `tests/meta/protected-doc-review.test.ts` **7/7 pass**; prettier clean on all three protected files; deps guard spot-check (`node scripts/deps.mjs --check`) matches stamp `46395c8c…`.

gate-run 2026-12-14T18:12:18.230Z profile=fast steps=3/4 lines=30 bytes=4366

## Acceptance

| #   | Criterion                                                                                                | Required | Evidence                                                                                  | Result   |
| --- | -------------------------------------------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------- | -------- |
| 1   | `slot` verb defined: re-point own slot only, clean tree, branch-ahead refusal, parent-run, no merge/push | yes      | merge-policy row after `sync`; §10a ACCEPT on `eccffafe…`                                 | ACCEPTED |
| 2   | §9 permits fresh-tree or slot re-point and keeps every-round-inside-its-tree discipline                  | yes      | AGENTS §9 first sentence as amended; §10a ACCEPT on `16b015c5…`                           | ACCEPTED |
| 3   | §3a mandate scoped to parallel tracks; stamp parenthetical states the reuse rule                         | yes      | AGENTS §3a as amended; §10a ACCEPT on `16b015c5…`                                         | ACCEPTED |
| 4   | Lessons entry admitted with Rule/Evidence/Trigger, accurate restamp claim, acceptance ledger line        | yes      | lessons entry + ledger sentence; Admission checks in this doc; §10a ACCEPT on `ed9a9873…` | ACCEPTED |
| 5   | Records re-pinned for all three paths in the same commit as the texts                                    | yes      | `protected-doc-reviews.json` entries replaced at the hashes above; guard test 7/7         | ACCEPTED |
| 6   | No code, wire or migration change                                                                        | yes      | diff touches only the three protected files + records + this doc                          | ACCEPTED |
