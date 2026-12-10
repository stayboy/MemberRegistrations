# Round — notifications-mutes-blocks

|                        |                                                                                                                                                                                                                 |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                                                            |
| Tier                   | 2                                                                                                                                                                                                               |
| Mode                   | `attended`                                                                                                                                                                                                      |
| Base                   | `dca39bd`                                                                                                                                                                                                       |
| Review rounds          | 2                                                                                                                                                                                                               |
| Gate runs in parent    | 0                                                                                                                                                                                                               |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (N-5, N-10, N-11, N-12, FR-27, FR-28, FR-44, FR-50, AC-54, AC-107)                                                                                |
| Workers                | `single`                                                                                                                                                                                                        |
| Implementer            | `worker ollama-cloud/minimax-m3.1-flash (the page + member detail, DialogShell + lift/create dialogs, ReasonDialog/ConfirmDialog migration, the API module + create routes, narrowing engine/migration, tests)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                                                                               |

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

5. **The member cell links to the member record.** `Link` to `#/members/:memberNo` (**superseded by Grill round 4**:
   the identity links to the member's detail page; Open member record is a row-menu item). _Recommendation: yes._ Cost: the
   record has no notification surface yet. **Settled: yes.**

6. **Client-side filter.** One unfiltered read (the `live=true` parameter is accepted and ignored — `list()` already returns live rows only); chips All/Mutes/Blocks with counts from the same rows; search filters `displayName` and `memberNo`; no paging (**superseded by the owner amendments: client-side 10/page**); the placeholder reads “Search member or number”. _Recommendation: yes._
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

