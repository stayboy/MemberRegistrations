# Round - ussd-notification-mocks

|                        |                                                                                                                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                                                                                                                              |
| Tier                   | 1 - Plan                                                                                                                                                                                            |
| Mode                   | `unattended (auto-accept recommendations)`                                                                                                                                                          |
| Base                   | `bb6528c`                                                                                                                                                                                           |
| Review rounds          | 0                                                                                                                                                                                                   |
| Gate runs in parent    | 3                                                                                                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-11, AC-20, AC-30, AC-31); `documents/specs/member-registrations-ussd.md` (the display glossary); `documents/mock-claims/ussd.json` |
| Workers                | `single`                                                                                                                                                                                            |
| Implementer            | `worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (mock cut)`                                                                                                                                  |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge` - pre-authorised by the owner's `go on to next`                                                                                                           |

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate                                        | Basis                                                  |
| ---------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ------------------------------------------------------ |
| grill            | `2026-12-09`   | in     | `grill-flash`      | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the window preference at ~15:00; `grill-me` loaded     |
| worker           | `2026-12-09`   | any    | `mock-builder`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the mock-builder's first candidate                     |
| protected-writer | `2026-12-09`   | any    | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017`          | the catalogue is protected under section 10a; one rung |
| reviewer         | `2026-12-09`   | in     | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the window seat reviews the catalogue's exact text     |

## Grill

`Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (in, ~15:00 Wednesday 2026-12-09) - skill: grilling; grill-me read and quoted`

The owner's verb was "go on to next" after unit 2 merged at `bb6528c`; the standing unattended instruction makes the
recommendations auto-accepted. The seat's eleven questions and answers:

1. **The mains' layout.** Recommendation: keep the drawings' layout and add `5 Notifications`, `6 My Profile`, `7 Exit`;
   the player cannot render the new main, so both mains are hand-written this round and `03` stays distinct by its
   identity line. **Cost:** the mains are `target` drawings that do not match the player's frame until the code round.
   **Answer: yes (auto-accepted).**
2. **`52` is the system summary, not the system body.** Recommendation: `52` draws `SMS blocked` / `9 Nov` /
   `1 Open` / `4 Mark read` / `9 Back`; the block confirmation (`59`) already carries the body, and the system body's
   absent date/venue is a README rule. **Cost:** the caption changes and the system body is not drawn separately.
   **Answer: yes.**
3. **The twelve frames' copy.** Recommendation: accept the copy table below. **Cost:** two fixture inventions (a
   Communion Service in Communion week; a `Welfare plan` message) and `1 Alerts: All` at 120. **Answer: yes.**
4. **`57`'s add key.** Recommendation: the live block is an unnumbered data line with its date, and `1 Add a block`;
   the unpick is recorded as the block's own detail screen, a gap for the code round. **Cost:** no way to end a block
   on the drawing. **Answer: yes.**
5. **The renderer harness.** Recommendation: extract the per-state `contextFor` into a tracked fixture module and add
   `scripts/mock/dump-ussd.ts`; this round asserts only `44`'s profile frame (103/120); the handset gets no shell check
   because it is a phone frame. **Cost:** a tracked script with one assertion this round. **Answer: yes.**
6. **The catalogue shape.** Recommendation: one new surface, `ussd-notifications`, at `/ussd/session`; AC-20 and
   AC-30 claimed, AC-31 deferred to a backlog row; a prose N-11 row for the mute/block screens; the 17 states below.
   **Cost:** a 17-state catalogue, a prose row, a deferred AC, a new backlog line. **Answer: yes.**
7. **`44`'s conflict and the voided signature.** Recommendation: the disk hash equals the signed hash, so the
   catalogue is true today; the re-cut moves `console` to `target` and voids the 2026-11-22 signature; the README's
   status sentence becomes true by the re-cut; `history.json` gains v3. **Cost:** the set's only signed state is void
   until unit 6. **Answer: yes.**
8. **All seventeen at `target`, none `auto-signed`.** Recommendation: keep `target` and close without a signature;
   unit 6 signs when the build can be compared; never auto-sign `44`. **Cost:** no signature on any of the seventeen.
   **Answer: yes.**
