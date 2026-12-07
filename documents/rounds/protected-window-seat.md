# Round - protected-window-seat

|                        |                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                            |
| Tier                   | 1 - Plan                                                                                                                                                        |
| Mode                   | `attended` (grill round; the owner answered the frontier)                                                                                                       |
| Base                   | `520b805`                                                                                                                                                       |
| Review rounds          | 0                                                                                                                                                               |
| Gate runs in parent    | 0                                                                                                                                                               |
| Spec                   | `AGENTS.md` §10a; `documents/agents/orchestrator-policy.md` (Seats, Protected documents); `documents/lessons.md` (2026-11-10)                                   |
| Workers                | `single`                                                                                                                                                        |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (guard); worker ollama-cloud/deepseek-v4.1-flash:1017 (protected prose, written through the protected-writer seat) |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge`                                                                                                                       |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out, 18:02 Monday 2026-12-07) — skill: `grilling`                                                        |

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate                                                          | Basis                                                                                         |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| worker (guard)   | `2026-12-07`   | out    | `worker-flash`     | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open            | outside 12:00-18:00; `seats.json` 2026-12-07                                                  |
| protected-writer | `2026-12-07`   | any    | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open            | the class's single rung; no fallback by the owner's 2026-12-04 rule                           |
| reviewer         | `2026-12-07`   | out    | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — override        | Grill 12: the amended seat reviews the amendment; the 18:0x clock goes in `fallbackReason`    |
| git-executor     | `2026-12-07`   | any    | `git-executor`     | rung 1 out of credits today; rung 2 `ollama-cloud/mimo-v2.6-flash` | rung 1 answered `free usage limit reached` on R3b's close; the fallback is recorded per brief |

## Grill

The seat (`grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017`, outside the window) invoked `grilling` before
writing, checked the tree rather than the parent's brief, and returned one numbered frontier. The owner answered
**"all yes"** (2026-12-07): every recommendation below is accepted, including Q8's separate approval of the
writer's exact text before the review runs.

**The seat's corrections to the parent's brief** (verified by the parent against the tree):

- `documents/lessons.md:303` names the window seat and is a protected document; it was not in the brief's list.
- `.opencode/agents/reviewer.md:4` pins `ollama-cloud/deepseek-v4-pro:0813` unconditionally — operational, not
  protected, and not in the brief's list.
- The record holds **nine** `mimo-v2.6-pro` entries (24 total; 15 are `0813`), one of them `build: "0813"`.
- `lessons.md:309` claims the §10a harmonisation is queued in the backlog; no such row exists.
- `notes` is top-level `notes["reviewer-pro"]`, not a field of `classes["reviewer-pro"]`.
- `AGENTS.md:207`'s "served by whichever configured provider answers" is false for the new seat: the 1017 build
  sits only on cline-pass.

**Q1 — literal pin or class slot.** Accepted: keep the literal id (policy:109 makes `seats.json` the owner of model
ids; policy:60-62 already carves out this pin) **and** add the agreement assertion of Q6. Cost: a swap stays a
protected round.

**Q2 — the pin sentences.** Accepted verbatim, six sites:

- `AGENTS.md:206-210`: "…are **protected**: a change lands only after the reviewer seat has reviewed the exact
  text — `deepseek-v4-pro` build `0813` outside the window, and
  `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (the `reviewer-pro` class's first window candidate in
  `documents/agents/seats.json`) between 12:00 and 18:00 local on Monday to Friday, or when no provider answers
  with `0813` (credit exhaustion, HTTP 429 and timeouts count as unavailable; a registry listing does not; the
  next ranked candidate is then admissible only with the basis stated in `fallbackReason`)."
- `policy:26-27`: "…(`deepseek-v4-pro` build `0813` outside the 12:00-18:00 local window on Monday to Friday, and
  `cline-pass/cline-pass/deepseek-v4.1-flash-1017` inside it), and a fallback states its basis."
- `policy:42-43`: "Friday the reviewer / plan-gate / spec-review / acceptance class moves to
  `cline-pass/cline-pass/deepseek-v4.1-flash-1017` on cline-pass (owner, 2026-12-07); outside that window and all
  weekend the ranking applies."
