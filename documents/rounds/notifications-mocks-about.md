# Round — notifications-mocks-about

|                        |                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                        |
| Tier                   | 2                                                                                                                                           |
| Mode                   | `attended`                                                                                                                                  |
| Base                   | `65ed4e8`                                                                                                                                   |
| Review rounds          | 0                                                                                                                                           |
| Gate runs in parent    | 0                                                                                                                                           |
| Spec                   | `documents/specs/member-registrations-event-notifications.md`                                                                               |
| Workers                | `single`                                                                                                                                    |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration); worker ollama-cloud/deepseek-v4.1-flash:1017 (drawings, catalogue)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                           |

## Seats

| Seat             | Picked (local) | Window | Class              | Candidate probed                                                                                                                                                  | Basis                                                                                                         |
| ---------------- | -------------- | ------ | ------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| grill            | `2026-12-05`   | out    | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1017` — answered twice (Q1–Q17, then Q1–Q9)                                                                                     | weekend, outside-window first choice                                                                          |
| mock-builder     | `2026-12-05`   | out    | `mock-builder`     | `ollama-cloud/deepseek-v4.1-flash:1017` — dispatched                                                                                                              | fallback: `cline-pass` exhausted (HTTP 429), the next candidate                                               |
| protected-writer | `2026-12-05`   | -      | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017` — the signature write landed (parent byte-verified); its final report was lost to the weekly usage limit (ref `c912e146`) | one rung, no fallback (owner, 2026-12-04)                                                                     |
| reviewer         | `2026-12-06`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813` — unavailable without reviewing (weekly usage limit, ref `3043d252`)                                                          | first choice (§10a)                                                                                           |
| reviewer         | `2026-12-06`   | out    | `reviewer-pro`     | `ollama-cloud/mimo-v2.6-pro` — unavailable (same account limit, ref `05f22bd0`)                                                                                   | `fallbackReason`: rung 1 credit exhaustion; rung 3 (`cline-pass`, freemode) barred by owner 2026-12-04 → park |

## Grill

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out) - skill: grilling

Seat attestation: `grill-me` is installed at `~/.agents/skills/grill-me/SKILL.md` with
`disable-model-invocation: true`, so it cannot be called through the Skill tool; the seat read that file,
took its one-line delegation, and loaded **`grilling`** through the Skill tool. The frontier is the seat's;
re-posed at the owner's `repose`, with Q17 added, Q1 tightened to this doc's expected set, and Q14 widened.
**Answers (owner, 2026-12-05): all seventeen as recommended.**

1. **The wave.** Which states does this pass re-cut? Recommendation: `28`, `50`, `51`, `54`, `55`, `31`,
   `32`, `56`, `57`, `58` in one capture run, plus `59` (subject to Q7) and `60` (subject to Q6), with the
   embedded plan base copied from `28` after `28` is final. Leave `52` and `53` alone, and re-cut no state
   for the two carried quotes (Q17). Cost: five owner signatures voided (`31`, `32`, `56`, `57`, `58`),
   ten captures plus one or two new states, one wave-script edit and one re-sign pass.
2. **The six About values, as words.** Recommendation: one short officer-facing vocabulary everywhere,
   never the enum text - **One date · Announcement · Reminder · Start · Last call · The whole plan** - with
   the three buckets in the helper, not the labels. Cost: "Announcement" and "Start" differ from the kind
   tokens the tables print; raw enum text is unambiguous but reads like a database.
3. **About in the list (`50`).** Recommendation: its own column, second, between Reason and Channels,
   header `About`, plain text; keep the five rows and add a sixth live reason ("Start time was wrong",
   About = Start, 0 used); update the counts to `6 reasons · 5 live · 1 retired` and `6 of 6 in view · 5
offered in the composer`; fix the head's notice total to `20 used a reason · 1 from scratch`. Cost: a
   seventh column narrows Reason from 26% to ~22%; three count strings change.
4. **About in the editor (`51`).** Recommendation: on the Reason step, directly under Label and above
   Body (AC-105's order), a Fluent `Dropdown` over the six labels, default **One date**, helper: _"What
   the sentence is about. It orders the reasons in the composer and warns at Review; it never filters,
   and the register never confirms it."_ Cost: the step grows ~60 px and the caps banner moves down.
5. **About on the reason Review (`54`).** Recommendation: one read-only line `<b>About</b> One date`
   beside Label and **no warning** - `54` is the reason editor's step 4; FR-83's warning belongs to the
   notice Review. Cost: one line; an authoring-time warning would be a second sentence to keep in sync.
6. **The kind/plan warning on the notice Review.** `57`'s reason is date-about, so the warning is false
   there. Recommendation: a new state `60-notification-change-notice-review-kind`, same pane, the
   starts-about reason, the warning as a MessageBar above the counts: _"This notice reaches everyone on 13
   Dec 2026. The reason is about the start notification, so it is not limited to the people that
   notification reached."_ Keep `57` as the date-about Review. Cost: +1 state, +1 claim, +1 capture, +1
   signature, and a hard dependency on Q3's kind-about reason.
7. **The Cancel this date… door and the Next gate.** Recommendation: a new state
   `59-notification-change-notice-why-before-cancel`, from a reason, same 13 Dec scenario: band `already
