# Round — notifications-change-authoring

|                        |                                                                                                                                          |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                     |
| Tier                   | 2                                                                                                                                        |
| Mode                   | `attended`                                                                                                                               |
| Base                   | `59fcf28`                                                                                                                                |
| Review rounds          | 1                                                                                                                                        |
| Gate runs in parent    | 1                                                                                                                                        |
| Spec                   | `documents/specs/notification-change-authoring.md` (folded into the notifications, events and UI specs)                                  |
| Workers                | `single`                                                                                                                                 |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (fold and integration); worker ollama-cloud/deepseek-v4.1-flash:1017 (notifications fold)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                        |

**Approved:** owner, 2026-12-03, approving the amended spec and naming this round's four gates — the
notice/reasons/instance **migration** (superseding `notifications-change-kind`), the **composer wire**, the
**events wire** and the **reason editor** UI surface. The approval covers this round only; commit, push, PR and
merge remain separate instructions.

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | ------------------------------------ |
| grill 1  | `2026-12-03`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` answered | 08:50, outside 12:00-18:00           |
| grill 2  | `2026-12-03`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` answered | outside window                       |
| grill 3  | `2026-12-03`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` answered | outside window                       |
| grill 4  | `2026-12-03`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` answered | outside window                       |
| grill 5  | `2026-12-03`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` answered | outside window                       |
| worker   | `2026-12-03`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` answered | outside window                       |
| reviewer | `2026-12-03`   | out    | `reviewer`     | `ollama-cloud/deepseek-v4-pro:0813` answered     | §10a first choice outside the window |

## Grill

Grill seat: `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (outside window) - skill: `grill-me` -> `grilling`

Five seat-derived rounds decided this feature. The earlier cancellation round is in `## Deviations`.

### Round 1 - the change-notice draft (7)

1. Move/postpone patterns -> cut from v1; cost: the move ask waits for the events round, two seeds drop.
2. Two cancel doors share one write -> one notification seam on the occurrence route only; cost: a server-to-server caller can still leave reminders until the move round.
3. Which date's audience -> `occurrence_date` required on every notice, `422 occurrence_not_found`; cost: the composer asks which date.
4. Four inherited behaviours -> cadence early return, every send mode bypassed, retry allowed, replay refused; cost: one branch, two tests.
5. "Sent" is fanned out, not delivered -> keep the state, show per-channel counts, skip only undispatched deliveries; cost: counts on the read, one race test.
6. A reason cannot fill a WhatsApp template -> each reason carries the template and its parameter map; cost: the reason editor grows a WhatsApp column.
7. The fold and which migration -> new FR-19/FR-83, withdraw FR-95, the notice migration supersedes `notifications-change-kind`; cost: ~15 clauses and six drawings.

### Round 2 - the amended draft (9)

1. Document, not a resolved string -> store the validated document per channel, render per member; cost: body columns become documents.
2. The sweep vs the notice -> `change_notice_id is null`, cut the event-anchored extension; cost: a one-off's event-anchored announce can still send after its date is cancelled.
3. One column cannot hold a code and a note -> `cancellation_code` beside `cancellation_reason`, first writer wins; cost: one column, one read field.
4. The stop-kind caller -> writes the live suppression and cancels rows in one transaction, irreversible; cost: a mis-click on a live control is permanent.
5. The reason catalogue has no home -> own table, routes and editor under Notifications; cost: a new page, drawing and claim.
6. One cancel contract -> idempotent `200` on the same note, the exception route refuses; cost: an events wire gate.
7. Who receives -> recipients at the send instant; cost: an FR-6 exception and three tests.
8. Double send -> the draft id is the idempotency key; cost: one column and index.
9. `change` survives in fifteen places -> sweep every site; cost: the largest bookkeeping item in the round.

### Round 3 - the inheritance and the speed proposals (6)

