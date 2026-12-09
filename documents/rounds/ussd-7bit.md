# Round - ussd-7bit

|                        |                                                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                 |
| Tier                   | 1 - Plan                                                                                                                                             |
| Mode                   | `unattended (auto-accept recommendations)`                                                                                                           |
| Base                   | `585e8cb`                                                                                                                                            |
| Review rounds          | 0                                                                                                                                                    |
| Gate runs in parent    | 1                                                                                                                                                    |
| Spec                   | `documents/specs/member-registrations-ussd.md` (the GSM 7-bit rule, the display glossary, the truncation paragraphs, the compact subject, the guard) |
| Workers                | `single`                                                                                                                                             |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (GSM-7 composition)`                                                                                   |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge` - pre-authorised by the owner's `go unattended`                                                            |

## Seats

| Seat   | Picked (local) | Window | Class          | Candidate                               | Basis                                                       |
| ------ | -------------- | ------ | -------------- | --------------------------------------- | ----------------------------------------------------------- |
| grill  | `2026-12-09`   | out    | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` | outside 12:00-18:00; the unit-2 frontier, `grill-me` loaded |
| spec   | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`     | the exact spec text, before the worker codes                |
| worker | `2026-12-09`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | outside the window; the worker-flash first candidate        |

## Grill

`Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1017 (out, 11:20 Wednesday 2026-12-09) - skill: grilling; grill-me read and quoted`

The owner's verb was "all yes. go unattended. ensure own worktree and branch to avoid conflicts", after the
seat asked the unit-2 frontier. The instruction names no milestone, so this record reads the authorisation as
covering this round; the next round's grill runs when the owner accepts it. Every answer below is auto-accepted
under section 17.

1. **The separator.** Recommendation: replace `·` with `-` in all six strings. **Cost:** a hyphen already
   appears inside values, so it is no longer a unique separator. **Answer: yes.**
2. **The marker.** Recommendation: `...` in `truncate()` and `truncateMessage()`, keeping the display widths.
   **Cost:** two characters of value are lost to the marker. **Answer: yes.**
3. **Dynamic values.** Recommendation: one pure `toGsm7` at the composition boundary (fold diacritics, map
   typographic punctuation, substitute `?`) applied before truncation, never to the glossary. **Cost:** names
   lose accents and non-Latin script collapses to `?`. **Answer: yes.**
4. **The budget.** Recommendation: 182/120 stay the only budgets, the guard asserts the **basic** table (not
   basic-or-extension), and 80 survives only as the explanation. **Cost:** extension characters become
   unavailable even where a provider would carry them. **Answer: yes.**
5. **The adapter.** Recommendation: `truncateMessage` transliterates, then measures, then cuts, so the 80 path
   cannot occur; the guard still fails the frame rather than relying on it. **Cost:** a second call site and a
   defence that can mask a machine bug. **Answer: yes.**
6. **One alphabet.** Recommendation: extract `GSM_BASIC`, `toGsm7`, `isGsm7` and a septet helper into one
   module, shared by `format.ts`, `adapters.ts`, `machine.ts`'s separators and `render.ts`'s SMS and USSD
   paths; `paginateUssd` measures in septets. **Cost:** the notification renderer's body changes shape and
   its pagination maths, a ripple unit 6 finishes. **Answer: yes.**
7. **The tests.** Recommendation: a third assertion in the budget guard over every state at 182 and 120, the
   same property over `renderUssd` with a non-ASCII fixture corpus, a marker test and a transliteration table
   test. **Cost:** the body property needs a corpus that actually exercises non-ASCII. **Answer: yes.**
8. **One commit for the sites.** Recommendation: the six separators, both markers, the four spec places, the
   OpenAPI description, the marker test and the backlog row close in one commit. **Cost:** a large prose-plus-
   code diff in one review. **Answer: yes.**
9. **Spec first, then the worker.** Recommendation: the spec text lands, `reviewer-pro` returns ACCEPT, the
   owner's re-approval is auto-accepted under section 17, and only then the worker codes. **Cost:** the round
   spans a review cycle and the worker idles until the text comes back. **Answer: yes.**
10. **Branch, commits and gates.** Recommendation: `chore/ussd-7bit` in its own worktree, four commits (round
    doc, spec text, code+tests, backlog closure), `verify` plus `smoke`, one PR. **Cost:** smoke is the slow
    gate and the change touches no schema. **Answer: yes.**

## Plan

**Goal.** Make every USSD frame representable in the GSM 03.38 **basic** alphabet, so the declared 182/120
budgets mean what they say and neither the UCS-2 80-character path nor the silent chip cut can occur.

**Order.** Spec text first (`documents/specs/member-registrations-ussd.md`), reviewed by `reviewer-pro`, then
the worker implements against the approved text. The spec and code do not land in one commit: the spec is its
own commit, the code and tests the next, the backlog closure the last. No protected document is written.

**Spec text.** Rewrite the provider table's 7-bit bullet from a finding into a rule; the display glossary's
truncation marker and the GSM-7 rule for dynamic values; "To the wire" and the truncation fallback paragraph;
the compact-subject example; the guard paragraph (a third assertion over every state and the body property); a
2026-12-09 change-log entry.

