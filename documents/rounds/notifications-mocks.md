# Round - notifications-mocks

|                        |                                                                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - drawings and one signature pass                                                                                                                         |
| Tier                   | 1 - Plan                                                                                                                                                       |
| Mode                   | `attended`                                                                                                                                                     |
| Base                   | `4a4eba4`                                                                                                                                                      |
| Review rounds          | 1                                                                                                                                                              |
| Gate runs in parent    | 2                                                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md`                                                                                                  |
| Workers                | `single`                                                                                                                                                       |
| Implementer            | `parent cline-pass/cline-pass/deepseek-v4.1-flash-1017 (round doc, spec/plan corrections); worker ollama-cloud/deepseek-v4.1-flash:1017 (drawings, catalogue)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                              |

## Seats

| Seat   | Picked (local) | Window | Class          | Candidate probed                                          | Basis                       |
| ------ | -------------- | ------ | -------------- | --------------------------------------------------------- | --------------------------- |
| grill  | 2026-12-01     | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` - answered        | outside-window first choice |
| worker | 2026-12-01     | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` - probed in round | outside-window first choice |

## Grill

The owner asked for a grill on the path to a signed set (2026-12-01, 22:48 local, outside the window). The
`grill-flash` seat returned ten questions; the owner answered **"all as recommended"**. The seat's frontier is
reproduced with its recommendations and costs; the two parent notes sit in `## Deviations`.

1. **Do the mocks come before R1's contract freeze?** Recommendation: yes - draw and sign from the approved
   spec, and correct the build plan's R4 and the backlog in the same change. Cost: R1's contract waits for the
   signature; a later shape move returns one state to `target`.
2. **Where does the four-item sub-nav live?** Recommendation: the sidebar section nav, icon per item, page head
   carrying the title and verbs. Cost: every notification-route state moves; deciding after drawing means
   drawing twice.
3. **Which states are re-cut, kept, renamed?** Recommendation: re-cut 27 (renamed `27-notifications-deliveries`),
   28, 29, 30, 31, 33, 34, 35, 36; keep 32; retire 37. Cost: nine re-cuts plus six new = fifteen signatures.
4. **Minimum new library states?** Recommendation: six - 38 Templates landing, 39 email editor, 40 WhatsApp
   editor, 41 slot-pattern editor, 42 scope dialog, 43 Mutes & blocks page; fold the palette, the assignment
   picker and re-freeze in. Cost: SMS/USSD editors are drawn nowhere; one state each if they need one.
5. **37's disposition and the digest's owner?** Recommendation: retire 37, put "Send failure report" on
   Deliveries, name the digest to R3b, leave the defaults editor to FR-31's Admin surface. Cost: the
   `409 digest_unconfigured` refusal is drawn nowhere; R3b's slice grows one handler.
6. **Which surfaces and AC claims?** Recommendation: four surfaces - `/notifications/templates`,
   `/notifications/deliveries`, `/notifications/mutes-blocks`, `/events/:id/notifications` - narrow `acsMatch`
   patterns, claim by image only what a state shows, `deferred` for the rest. Cost: ~25 inventory rows and a
   §10a review of `v2-events.json`.
7. **Re-cut to match history, or correct history?** Recommendation: correct history - mark the 2026-11-29
   versions `discarded: true`; the images were never kept and describe a retired landing. Cost: local only;
   voids nothing.
8. **One batch signature or per-surface?** Recommendation: one batch sitting, after every state is drawn and
   compared 1:1, with one catalogue edit and one §10a review. Cost: ~15 images in one sitting; a rejected
   state drops to `target` alone.
9. **One Tier 1 round or a split?** Recommendation: one Tier 1 round from `main`. Cost: a large round doc and a
   long sitting; a split leaves 27 drawn against a landing that does not exist yet.
10. **The one word?** Recommendation: `draw` - authorises the round to produce every target state and correct
    history, not a signature. Cost: two sittings rather than one; the cheaper failure.

## Plan

**Goal.** Every officer-facing notification surface drawn against the approved spec, bound to a surface and an
AC, with one `target` catalogue ready for a single signature pass - and the records that the grill moved put
straight in the same change.

**Scope.**

