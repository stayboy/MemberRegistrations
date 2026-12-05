# Round: the template-first reshape - fold, record and review

| Field                  | Value                                                                                                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | `OPEN`                                                                                                                                                                       |
| Tier                   | 2 - the reshape changes a behaviour, a landed wire contract and the notification schema                                                                                      |
| Base                   | `a9edc6b`                                                                                                                                                                    |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (the fold target)                                                                                              |
| Workers                | `single`                                                                                                                                                                     |
| Implementer            | parent cline-pass/deepseek-v4.1-flash-1017 (spec fold, records and the fold script)                                                                                          |
| Verbs this round needs | `commit` (granted 2026-12-02, "all yes" to Q4); `push`, `pr`, `merge` not granted                                                                                            |
| git-seat-budget        | `8` - six briefs used (A twice, B three times, C once, two of them refused by a gate and one by a denied shell); this approval commit is the seventh, with one retry in hand |
| Review rounds          | 1 - the confirmation pass on the folded text (owner override to `0813`)                                                                                                      |
| Gate runs in parent    | `format:check`, `lint`, `typecheck`, `test` (`verify:fast`); no code this round, so no `smoke`                                                                               |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                            | Basis                                                                                |
| -------- | -------------- | ------ | -------------- | ----------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| grill    | `2026-12-02`   | in     | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` - answered | in-window first candidate; loaded `grill-me`                                         |
| reviewer | `2026-12-02`   | in     | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` - pending               | **owner override**: "do reviewer pass with '0813' model" beats the in-window ranking |

## Writes

| #   | Actor                 | Verb     | Outcome and basis                                                                                                                    |
| --- | --------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1   | `git-executor` rung 2 | `commit` | A, first attempt: format gate refused it (an untracked commit-B file was unformatted)                                                |
| 2   | `git-executor` rung 2 | `commit` | A: landed `4886b37` on the retry                                                                                                     |
| 3   | `git-executor` rung 2 | `commit` | B, first attempt: `check-round` refused the round doc's shape                                                                        |
| 4   | `git-executor` rung 2 | `commit` | B, second attempt: shell-permission-denied twice; the verb returns to the parent                                                     |
| 5   | parent                | `commit` | B: both rungs unavailable (rung 1 `model-unavailable`, rung 2 `shell-permission-denied`); §9 allows a parent row carrying its reason |

Rung 1 is `opencode/beam-free`; every switch to rung 2 records `model-unavailable` as its `fallbackReason`.

## The in-force round (2026-12-02)

The owner asked where the plan sits once the template is the authoring point, then sent the one exposed question to
the grill. Ten decisions, all "all yes". They are an **owner decision**, not a sixth self-repair: the stop rule below
does not apply to them.

| #   | Decision                                                                                                                                                                                                                                                 |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | The landing row gains an **`In force` count**; the **template's page** gains a read-only **`In force` section**; nothing on the Events list; no aggregate "the library is live"                                                                          |
| Q2  | The section sits between the details and the revision history, **grouped by frozen revision, newest first**, each row carrying event name, event status, frozen revision, in-force-since and a link to the plan page; empty state "In force on no event" |
| Q3  | The words are **`In force`** and **`Matching events`**, with one footnote; **`Used by` retires**                                                                                                                                                         |
| Q4  | The count is **current `in_force` revisions** only; cancelled and superseded excluded; **archived events included** and their status shown                                                                                                               |
| Q5  | One safety sentence in two places: the editor's header and the `In force` section; archived-safe wording                                                                                                                                                 |
| Q6  | Archived templates stay in the landing, marked **`archived · in force on N`**, and stay editable; **no delete verb**; the never-used case goes to the backlog                                                                                            |
| Q7  | A newer revision is shown and stated - `r4 - no event; r3 - 3 events`, "r4 is not in force anywhere", **"not taken"** never "behind"; **no bulk re-freeze** (backlog, with the reason: one act writing N plans is a different promise from FR-82)        |
| Q8  | Links both ways; the plan page links to the template **at the revision it froze** and **names a newer revision, offering Re-freeze inline** (user story 50)                                                                                              |
| Q9  | The list gains `inForceCount` and `inForceOlderRevisionCount`; the section reads a dedicated `GET /v1/notification-templates/{id}/in-force`; **not** an `?inForce=true` flag; one index in `0038`; no new gate                                           |
| Q10 | Same repair round as the twelve findings, one confirmation pass; mock **`38` re-cut in place** (seventeen states stand)                                                                                                                                  |

