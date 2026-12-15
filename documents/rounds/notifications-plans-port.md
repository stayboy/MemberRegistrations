# Round — notifications-plans-port

|                        |                                                                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                      |
| Tier                   | 2                                                                                                                                                         |
| Mode                   | `attended` (grill round 5, owner all yes 2026-12-15); build verbs named below at the go sentence                                                          |
| Base                   | `d9bdbae`                                                                                                                                                 |
| Review rounds          | 1 (grill round 5; rounds 3–4 carried unanswered in the parked doc, superseded)                                                                            |
| Gate runs in parent    | 1 (checkpoint precommit on the parked branch, 2026-12-15)                                                                                                 |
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

## Verification

| Gate          | Command                                                                                              | Result                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- |
| verify        | `npm run verify`                                                                                     | pending (CI required check on the PR; pooled lane needs `TEST_DATABASE_URL`) |
| ui gates      | `npm run lint --prefix ui`, `typecheck`, `test`, `test:dom`, `build`                                 | pending                                                                      |
| e2e + capture | `ui:e2e`, `ui:capture` (baseline gate green in full; §8: two automatic re-runs, third failure parks) | pending                                                                      |
| catalogue     | `validateCatalogues` + meta tests (`protected-doc-review`, `seat-model`)                             | pending                                                                      |

gate-run 2026-12-15T09:58:31.490Z profile=precommit steps=4/4 lines=4 bytes=534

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

## Review

Seat: consistent — grill round 5 frontier and the owner's all-yes are recorded above; the Tier-2 code
review (Standards + Spec on the post-sync diff, `reviewer-pro` code `:1214` / non-code `0813`) is
pending at open and its verdict lands here. No pre-sync verdict is carried as evidence (round 5 Q10).

## Deviations

- **Same worktree, new branch (round 5 Q1 said "new worktree"):** the session's isolated worktree is
  re-pointed by checking out `feat/notifications-plans-port` off `d9bdbae` after the checkpoint commit;
  the parked branch (`5198aa8`) is preserved as a ref and this tree was clean at the switch. No second
  worktree holds the successor branch (asserted at open).
- **Grill seat skill wording:** the round-5 seat loaded the `grilling` method skill because the
  `grill-me` wrapper is not on its skill list; recorded in `## Grill`/`## Seats`, not claimed as the wrapper.
- **Base moved during the grill:** round 5 ran at `2f43d45`; #345 (`d9bdbae`, docs-only seats record)
  landed before the branch cut and does not change any ranked seat list.
