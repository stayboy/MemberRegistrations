# Round: the notification drawings for the template-first reshape

| Field                  | Value                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| Status                 | `OPEN`                                                                                                  |
| Tier                   | 1                                                                                                       |
| Base                   | `75d6031`                                                                                               |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (approved 2026-12-02)                     |
| Workers                | `single`                                                                                                |
| Implementer            | worker cline-pass/deepseek-v4.1-flash-1017 (mock-builder seat)                                          |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge` (pre-authorised by the unattended instruction 2026-12-02)     |
| git-seat-budget        | `12` - the default: one branch, one commit, one push, one pr, one merge                                 |
| Mode                   | `unattended (auto-accept recommendations)` - milestone: seventeen states at `target`, offered, unsigned |
| Review rounds          | 3 spec passes at `be399b34`/`4c3cca7b`/`dbc26ab9` (ACCEPT on the last) + 1 §10a pass on the catalogue   |
| Gate runs in parent    | `format:check`, `lint`, `typecheck`, `test` (`verify:fast`); `shell-check` per set; the catalogue test  |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                            | Basis                                                                                                  |
| ------------ | -------------- | ------ | -------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| mock-builder | `2026-12-02`   | in     | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` - answered | unclocked class, first candidate                                                                       |
| mock-builder | `2026-12-02`   | in     | `mock-builder` | `ollama-cloud/deepseek-v4.1-flash:1017` - answered          | fallback: the first candidate returned `429` (monthly limit, resets in 3d 17h) at the plan-home re-cut |
| reviewer     | `2026-12-02`   | in     | `reviewer-pro` | `ollama-cloud/mimo-v2.6-pro` - answered                     | in-window ranking                                                                                      |

## Grill