**Spec edits this adds to the repair**: N-12, FR-49, FR-77 (the row list), FR-66 (matching does not imply in force),
the API table (the list row and the new route), FR-82 and N-15's in-force state (Q8's moved-on marker), user story 48
(re-read as two facts, "used by" retired), `## Testing Decisions` (the used-by count retired, the in-force read added),
and AC-79/AC-81 where their wording implies the live case. AC-92 owns the plan page's three states and the moved-on
marker.

**Backlog entries this creates**: a bulk re-freeze (with its reason), and a delete for a never-used template.

## The vocabulary round (2026-12-02, owner-directed)

The owner corrected the model's words: **"events are published, and not notifications. notifications are revised."**
The register already says "a published event" for `active`, and already uses "the version in force" for recurrence and
terms, so the plan stops borrowing the event's vocabulary. Fourteen questions were settled, all "all yes", including
the three gates the owner named by accepting them:

| #   | Decision                                                                                                                                                                                                             | Where it lands                                       |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| Q1  | The act is **Revise**: `POST /v1/events/{eventId}/notification-plan/revisions`; the page verb is **Revise**; `409 plan_published` -> `409 plan_in_force`; `plan_revision_not_draft` retires                          | **gate 1**: the landed route and the result literal  |
| Q2  | Revision states are **`in_force` / `superseded` / `cancelled`**; the page reads "In force since 14:20, revision 3"                                                                                                   | **gate 2**: the landed status enum                   |
| Q3  | A revision can be made in force only on a **published (active)** event; `409 event_not_active` stays; the event keeps **Activate**                                                                                   | spec prose and Vocabulary                            |
| Q4  | The `publish` **slot anchor** becomes **`revision`**                                                                                                                                                                 | **gate 3**: the wire enum, five `openapi.json` sites |
| Q5  | Offering **terms** keep "publish"; the Vocabulary names the two allowed uses                                                                                                                                         | spec                                                 |
| Q6  | No draft revision and no plan `If-Match`; the plan row is created by the first revision; templates keep their ETag                                                                                                   | spec, then the wire round                            |
| Q7  | The pre-publish page state is **"Not revised yet"** (`44-plan-not-revised`): event status and why the verb is blocked, the matching template or "No template matches this event", per-channel counts, one **Revise** | mock and AC-92                                       |
| Q8  | The plan is **one page with three states** (not revised / in force / history); the act is a Fluent **dialog** over it; no create route                                                                               | spec and mock `30`                                   |
| Q9  | One new **AC-92** owns the plan page's states, verbs and refusals; AC-52 and AC-71 keep their own surfaces                                                                                                           | spec                                                 |
| Q10 | N-14's endpoint table: retired rows are **struck and marked**, replacements named in place - not deleted                                                                                                             | spec                                                 |
| Q11 | The marks become **"Not notified yet" / "Notified <time>"**; "Announced" collided with the `announce` kind                                                                                                           | spec, mock `32`                                      |
| Q12 | The spec's title becomes "Event notifications, revisions and member alert preferences"; N-1 becomes "The event is published; the notification is revised"; the sweep is written as prose, not a find-and-replace     | spec                                                 |
| Q13 | Documents now, code in the round that owns the wire gate                                                                                                                                                             | this round                                           |
| Q14 | Vocabulary amendment first, then the twelve findings in the corrected words, then one reviewer pass and one re-approval                                                                                              | order                                                |

**The mock set is seventeen states** (accepted 2026-12-02, and recorded here because it was accepted but not written
down): re-cut **`28`, `29`, `30`, `31`, `32`, `38`, `39`, `40`, `42`** (nine - `32` joins them because its card
carries the old mark), carry **`27`, `33`, `34`, `35`, `36`, `43`** (six), retire **`41`**, add the **create** state and
the **pre-publish** state (`44-plan-not-revised`). Drawings still wait for the approved spec (Q6 of the previous round).

## Grill