13. **Reuse.** `ui/src/api/notification-preferences.ts` (list `live=true`, the two lifts taking `(memberNo, id, body)`; the settings read for the detail) and
    `ui/src/format/notification-preferences.ts`; extract the P-2 filter bar and list styles (`NotificationFilterBar` +
    `useNotificationListStyles`) at this second call site and switch the templates landing to them; the lift dialog stays
    page-local and is built on the shell (Q10a); the table stays page-local; the placeholder route becomes a lazy page.
    The extracted bar owns presentation only — each caller owns its query (Templates sends `q` server-side, debounced,
    and filters chips client-side; Mutes sends one unfiltered read and filters search and chips client-side) — and the
    shared list styles carry no table min-width (the templates table's 1040px floor stays page-local).
    `templates-styles.ts`' recorded decision ("second call site is Deliveries (U2)") is superseded here because
    Deliveries is unbuilt and Mutes is the actual second call site; its comment is updated in the same change.
    _Recommendation: yes._ Cost: a refactor of a shipped page, controlled by its captures. **Settled: yes.**

14. **Re-cut `43` (v10 grouped with the verb) + `43d` (member detail) + `43b`/`43c` (the create dialog states) and `33` (v16) first; no page state beyond `43d`; the signature gates the code.** Re-cut, archive the old PNGs, catalogue to `target` in the working tree, the owner signs all five against `C:\Users\skwar\source\repos\MemberRegistrations\mockups\notifications\`. The single protected review then covers the exact final `signed` bytes (coverage, hashes, signed block and notes) that brief 3 commits with its record entry — the `target` state is working-tree-only while the owner compares and is never committed.
    _Recommendation: yes._ Cost: a mock-builder dispatch and a protected pass before any code; if the signature does not come, the round parks before the worker starts.
    **Settled: yes.**

15. **Baselines and ticket 19.** Five committed captures — `notifications-mutes-blocks.png` (43 v10 first page: 10 members + pager), `notifications-mutes-blocks-detail.png` (43d), `notifications-mutes-blocks-add-mute.png` (43b), `notifications-mutes-blocks-add-block.png` (43c) and `notifications-mutes-blocks-unmute.png` (33 v16) — axe light/dark plus the dialog,
    responsive at 360/768/1440, and a `## Parity` row per image. _Recommendation: yes._ **Settled: yes.**

16. **The N-12 amendment is behavioural.** Name the five facts, `USSD`/`Admin` (**superseded by Grill round 2 Q6**:
    `Member`/`Officer`), the filter, no cadence, the `Unmute`/`Unblock`
    rows and the authorisation pair; a changelog line; no FR/AC change (**superseded by Grill round 3**: FR-27/FR-28/FR-44/FR-50 amended, AC-107 added). Because the filter and the row verbs have no AC, the amendment is classified behavioural: it gets the §2 spec review and the owner's re-approval of the exact text before any code. _Recommendation: yes._ **Settled: yes.**

17. **Tier 2, the tests and the gates.** API module, format, page DOM, e2e/axe/capture/responsive, the meta test;
    `verify` with the pooled lane; `smoke` not required (**superseded**: the additive wire fields and create pair require smoke). _Recommendation:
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

**Owner amendments after Grill round 2 (2026-12-10, direct):** paginate the grid client-side at **10 rows a page**
(the 16-row drawing made the page too long; `ui-patterns.md` sets no numeric cap — built precedents are Members
25/page cursor and Events schema default 25/max 100 — so 10 is a grid choice below the sanctioned max, with
Previous/Next and the in-view meta); the member cell follows the Members landing identity pattern (shared
`memberLabel`: name with gender and age, member number beneath), which adds `gender`/`age` to
`NotificationPreferenceRow` (additive wire fields, age in UTC years); and the `Kind` column is headed **`Status`**
(values `Muted`/`Blocked` unchanged). 43 is therefore cut again as v8 (10 rows + pager); 33 v14 stands. Smoke is
required again (the wire addition).

## Grill round 3 — create on 43 (owner overrides)

The owner overruled the re-look's Q1-Q3 recommendations: **Q1 do it now** (create is in unit 7), **Q2 add it here
with a dialog on 43** (the page itself, not the member record), **Q3 use a member picker and filtering; allow
options to pick kind or event or channel** — with the Q3 amendment: **avoid multiple dialogs; popping another
dialog for mute/block after the picker is a no-no** (verified: `MemberPicker` is an inline combobox field and
`AssignShepherdDialog`'s fixed-officer mode is one dialog with the picker inline; `FindByContactDialog` opening a
second dialog is the anti-pattern). All other re-pose questions (Q4-Q11) answered **yes**: one visible verb
`New mute or block` after Refresh; one combined dialog (member first, then kind/event/channel type-first, duration,
block-only reason, pair); `MemberPicker` reused unchanged (archived/purged never offered); FR-44 lookup sentence;
event window ±180d/periods/channels reads; replacement named before submit from the loaded list; success = refetch +
page message; mocks = 43 v9 verb + two dialog states (43b mute, 43c block), 33 unchanged; spec order as Q11 with
new AC-107. Pagination/identity/Status remain settled directives, not re-asked.

## Grill round 3 — narrowed creates, event-anchored

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (in) – skill: `grill-me` + `to-spec` (both loaded and quoted; the spec skeleton is in the seat's return). The owner answered **all yes** on 2026-12-10, with the premise restated by them: **kinds and occurrence must accompany a selected event, not standalone** — their pushback against cadence. Verified in code: `preferenceStates` is per-event, occurrences are `event_occurrences(event_id, date)` (unique), and `createMute` refuses unknown events. Settled:

1. Page verb `New mute or block` after Refresh; one combined dialog (member → what → value → kinds/event only → occurrence/event only → duration → reason/block only → pair), changing “what” clears a narrowing.
2. `MemberPicker` reused unchanged; FR-44 lookup sentence (typed search, 10 results, nothing before typing, no other surface).
3. Kinds = `announce|reminder|starts|last` checkboxes (all checked = whole event, sends null; none checked refused inline, `422 invalid_kinds`); occurrence = date of the selected event only (`occurrence_date`, future scheduled only, `422 occurrence_not_found`/`occurrence_ended`); kinds/occurrence on a period scope or without an event refused (`422 invalid_mute_narrowing`).
4. Neither narrowing suppresses a `change` notice; skip vocabulary/precedence unchanged (`event_muted`).
5. One live row per (member, scope_type, scope_id): narrowed ↔ whole-event replace each other; channel blocks coexist (one live per channel).
6. Officer creates carry the pair (`in_person`/`phone`); USSD sends neither and lifts narrowed mutes but never creates them (compact suffix in Muted items).
7. Dialog polish: Reference/Reason are `Textarea`s (Reason ≤200 with counter and server refusal; Reference `maxLength` 300 UI-only until the server cap backlog), at most one `MessageBar` per dialog by intent, replacement warning replaces the standing bar.
8. Gates: **the owner names the migration and the wire contract for `notifications-mutes-blocks`** (kinds + occurrence_date columns; create/list wire fields); smoke required; no per-kind channel blocks, no period kinds, no USSD narrowing creation.

## Grill round 4 — grouped landing (owner: all yes)

The owner asked to explore keeping one row per member with a summary on the landing and detail from there.
Seat verified: the flat list is one row per preference (`list()` mutes-then-blocks); `settingsFor(memberNo)` already
returns the member's mutes/blocks (no new read if derived from the loaded list; the settings read exists for the
detail route); FR-44 already requires the named list on the member record one member at a time; the drawer does not
exist yet. Settled (all yes, 2026-12-10):

1. One row per member (grouped client-side); per-preference facts move to the detail.
2. Detail is a route page `#/notifications/mutes-blocks/:memberNo` (settings read; back link carries q/chip/page).
3. Lift moves to the detail row; landing row is navigational (supersedes round 2 Q3 inline action).
4. Summary cells: identity label · Status badges with counts · Covers (first two, then +N) · Next to end.
5. Chips/meta/paging count members (10 members/page; Mutes+Blocks may exceed All, stated in meta).
6. Member order by name then memberNo, client-derived (supersedes round 2 Q5 API order for this grid).
7. Lift from detail with refetches; last-row 409 leaves the detail empty state, no pop-back.
8. Create stays the landing verb; success lands on that member's detail; detail has fixed-member create (prefilled).
9. This detail is the canonical member-preferences surface; member record/drawer link here later.
10. Mocks cut fresh: 43 v10 grouped + new 43d detail + 43b/43c creates + 33 v16; v9 never signed, superseded.
11. Amend now: N-12 rewritten, FR-44 detail sentence, AC-54 amended, AC-107 lands in the detail; §2 review +
    re-approval before signature/code; fifth capture + parity rows.

## Plan

**Goal.** The Notifications section's Mutes & blocks page (`/notifications/mutes-blocks`): the live mutes and channel
blocks with their lift dialog, the New mute or block create dialog, the client filter and pagination, and the page
states and baselines, against the re-cut drawings.

**Scope.**

- `ui/src/api/notification-preferences.ts`: `listNotificationPreferences(live=true)`, `liftNotificationMute`,
  `liftNotificationBlock` (the two revoke bodies from `openapi.json`).
- The additive wire fields: `NotificationPreferenceRow` gains `gender` and `age` (`src/schemas/notifications.ts`,
  `src/repos/notification-preferences.ts` selecting gender/dob and computing age in UTC years via `ageInYears`;
  `src/openapi.ts` + regenerated `openapi.json`).
- The create pair on the wire: `src/routes/member-notifications.ts` gains optional `authorisedVia`/`reference` on both create bodies (required together for the `admin` source, half-pair `422 validation_error`), `src/repos/notification-preferences.ts` writes them on the create audit rows, `src/schemas/notifications.ts` + `src/openapi.ts` + regenerated `openapi.json`; USSD creates send neither.
- `ui/src/format/notification-preferences.ts`: kind/scope/target/source labels, counts and panel meta, and whether a row
  is a mute or a block.
- `ui/src/format/datetime.ts`: `formatInstantDate`, exposed through `ui/src/shell/DateTimeProvider.tsx` as `formatInstantDate` on `useDateTimeFormat()`.
- `ui/src/format/write-errors.ts`: the `preference_not_live` title.
- `ui/src/components/DialogShell.tsx` (Q10a): the presentational shell; `ReasonDialog` and `ConfirmDialog` migrated onto it with their props and behaviour preserved.
- `ui/src/pages/notifications/MutesBlocksPage.tsx` + `MutesBlocksMemberPage.tsx` (the detail route) + `LiftPreferenceDialog.tsx` + `AddPreferenceDialog.tsx` (page-local,
  built on the shell): the table, the filter bar, the four states, the two notes, the lift, and the create dialog — one
  dialog with `MemberPicker` inline (no second dialog), kind/event/channel fields (kinds control only in
  the event branch), duration, block-only reason (Textarea), pair; Reference is a Textarea in both dialogs, at most one
  MessageBar banner per dialog.
- The narrowing engine: `src/repos/notification-preferences.ts` (kinds on create + audit encoding),
  `src/repos/notification-recipients.ts` (`preferenceStates` carries the narrowing), `src/domain/notifications/skip.ts`
  (change exemption), the migration (`kinds text[]`, nullable-by-check duration untouched — duration stays required) in
  `src/db/migrations.ts` + `src/db/schema.ts` drift. Occurrence scoping is removed (see Deviations).
- `ui/src/api/notification-preferences.ts` (extended): the two create calls with the pair fields.
- `ui/src/components/NotificationFilterBar.tsx` + `useNotificationListStyles` (extracted at this second call site;
  presentation only — each caller owns its query; no table min-width in the shared styles) and the templates landing
  switched to them, its editor styles and 1040px table floor staying page-local; `templates-styles.ts`' comment updated.
- `ui/src/app/router.tsx`: the lazy page replaces the placeholder; its test's “four placeholders” name corrected.
- Tests: API module (lift bodies), format, the page DOM, e2e, axe, responsive, the captures and the baselines.
- The mocks: re-cut `43` (v10 grouped) + `43d` (member detail) + `43b`/`43c` (creates), `33` stands (v17 backdrop recapture signed 2026-12-10; dialog unchanged from v16); catalogue to `target` then `signed`, history (git-ignored); the owner signs before code.
- `documents/specs/ui-patterns.md`: the P-1 instance row and the categorical badge pair recorded (documenting the built
  pattern; no behaviour change).

**Expected files.** `src/schemas/notifications.ts`, `src/repos/notification-preferences.ts`, `src/routes/member-notifications.ts`,
`src/repos/notification-recipients.ts`, `src/domain/notifications/skip.ts`, `src/db/migrations.ts`, `src/db/schema.ts`, `src/openapi.ts`,
`openapi.json`, `tests/api/notification-preferences.test.ts`, `tests/api/notification-member-writes.test.ts`, `ui/src/api/notification-preferences.ts`,
`ui/src/format/notification-preferences.ts`,
`ui/src/format/datetime.ts`, `ui/src/shell/DateTimeProvider.tsx`, `ui/src/format/write-errors.ts` (+ its test),
`ui/src/components/DialogShell.tsx`, `ui/src/components/ReasonDialog.tsx`, `ui/src/components/ConfirmDialog.tsx`,
`ui/src/components/NotificationFilterBar.tsx`, `ui/src/components/notification-list-styles.ts` (new),
`ui/src/pages/notifications/MutesBlocksPage.tsx`, `ui/src/pages/notifications/MutesBlocksMemberPage.tsx`, `ui/src/pages/notifications/LiftPreferenceDialog.tsx`,
`ui/src/pages/notifications/AddPreferenceDialog.tsx`,
`ui/src/pages/notifications/templates-styles.ts`, `ui/src/pages/notifications/TemplatesListPage.tsx` (+ its DOM test),
`ui/src/app/router.tsx` (+ `router.dom.test.tsx`), the Mutes & blocks DOM test, the e2e spec/fixtures/axe/responsive/
capture-spec files, `ui/e2e/baseline/notifications-mutes-blocks.png`, `ui/e2e/baseline/notifications-mutes-blocks-detail.png`, `ui/e2e/baseline/notifications-mutes-blocks-add-mute.png`,
`ui/e2e/baseline/notifications-mutes-blocks-add-block.png`, `ui/e2e/baseline/notifications-mutes-blocks-unmute.png`
and `ui/e2e/baseline/README.md`, `documents/mock-claims/v2-events.json`, `documents/agents/protected-doc-reviews.json`,
`documents/backlog.md`, `documents/specs/member-registrations-event-notifications.md`,
`documents/specs/ui-patterns.md` (P-1 instance row + badge pair, documenting the built pattern), and the git-ignored
`mockups/notifications/`.

**Acceptance criteria.**

1. The landing lists **one row per member** in name order: identity label (gender/age, number beneath), **Status**
   badges with counts, **Covers**, **Next to end**, and a trailing menu (Open member record / New mute or block for
   this member) — no inline lift on the landing. `NotificationPreferenceRow` gains additive `gender` and `age`
   (UTC years, null without a date of birth).
2. The filter narrows by chip (member counts over the unfiltered rows; Mutes + Blocks may exceed All, stated in the
   meta) and by member name or number, and the grid paginates those filtered member rows client-side at 10 members
   a page (Previous/Next, in-view meta, filter change returns to page 1); the empty and
   filtered-empty states keep the bar; loading and read-error-with-Retry states render; there is no cadence control anywhere.
3. The lift dialog (built on `DialogShell`, titled for the scope/channel being lifted with the member details
   emphasized directly beneath the title, primary `Unmute`/`Unblock`) offers **In person**
   and **By phone** only (no preselected method, no `USSD code`), asks for the reference, disables Confirm until both are present, and
   disables both buttons while pending; directly beneath the title, the member's name and number are semibold and the
   rest of the context line (scope/channel, end date, `Member`/`Officer`) is normal weight.
4. On success the detail refetches with a page `MessageBar` naming the member and what was lifted (the landing
   refetches on return); on `409 preference_not_live` the dialog closes, the detail refetches (its empty state if that
   was the last row) and shows its title with the API detail; on any other failure the
   dialog stays open with the typed reference and an inline error.
5. `DialogShell` exists and `LiftPreferenceDialog`, `ReasonDialog` and `ConfirmDialog` all render through it, with
   ReasonDialog's draft/clear-on-close and ConfirmDialog's busy-blocks-close behaviour preserved and their existing
   tests green; the P-2 filter bar and list styles are extracted once (`NotificationFilterBar`,
   `useNotificationListStyles`), each caller owning its query, and the templates landing's capture is re-run
   byte-identical (no visual change).
6. The P-2 extraction is recorded in `templates-styles.ts` (its “second call site is Deliveries” comment superseded).
7. `43` is re-cut as **v10 grouped** (verb, 10 members a page, identity label, Status badges with counts, Covers,
   Next to end, name order) with a new `43d` member-detail state and two create-dialog states `43b` (event branch,
   narrowed) and `43c` (block); `33` stands at v17 (v16 dialog over the v10 backdrop) — the v6/v8/v9/v13/v14/v16 cuts are superseded (no `Set by`;
   `Member`/`Officer`; a `Badge` in the Status column; sentence description; footnote bolds; scope-named dialog
   title (`Unmute Communion Week?` / `Unblock SMS?`) with the member name and number emphasized beneath it;
   horizontal radios for In person/By phone only; no `authorised_via` hint; split warning; textareas; live dates;
   member-name order) and **signed by the owner before the first code commit** — the catalogue records `signed`
   with the new hashes, and that state is a merge precondition; five captures at 1440 wide mirror them; axe and
   responsive pass.
8. No database schema change beyond the named migration (kinds column); the additive `gender`/`age` fields and the create pair are the wire additions, regenerated
   into `openapi.json`; the drawer, Deliveries, Reasons, Plans and the plan page are untouched
   (the drawer deferral is a backlog row).
9. The `Unmute`/`Unblock` row action is present on every row **of the member detail** and opens the lift dialog (asserted in the DOM and e2e tests); the landing row carries no lift.
10. `npm run verify` (pooled lane), `smoke`, `ui` and `ui-e2e` pass, and CI's `verify`/`ui`/`ui-e2e` are green.
11. Create: `New mute or block` opens **one** dialog (picker inline, no nested dialog); a mute/block created with the pair appears in that member's detail with its audit row, a block also writes the system message and sends one notice, a mute sends nothing, and a replacement is named before submit (AC-107).
12. Narrowing: kinds exist only inside the event branch after an event is chosen (period/block show none; the API refuses kinds without an event scope); a kinds mute skips only its kinds and never suppresses a `change` notice; USSD lifts narrowed mutes with a compact suffix and creates none. Occurrence scoping is removed (owner, 2026-12-10: occurrence and duration clash and add complexity — see Deviations).

## Verification

| Gate        | Command                                                                                                                                  | Result                                                                                                                                                                                     |
| ----------- | ---------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| verify:fast | `npm run verify:fast`                                                                                                                    | PASS (worker run; superseded by the full gate below)                                                                                                                                       |
| verify      | `npm run verify` (with `TEST_DATABASE_URL`, pooled lane, scratch Postgres `mreg-test-pg`)                                                | PASS 7/7 (skill, check-round, format, lint, typecheck, test, build)                                                                                                                        |
| check-round | `npm run check-round -- --files documents/rounds/notifications-mutes-blocks.md`                                                          | PASS                                                                                                                                                                                       |
| ui gates    | `ui:lint`, `ui:typecheck`, `ui:test`, `ui:test:dom`, `ui:build` (with `VITE_GATEWAY_URL`), `ui:e2e` (axe light/dark + responsive inside) | PASS — `ui:test:dom` flake: full-suite fail 1 (`SessionImportPanel` button lookup; pass in isolation), fail 2 (exit only), pass 351/351 on re-run; recorded per AGENTS §8                  |
| smoke       | `npm run smoke` (incl. the migration and additive wire fields)                                                                           | PASS                                                                                                                                                                                       |
| spec review | §2 behavioural spec review (`reviewer-pro`) + owner re-approval of the exact text, before code                                           | PASS — grouping amendment ACCEPT after REWORK fixes; owner re-approved 2026-12-10; the handset-separator clarifying edit rides with this close (see Deviations)                            |
| protected   | protected-text review of the exact signed catalogue bytes + record entry, in brief 3                                                     | PASS — accepted by `reviewer-pro` `cline-pass/cline-pass/deepseek-v4.1-flash-1017`; written by `protected-writer` `ollama-cloud/deepseek-v4.1-flash:1017`; committed `911cadd` before code |

gate-run 2026-12-10T19:52:10.345Z profile=full steps=7/7 lines=7 bytes=1168

The full-gate signature above replaces the precommit signature at close.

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

| Surface                    | Mock                                                      | Capture                                                    | sha256                                                             | Signer | Date       | Verdict  |
| -------------------------- | --------------------------------------------------------- | ---------------------------------------------------------- | ------------------------------------------------------------------ | ------ | ---------- | -------- |
| notifications-mutes-blocks | `mockups/notifications/43-mutes-blocks.png` (v10 grouped) | `ui/e2e/baseline/notifications-mutes-blocks.png`           | `ab424e9147f605de009f00ad4daca7030b947e9d8ea42f4a94ccae66ea0cbad0` | owner  | 2026-12-10 | `signed` |
| notifications-mutes-blocks | `mockups/notifications/43d-member-detail.png`             | `ui/e2e/baseline/notifications-mutes-blocks-detail.png`    | `e9d899f126a9ade32e676e80bb362fccd471b33bde5ead0eb8ed3fff7626840f` | owner  | 2026-12-10 | `signed` |
| notifications-mutes-blocks | `mockups/notifications/43b-add-mute.png` (v4)             | `ui/e2e/baseline/notifications-mutes-blocks-add-mute.png`  | `05573b404de89c6562f05f0a760b76442f40b61f59a00318de4b3df65791d0ad` | owner  | 2026-12-10 | `signed` |
| notifications-mutes-blocks | `mockups/notifications/43c-add-block.png` (v3)            | `ui/e2e/baseline/notifications-mutes-blocks-add-block.png` | `444be5c65cc42a2be0ad0141bef2facd51694a267917665a71606eb488c3112f` | owner  | 2026-12-10 | `signed` |
| notifications-mutes-blocks | `mockups/notifications/33-notifications-unmute.png` (v17) | `ui/e2e/baseline/notifications-mutes-blocks-unmute.png`    | `71da4217de41240fced86021cdd9534fe1072c53a0ba8d019a92baa5c8bff7eb` | owner  | 2026-12-10 | `signed` |

Mock coverage: claimed 35 · e2e-only 2 · deferred 0 · prose 3 (recomputed when the catalogue edit landed: the AC-107 inventory row added)

## Mock parity

| State                         | mock.sha256                                                        | Capture (baseline path)                                    | Capture hash                                                       | Mechanism                                                  | Verdict                                                                                                                                                |
| ----------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------ | ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 43-mutes-blocks (v10)         | `ab424e9147f605de009f00ad4daca7030b947e9d8ea42f4a94ccae66ea0cbad0` | `ui/e2e/baseline/notifications-mutes-blocks.png`           | `e4b7722026724d69af34f77eb12fda33f3dbcf80e250feaec56c86e6d8804243` | e2e capture at 1440 (`ui/e2e/notifications-mutes.spec.ts`) | parity — dates follow the officer locale preference (`Dec 12, 2026`); the verb sits on the shell breadcrumb row                                        |
| 43d-member-detail             | `e9d899f126a9ade32e676e80bb362fccd471b33bde5ead0eb8ed3fff7626840f` | `ui/e2e/baseline/notifications-mutes-blocks-detail.png`    | `5ccebbb46bcaccaca4c7bdd80b63be04e8362438719ad944ac84a5799796fde0` | e2e capture at 1440                                        | parity (dates per locale preference)                                                                                                                   |
| 43b-add-mute (v4)             | `05573b404de89c6562f05f0a760b76442f40b61f59a00318de4b3df65791d0ad` | `ui/e2e/baseline/notifications-mutes-blocks-add-mute.png`  | `44098b23864fcfef86f7d5bef93822725b38fc9cd91e96be5b5abf234ec2cc28` | e2e capture at 1440 (detail-launched, member fixed)        | parity — fixture event name differs from the drawing; no occurrence control, kinds panel + full-width Duration as signed                               |
| 43c-add-block (v3)            | `444be5c65cc42a2be0ad0141bef2facd51694a267917665a71606eb488c3112f` | `ui/e2e/baseline/notifications-mutes-blocks-add-block.png` | `fea2046df5366fca03690ddb2e9b90c6ac71b6cb0a134ffb10e5279c56636870` | e2e capture at 1440                                        | parity (parent-verified hash; layout per the signed drawing)                                                                                           |
| 33-notifications-unmute (v17) | `71da4217de41240fced86021cdd9534fe1072c53a0ba8d019a92baa5c8bff7eb` | `ui/e2e/baseline/notifications-mutes-blocks-unmute.png`    | `c20215c08d561d2ed6b238fa6bd0f1cb4dfee80adb84daae14f50241c4ba8536` | e2e capture at 1440                                        | dialog parity — the app lifts from the member detail, so the backdrop is 43d, not the landing the drawing shows; consequence of the grouping amendment |

## Acceptance

| Criterion | Met | Evidence                                                                                                                                                                                                    | Verdict    |
| --------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------- |
| 1         | yes | `MutesBlocksPage` grouped rows (identity label, Status counts, Covers, Next to end, kebab; no inline lift); `NotificationPreferenceRow.gender/age` in `tests/api/notification-preference-narrowing.test.ts` | `accepted` |
| 2         | yes | member-count chips + client 10-members paging (`MutesBlocksPage.dom.test.tsx`); meta states Mutes + Blocks may exceed All                                                                                   | `accepted` |
| 3         | yes | `MutesBlocksMemberPage` per-row facts + lift; landing row navigational — DOM tests both pages                                                                                                               | `accepted` |
| 4         | yes | detail refetch + `409 preference_not_live` close/refetch/empty state (`MutesBlocksPage`/`MemberPage` lift handling)                                                                                         | `accepted` |
| 5         | yes | `DialogShell` + `LiftPreferenceDialog`/`ReasonDialog`/`ConfirmDialog` on it; existing tests green; templates capture byte-identical (no baseline diff)                                                      | `accepted` |
| 6         | yes | `templates-styles.ts` comment supersedes the second-call-site decision (Deliveries unbuilt)                                                                                                                 | `accepted` |
| 7         | yes | five signed drawings (`911cadd` catalogue `signed`) mirrored by five captures (parity table above); axe + responsive in `ui:e2e`                                                                            | `accepted` |
| 8         | yes | only the named migration (`0042` kinds) + additive wire (`gender`/`age`/`kinds`, create pair); drawer/Deliveries/Reasons/Plans untouched                                                                    | `accepted` |
| 9         | yes | `Unmute`/`Unblock` on every detail row, none on the landing (DOM + e2e assertions)                                                                                                                          | `accepted` |
| 10        | yes | pooled `verify` 7/7 PASS, `smoke` PASS, ui gates PASS, `ui:e2e` 120 PASS (Verification table; CI still to run at PR)                                                                                        | `accepted` |
| 11        | yes | one create dialog, pair-carrying creates land in the member detail with audit rows; block writes system message + one notice, mute sends nothing; replacement named pre-submit (AC-107 tests)               | `accepted` |
| 12        | yes | kinds-only narrowing (event branch), API refusals, `change` never suppressed, USSD suffix lift (`-` separator, Deviations); occurrence absent                                                               | `accepted` |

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

**Spec review (pagination/identity/create) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): REWORK.**
The spec lacked a banner/Status/change-log record for this third amendment and several reconciliations (route row
member number, Status column naming, filtered-rows pagination basis, age semantics, FR-44 carve-out, OS-17 basis,
AC-107 pair/source). All applied; the create route/repo/audit files are in scope and expected files.