1. Re-cut nine states: `27` (renamed `27-notifications-deliveries`), `28`, `29`, `30`, `31`, `33`, `34`, `35`,
   `36`; keep `32` (event-detail card, not a notification route).
2. Draw six new: `38` Templates landing, `39` email template editor, `40` WhatsApp template editor, `41`
   slot-pattern editor with plans-that-use-it, `42` scope dialog, `43` Mutes & blocks page.
3. Retire `37`; move "Send failure report" onto Deliveries. The digest handler is named to R3b, and the
   divergence register and build plan say so.
4. Add four surfaces and narrow AC claims to `documents/mock-claims/v2-events.json`; claim by image only the
   atoms a state shows, and record the rest `deferred`.
5. Correct `mockups/notifications/history.json`: the 2026-11-29 versions whose images were never kept are
   `discarded: true`.
6. Amend N-12 and AC-71 to read the four-item sub-nav as the sidebar section nav, and record the owner's
   re-approval.
7. Correct the build plan: R4 draws before the contract (the `parallel-ui-api.md` order), and R3b owns the
   digest.
8. No new dependency, no migration, no wire contract, no `ui/src/` behaviour.

**Expected files.** `mockups/notifications/build-notifications.mjs`, `capture-notifications.mjs`,
`history.json` (git-ignored); `documents/mock-claims/v2-events.json`;
`documents/specs/member-registrations-event-notifications.md`;
`documents/rounds/notifications-build-plan.md`;
`documents/rounds/notifications-contract-divergence.md`; `documents/backlog.md`; this record.

**Acceptance criteria.**

1. Sixteen states exist as an HTML/PNG pair and a catalogue entry at `target`: nine re-cut, six new, and `32` re-signed because the capture moved it.
2. `27-notifications-deliveries` is the renamed Deliveries page; `38` is the Templates landing; `37` is retired.
3. Four surfaces with narrow `acsMatch` patterns; every notification state is bound to an AC or recorded
   `deferred` with the backlog row that owns it.
4. The six 2026-11-29 history versions are `discarded: true` with the reason, and no live hash moved.
5. N-12/AC-71 read the sidebar section nav, with the changelog line and the owner's 2026-12-01 re-approval.
6. The build plan puts R4's drawing before the contract and gives the digest to R3b; the divergence register
   agrees; the backlog's "digest has no round" row is gone.
7. `node scripts/mock/shell-check.mjs`, `npx vitest run tests/meta/mock-claims.test.ts`,
   `node scripts/check-round.mjs --files documents/rounds/notifications-mocks.md` and `npm run verify:fast` pass.
8. One signature request names, per state, the folder (`mockups/notifications/`, absolute on the owner's
   machine), the file, the sha256 and one line of change.
9. No `ui/src/`, `src/` or `openapi.json` behaviour change; no migration; no contract change.
10. Each re-cut is compared 1:1 against its previous version before it is offered for signature.

## Verification

| Gate      | Command                                                                        | Result                                   |
| --------- | ------------------------------------------------------------------------------ | ---------------------------------------- |
| fast      | `npm run verify:fast`                                                          | pass 4/4 (one §8 re-run; see Deviations) |
| shell     | `node scripts/mock/shell-check.mjs notifications`                              | pass 16/16                               |
| claims    | `npx vitest run tests/meta/mock-claims.test.ts`                                | pass 77/77                               |
| round     | `node scripts/check-round.mjs --files documents/rounds/notifications-mocks.md` | ok                                       |
| protected | `npx vitest run tests/meta/protected-doc-review.test.ts`                       | pass 7/7                                 |

gate-run 2026-12-01T23:48:43.502Z profile=fast steps=4/4 lines=4 bytes=702

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                 |
| ----- | -------- | ------ | ------- | ---------------------------------------------------------------------- |
| 1     | `parent` | branch | -       | cut from `main` at `4a4eba4`; the branch is `feat/notifications-mocks` |
| 2     | `parent` | commit | -       | the round doc, before any drawing                                      |
| 3     | `parent` | commit | -       | spec, plan, register, backlog and catalogue                            |
| 4     | `parent` | push   | -       | the round branch                                                       |
| 5     | `parent` | pr     | -       | base `main`                                                            |
| 6     | `parent` | merge  | -       | after `verify`, `ui` and `ui-e2e`                                      |