sent: announce · still scheduled: reminder, starts · SMS off`; ghost door **Cancel this date…** under
   the sentence; **Next** disabled; hint _"Next needs the date cancelled first."_ The door opens the
   existing `27-cancel-occurrence` confirmation. Keep `31` as the post-cancel canonical. Cost: +1 state,
   +1 claim, +1 capture, +1 signature.
8. **The door on the post-cancel state.** Recommendation: absent once the date is cancelled - the step's
   single action has no work, and the band's `stopped` split is the proof. Rename the dialog foot's close
   verb from **Cancel** to **Close** in all composer states. Cost: a strict reading of "exactly one door"
   may want a clarifying/changelog line in FR-83; the foot rename touches five states.
9. **The corrected Why/stepper subtitle.** Recommendation: **`what changed`** in all five states - true
   pre- and post-cancel and from scratch, and it stops asserting a move. Cost: less informative than a
   full clause; per-path subtitles would put two rails in one product.
10. **The untouched line on Review.** Recommendation: one plain note on `57`, directly under the
    per-channel counts and above `When`, reading _"The plan and every other date are untouched."_ Cost:
    none; the phrase is the spec's and becomes the claim's citation.
11. **The plan cancel (`55`).** Recommendation: keep the **zero** queued notice and add the two missing
    AC-92 clauses - _"Members will not be told."_ and the future instances' **channels**; narrow the
    claim to "names whether a queued notice waits" and backlog the non-zero branch. Cost: a re-cut and a
    note change; the queued-notice branch ships undrawn.
12. **The composer backgrounds are a stale plan page.** Every composer state embeds a plan table with no
    Status column, `13 Dec` as scheduled with 151 pending, `6 Dec` where `28` reads `5 Dec`, and `29 Nov`
    in the renders against a `13 Dec` band. Recommendation: rebuild the embedded base from `28` and
    correct every `29 Nov` to `13 Dec` in the same wave, **after** `28` is final. Cost: HTML churn in
    five files; ordering is a hard constraint.
13. **`28`'s rail disclosure versus `NTF-PLN-CHANGE`.** AC-104 requires each hover-list date to carry
    **Send a change notice**; `28` draws a native `title` and the claim says the line "only names the
    dates" - the opposite of the AC. Recommendation: re-cut `28` with the disclosure open (a Fluent
    tooltip/popover listing `13 Dec 2026 - Send a change notice`) and reword the claim to "the line is a
    disclosure, never a verb; its list carries Send a change notice". Cost: a tenth re-cut (target, no
    signature), some rail clutter, and Q12's copy must wait for it.
14. **The catalogue mechanics.** Recommendation: no new entry for About; extend `NTF-REASONS-LIST`
    (claim + quote `label and its **About** - one date, one kind of message, or the whole plan`),
    `NTF-REASON-EDITOR` (claim + quote `its label, its **About**, one body with the required
{{reason}}`) and `NTF-REASON-REVIEW` (claim only); extend `NTF-COMPOSER-SEND-OFF` with the untouched
    line (quote `the line naming what the notice does **not** touch`); reword `NTF-PLAN-CANCEL-CONFIRM`
    and `NTF-PLN-CHANGE`; add one prose entry per new state (`NTF-COMPOSER-GATE` for `59`,
    `NTF-COMPOSER-WARN` for `60`) to the "Functional Requirements" prose row; apply the two carried-quote
    edits from Q17 in the same pass; update every re-cut `mock.sha256`; drop each voided `signed` block.
    Cost: one protected file, about thirteen textual edits, one review; claims get longer.
15. **The §10a route for `v2-events.json`.** Recommendation: the **`protected-writer`** seat writes the
    catalogue; `deepseek-v4-pro:0813` reviews the exact final text outside the window; the record gains
    path, LF-normalised sha256, `reviewedBy`, `model`, `build`, `reason`, verdict, attestation and `at`;
    file and record land in one commit. Sequence: capture -> paste hashes -> catalogue text -> review ->
    record. Cost: one reviewer dispatch; an unavailable reviewer parks the change.
16. **The signature pass.** Recommendation: one pass after the wave; the catalogue sets the five re-cut
    signed states to `coverage: target` and drops their `signed` blocks in the same edit; one request
    names the folder `C:\Users\skwar\source\repos\memberregistrations\mockups\notifications\` with one row
    per state - absolute file, sha256, what changed - `28`, `31`, `32`, `50`, `51`, `54`, `55`, `56`,
    `57`, `58`, plus `59` and `60` if they land. Cost: the owner views eleven or twelve images in one
    sitting; any state left unsigned stays `target`.
17. **The two carried `notifications-drawings` quotes.** Recommendation: split them. `NTF-CREATE-FIELDS`
    is bookkeeping - extend the quote to the contiguous span `revision 1 as a **draft**, **And** the