1. The inbox is a render -> retire the `ussd` override and validate both caps together; cost: `ussd` leaves the content enum.
2. WhatsApp inherits the resolver, not the atoms -> explicit name-to-slot map, positional names refused on a reason; cost: one refusal code.
3. "Received by all" cannot be one number -> copies and deliveries readout with the joiner delta; cost: a three-part readout.
4. A venue change has no date -> cut it to the backlog; cost: narrows Decided #8.
5. The timing control must state its act -> the next future instant, the tick, the cap; cost: a send-policy rule and its test.
6. Six proposals -> keep 1, 2, 3, 5, 6; cut 4; cost: the table below.

### Round 4 - the mock cuts (8)

1. What may enter the catalogue before the fold -> wave 0 only, sketches uncatalogued; cost: nothing signable until the fold.
2. Wave 0 is two states -> re-cut `02`, cut `27`, remove the dangling key; cost: `02` loses its signature.
3. The composer's surface -> a page (owner overruled: a dialog); cost: `31`'s lineage changes.
4. Two composer states, not three -> no drawing for the replace confirmation, a provisional count; cost: an unseen confirmation.
5. One round, reasons first -> yes; cost: two wire gates in one round.
6. Template content joins the wave -> `48` retires, `46`/`47` reshape, `39`/`40` lose the Change row; cost: a nine-state wave.
7. `28` -> one cut, two cancelled dates, notices in the Change notice section; cost: a denser page.
8. The fifth submenu item -> add Reasons, re-capture the sidebars; cost: a second approved spec amended.

### Round 5 - the dialog's composition model (8)

1. Is the merged message editable -> only the reason sentence; a per-channel takeover is a recorded deviation; cost: one more control.
2. Must every body carry `{{reason}}` -> yes, refused at save, empty refused; cost: a reason is phrased round the placeholder.
3. The sentence's contract -> an opaque value, never re-scanned, capped against the merged body; cost: no braces, a conservative cap.
4. Whose values the dialog renders -> FR-16's sample recipient; cost: no real name in the preview.
5. From scratch -> one body plus a subject and the WhatsApp picker; cost: a new defaults key.
6. What the draft read returns -> a write returning a draft id and `composeEtag`, the draft id is the key; cost: a stored draft.
7. Does the note become the sentence -> no prefill, shown read-only; cost: one more typing step.
8. A queued notice -> refused after the occurrence start, a plan cancel names it; cost: a send-policy read.

### Round 6 - the close-out (6)

Seat attested: called the Skill tool with `grill-me`, received the delegation, loaded `grilling`; the frontier is its own.

1. Which content model is in force -> keep the folded per-channel model for **slots**, confine one body to notices and reasons; cost: the slot reshape and the `ussd` retirement become their own template-content round.
2. Does the drawing wave land before the commit -> one wave: 31 with the channel-takeover control over the current shell, 32 over the same shell, 39/40 without the Change row; cost: three recuts and one catalogue re-pin.
3. Is the plan's Cancel confirmation a new drawing -> add `55-plan-cancel`, claimed target; cost: one drawing and claim.
4. Cut the cancelled-plan third state -> cut it; cost: none.
5. Record pass before the commit, commit split in two -> fix the five stale rows, commit the specs and round doc, then commit the recut wave; cost: one extra review cycle.
6. Build as two rounds, gates re-named -> A the migration and events wire, B the composer wire and the reason editor; cost: one extra round and approval.

**Owner amendments after the rounds:** the composer is a **dialog**, not a page; the channel renders are a **switchable panel**; reasons are officer-defined with a channel-complete template; the notice goes to **everyone**.

## Plan

- **Goal:** a cancelled date stops its notifications in the same act, and an officer composes one change notice from a reason template or from scratch.
- **Scope:** the notification sweep, the composer, the reason catalogue, the plan page's cancelled rows and rail line, and the events cancel contract.
- **Wizard criterion:** a stepper is a **one-sitting task that assembles one record in one act**, where a later step
  needs the earlier step's answers but not its screen. It is a **reserved shape**, argued per use, one image per step.
  Applied: the reason editor is a wizard because the body is the input every later step inherits; `45` and
  `39`/`40` are not, because the content is written against the schedule in view and the save is a resumable draft;
  `28` and `29` are not flows at all. `31` was **not** a wizard when this round opened, on the ground that the
  channel renders must be compared side by side; the owner reversed that on 2026-12-04 - "what each channel sends
  is the question" - and it is now **Why -> Content -> Review and send**, with the panes inside Content and, being a
  dialog, a **vertical stepper on a left rail**, because the
  content is not four different contents: SMS and the inbox share one body, email adds a subject, and only WhatsApp
  authors its own binding. The footer keeps **Cancel** at the far left with Previous/Next bottom-right (owner, 2026-12-04), against the seat recommendation to move Cancel into the right cluster; the signed drawings stand unchanged.
