# Round — deps-guard (content stamp decides the install)

|                        |                                                                                                                                                                         |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED - built and verified in the current session; awaiting the owner merge word                                                                                       |
| Base                   | `468560e`                                                                                                                                                               |
| Tier                   | 1 — tooling; no application behaviour change                                                                                                                            |
| Mode                   | `attended` (grill round on avoiding a fresh `npm ci` per isolated worktree)                                                                                             |
| Worktree               | `deps-guard` (this session) — round opens in its own isolated worktree per AGENTS §9 (2026-12-14); no second worktree                                                   |
| Review rounds          | 1 (grill, 12 questions) + parent integration acceptance (Tier 1, current session at the owner direction)                                                                |
| Gate runs in parent    | 1                                                                                                                                                                       |
| Spec                   | `documents/lessons.md` 2026-11-04 (fresh worktree needs `npm ci`) — complemented, not replaced, by the slot half                                                        |
| Workers                | `single`                                                                                                                                                                |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (guard script and proofs); parent opencode/muse-ember-1.1-free (current session - integration fixes, gate, close) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                 |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                          |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | ---------------------------------------------- |
| grill    | `2026-12-14`   | out    | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | outside-window mapping; `grill-me` read+quoted |
| worker   | `2026-12-14`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | free rung only on explicit owner change        |
| reviewer | `2026-12-14`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`              | not used - Tier 1 parent acceptance at close   |

## Grill (grill-flash seat, `grill-me` loaded first; owner "all yes" 2026-12-14)

| #   | Question                     | Settled                                                                                                               |
| --- | ---------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| Q1  | Which approach, now          | (a) persistent per-session slot + content stamp, plus the cheap OS knob; no pnpm now                                  |
| Q2  | Stamp inputs                 | Six: `package-lock.json`, `package.json`, `ui/package.json`, `.nvmrc`, `.npmrc`, node/npm versions; single root stamp |
| Q3  | Stamp location / mismatch    | `node_modules/.install-stamp.json`; mismatch → `npm ci --prefer-offline`                                              |
| Q4  | Slot lifecycle               | One persistent slot per session; re-point by `fetch` + `switch -C`; clear build outputs; new `slot` verb              |
| Q5  | §9/§3a reconciliation        | §9 = own tree, not shared with a concurrent round; §3a parenthetical becomes the stamp rule (after #335, now merged)  |
| Q6  | The ~12 GB already installed | Attended one-off prune of merged-branch trees' `node_modules`; keep anything a live session names                     |
| Q7  | OS knobs                     | Defender exclusion for repo + worktree roots, proved ≥10% or removed; no Dev Drive/ignore-scripts/prune               |
| Q8  | CI/Docker                    | Unchanged (npm stays; the win is local-only)                                                                          |
| Q9  | pnpm now?                    | No — parked behind Q12's evidence                                                                                     |
| Q10 | Documentation route          | §9/§3a wording + one lessons entry via writer → reviewer → record; skill-file correction offered to its owner only    |
| Q11 | Mis-skip behaviour           | Err toward installing; recovery line `rm -rf node_modules && npm ci --prefer-offline` recorded in Verification        |
| Q12 | pnpm tripwires               | Three backlog tripwires written now (lockfile-churn rate; slot contention; C: space)                                  |

## Plan

1. `scripts/deps.mjs`: compute the six-input content hash; if `node_modules/.install-stamp.json` matches **and** `node_modules/.package-lock.json` exists, print the stamp and skip; otherwise `npm ci --prefer-offline` then write the stamp (`{hash, inputs}` JSON). Any doubt installs.
2. `package.json`: `"deps": "node scripts/deps.mjs"` script.
3. Replace the `npm ci` installs in this repo's own scripts/docs that run per-worktree (`lessons` amendment is a separate protected step below).
4. Slot convention: document in the round doc + lessons (the `slot` verb is a merge-policy edit — see Deviations).
5. Backlog tripwire row (Q12) and the Q11 recovery line in `## Verification` below.

## Deviations

- **The `slot` verb is not in this round.** Adding a verb to `.github/merge-policy.md` is a protected edit with its own writer → reviewer → record path; it lands in a follow-up chore with the §9/§3a wording and the lessons entry. Until then a slot re-point is the parent running `git switch -C` on its own branch inside its own worktree, which is in-bounds today (the branch is the round's own; the worktree is the round's own).
- **Worktree state at round open:** this worktree has **no** `node_modules` — the guard's first run exercises the install path; a second run exercises the skip path.
- **Handover to the current session (owner, 2026-12-14).** The worker completed the script and all three install proofs, then the owner moved the remaining work to the current session. Parent integration caught two slips the worker had reported clean: `Buffer` used without a Node import (eslint `no-undef`) and unformatted script — both fixed parent-side before the gate. The worker's untracked install log was deleted.
- **`ui/README.md` updated parent-side.** The worker correctly left it alone as outside its named search scope; the parent replaced its root `npm ci` setup line with `node scripts/deps.mjs`, the one developer-facing per-worktree install instruction in the docs.
- **The `"deps"` script alias was dropped.** check-round R8 requires any manifest move to land with the root lockfile, but a scripts-only change leaves the lockfile byte-identical (verified: `npm install --package-lock-only` produced no diff), so the alias cannot land without lockfile churn. The interface is `node scripts/deps.mjs` directly (as `ui/README.md` uses); `package.json` is therefore unchanged in the final diff. This worktree's stamp predates the revert, so its next guard run restamps once (`--check` now exits 1 naming `package.json: 3069 -> 3032`) — `node_modules` content is unaffected by a scripts entry.