template appears on the landing and lists its matching events, **And** it is not offered for a
revision until **Publish** makes the revision ready.` Newline quotes are already normal. `NTF-REV-DIALOG`
    cannot be tightened: its claim names the template and the counts, but those words live in AC-92,
    whose single inventory row is already spent; **narrow the claim** to AC-82's facts - "Revise opens one
    confirmation that names the event's four slots, the audience and the frozen pair, and a second revise
    duplicates nothing" - and extend the quote to `the plan materialises those four slots with **the
event's own audience** and the frozen pair, **And** a second revision duplicates nothing`. Record
    that the dialog's template picker and counts are drawn but unclaimed (the picker's refusals stay
    claimed by `NTF-REV-PICK`). Cost: `44`'s richest fact loses its claim, with no drawing change; a
    second AC-92 entry would need a guard change, out of scope.

**What changed from the first posing:** Q17 added; Q1 tightened to this doc's expected set (`28`, `59`,
`60` named, no state re-cut for the quotes); Q14 widened to name the two carried-quote edits. Q2-Q13 and
Q15-Q16 are unchanged.

**The seat's premise corrections** (its own findings, not the parent's brief):

1. `50`, `51` and `54` carry **no Scope field**; About is an addition. The only "Scope" hits are the
   Mutes/Unmute tables' "Scope or channel" column.
2. **Five** composer states carry "the reason the date moved" (`31`, `32`, `56`, `57`, `58`), not three.
3. The composer backgrounds are an **older plan page than `28`**: no Status column, `13 Dec` scheduled
   with 151 pending, `6 Dec` where `28` reads `5 Dec`, and `29 Nov` renders against a `13 Dec` band - a
   numbers-describe-the-rows defect.
4. `55` also misses AC-92's **"members will not be told"** and the instances' **channels**, not only the
   queued notice.
5. `28`'s rail prompt is a native `title`, not a Fluent disclosure, and `NTF-PLN-CHANGE` claims the
   opposite of AC-104.
6. **Two Reviews are conflated**: `54` is the reason editor's step 4; FR-83's warning belongs to the
   notice Review (`57`/`60`).
7. `capture-wave.mjs`'s `55` note says "the queued change notice named" while the catalogue says none
   waits.
8. Out of scope but seen: `27-cancel-occurrence` and the band count the event-anchored `announce` as a
   date's "already sent", while `28`'s table shows that announce at revise rather than on the date.

## Grill 2 — mock fidelity (2026-12-05)

Owner, after the signature request: _"'50-change-reasons' doesn't follow fully the grid pattern and row
menus per mock patterns. change reason editor makes a good case for using a dialog(modal) with vertical
wizard stepper. For change notice editor, can there be sub steppers underneath content for iterating or
moving between channels?"_

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out) — skill: `grilling` (read
`grill-me` first, per its `disable-model-invocation`). The frontier below is the seat's; the parent
relayed it unchanged. **Answers (owner, 2026-12-05): all nine as recommended.**
**Spec approval (owner, 2026-12-05): the amended spec is approved** — "Approve the amended spec" — after
the `0813` review's ACCEPT, so the re-cut wave may start (AGENTS.md §2).

Seat's facts checked before posing: `50` is the only list in the set with no `.filters` row (its own
stylesheet already defines `.filters`/`.cbox` from `27`/`36`), searches from the page head, draws its
verbs inline in an unlabelled blank `<th>`, and names the state twice; `28` is the only page drawing the
open `.row-menu`, and the v2-shell grids (`08`, `22`) keep a trailing kebab cell with chip filters;
`51`/`54` are page wizards with a horizontal stepper, `52`/`53` their channel steps in the same shell,
all four `target`; `56` switches channels by `role="tablist"` with no iteration verb; AC-105 already
permits editor steps with Review last; the gates section says reasons get "their own page"; FR-83 says
one channel at a time in a switchable panel; `52`/`53` sit outside this round's twelve-row table; reasons
have no retry, so `50` gains no retried variant.

