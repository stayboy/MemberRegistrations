# Round — protected-followups (slot verb, §9/§3a wording, lessons entry)

|                        |                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner opened the round ("begin round", 2026-12-14); texts drafted below                                                           |
| Base                   | `5107d99`                                                                                                                                |
| Tier                   | 1 — process documents only; no application behaviour change                                                                              |
| Mode                   | `attended` (deps-guard grill Q4/Q5/Q10 settled the texts' substance; owner all-yes 2026-12-14)                                           |
| Worktree               | `protected-followups` (this session) — round opens in its own isolated worktree per AGENTS §9; sole checkout                             |
| Review rounds          | 1 (deps-guard grill) + §10a reviewer per protected file at close                                                                         |
| Gate runs in parent    | 1                                                                                                                                        |
| Spec                   | none changed — governing-document text only (`.github/merge-policy.md`, `AGENTS.md`, `documents/lessons.md`)                             |
| Workers                | `single`                                                                                                                                 |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (protected-writer pen); parent opencode/muse-ember-1.1-free (records, integration) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                  |

## Seats

| Seat     | Picked (local) | Window | Class              | Candidate probed                                 | Basis                                                          |
| -------- | -------------- | ------ | ------------------ | ------------------------------------------------ | -------------------------------------------------------------- |
| writer   | `2026-12-14`   | in     | `protected-writer` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | §10a: protected writes go through the protected-writer seat    |
| reviewer | pending        | in     | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | window pin (12:00-18:00 Mon-Fri); independent session per file |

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

## Review

Pending the §10a reviews at close.

## Verification

- Baseline on `5107d99` before any protected edits: `verify:fast` 3/4 — four load-sensitive failures (`notification-plan-materialisation` coarse-cadence, two `announce-once-migration` cases, `event-audiences-migration`), isolated together **19/19 pass**. CI `verify` is the witness.

gate-run 2026-12-14T18:12:18.230Z profile=fast steps=3/4 lines=30 bytes=4366

## Acceptance

Pending.
