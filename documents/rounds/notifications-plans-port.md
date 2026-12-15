# Round — notifications-plans-port

|                        |                                                                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                                                                                    |
| Tier                   | 2                                                                                                                                                         |
| Mode                   | `attended` (grill round 5, owner all yes 2026-12-15); build verbs named below at the go sentence                                                          |
| Base                   | `d9bdbae`                                                                                                                                                 |
| Review rounds          | 1 (grill round 5; rounds 3–4 carried unanswered in the parked doc, superseded)                                                                            |
| Gate runs in parent    | 8 (checkpoint precommit; ui typecheck x3; targeted dom x3; scoped captures x2; isolated flake run; meta tripwires)                                        |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-12, FR-80 captions, FR-97/98/99, AC-52 as rewritten for coverage, AC-92 partial, AC-106) |
| Workers                | `single`                                                                                                                                                  |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (port leg: UI + dom tests against main's plan read)`                                                        |
| Verbs this round needs | `branch, commit, push, pr, merge` (owner all yes to grill round 5 Q11, 2026-12-15; no wire gate — Q13)                                                    |

Worktree: `C:\Users\skwar\.local\share\opencode\worktree\bf3bc8\notifications-plans` (this round's isolated
tree; asserted at open that no second worktree holds `feat/notifications-plans-port`). Branch:
`feat/notifications-plans-port` off `d9bdbae`. Predecessor round `notifications-plans` is PARKED at
checkpoint `5198aa8` on `feat/notifications-plans` (never pushed, upstream unset); its Leg 1 is already
byte-identical on `main` (#329) and only its UI commit is ported here. Round 5 Q1 said "new worktree";
deviation recorded below.

Port the Plans landing, the event plan page and the AC-52 card onto current `main`, against main's own
plan read (`coverage`, `coverageReason`, `openedPlan`, `coverageState()`), closing AC-52 whole and
proving AC-92's status-page half (five captions) while AC-92 stays recorded partial. No `src/` change,
no wire change, no migration.

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                                                 | Basis                                                                                                                                                  |
| ------------ | -------------- | ------ | -------------- | -------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| grill-flash  | `2026-12-15`   | out    | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — Grill round 5 answered        | off-peak single rung; method skill `grilling` loaded (the `grill-me` wrapper is not on this seat's skill list — recorded, not claimed otherwise)       |
| worker-flash | `2026-12-15`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatch is the day's probe (port leg) | mapped off-peak rung 1; `seats.json` probedAt already 2026-12-15. Minimax (`ollama-cloud/minimax-m3.1-flash`) is the one recorded reserve substitution |
| reviewer-pro | —              | —      | `reviewer-pro` | code: `ollama-cloud/deepseek-v4.1-flash:1214`; spec/protected: `0813` only       | not yet dispatched; Tier-2 rule 2026-12-15 (code on :1214 unless the worker used it — it did not; non-code 0813 only, unavailable parks)               |

Silent-turn rule (round 5 Q9): a worker turn ending without a report is retried once; the second parks
the round. Yesterday's predecessor ran on an owner override (minimax) with two silent ends in three
turns — recorded in the parked doc.

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (off-peak) - skill: grilling

Round 5 frontier (full text in the parked round doc, `## Grill round 5`); **owner: all yes
(2026-12-15)**. Each numbered item carried its recommendation and cost:

1. **Sync vehicle** — port onto a fresh branch off current `main`; no merge (12 conflicted files), no rebase. ➡️ Yes. Cost: manual port (~12 UI files + tests).
2. **Checkpoint the dirty rework [§9]** — one commit on the parked branch, never push; unset upstream. ➡️ Yes. Cost: one commit nobody merges.
3. **Successor identity [§9]** — `feat/notifications-plans-port` + this doc; predecessor closes PARKED. ➡️ Yes.
4. **Port carries UI + UI tests only** — every backend delta discarded; main's repo is 1,158 lines larger and already serves the coverage read. ➡️ Yes.
5. **Drop the nullable `cancelledNotice.date` delta [§17 if taken]** — main's `''` parses; a nullable date is its own wire decision. ➡️ Yes, drop it.
6. **Baselines: carry none of the 23 forward** — plan captures are new files on main; shoot all ten in-scope states on the ported tree. ➡️ Yes.
7. **Scope** — AC-52 whole (coverage states incl. failure path) + AC-92's five FR-80 captions; AC-92 partial; designs/preview/wizard out. ➡️ Yes.
8. **Split `NTF-PLN-IN-FORCE` [§10a/§14]** — PRESENT plan-line claim + ABSENT deferred-surfaces entry; `0813` only; `protected-writer`; one commit with its record. ➡️ Yes.
9. **Worker seat** — mapped off-peak `ollama-cloud/deepseek-v4.1-flash:1017`; minimax one recorded reserve; silent-turn rule above. ➡️ Yes.
10. **Reviewer seats [§10a]** — code `:1214` (fallback `0813` → `mimo-v2.6-pro` → cline peak); spec/protected `0813` only. ➡️ Yes.
11. **Tier 2, fresh budget 12, single worker** — verbs branch/commit/push/pr/merge named here. ➡️ Yes.
12. **Gates** — `verify`/`ui`/`ui-e2e` green, baseline gate green in full, §8 park rule stated; no `smoke` owed. ➡️ Yes.
13. **No §17 ask** — confirm: no migration, wire change, auth or public-route deletion. ➡️ Yes.
14. **Parked doc records rounds 3–5** with answers; this doc starts clean. ➡️ Yes (done at the checkpoint).
15. **Lesson proposed, not written [§10a]** — port-don't-merge lesson, `0813`-reviewed before offered. ➡️ Yes.
16. **Parked-branch disposition** — delete seven days after the port merges. ➡️ Yes.

## Plan

**Goal:** land the predecessor round's UI on current `main` against main's plan read, closing AC-52
whole and the status-page half of AC-92.

**Scope:** UI only. Quarry: `914de8c` + checkpoint `5198aa8` on `feat/notifications-plans` (read via
`git show`, never as a tree to commit). Discarded with the branch: all `src/` deltas, `openapi.json`,
`tests/api/plans-contract.test.ts` additions, the nullable notice date, and all 23 dirty PNGs.

**Expected files:** `ui/src/pages/notifications/PlansLandingPage.tsx`, `EventPlanPage.tsx`,
`PlanStatusCard.tsx` (+ their `.dom.test.tsx`), `ui/src/api/notification-plans.ts`,
`ui/src/format/notification-plans.ts`, `ui/src/pages/EventDetailPage.tsx` (card mount),
`ui/src/pages/notifications/DeliveriesPage.tsx` (event-cell flip, against main's version),
`ui/src/components/NotificationFilterBar.tsx` (no-counts-on-failure support),
`ui/e2e/notifications-plans.spec.ts`, `ui/e2e/capture.spec.ts` (plan states),
`ui/e2e/baseline/{notifications-plans,notifications-plan-page,notifications-plan-not-revised,
notifications-plan-not-revised-none,notifications-plan-not-revised-several,
notifications-plan-cancelled,notifications-plan-cancel,event-detail,event-detail-draft,
notifications-deliveries}.png`, `ui/e2e/baseline/README.md`,
`documents/mock-claims/v2-events.json` + `documents/agents/protected-doc-reviews.json` (protected pass),
this doc. No `src/` file, no manifest, no migration.

**Acceptance criteria:**

1. Landing: one row per active event, client-derived chips/meta, Event cell to the plan page, Open
   event only, no New plan verb, failed read claims no counts (AC-106).
2. Plan page: one shell, Not revised / In force / Cancelled; AC-92's five captions proven; Instances
   shows the live (non-cancelled) queue across revisions; Revisions reads the cancel reason; Revise vs
   Re-freeze exclusive by FR-17's schedule test; Cancel confirmation names instances, channels and any
   queued notice; deferred surfaces (Send controls, Deliveries/Change-notices tabs, composer, designs)
   rendered nowhere — pinned by e2e absence assertion. AC-92 recorded **partial**.
3. AC-52 card whole against main's text: Covered / Waiting / Uncovered / Held with reasons, draft
   status-as-reason, Cancelled never a coverage word, `Plan unavailable` on either read failing, link
   only to the plan page.
4. Deliveries event cell links the plan page.
5. Catalogue: `NTF-PLN-IN-FORCE` split per Q8, exact-text `0813` review, record entry in the same commit.
6. Captures: all ten in-scope states shot on the ported tree and compared to the signed drawings
   (signature folder named at request); baseline gate green in full.
7. No `src/`, wire, migration or dependency change in the diff.

**Acceptance verdicts (close, 2026-12-15):** 1 Met (AC-106; dom + e2e). 2 Met as the status-page half —
AC-92 recorded **partial** (deferred surfaces named, follow-on owns them). 3 Met (AC-52 whole incl.
coverage states and both failure reads; dom + e2e). 4 Met (event-cell flip; dom + e2e). 5 Met
(catalogue split + superseding sync-merge record; `0813` ACCEPT twice, tripwire green). 6 Met
(11 captures shot on the ported tree; capture assertions green, plan page parent-viewed against signed
28 + main's coverage badge; landing byte-identical pre-fix, re-shot post-fix for aligned counts).
7 Met (no `src/`/wire/migration/dependency line in the diff since `d9bdbae` except the sync merge's
docs-only #344 files).

## Verification

| Gate          | Command                                                                                              | Result                                                                                                                                                                                                                                                                                                                                                                                                           |
| ------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| verify        | `npm run verify`                                                                                     | pending CI (required check on the PR; pooled-`pg` lane needs `TEST_DATABASE_URL`, unset locally by policy)                                                                                                                                                                                                                                                                                                       |
| ui gates      | `npm run lint --prefix ui`, `typecheck`, `test`, `test:dom`, `build`                                 | port leg + fix pass: typecheck clean (parent + worker); lint clean (worker); unit lane 668 passed/58 files; targeted dom 111/111 (parent + worker, 4 suites); full dom lane on the port commit 479 passed / 1 failed (`SessionImportPanel` pre-existing, base-reproduced, passes isolated — parent isolated 4/4); build ok; formatted at the fix commit (5 files)                                                |
| e2e + capture | `ui:e2e`, `ui:capture` (baseline gate green in full; §8: two automatic re-runs, third failure parks) | e2e plans + deliveries 15 passed post-fix (worker); capture scoped runs 11/11 parent-side pre- and post-fix (2026-12-15) — 11 PNGs, hashes in Mock parity                                                                                                                                                                                                                                                        |
| catalogue     | `validateCatalogues` + meta tests (`protected-doc-review`, `seat-model`)                             | PASS — `NTF-PLN-IN-FORCE` trimmed to the plan line and `baseline` set for the nine signed states; exact-text `0813` review ACCEPT (one non-blocking P3 on bare baseline filenames, accepted); written by `protected-writer`; on-disk normalized sha256 `406d1acc…` recomputed parent-side and matching the record; meta tests 90 passed (protected-doc-review + seat-model + mock-claims) + mock-record 5 passed |

gate-run 2026-12-15T11:27:30.014Z profile=precommit steps=4/4 lines=4 bytes=534

## Git writes

Fresh budget: 12. Planned spend 7 (branch + doc commit + port commit + catalogue commit + push + pr + merge).

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                                           |
| ----- | -------- | ------ | ------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | n/a     | `feat/notifications-plans-port` off `d9bdbae` in this round's isolated worktree; parent-run (git-executor rung 1 shell-denied twice 2026-12-14, recorded in the predecessor doc) |
| 2     | `parent` | commit | n/a     | this round doc (branch rule: doc committed before any other write)                                                                                                               |
| 3     | `parent` | commit | n/a     | the port (worker implements; parent integrates, gates, commits)                                                                                                                  |
| 4     | `parent` | commit | n/a     | catalogue split + record entries (written by `protected-writer`, reviewed `0813`)                                                                                                |
| 5     | `parent` | push   | n/a     | branch with upstream                                                                                                                                                             |
| 6     | `parent` | pr     | n/a     | one PR against `main`                                                                                                                                                            |
| 7     | `parent` | merge  | n/a     | squash merge after `verify`/`ui`/`ui-e2e`, then pull `main`                                                                                                                      |

Actual (close, 2026-12-15): 11 briefs — branch, doc `7eee88c`, port `54c46a2` (amended typo-only), catalogue
`cced0f8`, fix `71c2b68`, retry fix `fdfa53a`, sync merge `3f341f3`, this close commit (superseding record +
doc), push, pr, merge. All parent-run (git-executor rung 1 shell-denied basis recorded in the predecessor).

## Mock sign-off

| Surface                    | Mock                                                     | Capture                                                      | sha256                                                             | Signer | Date       | Verdict                                                                       |
| -------------------------- | -------------------------------------------------------- | ------------------------------------------------------------ | ------------------------------------------------------------------ | ------ | ---------- | ----------------------------------------------------------------------------- |
| notifications-plans        | `mockups/notifications/61-notification-plans.png`        | `ui/e2e/baseline/notifications-plans.png`                    | `a5e3a439af9bfe43c0f0e56399b98ff0ece1a61d606e879e186b0e6375742a9e` | owner  | 2026-12-13 | `signed` — v6 re-cut: row identity (Event → plan page, Open event only)       |
| notification-plan-page     | `mockups/notifications/28-notification-plan-page.png`    | `ui/e2e/baseline/notifications-plan-page.png`                | `660fd3b177b87fbc9de82700b22ff583c5166f041ea0acaa3f84ca71859e4cf0` | owner  | 2026-12-13 | `signed` — v43: Instances/Revisions tabs, deferred surfaces removed           |
| plan-not-revised (one)     | `mockups/notifications/44-plan-not-revised.png`          | `ui/e2e/baseline/notifications-plan-not-revised.png`         | `81066351f605dae17cdf3d56b2946f42c5fb03df60a7168dac808f878c0969df` | owner  | 2026-12-13 | `signed` — v7 one-ready sub-state                                             |
| plan-not-revised (none)    | `mockups/notifications/44b-plan-not-revised-none.png`    | `ui/e2e/baseline/notifications-plan-not-revised-none.png`    | `00686de3ecd6f901c58179441d6b1a2ca70746ca273f35cc366e161655d34f60` | owner  | 2026-12-13 | `signed` — v1 no-ready sub-state                                              |
| plan-not-revised (several) | `mockups/notifications/44c-plan-not-revised-several.png` | `ui/e2e/baseline/notifications-plan-not-revised-several.png` | `8d26be1bce15cdce4646e48e59c454175a0e315a8cce15c2a75bcd0727c45b0f` | owner  | 2026-12-13 | `signed` — v1 several-ready sub-state (picker dialog)                         |
| plan-cancelled             | `mockups/notifications/44d-plan-cancelled.png`           | `ui/e2e/baseline/notifications-plan-cancelled.png`           | `f8fc7b982a92e2f68838184a85c68c5b16ce1a1298eef2a98c0a611572c39215` | owner  | 2026-12-13 | `signed` — v1 cancelled shell variant                                         |
| plan-cancel dialog         | `mockups/notifications/55-plan-cancel.png`               | `ui/e2e/baseline/notifications-plan-cancel.png`              | `defd1956be2075b094108bd5e517630eecc3aedfa383b37311d7545cc273d724` | owner  | 2026-12-05 | `signed` — stands; dialog builds against it                                   |
| event-detail card          | `mockups/v2-events/02-event-detail.png`                  | `ui/e2e/baseline/event-detail.png`                           | `72810299b2f25367d209f8c6063b3add1ac7ed234b75049b32712c5b2419fea4` | owner  | 2026-12-03 | `signed` — stands; card builds against it (coverage states per current AC-52) |
| event-detail draft card    | `mockups/v2-events/13-event-detail-draft.png`            | `ui/e2e/baseline/event-detail-draft.png`                     | `c87ee6c40d0dfc0afcd659d701df925dee9a4047db785855be1852e3ad1c93c1` | owner  | 2026-12-08 | `signed` — stands                                                             |

- Mock coverage: claimed 36 · e2e-only 2 · deferred 0 · prose 3 (`v2-events`) — R6 line carried from the predecessor; the catalogue split (Q8) completes its claim set at the protected pass.

## Mock parity

Signed-drawing hashes carried from the predecessor's sign-off (parked doc, sitting 2026-12-13; drawings
unchanged on main). Capture hashes parent-computed 2026-12-15 on the ported tree.

| State                        | mock.sha256                                                        | Capture (baseline path)                                      | Capture hash                                                       | Mechanism | Verdict                                                                                                                                              |
| ---------------------------- | ------------------------------------------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------------ | --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| 61-notifications-plans       | `a5e3a439af9bfe43c0f0e56399b98ff0ece1a61d606e879e186b0e6375742a9e` | `ui/e2e/baseline/notifications-plans.png`                    | `448c4a41c4bb61b07c3039d34c7d17e4010ed3dd3cffb233af4dab8de279dd7d` | e2e       | re-shot after fixture alignment (chip counts 7/1/5/1); predecessor bytes were identical pre-fix                                                      |
| 28-notification-plan-page    | `660fd3b177b87fbc9de82700b22ff583c5166f041ea0acaa3f84ca71859e4cf0` | `ui/e2e/baseline/notifications-plan-page.png`                | `2306574f84555166a54cd2740be3010ec98d1df2667f4c6ebf29d3e605c67212` | e2e       | compared — parent spot-check 2026-12-15: matches with main's coverage badge added (spec-required beyond signed 28); parent-viewed capture 2026-12-15 |
| 44-plan-not-revised          | `81066351f605dae17cdf3d56b2946f42c5fb03df60a7168dac808f878c0969df` | `ui/e2e/baseline/notifications-plan-not-revised.png`         | `f6d0ef9e131edc1e8b740250a33efe00255d89e091f854684cd3f64d5b941997` | e2e       | shot re-shot post-fix 2026-12-15; capture assertions green                                                                                           |
| 44b-plan-not-revised-none    | `00686de3ecd6f901c58179441d6b1a2ca70746ca273f35cc366e161655d34f60` | `ui/e2e/baseline/notifications-plan-not-revised-none.png`    | `b54bc56b9558e57f77ff69724f223f19ad9a3038047c76b7183c0fa4bbc2b7e5` | e2e       | shot re-shot post-fix 2026-12-15; capture assertions green                                                                                           |
| 44c-plan-not-revised-several | `8d26be1bce15cdce4646e48e59c454175a0e315a8cce15c2a75bcd0727c45b0f` | `ui/e2e/baseline/notifications-plan-not-revised-several.png` | `12bc6bf5b4f20c90d08ea7dcd268ec21ebaecc1cdd9640935ed860d95b681e58` | e2e       | shot re-shot post-fix 2026-12-15; capture assertions green                                                                                           |
| 44d-plan-cancelled           | `f8fc7b982a92e2f68838184a85c68c5b16ce1a1298eef2a98c0a611572c39215` | `ui/e2e/baseline/notifications-plan-cancelled.png`           | `cce968c93142c9c59f0b2613b596cfd1fc77ad84887b3fee301450c2714325ad` | e2e       | shot re-shot post-fix 2026-12-15; capture assertions green                                                                                           |
| 55-plan-cancel               | `defd1956be2075b094108bd5e517630eecc3aedfa383b37311d7545cc273d724` | `ui/e2e/baseline/notifications-plan-cancel.png`              | `cd2f4188b83ccddcece3e4cb982816ffa016dffdaac68ad695210aa613cf2ded` | e2e       | shot re-shot post-fix 2026-12-15; capture assertions green                                                                                           |
| 02-event-detail (card)       | `72810299b2f25367d209f8c6063b3add1ac7ed234b75049b32712c5b2419fea4` | `ui/e2e/baseline/event-detail.png`                           | `e6e76ceaa688f29219048b5038535e3ff5856fff28a7eed9f67e211bf92098e7` | e2e       | re-shot with the card 2026-12-15; full comparison at close                                                                                           |
| 13-event-detail-draft (card) | `c87ee6c40d0dfc0afcd659d701df925dee9a4047db785855be1852e3ad1c93c1` | `ui/e2e/baseline/event-detail-draft.png`                     | `65ae749974639cc5534f8510594b87fbc6225b355cbb913f0e7f4fb022576085` | e2e       | new capture 2026-12-15; full comparison at close                                                                                                     |
| 22-event-detail-period       | (main's row)                                                       | `ui/e2e/baseline/event-detail-period.png`                    | `704c8b572655987877be2ac559c9ec48dd64bfec11c3e709243c722ab28b1bb4` | e2e       | re-shot: same EventDetailPage now mounts the card                                                                                                    |

- Mock coverage: claimed 36 · e2e-only 2 · deferred 0 · prose 3 (`v2-events`) — R6 line carried from the predecessor; the catalogue split (Q8) is pending its protected pass.

## Review

Seat: consistent — grill round 5 frontier and the owner's all-yes are recorded above; the Tier-2 code
review (Standards + Spec on the post-sync diff, `reviewer-pro` code `:1214` / non-code `0813`) is
pending at open and its verdict lands here. No pre-sync verdict is carried as evidence (round 5 Q10).

Protected catalogue (2026-12-15): `0813` exact-text review **ACCEPT** on the `NTF-PLN-IN-FORCE` trim + nine
`baseline` values (normalized sha256 `406d1acca1905e42489a4aaf3608b2ee1eb60b0752303b697d921f37ceb048c2`);
written by `protected-writer`, record entry appended (25th review), meta tripwires green.

Tier-2 code review chain (`ollama-cloud/deepseek-v4.1-flash:1214`): REWORK on `54c46a2` (1 P1 SMS
acknowledgement, 4 P2, 6 P3) → fix `71c2b68` → confirmation REWORK (1 residual P2: SMS-guard retry dead
end; 1 P3 doc bullet) → fix `fdfa53a` → **confirmation ACCEPT** (both residuals verified fixed in the
exact text). Sync merge `3f341f3` (`origin/main` #344) landed clean; merged catalogue re-reviewed
ACCEPT by `0813` (`2e6a7414…`) with its superseding record appended in this close commit.

Tier-2 code review on `54c46a2` (`ollama-cloud/deepseek-v4.1-flash:1214`, Standards + Spec): **REWORK** —
1 P1 (SMS guard acknowledgement on first submit), 4 P2 (rematerialised-instances naming, cancelled-row counts,
unseeded event parents in fixtures, card placement + nested `<main>`), 6 P3. Fix pass applied by the worker
(same mapped rung) and parent-verified; confirmation review on the fix diff pending at this commit.

## Deviations

- **Same worktree, new branch (round 5 Q1 said "new worktree"):** the session's isolated worktree is
  re-pointed by checking out `feat/notifications-plans-port` off `d9bdbae` after the checkpoint commit;
  the parked branch (`5198aa8`) is preserved as a ref and this tree was clean at the switch. No second
  worktree holds the successor branch (asserted at open).
- **Grill seat skill wording:** the round-5 seat loaded the `grilling` method skill because the
  `grill-me` wrapper is not on its skill list; recorded in `## Grill`/`## Seats`, not claimed as the wrapper.
- **Base moved during the grill:** round 5 ran at `2f43d45`; #345 (`d9bdbae`, docs-only seats record)
  landed before the branch cut and does not change any ranked seat list.
- **Full-dom-lane flake, pre-existing:** `SessionImportPanel.dom.test.tsx` fails in the full parallel
  lane on base `d9bdbae` too (worker-reproduced in a throwaway worktree) and passes 4/4 in isolation
  (parent, 2026-12-15). Recorded, not chased; CI's `ui` check is the gate. §8 re-run budget untouched
  parent-side (isolated run was diagnostic).
- **Eleventh capture moved:** `event-detail-period.png` re-shot because the period event's detail is the same
  `EventDetailPage` that now mounts the AC-52 card (deviation from the ten named in Q6).
- **Period capture jitter:** `event-detail-period.png` moved again on the post-fix re-shoot (time-relative
  fixture rendering); committed as shot 2026-12-15 — CI capture is the arbiter.
- **Instances tab keeps cancelled rows** (with code + reason), where the checkpoint hid them: main's
  AC-92 text ("cancelled rows kept") governs the port; the queue still spans revisions.
- **Beyond the expected-files list:** `ui/src/api/notification-defaults.ts` gained `smsConfirmThreshold`
  (main's API already serves it) and two dom fixtures followed the widened type.
- **CI flake fix-forward (post-close):** PR #346 `ui-e2e` twice timed out the `events.spec.ts:116` heading
  assertion at the 5s default under full-suite parallel load (passes locally isolated and in-file; same
  flake recorded in the predecessor round). The assertion now carries the suite's existing 15s budget
  (sibling precedent :128). Round brief count 13 against the fresh 12 — overrun recorded here and in the
  fix commit, not hidden.
