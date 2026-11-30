# Round - event-notifications-templates-amendment

|                        |                                                               |
| ---------------------- | ------------------------------------------------------------- |
| Status                 | OPEN - approved 2026-11-30; awaiting the git verb             |
| Tier                   | 2 - Reviewed                                                  |
| Mode                   | `unattended (auto-accept recommendations)`                    |
| Base                   | `8f4b0d3`                                                     |
| Review rounds          | 1                                                             |
| Gate runs in parent    | 1                                                             |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` |
| Workers                | `single`                                                      |
| Implementer            | worker cline-pass/deepseek-v4.1-flash-1017 (spec amendment)   |
| Verbs this round needs | `commit`; `push` and `pr`; `merge`                            |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                            | Basis                                                                                                                                      |
| ------------ | -------------- | ------ | -------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| worker-flash | `2026-11-29`   | out    | `worker-flash` | `cline-pass/deepseek-v4.1-flash-1017` - answered            | ollama-cloud out of credits (weekly limit)                                                                                                 |
| grill-flash  | `2026-11-30`   | out    | `grill-flash`  | `cline-pass/deepseek-v4.1-flash-1017` - answered            | ollama-cloud out of credits, `ref d7de6985`                                                                                                |
| reviewer-pro | `2026-11-30`   | out    | `reviewer-pro` | `cline-pass/deepseek-v4.1-flash-1017` - answered (advisory) | no compliant seat reachable: `0813` only on ollama-cloud (credits) and openrouter (not credentialed); cline-pass serves no `mimo-v2.6-pro` |

## Git budget

git-seat-budget: 3

One commit, one push, one PR. Branch `feat/notifications-templates-amendment` off `origin/main` at `8f4b0d3`.

## Grill

Five rounds on the first pass, each on the `grill-flash` seat, all answered "as recommended" except where the owner
ruled otherwise:

| Round | Subject                                                                       | Owner's rulings beyond "as recommended"                            |
| ----- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| 1     | the build step: page, read API, tracks, gates                                 | Q11: notifications is a specialised mock set                       |
| 2     | templates: what an entity is, precedence, media, the rename                   | content only, never sends; "keep the defaults as-is"               |
| 3     | four templates; mode of contact as the discriminator                          | **four** templates, one per channel; email = subject + body in one |
| 4     | scoped slot patterns                                                          | scope is global, period **and event**; events were missed          |
| 5     | format per channel, schedules, discontinuity and date-based revision handover | all as recommended                                                 |

**Sixth round (2026-11-30), on the findings.** The round parked because no compliant reviewer was reachable; the
seat was asked for the frontier on how to move forward. Its frontier, its recommendations and its costs are recorded
below, and the owner answered **"all as recommended"**.

1. **The park, part one: the catalogue.** The protected gate is blocked only because two protected files are dirty,
   both for the layout re-cut, and the archived bytes match the signed hashes. Options: stay parked; revert the re-cut;
   split the unprotected part; waive §10a.
   **Recommendation:** revert. **Cost:** the round proceeds this week with zero protected-doc risk, at the price of the
   2026-11-29 tab composition - archived, not lost, and already in tension with this spec's four-item sub-nav, which
   gives Mutes & blocks its own page.
2. **The park, part two: the spec read.** No reviewer seat the guard accepts is reachable.
   **Recommendation:** waive §2 for this round on the record, carrying the advisory pass to the first build PR.
   **Cost:** approval and round 1 this week; spends the independent read before code, which is the owner's risk and is
   recorded as a waiver, never a review.
3. **What identifies the "Church standard" pattern.** Only the literal name, after `defaults.slots` retires.
   **Recommendation:** a pointer column. **Cost:** one column, its FK, the `0036` seed, a defaults field, and
   `422 standard_pattern_in_use` on archiving the standard.
4. **Where the pattern editor lives.** The sub-nav is fixed at four items and Templates lists "one row per record", yet
   the spec presupposes a pattern screen.
   **Recommendation:** Templates lists both kinds behind a kind chip. **Cost:** a chip, a two-item New menu, one merged
   list read; the landing mock gains a pattern row, which the UI round cuts anyway.
5. **A channel that gains recipients after publish.** No pin, and FR-8 still demands a delivery.
   **Recommendation:** `skip_reason = 'no_template'`. **Cost:** one check value, one precedence sentence, one AC, and a
   second stated exception to "the inbox is always written".
6. **Ratify the implementer's four flagged readings.**
   **Recommendation:** ratify as written. **Cost:** none; it stops a later implementer re-deriving settled text.
7. **The backfill's names.** The legacy table has no name column, and the library's key is unique per channel.
   **Recommendation:** derive `<event name> · <channel> · r<revision>`, the plan's short id appended on a collision.
   **Cost:** ~10 lines of SQL and one migration test; a legacy cohort appears in the picker.
8. **The two new unique keys have no error.**
   **Recommendation:** `409 template_name_in_use` and `409 pattern_name_in_use`, mapped in the repository. **Cost:** two
   codes, two mappings, two tests.
9. **The publish contract is incomplete.** No diff read, missing refusals, no field for the typed confirmation.
   **Recommendation:** `instanceDiff` on the preview, `acknowledgement` on publish, both refusals named; `confirmed`
   stays the SMS spend guard. **Cost:** one response field, one request schema, two route rows, two tests.
10. **Animated media.** Still unanswered after two rounds.
    **Recommendation:** keep the refusal and close the flag. **Cost:** a GIF-only poster must be exported as a still.
11. **The gates the build is owed.**
    **Recommendation:** name the `0036` + template/pattern contract gate now; leave `0037` and the plan contract for
    that round. **Cost:** one line; withholding it costs a round-trip.

## Plan

**Goal.** One amendment carrying the five template rounds and the sixth round's findings, reviewed as one text before
any code. No code, no migration, no mock edit.

1. **Vocabulary and premise.** A template is one channel's media and text with no relationship to sending; a plan is
   the sending; the church defaults are policy and chrome.
2. **The entities.** The library, the pins, slot patterns, scope as include and exclude targets, and per-revision
   validity windows.
3. **The format pipeline.** One validator, the variable atom, `image` out, the plain-text alternative, injected chrome,
   the budgets, the preview and its `instanceDiff`.
4. **The schedules.** Resolve into the draft, pin at publish, never propagate, the re-take, the widened offsets, the
   frozen content defaults, re-enqueue on a policy change, late occurrences, the republish diff.
5. **The scope lifecycle.** Discontinue as an exclusion, archive as retirement, one pin per plan, the warning, what
   publish refuses, and `no_template` when a channel gains a recipient later.
6. **The page and its navigation.** Notification templates as the landing, both kinds on it, the four-item sub-nav,
   the links.
7. **Gates and sequencing.** `0036`, `0037`, the template contract, the N-7 re-approval, the mock re-cuts.

**Out of scope.** Handlers, migrations, UI, and any mock edit.

## Verification

| Gate      | Command               | Result |
| --------- | --------------------- | ------ |
| Format    | `npm run verify:fast` | pass   |
| Lint      | `npm run verify:fast` | pass   |
| Typecheck | `npm run verify:fast` | pass   |
| Test      | `npm run verify:fast` | pass   |

gate-run 2026-11-30T09:03:26.580Z profile=fast steps=4/4 lines=4 bytes=903

`tests/meta` 213/213 green after the revert, including the protected-doc guard and the mock-claims hash check.

## Review

Seat: **none recorded.** No candidate the protected-doc guard accepts was reachable: `deepseek-v4-pro:0813` exists
only on ollama-cloud (out of credits) and openrouter (not credentialed here), and cline-pass serves no
`mimo-v2.6-pro`. An **advisory** pass on `deepseek-v4.1-flash` returned REWORK and its findings are all fixed or
answered above. It cannot discharge §2, so nothing is recorded as a review; the owner waived the pass for this round
and it is carried to the first build PR.

## Git writes

| Brief | Actor  | Verb   | Variant | Reason                                 |
| ----- | ------ | ------ | ------- | -------------------------------------- |
| 1     | parent | commit | direct  | unattended (2026-11-30); the amendment |
| 2     | parent | push   | direct  | unattended; the round's branch         |
| 3     | parent | pr     | direct  | unattended; `--base main`              |
| 4     | parent | merge  | direct  | unattended; squash, delete, pull       |

## Mock sign-off

**No new drawing is cut here, and no signature is voided.** The 2026-11-29 request to compose the deliveries grid and
the muted list as one section with a tab switch was **withdrawn on 2026-11-30** (sixth grill round, Q1), and the
revert was executed before this record was written:

- `documents/mock-claims/v2-events.json` and `documents/agents/protected-doc-reviews.json` were restored to `HEAD`.
- The six PNGs were restored from `mockups/_archive/notifications/`, at the exact archive versions whose hashes equal
  the recorded signatures (`27` v10, `33` v6, `34` v3, `35` v2, `36` v2, `37` v1).
- The catalogue is back to **13 `signed` / 18 `target`**; the five states that were voided (`27`, `33`-`36`) are
  signed again with their hash matching the image on disk, and `37` is not in the catalogue at all - it was signed in
  conversation on 2026-11-28 and re-cut on 2026-11-29 before the signature was recorded, and `HEAD` does not carry it.

The tab composition is kept under `mockups/_archive/notifications/`; the landing that ships is cut fresh in the UI
round, together with states **27, 28, 29 and 30** (the plan form loses its four per-plan body editors) and the new
surfaces: the templates list with both kinds, the template editor with its **four** channel forms, the scope editor,
the pattern editor with its plans-that-pin list, the plan's template assignment, the stale-pattern chip and the
retired-definition state. They are cut and signed **before the UI round's first code commit**.

## Acceptance

| Criterion                                       | Met | Evidence                                                                     |
| ----------------------------------------------- | --- | ---------------------------------------------------------------------------- |
| The five rounds appear once, with no drift      | yes | N-1, N-2, N-3, N-7, N-8, N-9, N-12, N-14; FR-54..FR-62                       |
| The sixth round's six decisions are in the text | yes | FR-7, FR-9, FR-31, FR-49, FR-54, FR-60, N-9, N-12, N-14; AC-73..AC-77        |
| N-6 and N-2 agree after the offset change       | yes | N-2 `[-20160, 20160]` and 20 slots; AC-67                                    |
| The old plan-scoped body table is retired       | yes | N-14 `0036`/`0037`, the backfill's derived names                             |
| The four flagged readings are ratified          | yes | changelog 2026-11-30; N-7, N-12, FR-62, N-14                                 |
| No answer drifted from its definition           | yes | 38/38 marker audit; Solution, Vocabulary, N-5, FR-7/8/9, gates, sibling spec |
| Gates and sequencing are declared               | yes | Gates section; `0036`, `0037`, the template contract, the N-7 re-approval    |
| No code, migration or mock lands here           | yes | `git status` - spec, backlog, round doc only                                 |
| No protected document is changed                | yes | catalogue and review record restored to `HEAD`; `tests/meta` 213/213         |
| The owner re-approved the amended spec          | yes | owner, 2026-11-30; the status line now reads APPROVED                        |

## Deviations

- **Mode changed mid-round, on the owner's `go on unattended` (2026-11-30).** The grill was answered directly by the
  owner ("all as recommended") and the approval followed; the instruction then covered this round's commit, push, PR
  and merge. It does **not** name a milestone, and it does **not** name the `0036` gate, so the next round still parks
  at kickoff under §17.

- **§2 waived for this round, by the owner (2026-11-30).** No compliant reviewer seat was reachable: `0813` is served
  only by ollama-cloud (out of credits) and openrouter (not credentialed here), and cline-pass does not serve
  `mimo-v2.6-pro`. The advisory pass on `deepseek-v4.1-flash` is used for its findings, not as a gate, and the
  independent read is carried to the first build PR. This is a waiver, not a review.
- **The layout re-cut was reverted.** Six states had been voided to `target`; the catalogue, the review record and
  the six PNGs are back at their signed bytes. The tab composition is archived, not deleted, and the landing is
  re-cut in the UI round against the templates model.
- **The `0036` gate is not named yet.** Q11's recommendation was accepted, but §17 needs the owner's naming sentence for
  _that round and that gate_; the approval of 2026-11-30 approves the **spec**, not a migration or a wire contract, and
  the spec's own Gates section says so. Round 1 of the build parks until the owner names `0036` and the
  template/pattern wire contract.
- **The first pass of the answers left drift, and the audit caught it.** Applying Q5 touched only the schema check,
  FR-7/8/9 and the new AC, while the **Solution** ("every channel as a delivery of an inbox message", "the inbox
  message is always written"), the **Vocabulary** entries for _Inbox message_ and _Delivery_, and **N-5's** fixed
  precedence chain still described the old model; Q3 left the _Church defaults_ definition saying "seed" and the gates
  and sibling-API entries without the pointer; and one deletion silently did nothing because the edit helper treated
  an empty replacement as already applied. All are fixed, and the 38-marker audit is the evidence row above.
- **`0034` and `0035` remain owed.** The migration order is `0034` (replay), `0035` (lift authorisation), then
  `0036`/`0037` from this amendment.
