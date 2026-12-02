# Round - notifications-mocks

|                        |                                                                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - drawings and one signature pass                                                                                                                         |
| Tier                   | 1 - Plan                                                                                                                                                       |
| Mode                   | `attended`                                                                                                                                                     |
| Base                   | `4a4eba4`                                                                                                                                                      |
| Review rounds          | 3                                                                                                                                                              |
| Gate runs in parent    | 2                                                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md`                                                                                                  |
| Workers                | `single`                                                                                                                                                       |
| Implementer            | `parent cline-pass/cline-pass/deepseek-v4.1-flash-1017 (round doc, spec/plan corrections); worker ollama-cloud/deepseek-v4.1-flash:1017 (drawings, catalogue)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                              |

| git-seat-budget | `4` - the land step: push, pr, merge and the pull after the merge |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                          | Basis                       |
| -------- | -------------- | ------ | -------------- | --------------------------------------------------------- | --------------------------- |
| grill    | 2026-12-01     | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` - answered        | outside-window first choice |
| worker   | 2026-12-01     | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` - probed in round | outside-window first choice |
| grill    | 2026-12-02     | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` - re-posed        | outside-window first choice |
| reviewer | 2026-12-02     | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` - ACCEPT, 5 P2s fixed | outside-window first choice |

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

### 2026-12-02 - the findings round (attended)