- `policy:52`: "…**its first and window candidates are pinned by name in `AGENTS.md` section 10a**…"
- `policy:60-62`: "…so changing either candidate in `seats.json` is itself a review-gated step under section 10a."
- `policy:234-236`: "`0813` outside the window, and `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (the window
  seat) between 12:00 and 18:00 local on Monday to Friday, or when no provider answers with `0813` — the basis
  stated in `fallbackReason`."

Cost accepted: when `0813` is unavailable outside the window, the next ranked rung is admissible with a stated
basis, not the window seat.

**Q3 — the file set.** Accepted. In: `AGENTS.md` §10a; `orchestrator-policy.md:26-27,42-43,52,60-62,234-236`;
`lessons.md:302-309`; `protected-doc-reviews.json` (`policy`, `fallback`, `retiredWindowSeats`, three re-records);
`tests/meta/protected-doc-review.test.ts:130-142`; `seats.json` (note + `probedAt`); `.opencode/agents/reviewer.md`
(one window comment). Out: the canonical skill, historical round docs, the nine historical `mimo` entries, the
backlog rows, `.github/merge-policy.md`.

**Q4 — who signs at 18:02.** Accepted: `cline-pass/cline-pass/deepseek-v4.1-flash-1017` under the recorded Grill 12
override, with `fallbackReason` naming the clock divergence. Cost accepted: a flash model certifies the text that
promotes it; the owner waived exactly that.

**Q5 — historical `mimo` entries.** Accepted: leave all nine untouched; add
`retiredWindowSeats: ["mimo-v2.6-pro"]`; the guard admits `fallback.model` or a retired id, each with a
`fallbackReason`. Cost accepted: the guard cannot distinguish a new miscast `mimo` review from a historical one;
the reviewer's reading is the control.

**Q6 — the guard.** Accepted: no seat id in the test. It reads `firstChoice`, `fallback` and `retiredWindowSeats`
from the record; non-fallback entries must equal `firstChoice.model`/`firstChoice.build`; window entries must be
`fallback.model` or a retired id with a non-empty `fallbackReason`; and a new assertion requires `fallback.model`
to equal the bare id of `seats.json` `reviewer-pro` `insideWindow[0]`. Rename to "uses the first-choice reviewer,
or the named window seat". Cost accepted: part of the expectation is read from the artefact under guard; the §10a
review is what catches a wrong `fallback.model`.

**Q7 — tier and authorship.** Accepted: **Tier 1**, with the §10a review standing in for the spec review (the
protected text is the spec). Worker writes the guard; `protected-writer` writes the prose; the parent computes the
hashes and writes the record entry from the review's attestation, with a `parent` row and its reason.

**Q8 — approval of the exact text.** Accepted: a separate, verbatim approval of the writer's exact text before the
review runs, recorded here with the owner's words.

**Q9 — the two backlog rows that fire here.** Accepted: neither is folded in. Backlog 82's trigger is re-worded to
"the next §10a round that is not a mechanical re-pin"; backlog 62 stays. Cost accepted: both slip again.

**Q10 — the lessons entry.** Accepted: edit the rule sentence in place to
`cline-pass/cline-pass/deepseek-v4.1-flash-1017` with "(seat updated 2026-12-07, Grill 12)", and replace the stale
backlog citation with "`AGENTS.md` §10a names the same window seat since 2026-12-07"; the 2026-11-10 evidence stays.

**Q11 — verbs and budget.** Accepted: `branch, commit, push, pr, merge`; `git-seat-budget: 6` = 1 branch + 2
commits + 1 push + 1 pr + 1 merge. Done when `npm run verify` is green, both meta guards pass, and the §10a review
has a verdict on the exact bytes with the gap pass dispositioned. `smoke` does not run: no migration, auth or wire
change.

**Q12 — the canonical skill.** Accepted: not touched. The canonical is the shared default; this repo's pin is the
documented delta. The round doc records that the canonical's "fixed to 0813" is the default overridden here.

## Plan

### Why this round

The `reviewer-pro` window seat moved to `cline-pass/cline-pass/deepseek-v4.1-flash-1017` on 2026-12-07 (Grill 12),
but the protected text still names `mimo-v2.6-pro` as the live window seat. §10a requires edit → review → re-record,
and the guard hardcodes the retired id, so the text and the record must move together.

### Scope