9. **History and the README.** Recommendation: versions only for the three re-cuts; the fourteen new states are
   first appearances; the README gains fourteen rows, a `†` footnote for the hand-written frames, and the `01` stale
   `9 Exit` note. **Cost:** a first appearance lives only in the catalogue pin and this doc. **Answer: yes.**
10. **Where the mock lives.** Recommendation: draw in the worktree set at
    `C:\Users\skwar\.local\share\opencode\worktree\bf3bc8\ussd-7bit\mockups\ussd`, copy the seventeen PNGs,
    `history.json` and `README.md` back to the main checkout at close, archiving the signed `44` first. **Cost:** two
    copies to keep aligned. **Answer: yes.**
11. **Git writes, the protected order, the merge.** Recommendation: three commits (round doc, harness, catalogue +
    review record + close), the catalogue through the `protected-writer` and the window reviewer, then push, PR, wait
    for `verify`/`ui`/`ui-e2e`, squash-merge; the authorisation covers unit 3 and stops there. **Cost:** the merge
    lands without the owner reading the change set, so the completion report carries the stat and product lines.
    **Answer: yes.**

### The copy table

Fixture world: "today" is Sun 9 Nov 2026, the set's Harvest date; 30 days ends 9 Dec 2026, 90 days ends 7 Feb 2027.
The first inbox item is a Communion Service in Communion week (so `3 Mute this period` is drawn); the settings counts
are omitted.

| No.    | State             | Budget | Frame                                                                                                                                                                                                   |
| ------ | ----------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 48     | inbox             | 182    | `Notifications · 4 new` / `1 Communion Service · 9 Nov` / `2 Youth Night · 9 Nov` / `3 Midweek · 7 Nov` / `4 SMS blocked · 9 Nov` / `5 Welfare plan · 5 Nov` / `0 More` / `8 Alert settings` / `9 Back` |
| 49     | inbox-empty       | 182    | `Notifications` / `You have no notifications` / `8 Alert settings` / `9 Back`                                                                                                                           |
| 50     | item-summary      | 182    | `Communion Service` / `Sun 09 Nov · 09:00` / `1 Open` / `2 Mute this event` / `3 Mute this period` / `4 Mark read` / `9 Back`                                                                           |
| 51     | item-body         | 182    | `Communion Service` / `Sun 09 Nov, 09:00 · Main Hall` / `Join us for communion this Sunday.` / `A flier is in your email or WhatsApp.` / `9 Back`                                                       |
| 51b    | item-body-nalo    | 120    | `Communion Service` / `Sun 09 Nov, 09:00` / `Join us for communion this` / `Sunday. Bring your offering.` / `Flier sent` / `0 More` / `9 Back`                                                          |
| 52     | system-summary    | 182    | `SMS blocked` / `9 Nov` / `1 Open` / `4 Mark read` / `9 Back`                                                                                                                                           |
| 53     | duration          | 182    | `How long?` / `1 30 days` / `2 90 days` / `3 A year` / `9 Back`                                                                                                                                         |
| 54     | mute-confirm      | 182    | `Muted until 9 Dec 2026` / `Communion Service` / `9 Back`                                                                                                                                               |
| 55     | settings          | 182    | `Alert settings` / `1 Cadence: All` / `2 Muted items` / `3 Blocked channels` / `9 Back`                                                                                                                 |
| 55b    | settings-nalo     | 120    | `Settings` / `1 Alerts: All` / `2 Muted` / `3 Blocked` / `9 Back`                                                                                                                                       |
| 56     | muted-items       | 182    | `Muted items` / `1 Communion Service · 9 Dec 2026` / `2 Communion week · 7 Feb 2027` / `9 Back`                                                                                                         |
| 57     | blocked-channels  | 182    | `Blocked channels` / `SMS · 7 Feb 2027` / `1 Add a block` / `9 Back`                                                                                                                                    |
| 58     | block-channel     | 182    | `Block a channel` / `1 Email` / `2 WhatsApp` / `3 SMS` / `9 Back`                                                                                                                                       |
| 59     | block-confirm     | 182    | `SMS` / `Blocked until 7 Feb 2027` / `Inbox messages still arrive.` / `9 Back`                                                                                                                          |
| re-cut | 02 member-main    | 182    | `Grace Chapel` / `Ama Mensah · M-1002` / blank / `1 Offerings` / `2 Activities` / `3 Attendance` / `4 Welfare & Services` / `5 Notifications` / `6 My Profile` / `7 Exit`                               |
| re-cut | 03 presbyter-main | 182    | `Grace Chapel` / `Yaw Owusu · presbyter` / blank / the same seven entries                                                                                                                               |