**Spec confirmation (pagination/identity/create) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`):
ACCEPT.** Remaining round-doc bookkeeping (Q14/Q16/Q17 supersession markers, sign-off to v9+43b/43c, four captures,
coverage-line note) applied. The owner re-approved the combined amendment on 2026-12-10; the banner/Status record it.

**The owner re-approved the dialog amendment on 2026-12-10**; the spec's banner and Status now record it. The mock
re-cut precedes the first code commit (Q14).

**The owner re-approved the amended spec on 2026-12-10**; the spec's banner and Status now record it. The mock re-cut
and signature precede the first code commit (Q14).

**Spec review (pagination/identity/create/narrowing) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`):
REWORK.** The blocks bullet wrongly carried the narrowing columns (removed; one live row per channel stated), the
banner/change log said “no migration” (now names the kinds/occurrence migration + additive wire), N-12 lacked the
kinds/occurrence controls, FR-27 lacked the future-occurrence refusals, and the round doc's criterion 7/sign-off named
the wrong cuts. All applied, including route-row refusals, FR-44 lookup identity-only clause, AC-107 loaded-rows source
and pair on the block path, and the OS-17 presentation-only basis.

**Spec confirmation (pagination/identity/create/narrowing) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`):
ACCEPT.** Remaining round-doc bookkeeping (Q14/Q16/Q17 supersession markers, four captures, coverage-line note) applied.
The owner re-approved the combined amendment on 2026-12-10 (all yes to Grill round 3, naming the migration and wire
contract for this round); the banner/Status record it as APPROVED.

**Spec review (grouping) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): REWORK.** Criterion 9's
every-row lift, criterion 7/Q14/Q15/plan-mocks stale v9/v14 text, FR-44's per-preference landing wording, the detail's
fixed-member create and settings-head fallback, AC-54/AC-107 asserts, the trailing menu, the channel-blocks route-row
refusals, and the changelog's scope claim. All applied.

**Spec confirmation (grouping) (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`): ACCEPT.** Remaining
round-doc bookkeeping (round-1 Q5 supersession marker, Q14 five-signature count, Implementer scope) applied. The owner
re-approved the grouping amendment on 2026-12-10 (all yes to Grill round 4); the banner/Status record it as APPROVED.