- **Expected files:** `documents/specs/notification-change-authoring.md` (folded), the notifications, events and UI specs; the v2-events catalogue; the drawings.
- **Acceptance:**
  1. FR-19, FR-83, FR-94, FR-95 (withdrawn), FR-96, FR-92 and FR-18 folded and reviewed.
  2. `change` gone from every content-kind site; the instance kind survives.
  3. AC-13, AC-88, AC-92, AC-104 and EC-2 agree with their clauses.
  4. The events FR-4a and route table agree with FR-96.
  5. UI AC-62 and the navigation map agree with FR-83 and the fifth submenu item.
  6. The Gates name the four gates.
  7. Wave 0 drawn and claimed; `02` signed, `27` target.
  8. The composer and reason sketches exist, uncatalogued.

## Verification

| Gate                                | Command                                                                                                                       | Result                     |
| ----------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| Format                              | `npx prettier --check` on the four specs and the catalogue                                                                    | pass                       |
| Mock claims                         | `npx vitest run tests/meta/mock-claims.test.ts`                                                                               | 77/77                      |
| Protected docs                      | `npx vitest run tests/meta/protected-doc-review.test.ts`                                                                      | 7/7                        |
| Mock shell (events)                 | `node scripts/mock/shell-check.mjs v2-events`                                                                                 | 27/27                      |
| Mock shell (notifications)          | `node scripts/mock/shell-check.mjs notifications`                                                                             | 25/25                      |
| Spec review (Standards and Spec)    | reviewer `deepseek-v4-pro 0813`                                                                                               | ACCEPT after one REWORK    |
| Migration 0035 and its mirror       | `npm run smoke`; `npx vitest run tests/db/event-notifications-migration.test.ts tests/db/notification-send-migration.test.ts` | PASS; 15 passed, 3 skipped |
| Build A: occurrence cancel (§FR-96) | `npx vitest run tests/api/notification-occurrence-cancel.test.ts`                                                             | 4/4                        |
| Build A: events cancel wire         | `npx vitest run tests/api/events-write.test.ts`                                                                               | pass                       |

gate-run 2026-12-03T22:59:40.789Z profile=fast steps=4/4 lines=4 bytes=702
gate-run 2026-12-04T07:53:32.283Z profile=fast steps=4/4 lines=4 bytes=904

## Git writes

| Brief | Actor    | Verb   | Variant                           | Reason                                                                                                              |
| ----- | -------- | ------ | --------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | commit | n/a - both git seats denied shell | `c213773` - the specs, the authoring spec, the round doc, the ledger row, the backlog, the catalogue and its record |
| 2     | `parent` | commit | n/a - same                        | `f3ba16a` - the wave, `55`, FR-18's reason, the corrected notes, the catalogue and record re-pinned                 |
| 3     | `parent` | commit | n/a - same                        | `0035_change_notice_and_cancellation` and its Drizzle mirror - build A's first increment                            |
| 4     | parent   | commit | n/a - same                        | 287f56 - the events wire, the instance read, the sweep, the OpenAPI regen and the tests                             |

## Mock sign-off

| Surface             | Mock                                                  | Capture | sha256      | Signer | Date       | Verdict                 |
| ------------------- | ----------------------------------------------------- | ------- | ----------- | ------ | ---------- | ----------------------- |
| Active event detail | `mockups/v2-events/02-event-detail.png`               | -       | `72810299…` | owner  | 2026-12-03 | signed                  |
| Cancel confirmation | `mockups/v2-events/27-cancel-occurrence.png`          | -       | `8872019b.` | -      | -          | target - signature void |
| Plan page (notices) | `mockups/notifications/28-notification-plan-page.png` | -       | `65d8613f.` | -      | -          | target                  |