## Plan

**Goal.** Cut the notification surfaces into the handset set at `target`, re-cut the three states the menu change
moves, and record them in the protected catalogue, without claiming anything the build cannot honour.

**Drawings.** The fourteen new states (48-59 plus the `51b`/`55b` Nalo variants) are hand-written from the copy table;
the mains are hand-written on the drawings' layout; `44`'s profile frame comes from the player's `render()` at 103/120.
The handset set gets no portal shell check; `44` keeps `capture-console.mjs`'s shell guard.

**Harness.** Extract the per-state `contextFor` from `tests/unit/ussd-budget.test.ts` into a shared, tracked fixture
module; add `scripts/mock/dump-ussd.ts` (tracked, run with `tsx`) printing every `STATES` entry at 182 and 120; use it
this round to assert `44`'s profile frame. `capture.mjs` gains a frame guard (length <= budget, basic GSM 03.38) for the
drawn text.

**Catalogue.** `documents/mock-claims/ussd.json` (protected) gains the `ussd-notifications` surface at `/ussd/session`,
the AC-20/AC-30/AC-31 slices, the prose N-11 row, the 17 states and the coverage values. The `protected-writer` writes
it; the window `reviewer-pro` reviews the exact text; `documents/agents/protected-doc-reviews.json` is re-recorded to
the new hash in the same commit.

**Re-cuts and history.** `02`/`03` gain the Notifications entry; `44` gains the `5 Notifications`/`6 Profile`/`7 Exit`
line and the `6` keypress; the three re-cuts get `history.json` versions (archiving the live images first); the
fourteen new states are first appearances; the README gains fourteen rows, the `†` footnote and the `01` stale-`9 Exit`
note.

**Close.** Copy the seventeen PNGs, `history.json` and `README.md` back to the main checkout's `mockups/ussd`, archiving
the signed `44` first. No signature this round; unit 6 signs when the build can be compared.

**Non-goals.** No code for the notification states, no shell check for the phone frame, no signature, no re-cut of the
stale events/headcount drawings (06/07, 10, 22/23, 31, 33/38).

**Acceptance criteria.**

1. The fourteen new states and the two mains/console re-cuts exist at their budgets with the copy table's text.
2. The harness module and `scripts/mock/dump-ussd.ts` are tracked; the `44` profile frame is 103/120.
3. `documents/mock-claims/ussd.json` carries the `ussd-notifications` surface, the AC claims, the prose row and the 17
   states, all `target`; the protected review record matches its hash.
4. The re-cut `history.json` and README rows are in place; the `01` stale note is recorded.
5. `npm run verify:fast` passes (the mock-claims test included); the capture run passes the frame guard.
6. The main checkout's copy is refreshed with the signed `44` archived.

## Verification

| Gate        | Command                                                                      | Result |
| ----------- | ---------------------------------------------------------------------------- | ------ |
| check-round | `npm run check-round -- --files documents/rounds/ussd-notification-mocks.md` | pass   |
| verify:fast | `npm run verify:fast`                                                        | pass   |
| mock-claims | `npx vitest run tests/meta/mock-claims.test.ts`                              | pass   |
| capture     | `node mockups/ussd/capture.mjs` (local, git-ignored)                         | pass   |

gate-run 2026-12-09T16:41:25.000Z profile=fast steps=4/4 lines=4 bytes=717

## Git writes

| #   | Actor    | Verb   | Variant | Content                                                                  |
| --- | -------- | ------ | ------- | ------------------------------------------------------------------------ |
| 1   | `parent` | branch | open    | `chore/ussd-notification-mocks` from `main` (`bb6528c`) - the owner's go |
| 2   | `parent` | commit | open    | this round doc                                                           |
| 3   | `parent` | commit | close   | the tracked fixture module and `scripts/mock/dump-ussd.ts`               |
| 4   | `parent` | commit | close   | the catalogue, its protected review record and this round doc's close    |
| 5   | `parent` | push   | close   | the branch                                                               |
| 6   | `parent` | pr     | close   | one PR against `main`                                                    |
| 7   | `parent` | merge  | close   | squash merge after `verify`, `ui` and `ui-e2e`                           |