The owner reviewed `27`, `28` and `38` ("not sure if it matches the spec as written", "28 confusing with
templates") and asked for a grill on the best step forward. The `grill-flash` seat returned the round in two
parts: the owner answered Q1 first ("keep a top-nav 'Notifications'") and then **"yes"** to the re-posed twelve.
Q6 and Q8 were answered in their corrected forms: the 16 notification states are already in `v2-events.json`
(no new catalogue), and the `kind_bodies` re-cut is already drawn (the contract is what lags).

| #   | Decision                                                                                                                            |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Notifications is a top-nav item**, immediately after Events.                                                                      |
| 2   | A real `sections.notifications` replaces the `subnav` option; the Events sidebar drops its Notifications item.                      |
| 3   | The plan page and its children draw Notifications with no sub-nav item active; the back link stays.                                 |
| 4   | Spec first: amend N-12/FR-49/AC-71 and the UI nav map, review on `0813`, owner re-approval, then drawings.                          |
| 5   | One shell-only pass over the events set; the 21 `signed` go to `target` with a shell-only note.                                     |
| 6   | Record or retire the events set's uncatalogued images (15, not 13) and repair the two missing PNGs; no new notifications catalogue. |
| 7   | Do not re-cut `v2-shell`; record the drift and open a shell-truth ticket for it.                                                    |
| 8   | Order: amendment + re-approval -> shell pass -> the 27/28/38 findings re-cut -> R1/R2 contracts; no `kind_bodies` re-cut.           |
| 9   | One sitting after the shell pass and the findings re-cut, all 16; the 21 events states may join it.                                 |
| 10  | The pass runs on `commit`, not `recut` (`recut` is not in the Verb glossary).                                                       |
| 11  | The assignment picker is a Fluent Dialog.                                                                                           |
| 12  | `created` and `sent` are two columns, `sent` an em dash until sent.                                                                 |

### 2026-12-02 - the notification-only round (answered "all as recommended")

The owner asked to focus on notification-related issues and re-pose. The `grill-flash` seat returned thirteen
questions; the owner answered **"all as recommended"**. The parent's two corrections are applied: `recordMock`
archives automatically (no manual pre-archive), and a change notice writes no plan revision (no r5).

| #   | Decision                                                                                                                                                 |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | The shell edit is scoped to the notification set; the events set keeps the stale item until its own round (backlog row).                                 |
| 2   | The shell gains the top-nav item and `sections.notifications`, drops the Events item, retires `subnav`, and can render no active item.                   |
| 3   | `Defaults` is a hand-off to `#/admin/defaults`; AC-71 says "every Notifications route"; no notification mock draws it.                                   |
| 4   | AC-58 separates a template row (one channel) from a pattern row (its slot count); the two quotes move.                                                   |
| 5   | FR-49/AC-53 carry created and sent as two instants; `sent` an em dash until sent.                                                                        |
| 6   | `27`'s Status cell carries the reason; Created and Sent are pure instants.                                                                               |
| 7   | `38`'s Kind column is the record kind; the New menu leaves the Last edited column clear.                                                                 |
| 8   | One chronology: published r3 -> re-freeze draft r4 (28) -> preview r4 (29) -> publish r4 over r3 (30) -> change notice against published r4 (31); no r5. |
| 9   | One back-link shape on 28-31; AC-71's duplicate back-link clause is trimmed; `32` is re-captured with its card untouched.                                |
| 10  | `30`/`31` and `34`/`35`/`36` backdrops take the new plan head and Deliveries grid.                                                                       |
| 11  | The claims move with the ACs; a spec-required ABSENT on `32`; one catalogue review after the captures; the doc's counts corrected.                       |
| 12  | One sitting of the 16; a rejected state is re-offered alone; `recordMock` archives each previous version.                                                |
| 13  | One commit after the sitting, with the catalogue review; `approve` -> `commit` (pass) -> `sign` -> review -> commit -> `merge`.                          |

### 2026-12-02 - the template-model round (answered "all as recommended")

The owner asked, before approval, whether a notification template can be a holder for all kinds. The research found it
**already is**: a plan assigns one template per channel, the kinds come from the slots, and a revision with only
`default` serves every kind through N-7's fallback; the per-kind bodies are optional variants. Two defects surfaced:
FR-54 says every revision MUST carry a body per slot kind (it contradicts N-7 and N-14's nullable column), and the
migration numbers are stale (`0034_event_period_days` is landed).

| #   | Decision                                                                                                                                                                                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Reading (a): a template is already the holder for all kinds; the per-kind bodies are optional variants.                                                                                                        |
| 2   | Correct FR-54's MUST to MAY and FR-13's null-`kind_bodies` resolution; N-12's chip sentence gains the `default` fallback; one reviewer pass.                                                                   |
| 3   | Keep the five optional bodies and `body_key`; the editors say "optional variants".                                                                                                                             |
| 4   | No re-cut now; the copy rides in R4.                                                                                                                                                                           |
| 5   | The nav amendment is approved unchanged; the correction is a separate amendment after it.                                                                                                                      |
| 6-9 | Only if (b); not taken.                                                                                                                                                                                        |
| 10  | The migrations are `0035_notification_replay`, `0036_notification_lift_authorisation`, `0037_notification_templates`, `0038_notification_plan_templates`; corrected in N-14, the build plan and the changelog. |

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
9. **The correction pass (2026-12-02, notification set only).** Amend N-12/FR-49/AC-53/AC-58/AC-71 and the UI nav
   map for the top-level Notifications item, the pattern-row clause, the created/sent instants and the Defaults
   hand-off; edit the shared shell (a `notifications` section, the top-nav item after Events, the Events sidebar item
   removed, `subnav` retired) and re-capture the **16 only**, leaving the events set to its own round (a backlog row);
   re-cut `27`, `28` and `38` and bring the backdrops `30`, `31`, `34`, `35` and `36` to the same shapes; re-capture
   `32` with its card untouched (its Events sidebar loses the item); one chronology across `28`-`31`; then the claims
   and one sitting over the 16. The pass runs on `commit` (Q10); the events set, the phantom entries and `v2-shell`
   are not in it.
10. **The template-model correction is a separate amendment** after the nav approval (Q5): FR-54's MUST to MAY,
    FR-13's null-`kind_bodies` resolution, N-12's `default` fallback, and the migration numbers (`0037` library,
    `0038` plan). It gets its own reviewer pass and approval; it does not re-cut a drawing.

**Expected files.** `mockups/notifications/build-notifications.mjs`, `capture-notifications.mjs`,
`history.json` (git-ignored); `mockups/v2-events/mock-shell.mjs` (shared, edited once);
`documents/mock-claims/v2-events.json`;
`documents/specs/member-registrations-event-notifications.md`;
`documents/specs/member-registrations-ui.md`; `documents/backlog.md`; this record.

**Acceptance criteria.**

1. Sixteen states exist as an HTML/PNG pair and a catalogue entry at `target`: nine re-cut, six new, and `32` re-signed because the capture moved it.
2. `27-notifications-deliveries` is the renamed Deliveries page; `38` is the Templates landing; `37` is retired.
3. Four surfaces with narrow `acsMatch` patterns; every notification state is bound to an AC or recorded
   `deferred` with the backlog row that owns it.
4. The six 2026-11-29 history versions are `discarded: true` with the reason, and no live hash moved.
5. N-12/FR-49/AC-71/AC-74 read the top-level item, the sidebar sub-nav, the plan page's no-active-item rule and the
   record-kind chip, with the changelog line and the owner's 2026-12-02 re-approval.
6. The build plan puts R4's drawing before the contract and gives the digest to R3b; the divergence register
   agrees; the backlog's "digest has no round" row is gone.
7. `node scripts/mock/shell-check.mjs`, `npx vitest run tests/meta/mock-claims.test.ts`,
   `node scripts/check-round.mjs --files documents/rounds/notifications-mocks.md` and `npm run verify:fast` pass.
8. One signature request names, per state, the folder (`mockups/notifications/`, absolute on the owner's
   machine), the file, the sha256 and one line of change.
9. No `ui/src/`, `src/` or `openapi.json` behaviour change; no migration; no contract change.
10. Each re-cut is compared 1:1 against its previous version before it is offered for signature.

## Verification

| Gate      | Command                                                                        | Result                                                              |
| --------- | ------------------------------------------------------------------------------ | ------------------------------------------------------------------- |
| fast      | `npm run verify:fast`                                                          | pass 4/4 (one §8 re-run; see Deviations)                            |
| shell     | `node scripts/mock/shell-check.mjs notifications`                              | pass 16/16                                                          |
| claims    | `npx vitest run tests/meta/mock-claims.test.ts`                                | pass 77/77                                                          |
| round     | `node scripts/check-round.mjs --files documents/rounds/notifications-mocks.md` | ok                                                                  |
| protected | `npx vitest run tests/meta/protected-doc-review.test.ts`                       | pass 7/7                                                            |
| catalogue | `0813` review of the pass's `v2-events.json`                                   | ACCEPT; record `a5d65203…`                                          |
| spec      | `0813` review of the 2026-12-02 amendment                                      | ACCEPT (5 P2s fixed); CONFIRMED; two targeted re-confirms CONFIRMED |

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
| Templates landing          | `mockups/notifications/38-notification-templates.png`         | v3      | 8462958ff4a32f28697bfd76c4e8ce4ff6817f7113a0832100def42535109ba8 | -      | -    | target  |
| Template editor (email)    | `mockups/notifications/39-template-editor-email.png`          | v2      | c8462c17dfef7a7f9b3e198c6d2d4f99381eae75d872eb99762b6f2441f0c002 | -      | -    | target  |
| Template editor (WhatsApp) | `mockups/notifications/40-template-editor-whatsapp.png`       | v2      | e0a94d922862736107a3aeaa42db1c0b17a6e7bec29c808b8b65a39ccb6c5aa0 | -      | -    | target  |
| Slot-pattern editor        | `mockups/notifications/41-slot-pattern-editor.png`            | v2      | bc097d1a48ca1ad0e71e09e349125f3ede016dd3682bb9944ef22fcc02af17d4 | -      | -    | target  |
| Scope dialog               | `mockups/notifications/42-scope-dialog.png`                   | v2      | 10a1f6a6b571c2e12685b0e1e43f1fb9c75617a53e863efdb5a37219cdf0a750 | -      | -    | target  |
| Mutes & blocks             | `mockups/notifications/43-mutes-blocks.png`                   | v2      | 68c90ac47e5e3e6519f3236bfa84da8de6481dd2dc0c804576b3e462edc50683 | -      | -    | target  |
| Deliveries                 | `mockups/notifications/27-notifications-deliveries.png`       | v14     | 720af5700d4f6ed2e24f314cbf7ace87ac7d064e4e7b18485b41ef8b351e159a | -      | -    | target  |
| Plan form                  | `mockups/notifications/28-notification-plan-form.png`         | v7      | 52fef833a9d20a19468d9a4064b5433adf2a5725c21e79b0d3571e6baa17089a | -      | -    | target  |
| Preview                    | `mockups/notifications/29-notification-preview.png`           | v5      | 72777f27b1bd072dc87258a5bcfe61fac6d2a44adffe85a28b914abdfa5b5326 | -      | -    | target  |
| Publish dialog             | `mockups/notifications/30-notification-publish-dialog.png`    | v5      | eb32b1d1f933b00cb794db2c505788a8590e858206f477506bb01a145f2c8681 | -      | -    | target  |
| Change notice              | `mockups/notifications/31-notification-change-notice.png`     | v5      | 22ab48fd3c0b8e7e1fc545b59d7c5f8ba422954246230d30b48b446be0fb99cf | -      | -    | target  |
| Event detail card          | `mockups/notifications/32-event-detail-notification-card.png` | v4      | b1d2a15bff1093735801e22a6981a2cfb3cd3f278255175e4ddfe9669def2eb4 | -      | -    | target  |
| Unmute dialog              | `mockups/notifications/33-notifications-unmute.png`           | v10     | 0b7c200518721243a57c865140475704184c9b3a1bffc4eb510f5a10629fb3cd | -      | -    | target  |
| Member inbox               | `mockups/notifications/34-notifications-member-inbox.png`     | v7      | 78f1bb6c3c83255e946d4eac1daf7c4a5cfe48ebb484fbac3f9a05cd2fdb054c | -      | -    | target  |
| Replay                     | `mockups/notifications/35-notifications-replay.png`           | v6      | 2b226f5d32980ed724ecf6a61902a62ece70a7f99641f0ac6fa2327ac952ad45 | -      | -    | target  |
| Retry all                  | `mockups/notifications/36-notifications-retry-all.png`        | v6      | ca8ab8a0bf43876c043f616e843de280b6db1b2c47d58d6bec9ca16d3109b372 | -      | -    | target  |

### The template-first reshape (2026-12-02)

The owner's reshape (`documents/specs/member-registrations-event-notifications-template-first.md`) moves the
authoring point from four per-channel templates plus a per-event plan to one template with kind→channel content.
The sitting is **on hold** and the pending signature request is **withdrawn** until the re-cut set is ready; signing
these sixteen now would void the very states the reshape re-cuts.

| Mock | State                      | Disposition       | Why                                                                                      |
| ---- | -------------------------- | ----------------- | ---------------------------------------------------------------------------------------- |
| `27` | Deliveries                 | **carry**         | No model change; the shell and grid are untouched.                                       |
| `28` | Plan form                  | **void - re-cut** | The plan page becomes a status page with no slot/template/audience authoring.            |
| `29` | Preview                    | **void - re-cut** | The preview is the template's, per kind per content channel, with a `sampleEventId`.     |
| `30` | Publish dialog             | **void - re-cut** | Publish is the per-event materialisation act from the matching template.                 |
| `31` | Change notice              | **void - re-cut** | It hangs off a status page now; the notice's own one-off body is unchanged.              |
| `38` | Templates landing          | **void - re-cut** | One row per template; no pattern rows, no record-kind chips.                             |
| `39` | Template editor (email)    | **void - re-cut** | Kinds above channels, plus name, description, scope, window, audience and schedule.      |
| `40` | Template editor (WhatsApp) | **void - re-cut** | As `39`.                                                                                 |
| `41` | Slot-pattern editor        | **retire**        | Q8 retires the slot-pattern record; the standard becomes a preset. No state replaces it. |
| `42` | Scope dialog               | **void - re-cut** | Scope lives in the template editor and selects the matching events.                      |
| `32` | Event detail card          | **carry**         | The summary card and its "Not announced" mark are untouched.                             |
| `33` | Unmute dialog              | **carry**         | Unchanged.                                                                               |
| `34` | Member inbox               | **carry**         | Unchanged.                                                                               |
| `35` | Replay                     | **carry**         | Unchanged.                                                                               |
| `36` | Retry all                  | **carry**         | Unchanged.                                                                               |
| `43` | Mutes & blocks             | **carry**         | Unchanged.                                                                               |

So: **seven carried**, **one retired** (`41`), **eight re-cut**, and **one new state** - the template editor's
**create** journey, which the pass found missing - keeps the set at sixteen states. `41` is retired rather than
re-cut because Q8 removes the feature it draws; the catalogue must lose its claims with it, not re-point them.

## Mock parity

n/a - there is no build to compare against. Every row is **never compared** until R4; the drawings are the
input to that comparison, not its result.

## Acceptance

| Criterion                             | Met?      | Evidence                                                                          | Verdict  |
| ------------------------------------- | --------- | --------------------------------------------------------------------------------- | -------- |
| 1. Sixteen states at `target`         | met       | 16 captures; catalogue hashes match                                               | ACCEPTED |
| 2. Rename, landing, retire            | met       | `27-notifications-deliveries`, `38`, no `37`                                      | ACCEPTED |
| 3. Four surfaces and claims           | met       | `v2-events.json`; `mock-claims` 77/77; 0813 ACCEPT                                | ACCEPTED |
| 4. History corrected                  | met       | six 2026-11-29 versions `discarded: true`                                         | ACCEPTED |
| 5. Nav and chip reading               | met       | spec diff, UI nav map, changelog; 0813 ACCEPT + CONFIRMED; **approve** 2026-12-02 | ACCEPTED |
| 6. Plan/register/backlog agree        | met       | three files                                                                       | ACCEPTED |
| 7. Gates                              | met       | 4/4, 16/16, 77/77, 7/7                                                            | ACCEPTED |
| 8. Signature request names the folder | withdrawn | withdrawn 2026-12-02: the reshape voids nine of the sixteen (below)               | -        |
| 9. No behaviour change                | met       | docs and catalogue only                                                           | ACCEPTED |
| 10. 1:1 comparison                    | offered   | archived previous beside each new image                                           | -        |

## Deviations

- **AC-71 is filed across three stories.** `NTF-TPL-SHELL` (38), `NTF-MUT-SHELL` (43) and
  `NTF-CARD-NO-EVENTS-ITEM` (32) cite AC-71 while their surfaces declare only AC-54/AC-58-74/AC-59-66-78; AC-71 is
  the cross-cutting shell AC, so the entries are valid but the slice table does not repeat it. The `0813` review
  called it defensible, not a defect.
- **32's card still reads revision 2.** The shell pass drops the Events sidebar's Notifications item and re-captures
  the state, but the card itself is untouched (Q9), so the summary card sits behind 28-31's r3/r4 chronology. A
  later round may re-cut the card; this sitting signs the shell-only change.
- **AC-58's row fields exceed N-12's list.** AC-58 requires the revision count on every row; N-12's row list names
  the channel or slot count, used-by and last-edited but not the revision count. The `0813` re-confirm called it
  pre-existing and out of scope. The pass adds "its revision count" to N-12 as a clarifying edit with a changelog
  line.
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
  `/events/:id`, which no surface covers. The set carries **three spec-required ABSENTs** (`27`'s no-second-nav
  under AC-71, `38`'s no-fifth-nav under AC-74, and `32`'s no-Events-item under AC-71) and **two mock-only ABSENTs**
  (`27`'s no-muted-table and `28`'s no-body), meeting the parity floor of three. This round runs no
  parity probe; the drawings are its input.
- **The gate needed one §8 re-run.** `verify:fast` failed on
  `tests/api/attendance.test.ts > serves a real members workbook` and
  `tests/db/event-parent-migration.test.ts > 0026 aborts…` at 32.9s and 22.0s; both passed in isolation in
  4.78s and the suite passed on the re-run (4/4). This is the round's one re-run.
- **The 1:1 comparison is offered, not claimed.** Each re-cut's archived previous is listed beside its new
  image in the signature request, and the parent checked the state's copy structurally (the HTML text);
  no pixel-diff tool is available, so the visual 1:1 is the owner's to make when signing.