1. **`50`'s grid conformance.** Rebuild to the house pattern: a `.filters` row (`All 6 / Live 5 /
Retired 1` chips), search moved into it, panel head keeps `6 of 6 in view · 5 offered in the
composer`, `State` as the single status (`grid-status` chip like `28`), badge beside the label
   removed, trailing action cell under an `sr-only` Actions header. **No About filter** — About orders
   and warns, never filters. _Cost:_ widths rebalance, `NTF-REASONS-LIST` re-pins; no About narrowing
   for six rows. _If only the filters row:_ the action-cell deviation the owner named stays.
2. **`50`'s row menu.** A 26 px kebab per row opening a `row-menu` with `Edit`, plus `Retire` on a live
   row; retired rows carry `Edit` only. `New reason` stays in the head. **No bulk selection** — no bulk
   verb exists, retirement is append-only, checkboxes belong to retryable deliveries (`36`). `Used in`
   stays a count, not a link — no cross-event notice-history surface exists. _Cost:_ editing is two
   clicks; the claim must say "a row menu carries Edit and Retire". _If inline verbs stay:_ the
   deviation stands.
3. **The reason editor as a modal on the vertical rail.** Re-cut `51`–`54` into a ~720 px dialog over
   `50`, opened by `New reason` and row `Edit`, on the composer's shell: head, vertical rail, pane, foot
   `Close` far left and `Previous`/`Next` (final `Save reason`) bottom-right. **No context band** — a
   reason has no date. `54` becomes the modal's last step. _Cost:_ five states re-cut; `52`/`53` join
   the wave and the signature table grows to fourteen; the rail is **variable** (2–5 steps) unlike the
   composer's fixed three; the "own page" sentence needs clarifying; two dialogs share one rail. _If it
   stays a page:_ only `50`/`51`/`54` change, but the product keeps two wizard shells and the owner's
   case is declined.
4. **The reason modal's steps, head, footer.** Steps: **Reason**, then **Email** and/or **WhatsApp**
   only when the reason drafts them, then **Review** last (AC-105). `New reason` opens step 1 empty,
   row `Edit` populated. Head `Edit reason - <label>` (or `New reason`); foot `Close` / `Previous` /
   `Next`, `Save reason` on Review; `Close` discards without a confirm, matching the composer. Review
   keeps `Saving does not send` and the retired note. _Cost:_ one representative (4-step) shape drawn,
   the 2-step variant deferred; a mis-click discards work, as the composer allows.
5. **Content: sub-stepper or iteration affordance?** Three placements were on the table: (a) nested
   rail items under Content, (b) a compact sub-stepper inside the pane, (c) no second stepper, the
   tablist made to iterate. **Owner's answer: (c)** — the top rail stays authoritative; each channel tab
   gains a marker (`✓` render-ready, `off` suppressed, `own` takeover) and the pane's trailing edge a
   `Next channel: Inbox` link, the last reading `Next: Review and send`. The dialog foot keeps the only
   step verbs. _Cost:_ the sub-stepper is declined; iteration is a link; the pane gains ~24 px;
   `NTF-COMPOSER-PANEL` re-words and one new claim lands. _(a) was the better sub-stepper — one
   vocabulary — but a 7-item rail is a tree, not a stepper; (b) worst: two steppers, ambiguous
   Previous/Next._
6. **Rules if a sub-stepper had landed** (recorded though (c) was chosen): order SMS → Inbox → Email →
   WhatsApp; a suppressed channel keeps its step reading `off`/"0 will send"; a takeover marks `own`;
   **no visit gate** — `Next` never gated, since the spec sets no per-channel completion; a sub-step
   never advances the top rail itself. _Cost:_ a sub-stepper would imply completion the spec does not
   enforce and weaken the three-question story.
7. **The state wave.** Re-cut `50`–`54` and `56`, `58`; leave `31`, `32`, `59` (Why) and `57`, `60`
   (Review) alone. **No new state numbers** — `51`–`54` keep theirs in the new shell; `56`/`58`
   bracket the channel order. The 2-step reason variant and the empty-filter list are recorded
   deferred. _Cost:_ seven re-cuts, a fourteen-row signature table, one `capture-reason-wizard.mjs`
   edit plus one wave run. _If Q3 declined:_ only `50` moves this round.
8. **Spec amendment, Tier 2.** One changelog block in the notifications spec — the reason editor is "a
   dialog opened from the list, on the composer's vertical rail", FR-83's panel gains the iteration
   sentence (Q5c) — then the higher-model review, then the wave. The gates sentence must say "dialog"
   or it reads false. _Cost:_ a spec review and an owner re-approval before any capture; drawing-only
   would leave approved text contradicting the drawing.
9. **Catalogue, §10a and the signature pass.** The `protected-writer` seat edits the catalogue **after**
   the captures: `NTF-REASONS-LIST` (filters + row menu), the four `NTF-REASON-*` entries (modal/rail
   wording, **step names not step numbers** because the count varies), `NTF-COMPOSER-PANEL` +
   `NTF-COMPOSER-CHANNELS` (iteration), every re-cut `mock.sha256`; `0813` reviews the exact text and
   the §10a record gains its entry. All states stay `target`; one signature pass names the absolute
   `mockups\notifications\` folder. _Cost:_ one protected file, one §10a review, one sitting of
   fourteen images; an unavailable reviewer parks the change. _If the catalogue waits:_
   `mock-claims.test.ts` fails on the stale hashes.

### Off-round defect, found by the gate (2026-12-05)

`npm run verify:fast` went red after 12:00Z on `tests/api/notification-publish.test.ts` (4 failed |
1461 passed): the fixture seeds The Convention on 6–8 Dec 2026 ending 12:00, so its `last` slot
(occurrence_end − 1440 min) resolves to **5 Dec 12:00** — future at the 07:42Z green run, past
afterwards, and `futureInstances(resolved, now)` drops it: `created` 4 ≠ 5. A date-relative time bomb
that fails on `main` at any commit after 12:00Z today; no source file of this round's is modified
(three doc files only). Isolated re-run 1 of 2 (AGENTS.md §8) reproduced it deterministically, so the
second re-run was not spent. **Decision (owner, 2026-12-05): fix forward in this round** — a worker
moves the fixture to dates that are future-relative rather than fixed; recorded here as a deviation
outside the round's declared scope, with a new Plan criterion. A `documents/lessons.md` entry is
proposed separately and only written if the owner accepts it.

### Off-round defect, again at the gate (2026-12-07)

The same date-bomb class in three more fixture files: the 06:11Z `verify:fast` failed 8 tests across
`notification-fanout` (beforeAll seed gets 422, 5 skipped), `notification-occurrence-cancel` (same
pattern, 4 skipped), `notification-change-composer` (1: the refuse-after-the-occurrence case) and
`notification-suppressions` (all 7: `slot 0 (reminder) resolves to 2026-12-06T07:00:00.000Z, which is
in the past`). Absolute December 2026 literals that were future at every earlier green run and
expired at midnight. Not flake — the error names the cause — so no §8 re-run was spent on them. The
owner's 2026-12-05 decision (fix forward in this round; a worker moves the fixtures to
future-relative dates) applies to the same class in sibling files: the `worker-flash` seat applies
the `notification-publish.test.ts` pattern (dates from `now`, zero literals) to all four, preserving
each test's intent where a past instant is deliberate. **Outcome (2026-12-07):** all four fixed the
same way — anchors at `today + 14d`, the refusal leg seeded at `today − 2d` so it still exercises
`plan_send_after_occurrence` — 45/45 green twice, zero date literals (only the members' fixed
`joinedOn` remains, which is not a slot), `tsc`/ESLint/Prettier clean, and the full gate back to
4/4.

## Carried from the deleted `notifications-drawings` round

The last commit (`65ed4e8`) removed `documents/rounds/notifications-drawings.md` as superseded. Its **Parked** and
**Owed to the next re-cut** findings are not superseded: they are catalogue work that no later round owned. Each is
audited here against the current catalogue and spec, so the deletion loses nothing.

| Finding from the deleted round                                                                                          | Status now  | Evidence                                                                                                                     |
| ----------------------------------------------------------------------------------------------------------------------- | ----------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `NTF-SCOPE` quoted AC-95's tag-deferral, not its compact-list rule                                                      | **closed**  | the quote is now the compact-list shape rule, and the claim names the capsule backdrop                                       |
| `NTF-CREATE-APPLIES` / `NTF-EDT-DETAILS` had no AC-95 quote                                                             | **closed**  | both now carry the AC-95 shape quote                                                                                         |
| `NTF-EDT-MATCHING` was anchored to AC-81, which names no preview                                                        | **closed**  | moved to FR-76, quoting "read-only preview beside the form, never a step in it"                                              |
| The verbs' position: notes said "section head" against AC-95's list                                                     | **closed**  | AC-95 now reads "together beside the list in the section head row", so the words and `42` agree                              |
| `NTF-CREATE-READY` asserted a ready revision 1                                                                          | **closed**  | the entry is gone                                                                                                            |
| `44-plan-not-revised`'s note still read "matches · not in force"                                                        | **closed**  | the note now names the three captions and both readiness outcomes                                                            |
| `30`/`38`/`42`/`45` notes asserted the retired model                                                                    | **closed**  | the notes now describe the current states; `30` is retired                                                                   |
| `NTF-TPL-FOOTNOTE` said "apply today"; `NTF-EDT-REVISION` said "the current revision"; `NTF-TPL-ROWS` omitted the state | **closed**  | the claims now name draft/ready state, the serving revision and the state column                                             |
| `notifications-templates` did not match AC-93 or AC-95                                                                  | **closed**  | both are in the surface's AC list                                                                                            |
| Six carried states were 1480 wide and the re-cut at 1440                                                                | **closed**  | `27`, `33`, `34`, `35`, `36` and `43` are 1440 now                                                                           |
| **`NTF-REV-DIALOG`'s quote does not pin its claim**                                                                     | **open**    | the claim names the template, the counts and idempotence; the quote pins only "audience and the frozen pair" and idempotence |
| **`NTF-CREATE-FIELDS`'s quote stops at "revision 1 as a draft"**                                                        | **open**    | the claim also says "not offered until Publish"; AC-79 carries that sentence and the quote should reach it                   |
| **No `## Review` was ever recorded for that round**                                                                     | **carried** | this round records the closure above instead of inventing a review for a deleted doc                                         |