## Mock sign-off

| Surface                    | Mock                                                          | Capture | sha256                                                           | Signer | Date | Verdict |
| -------------------------- | ------------------------------------------------------------- | ------- | ---------------------------------------------------------------- | ------ | ---- | ------- |
| Templates landing          | `mockups/notifications/38-notification-templates.png`         | -       | 1b7168f57130baf05633bf1f289a00c5b9f6b514ee38c3bbe45e0e91a5fbc545 | -      | -    | target  |
| Template editor (email)    | `mockups/notifications/39-template-editor-email.png`          | -       | 6d9499eb1f64d845e25bf0dc05c2e94ea067f5aabb01c1c781dc614b2fa29850 | -      | -    | target  |
| Template editor (WhatsApp) | `mockups/notifications/40-template-editor-whatsapp.png`       | -       | 6b2f7b46640ff9fdc8a8918acaeaae06eea6a60a38f4c3bc19c23bdb469acac4 | -      | -    | target  |
| Slot-pattern editor        | `mockups/notifications/41-slot-pattern-editor.png`            | -       | e5039f641a2e9b1e877fb2a577a686c84bae693cd0f8dd01a9b45930519f5436 | -      | -    | target  |
| Scope dialog               | `mockups/notifications/42-scope-dialog.png`                   | -       | 8063a5934c022be55ef244e9c705317573b5b003ceebebc8c09ea39941ac57e7 | -      | -    | target  |
| Mutes & blocks             | `mockups/notifications/43-mutes-blocks.png`                   | -       | ca6d3f127372d11aaf3acf5b2823f42efda0460bc95ceebe530193a8a2e9e550 | -      | -    | target  |
| Deliveries                 | `mockups/notifications/27-notifications-deliveries.png`       | -       | 26a91e9d54fb790deb45b2f1e643a2f22d87aaee0a07a76f5d95a54f8ab2ac2e | -      | -    | target  |
| Plan form                  | `mockups/notifications/28-notification-plan-form.png`         | -       | 6b3a6afcf876387f08748e873e2ca553ce43519f784aa1bd9a2529cbcbcbb1af | -      | -    | target  |
| Preview                    | `mockups/notifications/29-notification-preview.png`           | -       | 95a9eb607554f55ce7846bfc27def5b227ae35821e340dacd2c1ecae4bfe96aa | -      | -    | target  |
| Publish dialog             | `mockups/notifications/30-notification-publish-dialog.png`    | -       | b6e18f11701f50e548bb5f01d3169b1f25dc8c997b14cb127fb9b0739b922887 | -      | -    | target  |
| Change notice              | `mockups/notifications/31-notification-change-notice.png`     | -       | 09adbabc69439133bc3bed52b436d3125b0dedbbd6af961167cbf81ea4c197b0 | -      | -    | target  |
| Event detail card          | `mockups/notifications/32-event-detail-notification-card.png` | -       | 0eea13dadcb50816e14b883030eaff04c01712ed621905568c5352c66a2d00d7 | -      | -    | target  |
| Unmute dialog              | `mockups/notifications/33-notifications-unmute.png`           | -       | 86ac481b0cc07222d7c1124cb888178914f26a129815d0448b818fabc5aa8236 | -      | -    | target  |
| Member inbox               | `mockups/notifications/34-notifications-member-inbox.png`     | -       | b54a1f7bf9ac9d05d55f10440796a92af5c723700ee23f38ca9252a773e644ff | -      | -    | target  |
| Replay                     | `mockups/notifications/35-notifications-replay.png`           | -       | 0390b7971579899e7f2d73e451ff819ba6b8c87c548526de8240ade2a47fa1d8 | -      | -    | target  |
| Retry all                  | `mockups/notifications/36-notifications-retry-all.png`        | -       | f52ab05c17681aa0487fafd1471a60562c2668351014062dc9db105e5d7eeba3 | -      | -    | target  |

## Mock parity

n/a - there is no build to compare against. Every row is **never compared** until R4; the drawings are the
input to that comparison, not its result.

## Acceptance

