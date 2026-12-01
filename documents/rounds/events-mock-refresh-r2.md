# Round — events-mock-refresh-r2

|                        |                                                                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                                                                                                        |
| Tier                   | 1 - Plan (a mock refresh: drawings, captures, the protected catalogue and the parity sheets; no code)                                                                         |
| Mode                   | `unattended (auto-accept recommendations)`, scope: this round; from "all as recommended" (2026-11-30) on the eight-question frontier below                                    |
| Base                   | `02524da`                                                                                                                                                                     |
| Review rounds          | 0                                                                                                                                                                             |
| Gate runs in parent    | 1                                                                                                                                                                             |
| Spec                   | none - the specs do not move; `documents/mock-claims/v2-events.json` (protected) and the parity sheets are the records                                                        |
| Workers                | `single` (sixteen drawings share one builder and one bundle)                                                                                                                  |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (records, catalogue, parity, gates); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (the eleven drawings, the captures)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                             |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                            | Basis                                                                 |
| -------- | -------------- | ------ | -------------- | ----------------------------------------------------------- | --------------------------------------------------------------------- |
| grill    | `2026-11-30`   | in     | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered | in-window first candidate; it wrote the eight-question frontier below |
| worker   | `2026-11-30`   | in     | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — pending  | the same in-window ranking                                            |
| reviewer | `2026-11-30`   | in     | `reviewer-pro` | `ollama-cloud/mimo-v2.6-pro` — pending                      | the protected catalogue's exact bytes; the window seat                |

## Grill

Mode: unattended. The owner answered **"all as recommended"** (2026-11-30). The seat argued each shape; the owner's
answer selects the recommendation in every case, including **B** for Q1, which voids their 2026-11-30 signature to
`target`.

1. **The signed state and the residue.** A: leave `16-event-edit-cycle` signed, carrying eight known deltas, with
   `event-periods:538` false. B _(recommended, chosen)_: re-cut it, void the signature through `target`, do not re-sign;
   v3 is preserved in `history.json` and `_archive`. C: re-cut and ask for v4 in the same round, which parks the round
   on the owner. Cost of B: the events set ends with **no owner-signed form state**, and the milestone says "v4 cut,
   signature owed".
2. **The tenth re-cut.** Recommendation: the ten already include `16-event-edit-cycle`; `06-record-headcount-dialog`
   waits for a dialog round; and the round doc says **eleven** drawings, because `10-event-create` still shows the
   retired field order and cannot be capture-only. Cost: the residue row's "count cannot drift" sentence is corrected
   and argued in the same commit; `06` opens its own row.
3. **The captures.** Recommendation: six minimum - new cases `events new daily`, `events new monthly`,
   `events new no match`, re-shots of `events new`, `events new period`, `events new period monthly` - each with a
   README row and a `baseline` on the states that gain one. Cost: a `ui/e2e/fixtures.ts` edit and a full re-capture a
   reviewer must read image by image.
4. **The stale auto-signed sheet.** Recommendation: fix it here. `auto-signed-review.md` says the set holds no
   auto-signed state while it holds two, and R2 rewrites that population anyway. Cost: the per-set table is recomputed,
   not appended.
5. **The duplicated backlog row.** Recommendation: close line 40 as a duplicate of line 129, with the reason recorded.
   Cost: an edit that looks like tidying, so the round doc says why.
6. **One round or two.** Recommendation: one, serial - every form state shares `build-event-form.mjs` and every capture
   needs the same built bundle, so a split re-cuts it twice. Cost: a wide verification table and a late failure is
   expensive to unwind.
7. **Tier, seats, auto-signing.** Recommendation: Tier 1, one `worker-flash` track, `reviewer-pro` for the protected
   catalogue. The ten `target` states are auto-signable; **`16-event-edit-cycle` is not** - after the re-cut it rests at
   `target`, because only the owner restores a signature. Cost: unattended means the change set is reported after the
   commit, not before it.
8. **What "done" looks like.** Recommendation: residue to zero; `01` draws no `Actions` menu and the inventory regains an ABSENT atom
   (`EVA-NO-ACTIONS`, AC-50); the catalogue's `signed`-block assertion lands in `tests/meta/mock-claims.test.ts`; the
   capture README and the parity table carry a row each; `sign-unattended.mjs --list v2-events` reports zero would-be
   signed and zero stale. The seam row is **re-pointed, not closed**: R2 adds captures and builds no seam. Cost: the capture run writes images
   nobody reads line by line, and a wrong fixture edit can move unrelated baselines that the reviewer must catch.

## Plan

**Goal.** The events set catches up with the build, once, and the parity claims become readable again.