**Code.** `src/ussd/machine.ts` (six separators), `src/ussd/format.ts` and `src/ussd/adapters.ts` (the marker
and the transliteration), a shared alphabet module, `src/domain/notifications/render.ts` (the SMS and
`paginateUssd` paths bound to it), `src/openapi.ts` (the Nalo `MSG` description), and the tests:
`tests/unit/ussd-budget.test.ts`, `tests/unit/ussd-adapters.test.ts`, `tests/unit/notification-renderer.test.ts`,
plus a non-ASCII body fixture. `documents/backlog.md` closes the GSM-7 row with a pointer to this round.

**Non-goals.** No notification screens, no mock cut, no catalogue, no migration, no wire-contract change.

**Acceptance criteria.**

1. Every rendered USSD state at 182 and 120 is basic GSM-7 (a property test).
2. `truncate()` and `truncateMessage()` end in `...` and keep the display width.
3. Dynamic values are transliterated before truncation; a non-ASCII name/event fixture passes.
4. `renderUssd`'s body pagination uses the shared alphabet and the 120 budget.
5. The Nalo `MSG` description and the spec's four places say `...` and the basic-table rule.
6. `npm run verify` and `npm run smoke` pass.
7. The GSM-7 backlog row is closed with this round's pointer.

## Verification

| Gate        | Command                                                        | Result  |
| ----------- | -------------------------------------------------------------- | ------- |
| check-round | `npm run check-round -- --files documents/rounds/ussd-7bit.md` | pending |
| open gate   | `npm run verify:fast`                                          | pass    |
| worker gate | `npm run verify:fast` (worker)                                 | pass    |
| verify      | `npm run verify`                                               | pending |
| smoke       | `npm run smoke`                                                | pending |

gate-run 2026-12-09T11:45:14.666Z profile=fast steps=4/4 lines=4 bytes=718

## Git writes

| #   | Actor    | Verb   | Variant | Content                                                                   |
| --- | -------- | ------ | ------- | ------------------------------------------------------------------------- |
| 1   | `parent` | branch | open    | `chore/ussd-7bit` in its own worktree, from `585e8cb` - the owner's go    |
| 2   | `parent` | commit | open    | this round doc                                                            |
| 3   | `parent` | commit | close   | the spec text, after the reviewer's ACCEPT and the auto-accepted approval |
| 4   | `parent` | commit | close   | the code, tests, OpenAPI description and backlog closure                  |
| 5   | `parent` | push   | close   | the branch                                                                |
| 6   | `parent` | pr     | close   | one PR against `main`                                                     |
| 7   | `parent` | merge  | close   | squash merge after `verify`, `ui` and `ui-e2e`                            |

`git-seat-budget: 7` = 1 branch + 3 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

n/a - no drawing is cut or re-cut in this round; the copy-only separator/marker change is drawn in unit 3.

## Mock parity

**Exempt - Tier 1 copy-only.** The change alters the separators and the truncation marker (and transliterates
dynamic values), not a layout or a control. The unit-3 cut draws every state against the new copy.

## Acceptance

| Criterion                                   | Met     | Evidence | Verdict |
| ------------------------------------------- | ------- | -------- | ------- |
| 1. Every state basic GSM-7 at 182/120       | pending | -        | PARKED  |
| 2. `...` marker keeps the width             | pending | -        | PARKED  |
| 3. Dynamic values transliterated            | pending | -        | PARKED  |
| 4. `renderUssd` uses the shared alphabet    | pending | -        | PARKED  |
| 5. Spec and OpenAPI say `...` / basic table | pending | -        | PARKED  |
| 6. `verify` and `smoke` pass                | pending | -        | PARKED  |
| 7. Backlog row closed                       | pending | -        | PARKED  |

## Review

**Spec review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): REWORK.** P1 - two shipped-screen
examples still prescribed `·`; P2 - the shared alphabet module, the `renderUssd` body property and three of
the four tests were not in the spec. Fixed in the text.

**Spec confirmation (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): ACCEPT.** No remaining P1/P2/Nit; the
exact text is ready for the worker under the auto-accepted approval. The parent accepts the text as the
build contract.

## Deviations

- **The unattended instruction names no milestone.** This record reads it as covering this round; the next
  round's grill runs when the owner accepts it.
- **The owner's re-approval of the spec text is auto-accepted under section 17**, after `reviewer-pro`'s
  ACCEPT; the round doc records the reviewer's verdict and the auto-accepted basis.
- **The work is in its own worktree** (`...\worktree\bf3bc8\ussd-7bit` on `chore/ussd-7bit`), so the owner's
  other checkout is untouched.
- **Paused at the owner's 12:00 GMT instruction.** The worker's code, tests, OpenAPI snapshot and backlog
  closure are in a WIP commit on `chore/ussd-7bit`; nothing is pushed, opened or merged. The resume point is
  the branch head at 18:00 GMT, where the full `verify`/`smoke`, the parent's review and the PR chain run.
- **Degenerate cap residual.** `truncateMessage('xx', 1)` returns `...` (length 3), so a configured
  `maxMsgChars` below 3 cannot hold the marker. The spec does not settle the floor; the resume round should
  raise the config floor to 3 or define a shorter marker for a degenerate cap.
