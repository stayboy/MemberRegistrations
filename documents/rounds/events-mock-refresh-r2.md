# Round — events-mock-refresh-r2

|                        |                                                                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                          |
| Tier                   | 1 - Plan (a mock refresh: drawings, captures, the protected catalogue and the parity sheets; no code)                                                                         |
| Mode                   | `unattended (auto-accept recommendations)`, scope: this round; from "all as recommended" (2026-11-30) on the eight-question frontier below                                    |
| Base                   | `02524da`                                                                                                                                                                     |
| Review rounds          | 0                                                                                                                                                                             |
| Gate runs in parent    | 1                                                                                                                                                                             |
| Spec                   | none - the specs do not move; `documents/mock-claims/v2-events.json` (protected) and the parity sheets are the records                                                        |
| Workers                | `single` (eleven drawings share one builder and one bundle)                                                                                                                   |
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

**The eleven drawings**, each `target` today, each with the change the audit named:

| State                        | What moves                                                                                                                                                                                                                                          |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `01-events-list`             | the page `Actions` menu becomes one `New event` button with `Refresh` as a bare icon; the `Actions` column and the row kebabs go; `Recurring` / `Standalone` badges; the set's 1440x900 frame                                                       |
| `02-event-detail`            | the seven-column offerings panel becomes the meta line `Offerings 2 (Sunday offering · Building fund)`; the `Actions` menu stays                                                                                                                    |
| `13-event-detail-draft`      | the same panel to the same line; Activate first, Archive disabled, Cancel with reason                                                                                                                                                               |
| `14-event-detail-archived`   | the same panel to the same line; no page verbs, no Restore, row controls disabled by session state                                                                                                                                                  |
| `16-event-edit`              | the eight residues (required markers, the combobox-with-chips audience, the split hint, `is minted`, the divider, grey `Preview dates`, the 325 px month field, the H1), plus the provenance line in the rail and `Named period` before the cadence |
| `17-event-edit-locked`       | keeps `Preview dates` available with the builder inert; the fixed-type Dates sentence with its subtitle; the cause banner names the offering; the same residues                                                                                     |
| `18-event-create-standalone` | the eight residues and the field order; the Repeats switch and the date rows stay                                                                                                                                                                   |
| `19-event-edit-standalone`   | the date rows become read-only and `Add date` goes; no Repeats switch; type stated as fixed at create; the same residues                                                                                                                            |
| `22-event-detail-period`     | the `Schedule` panel and its `Preview dates` button go; `Expected` becomes `Roster`; the occurrence table takes the shipped verbs and counts; the provenance line stays                                                                             |
| `10-event-create`            | the build's one field order and the same markers; the subject does not move                                                                                                                                                                         |
| `16-event-edit-cycle`        | the eight residues, redrawn to the build; **cut and left `target`** - the signature is the owner's                                                                                                                                                  |

**The captures.** `events-new` re-shot; `events-new-daily`, `events-new-monthly`, `events-new-no-match` created;
`events-new-period` and `events-new-period-monthly` re-shot because the multi-day round changed the form and committed no
baseline afterwards.

**Records.** The catalogue (hashes, notes, `auto-signed` blocks for ten states and `target` for the cycle state), the
parity sheet, `auto-signed-review.md`, the capture README, and the backlog: close the AC-50 row, close the residue row at
zero, close line 40 as a duplicate, and open the `06-record-headcount-dialog` row.

**Acceptance criteria.**

1. Eleven drawings re-cut; each catalogue state's `mock.sha256` equals its file and any `signed` block's hash.
2. Ten states `auto-signed` with `by: "unattended"` and the §17 basis; `16-event-edit-cycle` at `target`, its v3 in
   `history.json` and `_archive`, and no `signed` block.
3. The six captures exist, each with a README row, and the states that gain a baseline name it.
4. The residue row reads zero, and the catalogue note no longer claims "ten remaining differences".
5. `01-events-list` carries no `Actions` menu, and `EVA-NO-ACTIONS` is an ABSENT atom on AC-50.
6. `tests/meta/mock-claims.test.ts` asserts a `signed` block's hash equals `mock.sha256`, and passes.
7. `sign-unattended.mjs --list v2-events` reports zero would-be-signed and zero signed-but-stale.
8. `npm run verify:fast` passes and the capture lane's diff is read image by image.

## Verification

| Gate                                         | Command               | Result                                                      |
| -------------------------------------------- | --------------------- | ----------------------------------------------------------- |
| base gate (records only, no drawing cut yet) | `npm run verify:fast` | pass 4/4 - 1424 passed / 56 skipped, after one flake re-run |

gate-run 2026-11-30T17:15:56.733Z profile=fast steps=4/4 lines=4 bytes=719

## Review

## Git writes

| Brief | Actor | Verb | Variant | Reason |
| ----- | ----- | ---- | ------- | ------ |

## Mock sign-off

| Surface | Mock | Capture | sha256 | Signer | Date | Verdict |
| ------- | ---- | ------- | ------ | ------ | ---- | ------- |

## Mock parity

| Claim | Type | State | Answer (max prob) | Threshold | Confirmed by | Disposition |
| ----- | ---- | ----- | ----------------- | --------- | ------------ | ----------- |

## Parity

| State | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict |
| ----- | ----------- | ----------------------- | ------------ | --------- | ------- |

## Acceptance

| Criterion | Met | Evidence | Verdict |
| --------- | --- | -------- | ------- |

## Deviations

- **Three facts in the trail did not survive a check, and the seat corrected them beside the round rather than by
  rewriting it.** (a) The ten already include `16-event-edit-cycle` - the residue row and `event-periods:537-538` both
  say so - so no tenth member had to be reconstructed. (b) The count is **eleven**, because `10-event-create` shows the
  retired field order and cannot be capture-only. (c) "Four captures" was too few: the multi-day round changed the form
  and the fixtures and committed no baseline afterwards, so six images are stale and three have no case at all.
- **The owner chose B for the signed state**, which is their act and not an inference: the drawing is re-cut, the
  signature voids through `target`, and v3 stays in `history.json` and `_archive`. The set therefore ends this round with
  **no owner-signed form state**, and the completion report says so.
- **The residue row's "count cannot drift" sentence is amended, not edited silently**: it said ten, the set re-cuts
  eleven, and the row now says which eleven and why.
