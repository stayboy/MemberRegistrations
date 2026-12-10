# Round — notifications-mutes-blocks

|                        |                                                                                                                                                 |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                            |
| Tier                   | 2                                                                                                                                               |
| Mode                   | `attended`                                                                                                                                      |
| Base                   | `dca39bd`                                                                                                                                       |
| Review rounds          | 2                                                                                                                                               |
| Gate runs in parent    | 0                                                                                                                                               |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-12, FR-44, FR-50, AC-54)                                                       |
| Workers                | `single`                                                                                                                                        |
| Implementer            | `worker ollama-cloud/minimax-m3.1-flash (the page, DialogShell + the lift dialog, ReasonDialog/ConfirmDialog migration, the API module, tests)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                               |

## Seats

| Seat                     | Picked (local) | Window | Class              | Candidate probed                                               | Basis                                                                                                                                                                                                                       |
| ------------------------ | -------------- | ------ | ------------------ | -------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash              | `2026-12-10`   | in     | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1017` — answered the round   | inside-window second rung; this round (and the grill dispatch) opened before noon, when the outside-window first rung answered, and that probe holds for the local day — no cline-pass probe was made (policy: Seat health) |
| grill-flash (re-look)    | `2026-12-10`   | in     | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1017` — answered the re-look | the day probe holds (see the grill row above); re-look at 43/33 and the USSD-code method                                                                                                                                    |
| worker-flash             | `2026-12-10`   | in     | `worker-flash`     | `ollama-cloud/minimax-m3.1-flash` — dispatched                 | inside-window first rung (owner's MiniMax override, 2026-12-10; `seats.json` #311)                                                                                                                                          |
| reviewer-pro             | `2026-12-10`   | in     | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — dispatched  | inside-window first rung (section 10a)                                                                                                                                                                                      |
| reviewer-pro (spec)      | `2026-12-10`   | in     | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — dispatched  | the §2 behavioural spec review (N-12 amendment), before code                                                                                                                                                                |
| reviewer-pro (protected) | `2026-12-10`   | in     | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — dispatched  | the protected-text review of the exact signed catalogue bytes                                                                                                                                                               |
| mock-builder             | `2026-12-10`   | in     | `mock-builder`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — dispatched  | the class's unclocked first rung; the Mutes & blocks re-cut                                                                                                                                                                 |
| protected-writer         | `2026-12-10`   | in     | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatched           | the catalogue is protected (section 10a)                                                                                                                                                                                    |

## Grill

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (in) – skill: `grill-me` (the wrapper calls `grilling`; the seat quoted the wrapper body before writing the round).

The owner answered **yes to all** on 2026-12-10. On Q10 they asked whether a dialog shell would give us component-first reuse; that is Q10a, and the owner then decided to **pay for the shell now**.

1. **Scope: the list and its lift only.** The drawer (FR-51/AC-55), Deliveries, Reasons, Plans, the plan page and a
   member-record section are out. _Recommendation: yes._ Cost: no per-member view until the Deliveries round; AC-55
   stays unmet. **Settled: yes.**

2. **The row's five facts, dropping `Set by`.** The member, the kind, the scope or channel, the end date, and how it
   was set (`USSD`/`Admin` — **superseded by Grill round 2 Q6**: the cell reads `Member`/`Officer`); the wire carries no actor or set date, so no new wire field. _Recommendation: yes._
   Cost: officers do not see who set it here (the audit holds it); the mock is re-cut. **Settled: yes.**

3. **The table's order.** The API's order unchanged (mutes then blocks, oldest-first); no client sort; the drawing is
   re-cut to that order. _Recommendation: yes._ Cost: the “what ends next” reading is lost for now. **Settled: yes.**

4. **The Ends column is a date.** Add a tested `formatInstantDate` (the date half) beside `formatInstantTime` in `ui/src/format/datetime.ts`, expose it through `DateTimeProvider`'s `useDateTimeFormat()` (the page never imports the format module directly), showing the calendar date in the officer's zone. _Recommendation: yes._ Cost: one shared formatter; the exact instant stays
   in the audit. **Settled: yes.**

5. **The member cell links to the member record.** `Link` to `#/members/:memberNo`. _Recommendation: yes._ Cost: the
   record has no notification surface yet. **Settled: yes.**