**Protected-text review (2026-12-10, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, inside the window): REWORK then
ACCEPT.** Prettier-canonical candidate bytes, the 43b note naming the pair/Reference, and a 43d fixed-member-create
claim; written by `protected-writer` `ollama-cloud/deepseek-v4.1-flash:1017` and committed pre-code as `911cadd`.

**Code review (2026-12-10, `ollama-cloud/deepseek-v4-pro:0813`, outside the window): ACCEPT.** One P2 (a stale `·` in a
USSD comment) fixed in the close; the scrutinized worker decisions (handset separator, chip-count contrast class,
`aria-label` on the dialog surface, `Label` over `Field`, ui-patterns atoms, capture differences) all verified. Parent
accepts the round on the Verification table above; CI's `verify`/`ui`/`ui-e2e` at the PR remain the merge gate.

## Deviations

- **The drawer is not in this round** (Q1): FR-51/AC-55 belong to the Deliveries round, which is still a placeholder.
- **Create lives on 43** (Grill round 3, owner override): one dialog with the member picker inline; FR-44 gains the
  lookup sentence and FR-50 extends the pair to officer creates. The member-record notifications section stays deferred.
- **Narrowing is event-anchored only** (owner, Grill round 3): kinds accompany a selected event and are never
  standalone — the cadence pushback applied. Channel blocks coexist with mutes (one live row per channel).