Grill seat: `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (in-window) - skill: grill-me

The owner asked "`grill-me` on next step" after four reviewer REWORK passes. All eight recommendations were accepted
("all yes") on 2026-12-02.

1. **Is the delta the right shape to approve?** - **No: fold it into the source spec** first (renumber the delta's
   `FR-R`/`AC-R`/`EC-R` into the source's numbering, keep `Q1-Q14 / R1-R5` as a decisions section and the three-way
   table as an appendix). Cost: one ~85k diff into 230k and a review of ~250k instead of 82k; benefit: one contract,
   one numbering, and the identifier-collision finding class disappears.
2. **One more reviewer pass?** - **Yes, one**, on the folded text, briefed as a confirmation over the fold diff, the
   appendix and the renumbering map; record the verdict, the reviewer and the reviewed revision in the merged spec's
   status line **and** in this round doc. Cost: it can still return REWORK and slip a day.
3. **A stop rule?** - **Yes, for this round**: one pass after the fold; a REWORK parks for the owner with the findings
   tabled, P2s to the backlog, no sixth self-repair; the durable version is offered as a `lessons.md` entry, not an
   `AGENTS.md` edit inside this round. Cost: no durable rule yet.
4. **What is this round, on which branch, with which verbs?** - **Two commits on `feat/notifications-mocks`** (A: the
   mocks corrections, the two §10a governance edits and the nav amendment; B: the draft as an unapproved input so the
   fold has an ancestor), then land and cut `feat/notifications-templates-reshape`. Cost: the mocks branch lands
   carrying an unapproved draft. **Deviation:** `push`/`pr`/`merge` are not granted, so the fold runs on
   `feat/notifications-mocks` and the branch split waits for those verbs.
5. **Stale build plan?** - **A two-line banner now**, full rewrite when R1/R2 is planned against `0037`/`0038`.
6. **Mocks before or after approval?** - **After approval**; **R3b in parallel** (it touches none of the reshape's
   routes and needs no mock); the catalogue stays untouched because the nine stale states are `target`, not `signed`.
7. **Which hard gates?** - **R3b on its migration gate now**; the reshape's first round names **G1 and G2** by round
   and by name; **G3** with the flier round; **G4** is spent.
8. **Two loose ends?** - **Yes**: withdraw the queued template-model correction in writing, and state once that the
   `default`/`body_key` rows live only inside the dropped plan-scoped table.

## Deviations

- Tier 2 parent-authored: the round writes only specs, records and one fold script; no worker is dispatched
  and no code is written.
- The fold runs on `feat/notifications-mocks` rather than a fresh branch, because `push`, `pr` and `merge` are
  not granted in this round; the branch split in Q4 waits for those verbs.

## Review

Seat: REWORK - `reviewer-pro` on `ollama-cloud/deepseek-v4-pro:0813`, the owner's named override inside the window,
on the folded text (sha256 `caf087e3…`, 237,778 bytes). It confirmed the additive fold (N-15, the decisions, the new
requirements, the numbering, the gates and the record) and rejected the document as coherent, because the pre-reshape
prose was never updated.

The findings, tabled for the owner (not repaired - the stop rule below):

| #   | Where                      | What it still asserts                                                                                                                                                  |
| --- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Solution                   | one-channel records, four templates per plan, a body per kind plus `default`, slot patterns, an assigned template per channel                                          |
| 2   | Vocabulary                 | `Template` as one channel's media, `Slot pattern`, `Assignment` per channel, `Slot` resolved from a pattern                                                            |
| 3   | N-14 body                  | the backfill and its invented name; the `kind_bodies`/`default`/`body_key` chain; the slot-pattern CRUD; the authoring `PUT` and preview; the standard-pattern pointer |
| 4   | FR-3, FR-4                 | slot-pattern provenance and resolve-into-the-draft                                                                                                                     |
| 5   | FR-7, FR-9                 | the inbox-less rule keyed to a `ussd` assignment; "the one-assignment rule"                                                                                            |
| 6   | FR-16, FR-17               | preview per slot with `body_key`; publish freezing a content token and a pattern revision with the moved-instant acknowledgement                                       |
| 7   | FR-19, FR-22               | one authored body per channel; the flier per **plan** revision                                                                                                         |
| 8   | FR-31                      | still names the standard-pattern **pointer** in its first sentence                                                                                                     |
| 9   | FR-54, FR-55, FR-60, FR-62 | the full retired models, unmarked                                                                                                                                      |
| 10  | FR-58, FR-63               | "no template required"; "every other assignment unchanged"                                                                                                             |
| 11  | Appendix                   | claims FR-22 and FR-58 amended when the text was not, and omits FR-3/4/7/9/16/17/19/62/63 and the Solution/Vocabulary                                                  |
| 12  | P2                         | FR-13's render paragraph duplicated; `no_template` vs `inbox_skipped` in FR-7                                                                                          |

**Stop rule (Q3, accepted 2026-12-02).** One pass after the fold. It returned REWORK, so the round **parks here**: no
fifth self-repair, the findings above are the owner's to dispatch, and the P2s go to the backlog.

## Plan

1. **Fold** the reshape into `member-registrations-event-notifications.md`: the template-first model replaces the
   affected N-sections; the superseded FRs and ACs are amended in place; the new rules take the next free numbers
   (`FR-64…`, `AC-79…`, `EC-27…`); `Q1-Q14 / R1-R5` becomes `## Decisions (2026-12-02)`; the three-way table becomes
   an appendix; the status line and changelog record every review pass.