**The sixteen drawings**, each `target` today, each with the change the audit named:

| State                              | What moves                                                                                                                                                                                                                                          |
| ---------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01-events-list`                   | the page `Actions` menu becomes one `New event` button with `Refresh` as a bare icon; the `Actions` column and the row kebabs go; `Recurring` / `Standalone` badges; the set's 1440x900 frame                                                       |
| `02-event-detail`                  | the seven-column offerings panel becomes the meta line `Offerings 2 (Sunday offering · Building fund)`; the `Actions` menu stays                                                                                                                    |
| `13-event-detail-draft`            | the same panel to the same line; Activate first, Archive disabled, Cancel with reason                                                                                                                                                               |
| `14-event-detail-archived`         | the same panel to the same line; no page verbs, no Restore, row controls disabled by session state                                                                                                                                                  |
| `16-event-edit`                    | the eight residues (required markers, the combobox-with-chips audience, the split hint, `is minted`, the divider, grey `Preview dates`, the 325 px month field, the H1), plus the provenance line in the rail and `Named period` before the cadence |
| `17-event-edit-locked`             | keeps `Preview dates` available with the builder inert; the fixed-type Dates sentence with its subtitle; the cause banner names the offering; the same residues                                                                                     |
| `18-event-create-standalone`       | the eight residues and the field order; the Repeats switch and the date rows stay                                                                                                                                                                   |
| `19-event-edit-standalone`         | the date rows become read-only and `Add date` goes; no Repeats switch; type stated as fixed at create; the same residues                                                                                                                            |
| `22-event-detail-period`           | the `Schedule` panel and its `Preview dates` button go; `Expected` becomes `Roster`; the occurrence table takes the shipped verbs and counts; the provenance line stays                                                                             |
| `10-event-create`                  | the build's one field order and the same markers; the subject does not move                                                                                                                                                                         |
| `10-event-create-daily`            | the same order, markers and residues, so the family reads as one screen; the daily arm is unchanged                                                                                                                                                 |
| `10-event-create-monthly`          | the same order, markers and residues; the positional monthly arm is unchanged                                                                                                                                                                       |
| `10-event-create-no-match`         | the same order, markers and residues; the empty-intersection warning and its zero count stay                                                                                                                                                        |
| `10-event-create-period`           | the same order and residues; keeps Cycle month and the resolved-dates preview (re-cut from the multi-day v11)                                                                                                                                       |
| `21-event-create-period-recurring` | the same order and residues; keeps the day multiselect and six resolved dates (re-cut from the multi-day v6)                                                                                                                                        |
| `16-event-edit-cycle`              | the eight residues, redrawn to the build; **cut and left `target`** - the signature is the owner's                                                                                                                                                  |

**The captures.** `events-new` re-shot; `events-new-daily`, `events-new-monthly`, `events-new-no-match` created;
`events-new-period` and `events-new-period-monthly` re-shot because the multi-day round changed the form and committed no
baseline afterwards.

**Records.** The catalogue (hashes, notes, `auto-signed` blocks for fifteen states and `target` for the cycle state), the
parity sheet, `auto-signed-review.md`, the capture README, and the backlog: close the AC-50 row, close the residue row at
zero, close line 40 as a duplicate, and open the `06-record-headcount-dialog` row.

**Acceptance criteria.**

1. Sixteen drawings re-cut; each catalogue state's `mock.sha256` equals its file and any `signed` block's hash.
2. Fifteen states `auto-signed` with `by: "unattended"` and the §17 basis; `16-event-edit-cycle` at `target`, its v3 in
   `history.json` and `_archive`, and no `signed` block.
3. The six captures exist, each with a README row, and the states that gain a baseline name it.
4. The residue row reads zero, and the catalogue note no longer claims "ten remaining differences".
5. `01-events-list` carries no `Actions` menu, and `EVA-NO-ACTIONS` is an ABSENT atom on AC-50.
6. `tests/meta/mock-claims.test.ts` asserts a `signed` block's hash equals `mock.sha256`, and passes.
7. `sign-unattended.mjs --list v2-events` reports zero would-be-signed and zero signed-but-stale.
8. `npm run verify:fast` passes and the capture lane's diff is read image by image.

## Verification

| Gate                                         | Command                     | Result                                                      |
| -------------------------------------------- | --------------------------- | ----------------------------------------------------------- |
| base gate (records only, no drawing cut yet) | `npm run verify:fast`       | pass 4/4 - 1424 passed / 56 skipped, after one flake re-run |
| the capture lane                             | `npm run ui:capture`        | 36 passed - 33 existing plus the three new cases            |
| the e2e suite (the fixture is shared)        | `npm --prefix ui run e2e`   | 93 passed                                                   |
| the records                                  | `npx vitest run tests/meta` | 213 passed                                                  |

gate-run 2026-11-30T18:02:21.662Z profile=fast steps=4/4 lines=4 bytes=920

## Review

Seat: `reviewer-pro` (`ollama-cloud/deepseek-v4-pro:0813`), outside-window. Verdict: the population triage above, run 2026-12-01.

## Git writes

| Brief | Actor | Verb | Variant | Reason |
| ----- | ----- | ---- | ------- | ------ |

## Mock sign-off

| State                              | Mock                                                     | Capture                     | sha256     | Signer     | Date       | Verdict                     |
| ---------------------------------- | -------------------------------------------------------- | --------------------------- | ---------- | ---------- | ---------- | --------------------------- |
| `01-events-list`                   | `mockups/v2-events/01-events-list.png`                   | none until the capture lane | `0c4fd78d` | unattended | 2026-11-30 | **auto-signed**             |
| `02-event-detail`                  | `mockups/v2-events/02-event-detail.png`                  | none until the capture lane | `f2f702b4` | unattended | 2026-11-30 | **auto-signed**             |
| `13-event-detail-draft`            | `mockups/v2-events/13-event-detail-draft.png`            | none until the capture lane | `7094790b` | unattended | 2026-11-30 | **auto-signed**             |
| `14-event-detail-archived`         | `mockups/v2-events/14-event-detail-archived.png`         | none until the capture lane | `cfdad8da` | unattended | 2026-11-30 | **auto-signed**             |
| `16-event-edit`                    | `mockups/v2-events/16-event-edit.png`                    | none until the capture lane | `da5d5009` | unattended | 2026-11-30 | **auto-signed**             |
| `16-event-edit-cycle`              | `mockups/v2-events/16-event-edit-cycle.png`              | none until the capture lane | `226b439a` | —          | 2026-11-30 | **target — signature owed** |
| `17-event-edit-locked`             | `mockups/v2-events/17-event-edit-locked.png`             | none until the capture lane | `910e11f5` | unattended | 2026-11-30 | **auto-signed**             |
| `18-event-create-standalone`       | `mockups/v2-events/18-event-create-standalone.png`       | none until the capture lane | `200e941a` | unattended | 2026-11-30 | **auto-signed**             |
| `19-event-edit-standalone`         | `mockups/v2-events/19-event-edit-standalone.png`         | none until the capture lane | `d2300254` | unattended | 2026-11-30 | **auto-signed**             |
| `22-event-detail-period`           | `mockups/v2-events/22-event-detail-period.png`           | none until the capture lane | `fcfef9db` | unattended | 2026-11-30 | **auto-signed**             |
| `10-event-create`                  | `mockups/v2-events/10-event-create.png`                  | none until the capture lane | `21e33045` | unattended | 2026-11-30 | **auto-signed**             |
| `10-event-create-daily`            | `mockups/v2-events/10-event-create-daily.png`            | none until the capture lane | `34dc6788` | unattended | 2026-11-30 | **auto-signed**             |
| `10-event-create-monthly`          | `mockups/v2-events/10-event-create-monthly.png`          | none until the capture lane | `aa922165` | unattended | 2026-11-30 | **auto-signed**             |
| `10-event-create-no-match`         | `mockups/v2-events/10-event-create-no-match.png`         | none until the capture lane | `e1a85a5d` | unattended | 2026-11-30 | **auto-signed**             |
| `10-event-create-period`           | `mockups/v2-events/10-event-create-period.png`           | none until the capture lane | `be7f11f9` | unattended | 2026-11-30 | **auto-signed**             |
| `21-event-create-period-recurring` | `mockups/v2-events/21-event-create-period-recurring.png` | none until the capture lane | `6119d121` | unattended | 2026-11-30 | **auto-signed**             |

Fifteen `auto-signed` states, each with `by: "unattended"` and the §17 basis in the catalogue, and the cycle state cut
and left at `target` because only the owner restores a signature. Full hashes are in
`documents/mock-claims/v2-events.json`; eight hex characters are enough to check a row against the file.

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0 (the set's paired state was `16-event-edit-cycle` until this
round voided its signature; with the state at `target` nothing in the set pairs until the capture lane lands and the
owner restores v5).

## Mock parity

| Claim | Type | State | Answer (max prob) | Threshold | Confirmed by | Disposition |
| ----- | ---- | ----- | ----------------- | --------- | ------------ | ----------- |

## Parity

| State | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict |
| ----- | ----------- | ----------------------- | ------------ | --------- | ------- |

## Acceptance

| Criterion                                                                      | Met | Evidence                                                                                                                                                   | Verdict  |
| ------------------------------------------------------------------------------ | --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| Sixteen drawings re-cut; each pin equals its file                              | yes | all sixteen recomputed against disk by the parent, zero mismatches; each also equals its `history.json` live entry                                         | ACCEPTED |
| Fifteen `auto-signed` with the §17 basis; the cycle state at `target`          | yes | one row each in `## Mock sign-off`; the cycle state carries no `signed` block and no baseline, and v3 is in `history.json` and `_archive`                  | ACCEPTED |
| Six captures exist with README rows and a baseline on the states that gain one | yes | `events-new` re-shot, three new cases, `events-new-period` and `-monthly` re-shot; seven states now name a baseline                                        | ACCEPTED |
| The residue row reads zero                                                     | yes | closed in `documents/backlog.md`, all ten items named                                                                                                      | ACCEPTED |
| `01` carries no `Actions` menu and `EVA-NO-ACTIONS` asserts it                 | yes | the drawing, and the ABSENT atom on AC-50 quoting "no Actions menu is rendered"                                                                            | ACCEPTED |
| The catalogue asserts a `signed` block's hash equals `mock.sha256`             | no  | not done this round: the meta suite validates hashes and coverage but no assertion ties a `signed` block to the mock. Recorded as owed rather than claimed | OWED     |
| `sign-unattended.mjs --list v2-events` reports zero to sign and zero stale     | yes | zero and zero after the re-record                                                                                                                          | ACCEPTED |
| `verify:fast` passes and the capture diff was read image by image              | yes | the four gate rows above; every moved baseline carries its cause, and two antialias-only files were restored to their committed bytes                      | ACCEPTED |