The two open quotes are tightened in this round's catalogue pass (a protected-file edit through the
`protected-writer` seat and a §10a review), so the recovered findings close with the `about` work rather than
waiting for another round.

## Plan

- **Goal:** bring the notification drawings in line with the 2026-12-04 spec fold before the next UI
  round builds against them: the reason set gains **About**, the composer set carries the first step's
  one door and the corrected step label, the notice Review carries its two lines, and the plan cancel
  states the officers' silence.
- **Scope:** `mockups/notifications/` (git-ignored drawings, `history.json`, the wave capture script) and
  the durable record, `documents/mock-claims/v2-events.json`; plus, by the owner's fix-forward decision,
  `tests/api/notification-publish.test.ts` (the off-round fixture bomb — no product code, no migration,
  no contract). Grill 2 (Q1–Q9) extends the drawing scope to the Reasons list grid, the reason-editor
  modal and the Content panel's iteration.
- **Expected files:** the states the grill's answers settle (the seat proposes `50`, `51`, `54`, `55`,
  `31`, `32`, `56`, `57`, `58`, `28`, plus new `59` and `60`; Grill 2 re-cuts `50`–`54`, `56`, `58`),
  their HTML sources, `history.json`, `capture-wave.mjs` and `capture-reason-wizard.mjs`, the catalogue
  and its §10a review record, the spec amendment, `tests/api/notification-publish.test.ts`, and this
  round doc.
