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
| Review rounds          | 1 - the §10a review of `documents/mock-claims/v2-events.json`                                           |
| Gate runs in parent    | `format:check`, `lint`, `typecheck`, `test` (`verify:fast`); `shell-check` per set; the catalogue test  |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                            | Basis                            |
| ------------ | -------------- | ------ | -------------- | ----------------------------------------------------------- | -------------------------------- |
| mock-builder | `2026-12-02`   | in     | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` - answered | unclocked class, first candidate |
| reviewer     | `2026-12-02`   | in     | `reviewer-pro` | `ollama-cloud/mimo-v2.6-pro` - answered                     | in-window ranking                |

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

## Verification

gate-run 2026-12-02T15:40:45.516Z profile=fast steps=4/4 lines=4 bytes=689

- `node scripts/mock/shell-check.mjs notifications` - **17/17** mocks carry the shell.
- every notification PNG's sha256 recomputed against its catalogue entry - **17/17 match**.
- `npx vitest run tests/meta/mock-claims.test.ts` - **77 passed**; the protected-doc test **84 passed** with this round's record.
- `prettier --check` clean on the catalogue and the record.
- one flaky full-suite run (six files failed in parallel, each passing in isolation); the second run was clean at 1436 passed - AGENTS §8.
- the catalogue's §10a review returned **REWORK then ACCEPT**; the recorded hash is `81f1ab5f…`.

## Acceptance

**NOT ACCEPTED - the round is superseded before the sitting.** The owner's 2026-12-02 note changes the template's **scope/audience** control and possibly the model behind it (the seat is grilling it): the constraint selection becomes an inline Fluent picker modelled on the event form's audience picker, and the template's member audience may retire. That re-cuts `42`, `45`, `39`, `40` and probably `29`, so the seventeen are **not** offered for signature yet.

The drawings themselves are complete and reviewed, committed at `target`: nine re-cuts, six carried, `41` retired, `44`/`45` added. They stand as the pre-scope-change set; the next round re-cuts the affected states once the model answer lands, and the signature request is issued then.