6. **Client-side filter.** One unfiltered read (the `live=true` parameter is accepted and ignored — `list()` already returns live rows only); chips All/Mutes/Blocks with counts from the same rows; search filters `displayName` and `memberNo`; no paging; the placeholder reads “Search member or number”. _Recommendation: yes._
   Cost: the whole live list in the browser. **Settled: yes.**

7. **The page head.** Title, the dynamic counts line as the description, panel head “Live mutes and blocks” + “N of M
   in view”, no page verb, one bare `Refresh`. _Recommendation: yes._ Cost: one control the signed drawing lacks.
   **Settled: yes.**

8. **Four states, no new drawings.** Loading, read error with Retry, genuinely empty, filtered-empty; the filter bar
   stays in the empty states; the DOM and e2e tests are the evidence. _Recommendation: yes._ Cost: the empty screen
   is reviewed in code, not in a signed drawing. **Settled: yes.**

9. **The two prose notes.** Build both; drop the quoted counts from the privacy note. _Recommendation: yes._
   **Settled: yes.**

10. **The lift dialog.** One dialog built on the shell (Q10a): `Field` + `RadioGroup` (“In person”, “By phone”,
    “USSD code” — **superseded by Grill round 2 Q12**: `In person` and `By phone` only) and `Input` for the reference, no method preselected, Confirm disabled until a method is chosen and the
    trimmed reference is non-empty, pending disables both buttons. _Recommendation: yes._ Cost: the drawing's chips
    become radios. **Settled: yes.**

10a. **The dialog shell is paid for now (`DialogShell`).** The owner asked whether a shell would give us
component-first, and the pattern was verified: 31 `<DialogSurface>` occurrences in 28 files, with semantic
shared dialogs (`ReasonDialog`, 3 uses; `ConfirmDialog`, 15 uses in 11 files) and the rest hand-composed —
including `AddSlotDialog` and `ScopeTargetDialog`, which are form dialogs like this one. The extraction trigger
(component-first §2: the pattern at ≥2 call sites today) therefore already fires. This round creates
`ui/src/components/DialogShell.tsx` — a presentational shell composing Fluent `Dialog`/`DialogSurface`/
`DialogBody`/`DialogTitle`/`DialogContent`/`DialogActions` (open, title, children, optional
Confirm/Cancel, pending and close behaviour, and a `contentClassName` passthrough to `DialogContent` so migrated
callers keep their layout; its doc comment names every call site and the spec/AC each implements) — and wires **three**
call sites in the same change: the new
page-local `LiftPreferenceDialog`, plus `ReasonDialog` and `ConfirmDialog` migrated onto it with their public
props and behaviour preserved (ReasonDialog still owns its draft and clears it on close; ConfirmDialog still
blocks close while busy). A React shell takes props, not a generic `TModel`/`TResult` base class.
_Recommendation: the shell now, migrated with its first three callers._ Cost: a refactor of two shipped
shared dialogs, controlled by their existing tests and captures; the lift dialog's own state (method,
reference, inline error, the 409 branch) stays in `LiftPreferenceDialog`. **Settled: yes (owner, 2026-12-10:
“pay for the shell now”).**

11. **Lift outcomes.** Success: close, refetch, page `MessageBar`. `409 preference_not_live`: close, refetch, page
    `MessageBar` with a new `preference_not_live` title. Any other failure: keep the dialog open, fields intact, inline
    error. _Recommendation: yes._ Cost: two error placements to test. **Settled: yes.**

12. **No invented actor or set date.** The context reads “Adaeze Okonkwo · M-0431 · muted Communion Week until 12 Dec
    2026, set in USSD” (**superseded by Grill round 2 Q6/Q7**: the source reads `Member`/`Officer`); the audit sentence keeps actor, method, reference and time. _Recommendation: yes._
    **Settled: yes.**