- **Acceptance:**
  1. Every reason state names **About**, and the catalogue claims it.
  2. The Why step draws the **Cancel this date…** door in a pre-cancel state and the gate that disables
     Next; the post-cancel canonical shows the date cancelled with no door.
  3. The **notice** Review carries the untouched line, and the kind-about Review draws the warning that
     the notice reaches everyone for that date.
  4. The plan-cancel drawing states **members will not be told** and names the future instances, their
     channels and whether a queued notice waits; the claim is narrowed to what the drawing shows.
  5. Every composer state's embedded plan table describes its own dialog - the Status column, the stopped
     pair, the next send and the notice date all agree.
  6. `28`'s rail disclosure carries **Send a change notice** per date, and its claim says so.
  7. The two open `notifications-drawings` quotes are tightened, and the rest of that round's findings are
     recorded closed with evidence.
  8. The shell check, the mock claims and `verify:fast` are green.
  9. The re-cut states are put to the owner in one pass, with the folder, each hash and what changed.
  10. The Reasons list follows the grid pattern — chip filter row with the search inside it, one status
      column, a trailing row menu carrying `Edit` and (while live) `Retire`, no About filter, no bulk
      selection, `Used in` a plain count.
  11. `51`–`54` are one dialog on the composer's shell (head, vertical rail, pane, `Close` far left,
      `Previous`/`Next`/`Save reason` bottom-right), Review last, step set by the channels the reason
      drafts.
  12. The Content panel iterates without a second stepper: tab markers (`ready`/`off`/`own`) and a
      `Next channel` link ending at `Next: Review and send`, the foot keeping the only step verbs.
  13. `tests/api/notification-publish.test.ts` passes at any time of day — the fixture's slots stay in
      the future relative to `now` — and `verify:fast` is green end to end.
  14. The Grill 2 catalogue pass lands through `protected-writer`: seven hashes, the five reason-entry
      claims in step names, `NTF-REASONS-LIST`'s row-menu claim, and `NTF-COMPOSER-CHANNELS` — all
      reviewed under §10a before the signature pass.

## Verification

| Gate      | Command                                                 | Result                                                                                                                                                     |
| --------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| shell     | `node scripts/mock/shell-check.mjs notifications`       | pass 31/31                                                                                                                                                 |
| claims    | `npx vitest run tests/meta/mock-claims.test.ts`         | pass 77/77                                                                                                                                                 |
| fixture   | `npx vitest run tests/api/notification-publish.test.ts` | pass 12/12, twice; whole `tests/api` 876 passed                                                                                                            |
| catalogue | §10a review, `0813`                                     | wave 1 ACCEPT after 1 REWORK; Grill 2 ACCEPT + confirmation, four P2/P3 trims; signature pass confirmed (findings none) 2026-12-07; final hash `c3660e99…` |
| gate      | `npm run verify:fast`                                   | pass 4/4                                                                                                                                                   |

gate-run 2026-12-05T15:11:12.161Z profile=fast steps=4/4 lines=4 bytes=703
gate-run 2026-12-07T06:16:02.780Z profile=fast steps=4/4 lines=4 bytes=702

After the signature pass the gate read **3/4 (parked)** on 2026-12-06: the protected-doc tripwire red
against the stale `5f9fff88…` pin while the fourteen signatures awaited their §10a confirmation. The
confirmation landed on 2026-12-07 (`deepseek-v4-pro:0813` answering again after the weekly limit;
findings none; the record re-pinned through `protected-writer`, four lines). The next full run then
failed 8 tests in four sibling fixture files — the publish date-bomb class, expired at midnight — and
the `worker-flash` seat moved all four to future-relative dates (45/45 twice, zero literals), after
which the gate above reads 4/4.

## Git writes

`git-seat-budget: 1 merge — the branch was cut by the parent before this line existed; the merge chain (commit → push → PR → wait → squash → pull) is the round's one seat brief, on the owner's 2026-12-07 Q1 answer ("all other as recommended" over the recommendation "merge now")`

| Brief | Actor    | Verb   | Variant                                                                                                                                     | Reason                                                                                                                       |
| ----- | -------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | `n/a — cut before the round doc`                                                                                                            | git seats were unavailable in the prior round; the parent cut `feat/notifications-mocks-about` from `65ed4e8` (AGENTS.md §9) |
| 2     | `parent` | merge  | ranking exhausted: rung 1 free-limit, rung 2 shell-permission-denied, rung 3 auth (`User not found`); owner picked parent-runs (2026-12-07) | the chain (commit → push → PR → wait → squash → pull) runs on the owner's Q1 verb, `git-seat-budget: 1 merge`                |