- **In:** `AGENTS.md` §10a; `orchestrator-policy.md:26-27,42-43,52,60-62,234-236`; `lessons.md:302-309`;
  `protected-doc-reviews.json` (`policy`, `fallback`, `retiredWindowSeats`, three re-records);
  `tests/meta/protected-doc-review.test.ts:130-142`; `seats.json` (note + `probedAt`); `reviewer.md` (window
  comment).
- **Out:** the canonical skill; historical round docs; the nine untouched `mimo` record entries; the backlog's
  mock-parity and rework-bound rows; `.github/merge-policy.md`.

### Gates

- The owner approves the writer's exact text before the review (§2; Q8).
- The §10a review on the exact bytes, gap pass included, on the amended seat (Q4), with the override and the clock
  in `fallbackReason`.
- `npm run verify` green; both meta guards green.
- `smoke` not run: no migration, auth or wire change.

### Risk and rollback

- A missed site is a widening drift (policy:111) and blocks the next git verb; the agreement assertion catches a
  `seats.json`/record mismatch, not a missed prose site — this doc lists every site and the reviewer reads them.
- The review runs outside the window under an override; the record's `fallbackReason` states it, and if the owner
  reads the ruling otherwise the attestation is void and re-runs.
- Rollback is not a free `git revert`: reverting moves three hashes back, which is another §10a pass and re-record.

### Acceptance

1. No protected text names `mimo-v2.6-pro` as a live window seat; the three re-recorded hashes match the landed
   bytes.
2. The record's `fallback.model` is `deepseek-v4.1-flash-1017`; `retiredWindowSeats` admits the historical `mimo`
   entries; the 15 `0813` entries are byte-identical to today's.
3. The guard carries no seat id and asserts agreement with `seats.json`; a mapping swap fails it.
4. `npm run verify` green; the `gate-run` line pasted verbatim.
5. The review's gap-pass findings are dispositioned here and restated in the record's `reason`.
6. The owner's approval of the exact text is quoted here.
7. `seats.json` records the conflict resolved and `probedAt["reviewer-pro"] = 2026-12-07`.

## Verification

| Gate                                                          | Command                  | Result                                      |
| ------------------------------------------------------------- | ------------------------ | ------------------------------------------- |
| Protected set, hashes, guard                                  | `npm test -- tests/meta` | pending — runs after the record entry lands |
| Full gate                                                     | `npm run verify`         | pending — the close gate                    |
| Seat files and merge policy re-read against the new paragraph | manual                   | pending                                     |
| Smoke                                                         | `n/a`                    | no migration, auth or wire change           |

gate-run 2026-12-07T18:54:23.539Z profile=fast steps=4/4 lines=4 bytes=702

At open: the first fast run stopped on this doc's own formatting; the second hit the known
`tests/db/event-audiences-migration.test.ts` 15 s timeout under parallel load (it passes 3/3 isolated);
the third was 4/4 — one §8 re-run of a flake, not a third failure.

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                                                                                            |
| --- | --------------------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `parent`              | branch | open    | cut `chore/protected-window-seat` from `main` (`520b805`) — the owner's "all yes" to Q11 names the verbs; the round-doc commit is the branch rule's own first step |
| 2   | `parent`              | commit | open    | this round doc, before any protected text moves                                                                                                                    |
| 3   | `protected-writer`    | edit   | prose   | `AGENTS.md`, `orchestrator-policy.md`, `lessons.md` — the six sentences + the lessons rule                                                                         |
| 4   | `worker`              | edit   | guard   | `tests/meta/protected-doc-review.test.ts`; `seats.json` note + `probedAt`; `reviewer.md` comment; backlog 82 trigger                                               |
| 5   | `parent`              | edit   | record  | `protected-doc-reviews.json` from the review's attestation                                                                                                         |
| 6   | `git-executor rung 2` | commit | close   | the three protected texts, the record, the guard and the operational edits, in one commit (§10a)                                                                   |
| 7   | `git-executor rung 2` | push   | close   | the branch                                                                                                                                                         |
| 8   | `git-executor rung 2` | pr     | close   | PR against `main`                                                                                                                                                  |
| 9   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`; squash and pull                                                                                                                    |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default. The parent's branch
and round-doc rows are the opening steps §9 allows a round to take before anything else is written; the close
commit is the seat's.

## Mock sign-off

n/a — no user-visible surface.

## Mock parity

n/a — no mock.

## Deviations

- None yet.