| Surface                  | Mock                                                              | Capture | sha256      | Signer | Date | Verdict |
| ------------------------ | ----------------------------------------------------------------- | ------- | ----------- | ------ | ---- | ------- |
| Composer dialog          | `mockups/notifications/31-notification-change-notice.png`         | -       | `e981f0d0.` | -      | -    | target  |
| Composer from scratch    | `mockups/notifications/32-notification-change-notice-scratch.png` | -       | `2151c6b5.` | -      | -    | target  |
| Change reasons           | `mockups/notifications/50-change-reasons.png`                     | -       | `6a4c824a.` | -      | -    | target  |
| Reason editor (step 1)   | mockups/notifications/51-change-reason-editor.png                 | -       | cafe6157.   | -      | -    | target  |
| Reason editor (email)    | mockups/notifications/52-change-reason-email.png                  | -       | 4d62fa32.   | -      | -    | target  |
| Reason editor (WhatsApp) | mockups/notifications/53-change-reason-whatsapp.png               | -       | 70a3f544.   | -      | -    | target  |
| Reason editor (review)   | mockups/notifications/54-change-reason-review.png                 | -       | e7589229.   | -      | -    | target  |

## Mock parity

| State                  | mock.sha256 | Capture (baseline path) | Capture hash | Mechanism | Verdict                                                 |
| ---------------------- | ----------- | ----------------------- | ------------ | --------- | ------------------------------------------------------- |
| `02-event-detail`      | `72810299…` | -                       | -            | -         | never compared — the notifications surface is not built |
| `27-cancel-occurrence` | `8872019b…` | -                       | -            | -         | never compared — the surface is not built               |

| `31-notification-change-notice` | `e981f0d0.` | - | - | - | never compared - the surface is not built |
| `32-notification-change-notice-scratch` | `2151c6b5.` | - | - | - | never compared - the surface is not built |
| `50-change-reasons` | `6a4c824a.` | - | - | - | never compared - the surface is not built |
| `51-change-reason-editor` | `cafe6157.` | - | - | - | never compared - the surface is not built |

## Review

Standards: **PASS** — the reviewer accepted the fold after one REWORK (the sub-nav count and the changelog markers) and the catalogue wave after two, and confirmed the final recut. Its findings and attestations are quoted in the Grill and Acceptance sections.

Spec: **PASS** — every settled answer is folded, the drawn states match the amended AC-92/N-12/N-14/AC-104, and the claims are re-quoted to the current text.

Seat: consistent — the Implementer row's parent/worker split matches the dispatches recorded under Seats.

## Acceptance

| Criterion                | Verdict  | Evidence                                                                                            |
| ------------------------ | -------- | --------------------------------------------------------------------------------------------------- |
| Fold reviewed            | ACCEPTED | reviewer `deepseek-v4-pro 0813`, one REWORK then ACCEPT at `6de6c242…`                              |
| `change` swept           | ACCEPTED | notifications spec, FR-54/67/68/70/88/94/95, appendix                                               |
| Events and UI agree      | ACCEPTED | events FR-4a; UI AC-62 and the navigation map                                                       |
| Wave 0 drawn and claimed | ACCEPTED | `02` signed by the owner 2026-12-03; `27` is `target` and awaits a signature; catalogue `a6a549af…` |
| Sketches                 | ACCEPTED | `mockups/notifications/_draft/`                                                                     |

## Deviations

- **The branch-first rule was breached.** The round doc was written and recut across many draws before the branch
  carried it; commit 1 is the first commit and includes the round doc, the specs and the backlog.

- **The first cancellation round was not a grill.** Its seat attested that the ten questions were the parent's brief
  reworded, so under AGENTS.md §2 it records as the owner's frontier relayed, not a `grill-flash` round. Its findings
  (the unreachable delivery clause, the notice that could not name a date, the phantom un-cancel) were still verified
  by the seat and stand.
- **The venue-change notice is deferred**, narrowing Decided #8; recorded in `documents/backlog.md`.
- **No commit, push, PR or merge** has been authorised for this round.