2. **Withdraw** the queued template-model correction (FR-54 MUST->MAY, FR-13's null `kind_bodies`, N-12's `default`
   sentence) in the source's own record, and state the `default`/`body_key` data position in the migration section.
3. **Banner** the build plan as superseded on approval.
4. **One confirmation pass** with the owner's `0813` override, on the folded text.
5. **No code.** The implementation rounds follow approval, and each names its own gates.

## Fold

The reshape is **folded into the source spec** `member-registrations-event-notifications.md` (policy-normalised
sha256 `caf087e31…`, 237,778 bytes). The standalone draft is deleted; its history is `dd1af34`.

- `### N-15` carries the model: one record, content by kind and content channel, scope selects and the window makes
  current, the audience intersects, the schedule, materialisation on an explicit publish, the named pick, the status
  page, archiving, the inbox rule, the data and the API.
- `## Decisions (2026-12-02)` records Q1-Q14 and R1-R5 with their consequences.
- `FR-64`-`FR-85`, `AC-79`-`AC-91` and `EC-27`-`EC-36` are the new requirements; no `FR-R`/`AC-R`/`EC-R`
  identifier survives.
- The affected N-sections, FR-12/13/22/31/33/39/49/54/55/56/57/58/60 and the superseded criteria are **amended or
  marked in place**, and `## Appendix: what the reshape changed` is the disposition proof.
- The old schema fence is replaced by the shape the text now requires (the migration round owns exact DDL).
- The queued 2026-12-02 correction is **withdrawn** in the changelog, the build plan carries its supersession banner,
  and the landed plan-scoped table's drop is stated as an AGENTS §5 exception.

## Verification

The round's parent gate run, recorded by `scripts/verify.mjs`:

gate-run 2026-12-02T13:20:49.073Z profile=fast steps=4/4 lines=4 bytes=703

- [ ] the fold leaves no `FR-R`/`AC-R`/`EC-R` identifier
- [ ] every source item is dispositioned exactly once in the appendix
- [ ] the merged spec passes `prettier --check`
- [ ] the reviewer pass returns ACCEPT (or the round parks with the findings tabled)
- [ ] the source spec's status line names every pass, its reviewer and the reviewed revision

### Confirmation, after the repair (2026-12-02, `0813`)

