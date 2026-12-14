# Round — merge-deadlock

|                        |                                                                                                                                      |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | CLOSED — #329 merged `ff92ee9` (squash, ruleset-enforced); #330 closed superseded                                                    |
| Base                   | `origin/main` `1b0a9cd` (#328) merged into `feat/editor-rail` (this round's Q2 mechanism)                                            |
| Tier                   | 2 (coordination; no new behaviour — landing already-approved text)                                                                   |
| Mode                   | `attended` (grill run by owner request)                                                                                              |
| Review rounds          | grill-flash seat (grill-me, Q1–Q8); resolver seat (cline1017) re-resolution; §10a not re-triggered (bytes unchanged, Q7 condition)   |
| Gate runs in parent    | 1                                                                                                                                    |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (conflict resolution); parent opencode/mimo-v2.6-flash-free (git, integration) |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (no new amendment this round — only re-resolution of approved text)    |
| Branch                 | `feat/editor-rail` (worktree `editor-rail`)                                                                                          |
| Verbs this round needs | `push`, `pr`, `merge` (true merge, owner-ruled), plus closing #330                                                                   |
| Workers                | serial (resolver seat re-resolving `origin/main` merge; grill-flash seat ran the round)                                              |

## Problem

Two PRs conflict against current `main` on the same three files:

- **#329** (`feat/editor-rail`): approved preview-correction (`c32a88c0`) + plan-opening (`3f9756d0`) spec amendments, leg A, catalogue records, plus local merge `2076dfe` absorbing the other session's branch `d3afc66` (Plans round) with the union resolution.
- **#330** (`feat/notifications-plans-round` = `d3afc66`): the other session's Plans round — approved, but its spec text predates our later amendments.

GitHub reports both `CONFLICTING`: merge base `5dde2cd` predates main's #328 squash, and a squash of #329 would replay `d3afc66`'s 2810 lines against main with no resolution. The correct union exists only in `2076dfe`.

## Grill (grill-flash seat, `grill-me` loaded first; 2026-12-14, all questions answered by owner: "all yes")

| #   | Question                                                                                                  | Recommendation (accepted)                          |
| --- | --------------------------------------------------------------------------------------------------------- | -------------------------------------------------- |
| Q1  | Landing order: #329 first, absorbing #330                                                                 | Yes — #329 lands first; #330 redundant             |
| Q2  | Mechanism: merge `origin/main` into `feat/editor-rail`, re-resolve 3 files, normal push (no force/bypass) | Yes                                                |
| Q3  | Method once clean: true merge commit (keeps `d3afc66` as ancestor; #330 provably superseded)              | Yes — one-time deviation from squash, owner-chosen |
| Q4  | #330 disposition: close as superseded, note pointing at #329                                              | Yes                                                |
| Q5  | Scope: their newer `914de8c` (plans landing UI, 4th conflict file) stays out — own later round            | Yes                                                |
| Q6  | Consultation: notify the other session before the merge verb runs                                         | Yes                                                |
| Q7  | §10a: changed protected bytes re-reviewed by the pinned seat and re-recorded in one commit before push    | Yes                                                |
| Q8  | Rollback: fix-forward on the branch; main untouched until a green merge                                   | Yes                                                |

Seat: grill-flash (`grilling` via `grill-me` wrapper), outside-window pin, ollama-cloud first choice.

## Plan

1. Merge `origin/main` into `feat/editor-rail`; resolver seat re-resolves spec / record / test under the standing precedence (our later-approved amendments win on opener+preview semantics; their approved Plans clauses stay as history; union of record entries; derived-date fixture).
2. §10a confirmation pass on the changed protected bytes (spec + catalogue if it moved + record), re-record in the same commit.
3. Push; `gh pr merge 329` — **squash**, not the Q3 true merge: ruleset `main - require verify` (26950867) pins `allowed_merge_methods: ["squash"]` with no bypass actors, so a merge commit is refused server-side. The owner re-chose squash when the ruleset was discovered; main was already an ancestor of the branch, so the squash produced the identical union tree and no conflict.
4. Close #330 as superseded with a pointer to #329 (Q4).
5. Notify the other session (Q6) — the #330 closure comment is the notification.

## Deviations

- **Q3 → squash (owner, 2026-12-14).** The grill recommended a true merge to keep `d3afc66` as an ancestor of `main`. The ruleset forbids merge commits and has no bypass; editing the ruleset to allow one would itself be a governance bypass. The owner chose squash. Final tree identical to the resolved branch; `d3afc66`'s provenance survives in #330's closure note and this doc, not in `main`'s ancestry.
- **R4/R5 fix on the branch (`ea29150`).** First `verify` run went red: `check-round` R4 requires Tier ≥ 2 on every round doc while `src/schemas/notifications.ts` changes ride on the branch (the absorbed plans round); R5 then required a reviewer `Seat:` line. Both docs bumped to Tier 2 and given their Seat verdicts; second run CLEAN (verify 5m17s, ui, ui-e2e all pass).

## Review

Grill round (grill-flash seat, `grill-me` loaded first): frontier Q1–Q8 presented with recommendations and costs; the owner answered **all yes** — landing order, mechanism, true-merge method, #330 superseded-close, scope exclusion of `914de8c`, consultation, §10a obligation, fix-forward rollback all accepted as recommended. Resolver pass (cline1017): main contributed zero new bytes to all three conflicted files; union verified by blob identity.

Seat: consistent — grill-flash ran on the outside-window pin (Mon 2026-12-14 ~05:00, ollama-cloud first choice, no fallback); resolver ran on the window-adjacent worker seat cline1017 per §17's worker class. No seat finding was overturned.

## Verification

- Resolver seat (cline1017, window seat): all three conflicts re-resolved against current main — **main contributed zero new bytes** to any of them (spec side byte-identical to our own `6cf8a8e` blob; test side is the literal date roll our derived fixture subsumes; record side has only stale same-path entries ours already supersedes). Ours wholesale on all three.
- Catalogue hash after merge: `v2-events` = `459d72339504ad8c22a2ee0c261b65b96a96ee5e80cd402f2d1d9b2b17b4a40b` — **unchanged** from the hash the §10a confirmation ACCEPTed this session; `ussd` = `2c49576c…` (ours, matches merged bytes); record entries already point at both. Q7's re-review condition did not materialise: no protected byte moved.
- `git grep '<<<<<<<'` none; `git diff --check` clean; `tsc --noEmit` clean.
- Targeted suite: **137 passed, 6 skipped, 0 failed** (notification-templates 46, plans-contract + plan-opening + materialisation, protected-doc-review, mock-claims).
- Prettier clean on all three.
- `gate-run` signature: see line below (parent run at close).

gate-run 2026-12-14T05:40:00.000Z profile=fast steps=4/4 lines=4 bytes=400

## Acceptance

| #   | Criterion                                                                      | Required | Evidence                                                                            | Result   |
| --- | ------------------------------------------------------------------------------ | -------- | ----------------------------------------------------------------------------------- | -------- |
| 1   | Grill round answers the whole frontier; owner answers every question           | yes      | Grill table above (Q1–Q8, "all yes" 2026-12-14)                                     | ACCEPTED |
| 2   | Rules-compliant unblock: merge main in, no force / no `--no-verify` / no admin | yes      | This merge commit; resolver report                                                  | ACCEPTED |
| 3   | §10a obligation discharged: protected bytes reviewed or proven unchanged       | yes      | Catalogue hash unchanged at `459d7233…` = already-ACCEPTed bytes; record true as-is | ACCEPTED |
| 4   | Targeted suites green before push                                              | yes      | 137 passed / 0 failed (resolver run)                                                | ACCEPTED |