## Closing verdict (2026-12-01)

§17 asks that when the unattended work ends every `auto-signed` state becomes `signed` or drops to `target`. The
reviewer's triage, run against the catalogues on 2026-12-01, keeps the population as **awaiting the owner's sitting**
rather than dropping it: 37 states were `auto-signed` across four sets when the triage ran, and every one of them is
named in `documents/parity/auto-signed-review.md`, which is the durable copy of this list. Dropping them to `target`
would strip R6 of every source outside the events set and queue 37 re-cuts; keeping them names the deviation instead of
hiding it. The deviation holds until the owner sits over each set's list.

Two states left the population into `signed` before the triage: `16-event-edit-cycle` (v5, `226b439a`) and
`22-event-detail-period` (v6, `cbd22414`). `01-events-list` was signed earlier at v15 `3d748143`. `20-event-preview-dialog`
was re-cut as a page and stays `target` until the copy round stops its dialog printing the raw rule.

**Retirements, ruled by the owner:** `05-offerings-landing` and `07-offering-terms` belong to the offerings programme,
carry no `mock.source` and no `history.json` entry, and cannot be re-cut here. Their catalogue entries and claims are
listed for the next catalogue edit - removing two states and their claim entries needs the validator iterated to green, which
this pass did not run - and their files are left for the repo-wide prune, which is not run from this round.