## Mock sign-off

| Surface                  | Mock                                                                        | Capture | sha256         | Signer | Date       | Verdict |
| ------------------------ | --------------------------------------------------------------------------- | ------- | -------------- | ------ | ---------- | ------- |
| Plan page (silent date)  | `mockups/notifications/28-notification-plan-page.png`                       | -       | `7620e6b6419c` | owner  | 2026-12-05 | signed  |
| Composer Why             | `mockups/notifications/31-notification-change-notice.png`                   | -       | `38678ddf6456` | owner  | 2026-12-05 | signed  |
| Composer from scratch    | `mockups/notifications/32-notification-change-notice-scratch.png`           | -       | `5fe26c3d9c03` | owner  | 2026-12-05 | signed  |
| Change reasons           | `mockups/notifications/50-change-reasons.png`                               | -       | `797ec70fc619` | owner  | 2026-12-05 | signed  |
| Reason editor (step 1)   | `mockups/notifications/51-change-reason-editor.png`                         | -       | `4355052161a2` | owner  | 2026-12-05 | signed  |
| Reason editor (email)    | `mockups/notifications/52-change-reason-email.png`                          | -       | `b663b0dc6915` | owner  | 2026-12-05 | signed  |
| Reason editor (WhatsApp) | `mockups/notifications/53-change-reason-whatsapp.png`                       | -       | `208763c549c4` | owner  | 2026-12-05 | signed  |
| Reason editor (review)   | `mockups/notifications/54-change-reason-review.png`                         | -       | `97a031982740` | owner  | 2026-12-05 | signed  |
| Plan cancel              | `mockups/notifications/55-plan-cancel.png`                                  | -       | `defd1956be20` | owner  | 2026-12-05 | signed  |
| Composer Content         | `mockups/notifications/56-notification-change-notice-content.png`           | -       | `f5eb8e5a54d2` | owner  | 2026-12-05 | signed  |
| Composer Review          | `mockups/notifications/57-notification-change-notice-send.png`              | -       | `034a15c25d53` | owner  | 2026-12-05 | signed  |
| Composer WhatsApp        | `mockups/notifications/58-notification-change-notice-whatsapp.png`          | -       | `20df1b7d1204` | owner  | 2026-12-05 | signed  |
| Composer Why pre-cancel  | `mockups/notifications/59-notification-change-notice-why-before-cancel.png` | -       | `d588dc818466` | owner  | 2026-12-05 | signed  |
| Composer Review (kind)   | `mockups/notifications/60-notification-change-notice-review-kind.png`       | -       | `a93f9b7c55a5` | owner  | 2026-12-05 | signed  |

## Mock parity

`n/a — no build; the drawings are the input to the next UI round.`

## Parity

| State | mock.sha256    | Capture (baseline path) | Capture hash | Mechanism | Verdict                   |
| ----- | -------------- | ----------------------- | ------------ | --------- | ------------------------- |
| `28`  | `7620e6b6419c` | -                       | -            | -         | never compared — no build |
| `31`  | `38678ddf6456` | -                       | -            | -         | never compared — no build |
| `32`  | `5fe26c3d9c03` | -                       | -            | -         | never compared — no build |
| `50`  | `797ec70fc619` | -                       | -            | -         | never compared — no build |
| `51`  | `4355052161a2` | -                       | -            | -         | never compared — no build |
| `52`  | `b663b0dc6915` | -                       | -            | -         | never compared — no build |
| `53`  | `208763c549c4` | -                       | -            | -         | never compared — no build |
| `54`  | `97a031982740` | -                       | -            | -         | never compared — no build |
| `55`  | `defd1956be20` | -                       | -            | -         | never compared — no build |
| `56`  | `f5eb8e5a54d2` | -                       | -            | -         | never compared — no build |
| `57`  | `034a15c25d53` | -                       | -            | -         | never compared — no build |
| `58`  | `20df1b7d1204` | -                       | -            | -         | never compared — no build |
| `59`  | `d588dc818466` | -                       | -            | -         | never compared — no build |
| `60`  | `a93f9b7c55a5` | -                       | -            | -         | never compared — no build |

## Acceptance