## Review

Grill: 12 questions answered "all yes" (table above). The worker (`worker-flash`, cline1017) built the guard and completed the install proofs, then handed over to the current session at the owner's direction; the parent integrated (Buffer import, formatting, `ui/README.md`, stray-log removal, the R8 alias drop), ran the gate, and accepts at Tier 1. No independent reviewer-pro gate at this tier.

Seat: consistent - the worker ran on the ranked `worker-flash` rung and the parent completed the round as the current session per the owner's move-work instruction; no free rung was used for the worker dispatch.

## Verification

Recovery line (Q11): `Remove-Item -Recurse -Force node_modules, ui/node_modules` then `npm ci --prefer-offline`, then re-run `verify`.

- Stamp hash used throughout the proofs: `45d3d26c1018890c2b0a94c4bf99cc5ca24a5c3bdb664e729af55b3cc9839449` (lock 410041 B, package.json 3069 B with the since-dropped `deps` alias, ui/package.json 1751 B, .nvmrc 8 B, .npmrc 19 B, node v24.22.3, npm 11.19.1).
- Worker proofs: first run on the empty tree installed and stamped in **218.8 s**; second run **skip in 809 ms**; `--check` match exit 0; one appended newline in `package.json` -> `--check` exit 1 naming `package.json: 3069 -> 3070`, restore -> exit 0; `--force` installed and restamped in **212.5 s** (same hash); corrupt stamp -> `--check` exit 1 (missing or unreadable), then a plain guard run installed and restamped in **202.7 s**.
- Parent spot-checks after handover (before the alias drop): `--check` exit 0 (match), plain run skip exit 0 in **808 ms**. After the alias drop: `--check` exit 1 naming `package.json: 3069 -> 3032` (the expected one-time restamp on the next guard run in this disposable tree).
- `tsc --noEmit` clean; eslint clean after the Buffer-import fix (initially two `no-undef` errors — see Deviations); prettier clean on `scripts/deps.mjs`, `documents/backlog.md`, `ui/README.md`; `tests/meta/protected-doc-review.test.ts` **7/7**.
- `verify:fast` attempt 1 (parent): format/lint/typecheck pass; test step two failures — `member-verification` (rate-limit, 45 s) and `notification-plan-materialisation` (`template_archived` case, 52 s) — both pre-existing Windows parallel-load flakes, isolated together **41 passed, 2 skipped**. CI `verify` is the witness.

gate-run 2026-12-14T10:33:56.442Z profile=fast steps=3/4 lines=26 bytes=2404

## Acceptance

| #   | Criterion                                                                  | Required | Evidence                                                                                           | Result   |
| --- | -------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------------- | -------- |
| 1   | Guard installs on a missing/mismatched/corrupt stamp and stamps the result | yes      | first run 218.8 s; corrupt-stamp run 202.7 s; stamp `45d3d26c…`                                    | ACCEPTED |
| 2   | Guard skips fast when the six inputs and the installed tree agree          | yes      | skip 809 ms (worker), 808 ms (parent); `--check` exit 0                                            | ACCEPTED |
| 3   | Mismatch is detected content-wise, not by clock                            | yes      | one-byte `package.json` change -> `--check` exit 1 naming the input; restore -> exit 0             | ACCEPTED |
| 4   | Any doubt installs (err toward installing); recovery line recorded         | yes      | corrupt/missing stamp paths install; recovery line in Verification                                 | ACCEPTED |
| 5   | Stamp covers `ui/` through the single root install; no second stamp        | yes      | `ui/package.json` is input 3 of 6; one root stamp                                                  | ACCEPTED |
| 6   | No new dependency; Node stdlib only                                        | yes      | imports are `node:buffer`, `node:child_process`, `node:crypto`, `node:fs`, `node:path`, `node:url` | ACCEPTED |
| 7   | CI, workflows and Dockerfile unchanged                                     | yes      | no such files in the diff (Q8)                                                                     | ACCEPTED |
| 8   | Developer-facing per-worktree install instruction uses the guard           | yes      | `ui/README.md` root setup line now `node scripts/deps.mjs`; no other per-worktree `npm ci` found   | ACCEPTED |
| 9   | pnpm decision parked behind written tripwires                              | yes      | backlog tripwire row (Q12)                                                                         | ACCEPTED |
| 10  | Gate green or flakes isolated with named evidence                          | yes      | verify:fast 3/4; two failures isolated **41 passed**; CI `verify` witnesses                        | ACCEPTED |