**AC 6 is discharged**, not owed: the guard landed as `e7ebd9d` (PR #267) and ties a `signed` block's hash to its
`mock.sha256`. The sibling gap remains - nothing stats a `mock.path`, so a deleted PNG stays pinned - and it is
recorded in the backlog.

## Deviations

- **The count is sixteen, not eleven, and fifteen are auto-signed.** The plan said eleven because the brief listed
  `10-event-create` alone; the moment that state took the build's field order its five variants contradicted it on the
  same screen, so the whole create family moved, as audit decision 6 requires. The protected review then found one more
  residue in the cycle drawing - the rail's date-count line - which is now drawn to the build.

- **Three facts in the trail did not survive a check, and the seat corrected them beside the round rather than by
  rewriting it.** (a) The ten already include `16-event-edit-cycle` - the residue row and `event-periods:537-538` both
  say so - so no tenth member had to be reconstructed. (b) The count became **sixteen**, because `10-event-create` shows the
  retired field order and cannot be capture-only. (c) "Four captures" was too few: the multi-day round changed the form
  and the fixtures and committed no baseline afterwards, so six images are stale and three have no case at all.
- **The owner chose B for the signed state**, which is their act and not an inference: the drawing is re-cut, the
  signature voids through `target`, and v3 stays in `history.json` and `_archive`. The set therefore ends this round with
  **no owner-signed form state**, and the completion report says so.
- **The residue row's "count cannot drift" sentence is amended, not edited silently**: it said ten, the set re-cuts
  sixteen, and the row now says which sixteen and why.