- **Occurrence removed from 43b and from scope** (owner, 2026-12-10): occurrence and duration clash (two time
  semantics in one choice: a point date vs a 30/90/365 row life) and occurrence added complexity (picker, eligibility,
  engine argument, stale-date rows) disproportionate to its case; kinds narrowing carries the cadence-pushback case.
  Occurrence-scoped mutes are deferred to the backlog ("Which alerts for this event" row updated).
- **Handset separator is `-`, not `·`** (clarifying, 2026-12-10): N-11's suffix glyph `·` is not in the basic GSM 03.38
  table (`src/domain/gsm7.ts` — verified in neither `GSM_BASIC` nor `GSM_EXTENSION`), so the handset renders
  `<scope> - reminders` with the frame separator; the spec's N-11 and change log record it in the same change.
- **The first re-cut (43 v6 / 33 v13) was rejected** on the owner's re-look: 43 did not follow the landing-grid pattern
  and the USSD-code method verified nothing. Both are re-cut (v7/v14) under Grill round 2 before signature.
- **`DialogShell` is created now** (Q10a, owner-directed): the shell pattern already had ≥4 call sites, so
  `LiftPreferenceDialog`, `ReasonDialog` and `ConfirmDialog` migrate onto it in this round with their behaviour
  preserved. The drawer (FR-51/AC-55) is deferred to the Deliveries round and is a backlog row, never silently dropped.