Grill seat: `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (in-window) - skill: grill-me

The unattended instruction was grilled on 2026-12-02; all ten answers were accepted ("all yes").

1. **The milestone sentence** - quote it verbatim and park on anything unnamed. Recommendation: yes, verbatim. Cost: the run ends holding a signature request, not a signed set.
2. **One instruction, four units, this order** - land the branch, drawings, R3b, vocabulary. Recommendation: yes, sequential. Cost: the vocabulary diff will include any `publish` literal a later round introduces.
3. **Which gates pre-named** - R3b's migration and the vocabulary round's wire gates 1-3 plus its data migration. Recommendation: those only. Cost: the signature and the catalogue review remain separate gates.
4. **The vocabulary round's stored enums** - one migration renaming wire and stored values. Recommendation: one migration. Cost: throwaway work the later migration drops.
5. **The drawings' exit and hand-off** - seventeen states at `target`, hashes, 1:1 notes, absolute folder. Recommendation: hand off at `target`. Cost: the run cannot prove the set is right; the owner's eye is the gate.
6. **The sitting** - the owner's, one pass, `target` until signed. Recommendation: one owner sitting. Cost: a rejection re-opens one state after the run.
7. **Branches, verbs, seats, budget** - land first, then one branch per round. Recommendation: four branches. Cost: four merges and four branch cuts.
8. **Stop conditions that park** - the named list. Recommendation: park on each. Cost: a park is a hard stop mid-run.
9. **What the three do not include** - R1/R2/R4, `ui/src/**`, the library migrations, any deleted route. Recommendation: exclude them. Cost: a reader who assumed more is corrected in the report.
10. **The completion report** - `git show --stat` plus one product line per group. Recommendation: that floor. Cost: a long report.

## Plan

1. **Re-cut nine** states against the approved model: `28` (the plan page, now a status page), `29` (the template preview with `sampleEventId`), `30` (the revise dialog over the plan page), `31` (the change notice, hanging off the status page), `32` (the event card, marks now "Not notified yet" / "Notified"), `38` (the landing, `Matching events` and `In force`), `39`/`40` (the template editor, kinds above channels), `42` (the scope editor inside the editor).
2. **Carry six** unchanged: `27`, `33`, `34`, `35`, `36`, `43`.
3. **Retire `41`** (the slot-pattern editor): remove its catalogue entry and its claims in one edit, note the reason in `history.json`, then let the prune remove the file.
4. **Add two**: the template **create** state and **`44-plan-not-revised`** (the plan page before any revision is in force).
5. **Catalogue** every state at `coverage: "target"` with `path`, `sha256` and `source`; nothing `signed`, no `by`/`at`.
6. **Re-point the claims** that quote superseded criteria, at least `NTF-PLN-ASSIGN` (superseded AC-59) and `NTF-PRV-BLOCKS` (superseded AC-66), to the criteria that replaced them.
7. **Compare 1:1** each re-cut against its archived previous version, and the shell against the reference.

## Parked: the catalogue review's findings (2026-12-02)

The §10a review of `documents/mock-claims/v2-events.json` returned **REWORK** at `94abd465…` - the second REWORK on that
protected document in this round - so under the stop condition the owner accepted, this round **parks** rather than
taking a fourth pass. The findings are tabled here for the re-cut round, which will touch these entries anyway once
the kinds/readiness amendment is re-approved.

**P1 - a quote that does not pin its claim** (five entries; the guard proves the quote occurs, not that it says what the
claim says):

| Entry               | The claim now names                                   | The quote pins                               |
| ------------------- | ----------------------------------------------------- | -------------------------------------------- |
| `NTF-SCOPE`         | the six Applies-to targets (AC-95/FR-89)              | AC-81's "an event outside it is not matched" |
| `NTF-REV-DIALOG`    | "the event's own audience"                            | AC-82's idempotence clause                   |
| `NTF-CREATE-FIELDS` | "revision 1 as a **draft** not offered until Publish" | AC-79's field list only                      |
| `NTF-EDT-IN-FORCE`  | "the **ready** revision they froze"                   | AC-83's "revision + 1 is written as a draft" |
| `NTF-PLN-MATCH`     | the caption `Matches «X» - not ready yet`             | "one of three captions"                      |

**P1 - claims and notes still asserting the retired model:** `NTF-EDT-DETAILS` (the revision's audience, scope and
window); `NTF-CREATE-READY` ("revision 1 is ready", contradicting the sibling claim in the same state); the
`44-plan-not-revised` note ("matches · not in force" instead of one of the three captions).

**P2:** `NTF-EDT-MATCHING`'s quote pins only the exclusion clause; `NTF-REV-PICK` omits the third failure case
(`422 template_not_ready`); the state notes at `30` (intersected audience), `42` (the window, `current`, and three
scope kinds), `45` (template audience) and `38` (the row's `state` column); `NTF-TPL-FOOTNOTE` ("apply today");
`NTF-EDT-REVISION` ("the current revision"); `NTF-TPL-ROWS` and the `38` note omit the `state` column; and the
`notifications-templates` `acsMatch` selects neither **AC-93** nor **AC-95**, which three entries assert - the
denominator gap that forced the off-target citations.

**Why parking is right rather than wasteful:** the re-cut round re-draws seven of these states (38, 39, 40, 42, 44, 45, 29) under the amended criteria, so every one of the P1s is inside a state that is about to change. Fixing them now
would be a fourth review of a file whose next edit is already scheduled.

## The re-cut against the approved model (2026-12-02)

Eleven states were re-cut (`28 29 30 31 32 38 39 40 42 44 45`) and six carried (`27 33 34 35 36 43`). Every entry is
`coverage: "target"` with its hash; **nothing is signed** and no `by`/`at` is recorded - the owner signs.

What moved, by concept: recipients read **the event's own audience** (no intersection, no template audience); timing is
an **offset in words** with a resolved line; the editor carries **Publish r8** beside Save draft with an `r8 · draft`
badge; **Applies to** replaces scope, one row per constraint with the type first, Include and Except as two lists, and
**Tag disabled with its reason**; `42` is no longer a modal - it is the inline picker open; the landing gains a
**State** column and drops "would apply today"; the plan page's captions are the three the spec names.

**Verified by the parent:** every notification PNG's sha256 against its catalogue entry **17/17**; `shell-check`
**17/17**; `mock-claims` **77/77**; `prettier` clean.

**One decision owed at the sitting.** The six carried states are **1480 x 900**, the frame an earlier harness used; the
re-cut states are 1440 x 900, which the mock-build checklist names. Both pass `shell-check`. They were carried
byte-identical rather than re-captured, because re-cutting them moves their hashes and voids their 1:1 lineage for no
product change. The owner can take them as they are, or ask for six frame-parity re-captures.

**Two honest notes from the builder.** `39` and `40` were cut twice in this pass (an intermediate schedule note lacked
the preset sentence its claim names), and `history.json` holds both versions and both archives. `42` keeps its number
and filename although its surface is now the inline picker - renaming would move a catalogue key and its history for
no drawing gain.

## Owed to the next re-cut (the §10a review at `f7bfe537…`)

The review returned **REWORK** on a class that the pending schedule+content component will rewrite anyway, so these are
folded into that re-cut rather than repaired twice:

- **P1 - the compact-list rule is pinned by no quote.** `NTF-CREATE-APPLIES` and `NTF-EDT-DETAILS` are `mock-only`
  with no `spec` block, and `NTF-SCOPE` quotes AC-95's tag-deferral sentence rather than AC-95's shape rule ("one
  compact list whose every row is marked include or except ... Add include and Add except together beside it"). Each
  needs an AC-95 anchor and that quote; `NTF-SCOPE` also needs to claim the backdrop shape, not only the dialog.
- **P1 - `NTF-EDT-MATCHING`** claims the rail read-only preview but is anchored to **AC-81**, whose clause says
  nothing about a preview. It must move to **FR-76** and quote "read-only preview ... never a step in it"; it cannot
  pin that rule while anchored to AC-81.
- **P2 - the verbs' position**: the notes say "in the section head" while FR-89/AC-95 say "together beside it" (the
  list). The drawings put them in the head row; the words and the drawing should agree before the AC-95 quote lands.

The re-cut that draws the combined schedule-and-content rows re-touches all four entries, so the quotes land once.

## The second grill round (2026-12-02): the owner accepted all ten

Seat: `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017`; `grill-me` -> `grilling` loaded; the round is the
seat's own. The owner answered "ok. agreed" to the frontier, and the Inbox label stays (Inbox in the UI, `ussd` on the
wire).

| Q   | Accepted decision                                                                                                                                                                   |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Admit `47-template-slot-dialog-email` and `48-template-slot-dialog-inbox`; the set is twenty.                                                                                       |
| Q2  | Re-cut the six carried states (`27 33 34 35 36 43`) at **1440 wide**, fixing `27`'s Destination column collision; height is page length, not frame.                                 |
| Q3  | Keep three delivery columns and the inbox band; band reads `Inbox . from SMS` / `Inbox . own . <n> screens`; an SMS-less slot reads `No SMS body`.                                  |
| Q4  | Inbox inherits SMS and is always present **where the slot carries SMS**; no SMS body means `inbox_skipped`; `48` counts USSD screens; no reply/opt-out line (chrome is email-only). |
| Q5  | Per-slot own content stays; the dialog gains **Revert to inherited**; the helper names four channels; the preview's unit moves to the **slot**.                                     |
| Q6  | One sitting of all twenty, after the catalogue is re-pinned.                                                                                                                        |
| Q7  | Re-cut `28`, `29`, `38` to the band model, rewrite the claims the new model falsified, and fix the numbers.                                                                         |
| Q8  | Reviewer seat on the amended spec, then the owner's explicit re-approval, then the sitting.                                                                                         |
| Q9  | One chronology per template: Carols r4 draft -> publish r5 -> revise r5; Sunday r8 draft -> publish r8 -> Re-freeze offered.                                                        |
| Q10 | Rename `28-notification-plan-page`, `30-notification-revise-dialog`, `42-applies-to-dialog`, keys and files together.                                                               |

The behavioural half is in the spec at `be399b34...` (287,431 bytes): FR-7, FR-16, FR-70, FR-78, FR-84, FR-89, AC-85,
AC-90, AC-95 and AC-96. The artefact half (Q2, Q3, Q9, Q10 and the drawing sides of Q4, Q5, Q7) is the re-cut.

### The row's arrangement (owner, 2026-12-02, "agreed with drawn sample")

The owner rejected four channel columns because they spend width on channels that carry nothing, and agreed the drawn
sample: **Kind** in its own column, **Schedule** in its own column (offset in words, resolved instant beneath), and the
rest of the row as **one labelled line per channel that carries anything** - `Email | snippet`, `SMS | snippet`,
`Inbox | from SMS` - with an empty channel omitted and the inbox always last. Each line opens its channel's dialog; the
row never expands. FR-76 was amended to state the **invariant** (one row, kind, schedule, every channel it carries,
inbox present, no in-place expansion) rather than the arrangement, so this and any later refinement do not need a spec
change. The spec text is `4c3cca7b...` (293,178 bytes).

**The spec review.** `reviewer-pro` (`ollama-cloud/deepseek-v4-pro:0813`) reviewed the amendment in three passes:
`be399b34...` returned **REWORK** (seven clauses still spoke the retired "kind has no `ussd` body" model; the slot
override had no home in `content`), and the repaired text at `dbc26ab9...` (293,466 bytes) returned **ACCEPT**. The
re-approval is the owner's and is recorded against that text: **the owner re-approved on 2026-12-02** ("yes").

## Verification

gate-run 2026-12-02T20:15:40.599Z profile=fast steps=3/4 lines=28 bytes=2403

- `npm run verify:fast` on 2026-12-02: `format:check`, `lint` and `typecheck` green; the `test` step red in
  three parallel runs (~150-160 s each), each naming a different, unrelated file and each a 15 s timeout: run 1
  `tests/db/event-audiences-migration`, `tests/db/event-parent-migration`, `tests/api/notification-publish`; run 2
  `tests/api/auth`, `tests/api/notification-publish`, `tests/api/officer-titles`, `tests/api/ussd-welfare`; run 3
  `tests/api/member-verification` (`Hook timed out in 60000ms`, the suite failed to load) and
  `tests/api/audience-predicate` (16.985 s against the 15 s budget). Totals: 1433, 1432 and 1406 passed of 1492.
- Every failing file passes alone and fast: the two db files in 4.9 s (22 passed), the four api files in 7.9 s
  (64 passed).
- `npx vitest run --no-file-parallelism`: **116 files passed, 1 skipped; 1436 passed, 56 skipped; 271.95 s.** Under
  `documents/lessons.md` (2026-11-10) this is evidence that the parallel failures were environmental contention - 15
  forks each instantiate a Wasm Postgres on a machine that had 0.62 GB free - and not another gate retry. CI's
  `verify` remains the authority on the PR.
- `node scripts/mock/shell-check.mjs notifications` - **20/20** mocks carry the shell.
- Every notification PNG's sha256 recomputed against its catalogue entry - **20/20 match**.
- `npx vitest run tests/meta/mock-claims.test.ts` - **77 passed**; `tests/meta/protected-doc-review.test.ts` -
  **7 passed**.
- `prettier --check` clean on the catalogue and the record.
- §10a: the catalogue returned **REWORK then ACCEPT** on three quote findings; the accepted record is
  `4c90dd72...` (108,109 bytes).

## Acceptance

### Authorisation recorded (owner, 2026-12-02, "all yes")

The owner accepted the re-approval-and-gate round in full. In substance the sentence is:

> "Re-approve the send-suppressions amendment at `0992bccb...`. Round `notifications-send-suppressions` (Tier 2) has
> **its migration gate** - `event_notification_suppressions` and the suppression reason on deliveries and instances -
> and **its wire-contract gate** - the three `/v1/events/{eventId}/notification-suppressions` routes,
> `event_suppressed`, and the cancelled instance with its reason."

It authorises **that round only**. It does not cover the tag-entity migration, the templates wire contract, or any other
round's gates. The round is queued after `0037`/`0038`, so no branch is cut yet; the sentence is recorded here because
the round doc that will own it does not exist until that round opens.

**NOT SIGNED - verified, offered, and waiting for the owner's sitting.** Twenty-one states are at `target` with
hashes, one line of change each, and nothing signed.

The send-suppression amendment (FR-90-FR-94) is approved, and its screens are drawn: `28` gains **Send controls** with
one live row, the effective `128 SMS - 0 will send` beside an Inbox still at `128`, and its SMS retry/replay verbs
disabled; `29` adds the `event_suppressed` exclusion, separated from audience exclusions; `31` was re-cut because its
backdrop is the plan page; and `49-suppression-dialog` is new, drawn on the slot axis - **Reminder, second in kind**.
The plan-home amendment (FR-49, AC-52, AC-71, AC-92, N-12) is approved and drawn: `28`, `31` and `44` carry **Events**
active, the event as their breadcrumb and no Notifications sub-nav, with the ownership line (and the frozen-template
link where a revision is in force); `32` is the no-plan card - a draft reading **Not notified yet**, the status as the
reason, **Open plan** as its only control. The catalogue's §10a record is `b94752b7...` (120,386 bytes), ACCEPT with two
coverage P2s carried to the next catalogue edit: AC-52 stays inventoried as fully claimed while the in-force card is
undrawn, and the three AC-71 chrome entries sit on a surface whose inventory does not list AC-71.

The suite park is converted: the serial run above is green, the record now carries three reds and their files, and the
artefact checks stand on their own. Nothing is committed - `commit`, `push`, `pr` and `merge` each await the owner's
instruction (AGENTS §9).