`git-seat-budget: 7` = 1 branch + 3 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

| Surface            | Mock                                                                                                                                                                          | Capture | sha256            | Signer | Date | Verdict  |
| ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------- | ------ | ---- | -------- |
| ussd-notifications | `mockups/ussd/48-inbox.png` … `59-block-confirm.png`, `51b-item-body-nalo.png`, `55b-settings-nalo.png`, `02-member-main.png`, `01-anonymous-main.png`, `44-ussd-console.png` | -       | per the catalogue | -      | -    | `target` |

`03-presbyter-main.png` is drawn but not catalogued (it differs from `02` only by the identity line and carries no
AC claim). No state is signed this round; the seventeen catalogue states are `target` and unit 6 signs when the build
can be compared. The `44` re-cut voids the owner's 2026-11-22 signature through `target`, which only the owner restores.

## Mock parity

| Claim                                      | Type | State             | Answer (max prob) | Threshold | Confirmed by | Disposition                                                                                                                                                        |
| ------------------------------------------ | ---- | ----------------- | ----------------- | --------- | ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| The handset states have no parity baseline | -    | 48-59, 02, 03, 01 | -                 | -         | -            | never compared (no build for the notification states; the console keeps its own)                                                                                   |
| `03-presbyter-main` is not declared        | -    | 03                | -                 | -         | -            | absent from the catalogue: it differs from `02` only by the identity line, so `02` carries the shared AC-20 placement claim (recorded in `mockups/ussd/README.md`) |

## Acceptance

| Criterion                              | Met | Evidence                                                                         | Verdict  |
| -------------------------------------- | --- | -------------------------------------------------------------------------------- | -------- |
| 1. The fourteen states and the re-cuts | yes | the 17 catalogue states + `03`; the copy table's text                            | ACCEPTED |
| 2. The harness and dump script         | yes | `tests/helpers/ussd-context.ts`, `scripts/mock/dump-ussd.ts`; 44 profile 103/120 | ACCEPTED |
| 3. The catalogue and protected review  | yes | `documents/mock-claims/ussd.json`, the window ACCEPT, the record entry           | ACCEPTED |
| 4. The history and README rows         | yes | `history.json` (02/03/44), the fourteen rows, the `†` footnote, the `01` note    | ACCEPTED |
| 5. `verify:fast` and the capture guard | yes | the gate below; the capture passed with the two pinned legacy exceptions         | ACCEPTED |
| 6. The main checkout's copy refreshed  | yes | the 17 PNGs, `history.json` and `README.md` copied; the signed `44` archived     | ACCEPTED |

## Review

**Protected-document review (2026-12-09, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, the window seat):
ACCEPT.** The catalogue is content-identical to the proposal; every quote occurs verbatim under its anchor; the
AC-20/AC-30/AC-31 inventory is complete; all 17 states are `target`; `03` is absent; `01` carries the ABSENT claim;
each claim matches its drawing. Two non-blocking P2 citation-precision notes are recorded below. The parent recomputed
the 17 state hashes (17/17 match the PNGs).

## Deviations

- **Two P2 citation-precision notes (accepted).** `UN-N11-EMPTY` cites N-11's populated-inbox clause rather than the
  `notifications.empty` key; `UN-20-SUMMARY`'s claim includes the two mute keys under an AC-20 quote that covers only
  `1 Open`/`4 Mark read`. Both validate and the drawings support them; a later tightening can move the anchors.
- **`52` is the system summary, not the system body** (the settled caption changed); the system body's absent
  date/venue is recorded in the README.
- **The unpick is not drawn**: `57` shows the block and `1 Add a block`; the block's own detail screen carries the
  unpick, a gap for the code round.
- **No `auto-signed`**: the seventeen states stay `target`; the `44` signature is void until unit 6.
- **The proposal artifact is removed** (`documents/rounds/ussd-notification-mocks.catalogue-proposal.json`); the
  catalogue is the durable record.
- **The round stops at unit 3**; the next unit's grill runs when the owner accepts it.
