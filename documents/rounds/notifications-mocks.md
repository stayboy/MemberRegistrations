# Round - notifications-mocks

|                        |                                                                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - drawings and one signature pass                                                                                                                         |
| Tier                   | 1 - Plan                                                                                                                                                       |
| Mode                   | `attended`                                                                                                                                                     |
| Base                   | `4a4eba4`                                                                                                                                                      |
| Review rounds          | 0                                                                                                                                                              |
| Gate runs in parent    | 1                                                                                                                                                              |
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

1. Fifteen states exist as an HTML/PNG pair and a catalogue entry at `target`: nine re-cut, six new.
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

| Gate   | Command                                                                        | Result                         |
| ------ | ------------------------------------------------------------------------------ | ------------------------------ |
| fast   | `npm run verify:fast`                                                          | pass at base (re-run at close) |
| shell  | `node scripts/mock/shell-check.mjs`                                            | pending                        |
| claims | `npx vitest run tests/meta/mock-claims.test.ts`                                | pending                        |
| round  | `node scripts/check-round.mjs --files documents/rounds/notifications-mocks.md` | pending                        |

gate-run 2026-12-01T23:15:47.668Z profile=fast steps=4/4 lines=4 bytes=703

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

| Surface                 | Mock                                                          | Capture | sha256 | Signer | Date | Verdict |
| ----------------------- | ------------------------------------------------------------- | ------- | ------ | ------ | ---- | ------- |
| Templates landing       | `mockups/notifications/38-notification-templates.png`         | -       | -      | -      | -    | target  |
| Template editor (email) | `mockups/notifications/39-template-editor-email.png`          | -       | -      | -      | -    | target  |
| Template editor (WA)    | `mockups/notifications/40-template-editor-whatsapp.png`       | -       | -      | -      | -    | target  |
| Slot-pattern editor     | `mockups/notifications/41-slot-pattern-editor.png`            | -       | -      | -      | -    | target  |
| Scope dialog            | `mockups/notifications/42-scope-dialog.png`                   | -       | -      | -      | -    | target  |
| Mutes & blocks          | `mockups/notifications/43-mutes-blocks.png`                   | -       | -      | -      | -    | target  |
| Deliveries              | `mockups/notifications/27-notifications-deliveries.png`       | -       | -      | -      | -    | target  |
| Plan form               | `mockups/notifications/28-notification-plan-form.png`         | -       | -      | -      | -    | target  |
| Preview                 | `mockups/notifications/29-notification-preview.png`           | -       | -      | -      | -    | target  |
| Publish dialog          | `mockups/notifications/30-notification-publish-dialog.png`    | -       | -      | -      | -    | target  |
| Change notice           | `mockups/notifications/31-notification-change-notice.png`     | -       | -      | -      | -    | target  |
| Event detail card       | `mockups/notifications/32-event-detail-notification-card.png` | -       | -      | -      | -    | target  |
| Unmute dialog           | `mockups/notifications/33-notifications-unmute.png`           | -       | -      | -      | -    | target  |
| Member inbox            | `mockups/notifications/34-notifications-member-inbox.png`     | -       | -      | -      | -    | target  |
| Replay                  | `mockups/notifications/35-notifications-replay.png`           | -       | -      | -      | -    | target  |
| Retry all               | `mockups/notifications/36-notifications-retry-all.png`        | -       | -      | -      | -    | target  |

## Mock parity

n/a - there is no build to compare against. Every row is **never compared** until R4; the drawings are the
input to that comparison, not its result.

## Acceptance

| Criterion                             | Met?    | Evidence                                     | Verdict |
| ------------------------------------- | ------- | -------------------------------------------- | ------- |
| 1. Fifteen states at `target`         | pending | catalogue and PNG hashes                     | -       |
| 2. Rename, landing, retire            | pending | `27-notifications-deliveries`, `38`, no `37` | -       |
| 3. Four surfaces and claims           | pending | `v2-events.json`                             | -       |
| 4. History corrected                  | pending | `history.json`                               | -       |
| 5. N-12/AC-71 nav reading             | pending | spec diff and changelog                      | -       |
| 6. Plan/register/backlog agree        | pending | three files                                  | -       |
| 7. Gates                              | pending | `## Verification`                            | -       |
| 8. Signature request names the folder | pending | the request                                  | -       |
| 9. No behaviour change                | pending | `git diff --stat`                            | -       |
| 10. 1:1 comparison                    | pending | the comparison                               | -       |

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