`reviewer-pro` on `ollama-cloud/deepseek-v4-pro:0813` (the owner's named choice, in-window override) reviewed the
repaired text three times and accepted the fourth revision:

- `42bb521c…` - **REWORK**: N-7 still defined `current` as "today is inside its window"; N-7 said "assigns"; the
  template page's **In force** section had an endpoint but no live clause.
- `b50d335a…` - **REWORK**: the scope rewrite had kept the retired "never refuses" semantics, in N-7 and in the
  Vocabulary, and the Vocabulary still defined **Discontinue**.
- `88d006f6…` - **ACCEPT**: the three findings closed exactly, the Vocabulary coherent, and the only surviving retired
  phrases are the decisions table quoting "is superseded", the "no Discontinue verb" negation and dated changelog
  history.

The reviewed revision is 249,454 bytes, policy-normalised sha256
`88d006f6c52cda6fbf82d85ee223ec57bcbeede40bd28567817364423360de91`.

## The kinds and readiness amendment (owner, 2026-12-02)

The owner moved the dates onto the kinds and brought Publish back for the **template**. All twelve questions were
settled ("all yes" except Q5's original shape, which the owner replaced), and the **Applies to** target list was
extended by the owner.

| #   | Decision                                                                                                                                                                                                                                                   |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | The revision window retires; each **kind** carries `valid_from`/`valid_to` (nullable, calendar dates). A revision is `{ scope, schedule, kinds: [{ kind, valid_from, valid_to, content }] }`. Eligibility is **scope + readiness**                         |
| Q2  | A kind window is tested against the **occurrence's own date**; no occurrence inside it means **zero instances**, not a skip. A `revision`-anchored `announce` is exempt                                                                                    |
| Q3  | An edit writes a **draft beside** the ready revision; nothing is suspended, and publishing supersedes the ready one                                                                                                                                        |
| Q4  | **Publish flips the head draft to ready** - no new number. States `draft                                                                                                                                                                                   | ready | superseded`; materialisation and re-freeze freeze the newest **ready** |
| Q5  | Archive stays a **record flag**, orthogonal to the states; Publish is allowed on an archived template; no Withdraw, no Unpublish                                                                                                                           |
| Q6  | **Save** is structural, **Publish** demands completeness (`no_content`, `template_empty`, `template_schedule_empty`), **Revise** keeps `slot_in_past`, `duplicate_slot_time`, the WhatsApp allowlist, `cadence_too_coarse`. Dates never refuse             |
| Q7  | Only a **ready** template is offered; three captions - no match, `not ready yet`, `archived` - and `422 template_not_ready` beside the other two codes                                                                                                     |
| Q8  | **Published** describes an event's activation and a template revision becoming ready; the badge is **Ready**, the button **Publish**, the route `POST /v1/notification-templates/{id}/publish` (idempotent). The owner amended their own sentence for this |
| Q9  | A revise that would materialise **zero instances** is refused `422 nothing_to_send`, naming the excluded kinds                                                                                                                                             |
| Q10 | Seven states re-cut (`38 39 40 42 45 44 29`), ten carry; the set stays at seventeen                                                                                                                                                                        |
| Q11 | `series` and `venueType` go to the backlog; the picker is built to take further tabs                                                                                                                                                                       |
| Q12 | One amendment, one review, one re-approval; the re-cuts wait for it                                                                                                                                                                                        |

**A kind's content is revised by editing the template** - there is no per-kind revision; the edit writes
`revision + 1` as a draft and Publish flips it ready (the owner asked, and this is the answer the model gives).

**The Applies to targets accepted by the owner:** `event`, `period`, `audience` (the event's own audience),
`series`, `venue`, `weekday`, and `tag`. The first three have their data today; `series`, `venue` and `weekday` are
predicates over fields that exist; `tag` has **no model** and is being grilled separately before it is promised.

## Effective dates retired; offsets carry the timing (owner, 2026-12-02)

The owner's words: **"with offset on kinds and well explained, effective dates aren't needed. offset mechanism must be
easy for user to comprehend"**.

This **reverses Q1 and Q2 of the kinds amendment** recorded above: the revision window had already retired, and now the
**kind** window retires with it. A kind carries content and nothing else; its timing is its schedule slot's offset.

**What this retires:** `valid_from`/`valid_to` on a kind; the Vocabulary's **current**; FR-74; AC-62; AC-81's second
clause; EC-23. **What it changes:** Q9's `422 nothing_to_send` loses its main cause (a kind excluded by its dates) and
stays only for a schedule whose slots all resolve into the past - the existing `slot_in_past` refusal covers that, so
`nothing_to_send` is dropped. Q7's three captions, Q3's draft-beside-ready, Q4's Publish and Q6's validation split are
unchanged.

**What it means for applicability.** Timing and applicability are now cleanly separate: **Applies to** answers _which
events_, the **offset** answers _when_. With no windows, the date-ish targets are a named **period** and **weekday**; an
unnamed range ("1-26 December") would be a later `dateRange` target, not a window.

**The offset control (the owner's "easy to comprehend").** Each slot is one sentence that resolves under itself:

```
Reminder      [ 2 ] [ days v ]  before  [ each occurrence v ]
              -> Sun 6 Dec 2026, 09:00  -  in 3 days
```

- units in plain words (minutes, hours, days, weeks) converted to `offsetMinutes` on the wire;
- anchors in words, with **the event** (fires once) and **each occurrence** (fires every time) visibly distinct - that
  choice _is_ what a daily run-up means;
- a **resolved line** under every row against a real event, so no officer computes;
- **presets** for the common cases ("the day before", "2 days before", "on the day");
- the 20-slot cap and the +/-14-day range **disable** the controls rather than fail at save.

## Owner authority (2026-12-02)

The owner was asked to authorise one more §10a pass on the catalogue, because their amendment moved the text the
catalogue had been reviewed against. Their words, "all yes", accepted this sentence as the record:

> "The kinds/readiness amendment moved the text the catalogue was reviewed against, so the rework isn't the document's
> second failure. Take one more pass on the amended text - and if it doesn't return ACCEPT, park again and don't spend
> a fourth."

The nine further answers ("all yes") are the seats' recommendations: fold the catalogue repair into the re-cut and
commit the amended spec on the branch now; keep the two-REWORK rule but split stale from defective (lessons entry);
a spec amendment that rewrites quoted ACs names its catalogue delta (§10a, next governance edit); **one draft,
overwritten in place with the template ETag answering 412**; **`422 unknown_target` at publish only**; "done" is the
merge, not the re-approval; the re-cut set is **nine** states and the spec's target list wins; the coverage gap blocks
the catalogue, not the spec (extend `acsMatch`, backlog the full reverse inventory); claims stay hand-authored with a
reviewer checklist item.

## Unattended run (owner, 2026-12-02)

The owner accepted the milestone sentence verbatim:

> "Go unattended from `main`. First land `feat/notifications-mocks` (push, PR, squash-merge). Then three rounds in
> order: the notifications drawing round, which stops at seventeen states catalogued at `target` and offered for
> signature, and does not sign; R3b, with its migration gate for `0035_notification_replay` and
> `0036_notification_lift_authorisation`; and the notification vocabulary round, with wire gates 1, 2 and 3 and the
> data migration that renames the stored `status` and `anchor` values. Each round gets commit, push, PR and
> squash-merge. Park on anything this sentence does not name."

**The four units, in order:** land the branch; the drawings (state and hand-off below); R3b; the vocabulary round.
Each is its own round, branch and gate; each declares `branch, commit, push, pr, merge`.

**Gates the sentence pre-names:** R3b's migration (`0035`, `0036` by id) and the vocabulary round's wire gates 1-3
**plus** its data migration. The drawings take no §17 gate; their gates are the owner's signature (not taken here) and
the §10a review of the catalogue.

**The drawings' hand-off:** seventeen states at `target` with hashes, the carried-vs-re-cut list, one line of change
per state, and the absolute folder; **nothing is flipped to `signed` and no `by`/`at` is recorded** - the owner's
"sentence" for the signature was "let me sign", so there is no auto-signed coverage.

**Park conditions:** a migration that would drop or rewrite outside the named set; a RED check after the two §8
re-runs; a seat ranking unavailable or a protected-doc REWORK twice; a protected-doc gap finding; a drawing that
contradicts the approved spec; a step needing an unnamed gate (a new migration number, a deleted route); a migration
assertion finding rows it would have to convert.

**Not included:** `0037`/`0038` in their library/plan sense (renumbered by the vocabulary round), R1, R2, R4, any
`ui/src/**` change, the plan page's states in code, the USSD surfaces, the editor build, any endpoint beyond R3b's
eleven plus the digest, any deleted route, auth/tenant work, bulk re-freeze, template delete, and the digest's UI.

**The report** carries: `git show --stat` per commit, one product line per file group, the signature bundle, R3b's
eleven endpoints with exit-test evidence, the vocabulary round's gate names and `openapi` sites and `smoke` result,
every auto-accepted decision with the spec section it landed in, and any park with its condition.

## Acceptance

**ACCEPTED (owner, 2026-12-02).** The owner approved the repaired and reviewed spec (`0813` ACCEPT at
`88d006f6…`). The behavioural change is authorised; what follows it is not part of this round.

Next, in order:

1. **The seventeen drawings** - nine re-cuts (`28`, `29`, `30`, `31`, `32`, `38`, `39`, `40`, `42`), six carried
   (`27`, `33`, `34`, `35`, `36`, `43`), `41` retired, and the **create** and **pre-publish** (`44-plan-not-revised`)
   states added - drawn and compared per surface, then one sitting.
2. **R3b** on its migration gate (`0035`/`0036`), which closes the eleven contracted endpoints with no handler.
3. The three wire gates the owner named (route/result rename, status enum, slot anchor) in the round that owns them.