13. **Reuse.** `ui/src/api/notification-preferences.ts` (list `live=true`, the two lifts taking `(memberNo, id, body)`; not the settings read) and
    `ui/src/format/notification-preferences.ts`; extract the P-2 filter bar and list styles (`NotificationFilterBar` +
    `useNotificationListStyles`) at this second call site and switch the templates landing to them; the lift dialog stays
    page-local and is built on the shell (Q10a); the table stays page-local; the placeholder route becomes a lazy page.
    The extracted bar owns presentation only — each caller owns its query (Templates sends `q` server-side, debounced,
    and filters chips client-side; Mutes sends one unfiltered read and filters search and chips client-side) — and the
    shared list styles carry no table min-width (the templates table's 1040px floor stays page-local).
    `templates-styles.ts`' recorded decision ("second call site is Deliveries (U2)") is superseded here because
    Deliveries is unbuilt and Mutes is the actual second call site; its comment is updated in the same change.
    _Recommendation: yes._ Cost: a refactor of a shipped page, controlled by its captures. **Settled: yes.**

14. **Re-cut `43` and `33` first; no new states; the signature gates the code.** Re-cut, archive the old PNGs, catalogue to `target` in the working tree, the owner signs both against `C:\Users\skwar\source\repos\MemberRegistrations\mockups\notifications\`. The single protected review then covers the exact final `signed` bytes (coverage, hashes, signed block and notes) that brief 3 commits with its record entry — the `target` state is working-tree-only while the owner compares and is never committed.
    _Recommendation: yes._ Cost: a mock-builder dispatch and a protected pass before any code; if the signature does not come, the round parks before the worker starts.
    **Settled: yes.**

15. **Baselines and ticket 19.** Two committed captures — `notifications-mutes-blocks.png` (the page, mirroring 43's sixteen rows) and `notifications-mutes-blocks-unmute.png` (the lift dialog, mirroring 33) — axe light/dark plus the dialog,
    responsive at 360/768/1440, and a `## Parity` row per image. _Recommendation: yes._ **Settled: yes.**

16. **The N-12 amendment is behavioural.** Name the five facts, `USSD`/`Admin` (**superseded by Grill round 2 Q6**:
    `Member`/`Officer`), the filter, no cadence, the `Unmute`/`Unblock`
    rows and the authorisation pair; a changelog line; no FR/AC change. Because the filter and the row verbs have no AC, the amendment is classified behavioural: it gets the §2 spec review and the owner's re-approval of the exact text before any code. _Recommendation: yes._ **Settled: yes.**

17. **Tier 2, the tests and the gates.** API module, format, page DOM, e2e/axe/capture/responsive, the meta test;
    `verify` with the pooled lane; `smoke` not required (no server, migration, auth or wire change). _Recommendation:
    yes._ **Settled: yes.**

18. **Seats, branch and verbs.** `feat/notifications-mutes-blocks` from `dca39bd` in this worktree; the five verbs named
    for this round; the merge gated on the three checks and the owner's mock signature (taken before the code commit, Q14). Worker on the owner's MiniMax
    override (`ollama-cloud/minimax-m3.1-flash`, now also the inside-window first rung). _Recommendation: yes._
    **Settled: yes.**

## Grill round 2 — re-look at 43/33 and the USSD-code method

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (in) – skill: `grill-me` (the wrapper calls `grilling`; the seat quoted the wrapper body before writing the round).

The owner asked for a re-look at the re-cut `43`/`33`: 43 did not follow the landing-grid pattern, the spec behind
the re-cut was unclear, and how a USSD code is verified by an officer was unanswered. The seat verified: Kind as bare
text was the one real grid break; the description was a counts line, not a sentence; the footnote had lost its lead
bolds; the inline row button **is** the P-1 `primary-action` variant; the API order **is** the landing pattern; the
icon-only Refresh is correct (`PageFrame` utilities); the member name must draw as a `Link`, not a button; and nothing
verifies a USSD code — `reference` is free text, and a member USSD lift removes the row, so no live row remains for an
officer-side “USSD code” lift. The owner answered **yes to all fourteen (one amended afterwards)** on 2026-12-10.

1. **Description is a sentence.** “Every live mute and channel block, who set it and when it ends, with the lift for a
   member who changes their mind.” Counts stay in the chips and panel meta. **Settled: yes.**
2. **Kind is a `Badge`** (`Muted` subtle, `Blocked` warning, tint small), recorded in `ui-patterns.md`. **Settled: yes.**
3. **Row action stays inline** (`Unmute`/`Unblock` visible button, P-1 `primary-action`), recorded in P-1's instance
   table. **Settled: yes.**
4. **Footnote lead bolds** restored. **Settled: yes.**
5. **Order stays the API's** (mutes then blocks, oldest-first, no client sort). **Settled: yes.**
6. **How it was set reads `Member`/`Officer`** (wire `source` unchanged; “Admin” implied the Admin section). A
   behavioural amendment with Q12, in one re-approval. **Settled: yes.**
7. **Dialog title stays scope-named; member details beneath it are emphasized.** The title keeps the event/channel being
   lifted (`Unmute Communion Week?` / `Unblock SMS?`), and the line directly beneath it carries the member name and
   number emphasized (semibold), then scope, end date and `Member`/`Officer`. **Settled as amended by the owner: yes.**
8. **Radios stay horizontal**, none preselected. **Settled: yes.**
9. **Delete the `authorised_via` hint** (wire jargon; inherited from the signed v12). **Settled: yes.**
10. **Primary reads `Unmute`/`Unblock`** through `DialogShell`'s confirm label. **Settled: yes.**
11. **Warning keeps its four facts**, split into sentences. **Settled: yes.**
12. **Drop `USSD code` from the dialog; keep the enum and DB check.** The dialog offers In person / By phone; a
    USSD-originated lift is the member's own handset action and leaves no live row. A verified one-time-code flow is a
    backlog row behind its own gates. One FR-50/N-12 sentence plus re-approval (with Q6). **Settled: yes.**
13. **Chrome lives in `ui-patterns.md`/P-1**, not N-12; Q6+Q12 are the only behavioural text changes, in one amendment
    and one re-approval. **Settled: yes.**
14. **Re-cut both again (43→v7, 33→v14), re-sign, same sequence.** The v6/v13 re-cut is rejected and superseded.
    **Settled: yes.**

## Plan

**Goal.** The Notifications section's Mutes & blocks page (`/notifications/mutes-blocks`): the live mutes and channel
blocks with their lift dialog, the client filter, and the page states and baselines, against the two re-cut drawings.

**Scope.**

- `ui/src/api/notification-preferences.ts`: `listNotificationPreferences(live=true)`, `liftNotificationMute`,
  `liftNotificationBlock` (the two revoke bodies from `openapi.json`).
- `ui/src/format/notification-preferences.ts`: kind/scope/target/source labels, counts and panel meta, and whether a row
  is a mute or a block.
- `ui/src/format/datetime.ts`: `formatInstantDate`, exposed through `ui/src/shell/DateTimeProvider.tsx` as `formatInstantDate` on `useDateTimeFormat()`.
- `ui/src/format/write-errors.ts`: the `preference_not_live` title.
- `ui/src/components/DialogShell.tsx` (Q10a): the presentational shell; `ReasonDialog` and `ConfirmDialog` migrated onto it with their props and behaviour preserved.
- `ui/src/pages/notifications/MutesBlocksPage.tsx` + `LiftPreferenceDialog.tsx` (page-local, built on the shell): the table, the
  filter bar, the four states, the two notes, the lift.
- `ui/src/components/NotificationFilterBar.tsx` + `useNotificationListStyles` (extracted at this second call site;
  presentation only — each caller owns its query; no table min-width in the shared styles) and the templates landing
  switched to them, its editor styles and 1040px table floor staying page-local; `templates-styles.ts`' comment updated.
- `ui/src/app/router.tsx`: the lazy page replaces the placeholder; its test's “four placeholders” name corrected.
- Tests: API module (lift bodies), format, the page DOM, e2e, axe, responsive, the captures and the baselines.
- The mocks: re-cut `43` and `33`, catalogue to `target`, README/history (git-ignored); the owner signs.
- `documents/specs/ui-patterns.md`: the P-1 instance row and the categorical badge pair recorded (documenting the built
  pattern; no behaviour change).

**Expected files.** `ui/src/api/notification-preferences.ts`, `ui/src/format/notification-preferences.ts`,
`ui/src/format/datetime.ts`, `ui/src/shell/DateTimeProvider.tsx`, `ui/src/format/write-errors.ts` (+ its test),
`ui/src/components/DialogShell.tsx`, `ui/src/components/ReasonDialog.tsx`, `ui/src/components/ConfirmDialog.tsx`,
`ui/src/components/NotificationFilterBar.tsx`, `ui/src/components/notification-list-styles.ts` (new),
`ui/src/pages/notifications/MutesBlocksPage.tsx`, `ui/src/pages/notifications/LiftPreferenceDialog.tsx`,
`ui/src/pages/notifications/templates-styles.ts`, `ui/src/pages/notifications/TemplatesListPage.tsx` (+ its DOM test),
`ui/src/app/router.tsx` (+ `router.dom.test.tsx`), the Mutes & blocks DOM test, the e2e spec/fixtures/axe/responsive/
capture-spec files, `ui/e2e/baseline/notifications-mutes-blocks.png`, `ui/e2e/baseline/notifications-mutes-blocks-unmute.png`
and `ui/e2e/baseline/README.md`, `documents/mock-claims/v2-events.json`, `documents/agents/protected-doc-reviews.json`,
`documents/backlog.md`, `documents/specs/member-registrations-event-notifications.md`,
`documents/specs/ui-patterns.md` (P-1 instance row + badge pair, documenting the built pattern), and the git-ignored
`mockups/notifications/`.

**Acceptance criteria.**

1. The page lists every live mute and block in the API's order with the five facts — the source renders in the
   **How set** column as `Member` or `Officer` — no `Set by` column, a `Badge` Kind cell, a sentence description, and
   every row carries its inline `Unmute`/`Unblock` action; the member name and number link to `#/members/:memberNo`.
2. The filter narrows by chip (with counts) and by member name or number; the empty and filtered-empty states keep the
   bar; loading and read-error-with-Retry states render; there is no cadence control anywhere.
3. The lift dialog (built on `DialogShell`, titled for the scope/channel being lifted with the member details
   emphasized directly beneath the title, primary `Unmute`/`Unblock`) offers **In person**
   and **By phone** only (no preselected method, no `USSD code`), asks for the reference, disables Confirm until both are present, and
   disables both buttons while pending; directly beneath the title, the member's name and number are semibold and the
   rest of the context line (scope/channel, end date, `Member`/`Officer`) is normal weight.
4. On success the row is removed via a refetch and a page `MessageBar` names the member and what was lifted; on `409
preference_not_live` the dialog closes, refetches and shows its title with the API detail; on any other failure the
   dialog stays open with the typed reference and an inline error.
5. `DialogShell` exists and `LiftPreferenceDialog`, `ReasonDialog` and `ConfirmDialog` all render through it, with
   ReasonDialog's draft/clear-on-close and ConfirmDialog's busy-blocks-close behaviour preserved and their existing
   tests green; the P-2 filter bar and list styles are extracted once (`NotificationFilterBar`,
   `useNotificationListStyles`), each caller owning its query, and the templates landing's capture is re-run
   byte-identical (no visual change).
6. The P-2 extraction is recorded in `templates-styles.ts` (its “second call site is Deliveries” comment superseded).
7. `43` (v7) and `33` (v14) are re-cut again — the v6/v13 re-cut is rejected (no `Set by`; `Member`/`Officer`; `Badge`
   Kind; sentence description; inline row actions; footnote bolds; scope-named dialog title (`Unmute Communion Week?` /
   `Unblock SMS?`) with the member name and number emphasized beneath it; horizontal radios for
   In person/By phone only; no `authorised_via` hint; split warning; live dates; the API order) and **signed by the
   owner before the first code commit** — the catalogue records `signed`
   with the new hashes, and that state is a merge precondition; two captures at 1440×1229 mirror them; axe and
   responsive pass.
8. No API, schema, migration or server change; the drawer, Deliveries, Reasons, Plans and the plan page are untouched
   (the drawer deferral is a backlog row).
9. The `Unmute`/`Unblock` row action is present on every row and opens the lift dialog (asserted in the DOM and e2e tests).
10. `npm run verify` (pooled lane), `ui` and `ui-e2e` pass, and CI's `verify`/`ui`/`ui-e2e` are green.

## Verification

| Gate        | Command                                                                                                  | Result  |
| ----------- | -------------------------------------------------------------------------------------------------------- | ------- |
| verify:fast | `npm run verify:fast`                                                                                    | pending |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`)                                                              | pending |
| check-round | `npm run check-round -- --files documents/rounds/notifications-mutes-blocks.md`                          | pending |
| ui gates    | `ui:lint`, `ui:typecheck`, `ui:test`, `ui:test:dom`, `ui:build`, `ui:e2e`, `ui:capture`, axe, responsive | pending |
| spec review | §2 behavioural spec review (`reviewer-pro`) + owner re-approval of the exact text, before code           | pending |
| protected   | protected-text review of the exact signed catalogue bytes + record entry, in brief 3                     | pending |

gate-run 2026-12-10T12:58:17.429Z profile=precommit steps=4/4 lines=4 bytes=535

The precommit signature above is the open commit's gate, not the acceptance gate; the full `verify` signature replaces it at close.

## Git writes

`git-seat-budget: 12` (this round `1 branch + 3 commits + 1 push + 1 pr + 1 merge = 7 of 12`). Rung 2's recorded
observations: `User not found` on 2026-12-09 (`seats.json`), and `shell-permission-denied` once on the corrected
cadence-retire commit brief of 2026-12-10 (one retry after the budget correction, never after a refusal).

| Brief | Actor                 | Verb   | Variant                        | Reason                                                                                                                                                                                                                                                                 |
| ----- | --------------------- | ------ | ------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent`              | branch | n/a                            | `feat/notifications-mutes-blocks` from `main` (`dca39bd`), cut before the round doc per the branch rule — the owner's "go" and "yes" to Q18                                                                                                                            |
| 2     | `parent`              | commit | n/a                            | this round doc and the dialog amendment (spec may land first; no `ui/src` change yet); `fallbackReason`: rung 1 returned `shell-permission-denied` on its preflight command (one identical retry, also denied) on 2026-12-10; rung 2's observations are recorded above |
| 3     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | the signed mock catalogue edit (`v2-events.json` + its review record) after the owner signs the re-cut and before any code — rung 1 first, `fallbackReason` recorded on any switch                                                                                     |
| 4     | `git-executor rung 1` | commit | `ollama-cloud/mimo-v2.6-flash` | the page, dialog, shell migration, mocks, tests and this round doc's close — rung 1 first, `fallbackReason` recorded on any switch                                                                                                                                     |
| 5     | `git-executor rung 1` | push   | `ollama-cloud/mimo-v2.6-flash` | the branch with upstream — rung 1 first, `fallbackReason` recorded on any switch                                                                                                                                                                                       |
| 6     | `git-executor rung 1` | pr     | `ollama-cloud/mimo-v2.6-flash` | one PR against `main` — rung 1 first, `fallbackReason` recorded on any switch                                                                                                                                                                                          |
| 7     | `git-executor rung 1` | merge  | `ollama-cloud/mimo-v2.6-flash` | squash merge after the three checks and with the catalogue still `signed`, then pull `main` — rung 1 first, `fallbackReason` recorded on any switch                                                                                                                    |

## Mock sign-off

| Surface                    | Mock                                                         | Capture                                                 | sha256                 | Signer | Date | Verdict                                     |
| -------------------------- | ------------------------------------------------------------ | ------------------------------------------------------- | ---------------------- | ------ | ---- | ------------------------------------------- |
| notifications-mutes-blocks | `mockups/notifications/43-mutes-blocks.png` (re-cut)         | `ui/e2e/baseline/notifications-mutes-blocks.png`        | recorded after the cut | -      | -    | `target` until brief 3 flips it to `signed` |
| notifications-mutes-blocks | `mockups/notifications/33-notifications-unmute.png` (re-cut) | `ui/e2e/baseline/notifications-mutes-blocks-unmute.png` | recorded after the cut | -      | -    | `target` until brief 3 flips it to `signed` |

Mock coverage: claimed 34 · e2e-only 2 · deferred 0 · prose 3

## Mock parity

| State | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict |
| ----- | ----------- | ----------------------- | ------------ | --------- | ------- |

## Acceptance

| Criterion | Met | Evidence | Verdict |
| --------- | --- | -------- | ------- |

## Review

**Plan review, round 1 (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, inside the window): REWORK.**

Seat: inconsistent

Findings and fixes, all applied before the confirmation pass: the grill seat's inside-window rung is recorded with the
day's probe basis (taken before noon, holds for the local day); the mock sign-off is sequenced **before** the first code
commit (re-cut → catalogue `target` → protected review → owner signature → catalogue `signed` in a pre-code commit);
the N-12 amendment is classified **behavioural** (the filter and the row verbs have no AC, so it gets the §2 spec
review and the owner's re-approval); Q10a is reversed on the owner's decision — the shell pattern already had ≥4 call
sites, so `DialogShell` is created now and wired into `LiftPreferenceDialog`, `ReasonDialog` and `ConfirmDialog`;
criterion 1/6 agree on where `USSD`/`Admin` renders (the How set column); the protected record file is in the expected
files and the catalogue edit lands with its record entry in one commit; `write-errors` is `ui/src/format/write-errors.ts`;
the `Mock coverage:` line is present; the sign-off states `signed` (not `target`) after the owner signs; the P-2
extraction records the superseded decision and the presentation-only seam; `DateTimeProvider` is in the expected files;
the baseline README and the templates DOM test are named; the lift functions take `(memberNo, id, body)`; every parent
git row carries its fallback reason; the drawer deferral is a backlog row; criterion 5 requires the templates capture
re-run byte-identical; a new criterion asserts the `Unmute`/`Unblock` affordance; and the Verification table names
`check-round`, the capture run, axe and responsive.

**Plan confirmation (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): REWORK on two text-level P1s.**

Seat: consistent

The spec change log now records the behavioural classification; the protected review is sequenced after the owner's
signature so the single review and record entry cover the exact final `signed` bytes brief 3 commits (the `target`
state is working-tree-only). Also fixed: the git briefs attempt rung 1 (`ollama-cloud/mimo-v2.6-flash`) with rung 2's
actual observations recorded; `DialogShell` carries a `contentClassName` passthrough so `ConfirmDialog`'s layout survives;
the Verification table names the §2 spec review/re-approval and the protected review, and the Seats table gains those
dispatch rows; the committed sign-off rows stay `target` until brief 3 flips them; the Implementer scope names the shell
migration; `Review rounds` is bumped; and the two captures name the states they mirror (43 page, 33 dialog).

**Spec review (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): ACCEPT with P2s.** Folded: the
pending-amendment banner and Status sentence; the change log records the behavioural classification, the Status as the
re-approval record, and the no-route/schema/migration scope; the filter classes are named with counts over the unfiltered
live rows and the Kind cell reads `Muted`/`Blocked`; no lift method is preselected; the route row names the member name
and kind; the API order and member link are stated.

**Spec confirmation (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): ACCEPT.** One-word change-log fix
("by member and class") and a punctuation nit applied before signing.

**Spec review (dialog amendment) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): REWORK on the round
doc only; the spec text ACCEPT.** Criterion 7's title wording, the older changelog's label annotation, round 1's
supersession markers, `ui-patterns.md` in the expected files, and AC3's emphasis split are applied.

**Spec confirmation (dialog amendment) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): ACCEPT.** No P1;
the round-1 Q10 “USSD code” marker is applied.

**The owner re-approved the dialog amendment on 2026-12-10**; the spec's banner and Status now record it. The mock
re-cut precedes the first code commit (Q14).

**The owner re-approved the amended spec on 2026-12-10**; the spec's banner and Status now record it. The mock re-cut
and signature precede the first code commit (Q14).

## Deviations

- **The drawer is not in this round** (Q1): FR-51/AC-55 belong to the Deliveries round, which is still a placeholder.
- **The first re-cut (43 v6 / 33 v13) was rejected** on the owner's re-look: 43 did not follow the landing-grid pattern
  and the USSD-code method verified nothing. Both are re-cut (v7/v14) under Grill round 2 before signature.
- **`DialogShell` is created now** (Q10a, owner-directed): the shell pattern already had ≥4 call sites, so
  `LiftPreferenceDialog`, `ReasonDialog` and `ConfirmDialog` migrate onto it in this round with their behaviour
  preserved. The drawer (FR-51/AC-55) is deferred to the Deliveries round and is a backlog row, never silently dropped.