| Criterion                                               | Verdict | Evidence                                                                                                                                               |
| ------------------------------------------------------- | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1. About on the reason states, claimed                  | met     | `50` About column + sixth Start reason; `51` dropdown; `54` read-only line; `NTF-REASONS-LIST`/`-EDITOR`/`-REVIEW`                                     |
| 2. Why step door and gate                               | met     | `59` door + disabled Next + hint; `31` post-cancel with no door and `what changed`                                                                     |
| 3. Notice Review untouched line and kind warning        | met     | `57` untouched line; `60` kind warning + `NTF-COMPOSER-SEND-OFF`/`-WARN`                                                                               |
| 4. Plan cancel states silence and names channels        | met     | `55` "Members will not be told." + 6/20 Dec + Email 97 / WhatsApp 54; claim narrowed                                                                   |
| 5. Composer backgrounds agree with their dialogs        | met     | five states rebuilt from `28`; dialog renders read 13 Dec; no `29 Nov` inside a dialog                                                                 |
| 6. `28` rail disclosure carries the verb                | met     | `28` open popover lists `13 Dec 2026 - Send a change notice`; `NTF-PLN-CHANGE` reworded                                                                |
| 7. Carried `notifications-drawings` quotes              | met     | `NTF-CREATE-FIELDS` quote to Publish; `NTF-REV-DIALOG` claim narrowed to AC-82's facts                                                                 |
| 8. Shell, claims and gate green                         | met     | shell 31/31; claims 77/77; `verify:fast` 4/4                                                                                                           |
| 9. One signature pass offered                           | met     | owner signed all fourteen, 2026-12-05, against the folder and per-state hashes ("sign")                                                                |
| 10. Reasons list follows the grid pattern               | met     | `50`: chip filter row with search, one State column, row menus Edit/Retire (retired: Edit only), no About filter, no bulk, plain count                 |
| 11. `51`–`54` one dialog on the composer's shell        | met     | 720px dialog over dimmed `50`, vertical rail, `Close` far left, `Save reason` on Review, variable step set                                             |
| 12. Content panel iterates without a second stepper     | met     | `56`/`58`: tab markers (`off`/`✓`), `Next channel: Inbox` → `Next: Review and send`, foot keeps the step verbs; `NTF-COMPOSER-CHANNELS`                |
| 13. Fixture passes at any time of day; gate green       | met     | dates derived from `now` (12/12 twice, `tests/api` 876); `verify:fast` 4/4 `gate-run 2026-12-05T15:11:12.161Z`                                         |
| 14. Grill 2 catalogue through `protected-writer` + §10a | met     | seven hashes, step-name claims, new `NTF-COMPOSER-CHANNELS`; ACCEPT + confirmation, four findings trimmed, hash `5f9fff88…`                            |
| 15. Sibling fixtures pass at any time of day            | met     | `worker-flash` moved all four to future-relative dates (45/45 twice, zero literals, refusal intent kept); gate 4/4 `gate-run 2026-12-07T06:16:02.780Z` |

## Review

Spec amendment (Q8): **ACCEPT**, `Seat: consistent` — `0813`, one P3 (the gates bullet's "on the
composer's vertical rail" read as placing the dialog on that rail) fixed to "over the Reasons list,
reusing the composer's shell"; no P1/P2; the stale-"page" grep came back clean (8 hits, none false);
no normative MUST invented a visit gate. The seat's shell was denied, so the parent computes digests.

Grill 2 catalogue: **ACCEPT**, `Seat: consistent` — `0813`. No P1. One P2 and three P3s, all the same
shape: four claims grew drawing detail their quotes do not pin (the row-menu/filter furniture, the
tablist word, the SMS/Inbox inheritance note, and Review's "last step"/"Saving does not send"). The
drawing facts already live in the state notes, so the fix is trimming the four claims to their quotes'
span — a `protected-writer` pass followed by a confirmation round. The seat also credited this edit
with dropping `56`/`58` signed blocks; those were already voided in wave 1 (parent-verified before
this pass: both `target`, no `signed`). Shell was denied; the digest comes from the parent.

Catalogue (§10a): **ACCEPT** after one REWORK. The first pass found one P1 - state `58`'s hash still
pointed at the voided v4 PNG - which the writer corrected and the confirmation accepted. The catalogue
record is pinned at `c5faf888…`. The seat could not compute the digest (shell denied) and took it from
the parent.

Seat: consistent

Signature pass (owner "sign", 2026-12-05, all fourteen states): the `protected-writer` seat's write
**landed** — fourteen `coverage: "signed"` blocks, `{by: owner, at: 2026-12-05, sha256}`, every hash
byte-verified by the parent against its PNG, the twenty older signatures and every `target` state
untouched, `mock-claims` 77/77 — but the seat's final report was lost to the provider's weekly usage
limit (ref `c912e146`). The confirming review could not then run: rung 1
`ollama-cloud/deepseek-v4-pro:0813` returned the same account-level limit without reviewing (ref
`3043d252`); rung 2 `ollama-cloud/mimo-v2.6-pro` was admitted next-in-ranking (`fallbackReason`:
credit exhaustion on the first choice) and returned the same limit (ref `05f22bd0`); rung 3
`cline-pass/mimo-v2.6-pro` is the freemode tier the owner barred (2026-12-04) from reviewing
protected text, so it is not admissible without an explicit re-instruction.

**The round parks on the §10a confirmation gate** (policy: when the whole available ranking is
unavailable, the round parks; never self-review). The catalogue digest awaiting review is
`c3660e99…`; the record stays pinned at `5f9fff88…` (pre-signature), so the protected-doc tripwire
reads red against the stale pin (observed 2026-12-06) and `verify:fast` is 3/4 until the re-pin — the
tripwire doing its job, not a defect. Nothing is committed. Resume is one confirming dispatch, then
the record re-pin at the reviewed digest and the final gate.

## Deviations