| Criterion                             | Met?    | Evidence                                           | Verdict  |
| ------------------------------------- | ------- | -------------------------------------------------- | -------- |
| 1. Sixteen states at `target`         | met     | 16 captures; catalogue hashes match                | ACCEPTED |
| 2. Rename, landing, retire            | met     | `27-notifications-deliveries`, `38`, no `37`       | ACCEPTED |
| 3. Four surfaces and claims           | met     | `v2-events.json`; `mock-claims` 77/77; 0813 ACCEPT | ACCEPTED |
| 4. History corrected                  | met     | six 2026-11-29 versions `discarded: true`          | ACCEPTED |
| 5. N-12/AC-71 nav reading             | met     | spec diff and changelog                            | ACCEPTED |
| 6. Plan/register/backlog agree        | met     | three files                                        | ACCEPTED |
| 7. Gates                              | met     | 4/4, 16/16, 77/77, 7/7                             | ACCEPTED |
| 8. Signature request names the folder | pending | the request                                        | -        |
| 9. No behaviour change                | met     | docs and catalogue only                            | ACCEPTED |
| 10. 1:1 comparison                    | offered | archived previous beside each new image            | -        |

## Deviations

- **The owner's "all as recommended" (2026-12-01) accepts all ten.** The answers are the recommendations
  above; Q2's nav reading is a **behavioural spec edit** and is recorded as re-approved, not as a silent
  reading.
- **The seat's Q9 starts from `main`, but `main` did not yet carry the build plan.** The build-plan branch
  merged as PR #280 first (`4a4eba4`), after a rebase onto `#278`; the one conflict was the backlog table,
  resolved by taking main's row and re-applying the migration-gate wording.
- **The parent added two notes beside the seat's round** (the `main` dependency and the spec-edit nature of
  Q2); the seat's questions are not rewritten.
- **`mockups/` is git-ignored.** The images and `history.json` are local artefacts; the catalogue is the
  durable record, and the signature request names the absolute folder.
- **`documents/mock-claims/v2-events.json` is a §10a protected file.** Its edit is reviewed by the `0813`
  seat (outside the window), with the review record in the same commit.
- **`32` moved on capture.** It was meant to be kept, but the capture re-rendered it with the new shell CSS
  and a new hash (`0eea13da…`, v3). Its 2026-11-27 signature is therefore void, and it joins the sixteen
  `target` states rather than staying `signed`.
- **`28` and `38` were corrected after the catalogue pass.** `28` originally drew the **no-op** re-freeze
  ("no new plan revision was written"), which is the opposite of AC-78; it now draws the write case
  (`revision + 1`, identical slots, every instance unchanged, no acknowledgement). `38` was missing AC-58's
  revision count and named the seeded standard "Sunday standard"; it now carries a **Revision** column and
  **"Church standard"**.
- **The re-freeze revisions are coherent with the library states.** `28` moves Email r6 → r7, WhatsApp
  r2 → r3, SMS r1 → r2 and USSD r3 → r4, which are the current revisions `38`/`39`/`40` display. The first
  cut moved past them (r7 → r8), which read as a library the other states did not show.
- **Mock-only states and the ABSENT floor.** `30`, `31`, `32`, `34` and `35` are mock-only: their ACs
  (AC-45, AC-13, AC-52…) sit outside the four declared notification surfaces, and `32`'s AC-52 is on
  `/events/:id`, which no surface covers. The set carries **one spec-required ABSENT** (`38`'s no-fifth-nav
  under AC-74) and **one mock-only ABSENT** (`27`'s no-muted-table, which no AC asserts), against the parity
  floor of three; a paired probe would need `--allow-short` until R4 extends a slice. This round runs no
  parity probe; the drawings are its input.
- **The gate needed one §8 re-run.** `verify:fast` failed on
  `tests/api/attendance.test.ts > serves a real members workbook` and
  `tests/db/event-parent-migration.test.ts > 0026 aborts…` at 32.9s and 22.0s; both passed in isolation in
  4.78s and the suite passed on the re-run (4/4). This is the round's one re-run.
- **The 1:1 comparison is offered, not claimed.** Each re-cut's archived previous is listed beside its new
  image in the signature request, and the parent checked the state's copy structurally (the HTML text);
  no pixel-diff tool is available, so the visual 1:1 is the owner's to make when signing.
