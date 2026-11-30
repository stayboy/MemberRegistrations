# Round - event-notifications-assignment-per-kind

|                        |                                                               |
| ---------------------- | ------------------------------------------------------------- |
| Status                 | CLOSED - approved 2026-11-30; merged                          |
| Tier                   | 2 - Reviewed                                                  |
| Mode                   | `attended`                                                    |
| Base                   | `86da995`                                                     |
| Review rounds          | 0                                                             |
| Gate runs in parent    | 0                                                             |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` |
| Workers                | `single`                                                      |
| Implementer            | worker cline-pass/deepseek-v4.1-flash-1017 (spec amendment)   |
| Verbs this round needs | `commit`; `push` and `pr`; `merge`                            |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                             |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------ | --------------------------------------------------------------------------------- |
| worker-flash | `2026-11-30`   | out    | `worker-flash` | `cline-pass/deepseek-v4.1-flash-1017` - answered | ollama-cloud out of credits, `ref d7de6985`                                       |
| grill-flash  | `2026-11-30`   | out    | `grill-flash`  | `cline-pass/deepseek-v4.1-flash-1017` - answered | ollama-cloud out of credits                                                       |
| reviewer-pro | `2026-11-30`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` - answered   | first choice; the credit error of 2026-11-29 had cleared by the time of the probe |

## Git budget

git-seat-budget: 3

One commit, one push, one PR. Branch `feat/notifications-assignment-per-kind` off `main` at `86da995`.

## Grill

Two rounds on the `grill-flash` seat, both answered **"all as recommended"**.

**Round one - the freeze.** The owner doubted "a plan pins a revision". The seat priced it and found the pin doing two jobs: reproducibility and stability.

1. **Freeze or follow?** Freeze: a published plan keeps its revision.
   **Recommendation:** keep the freeze. **Cost:** adoption needs a re-freeze; following costs history, replay and any guarantee that what was previewed is what sends.
2. **Make adoption a click.** A re-freeze whose only change is the revision moves no instance.
   **Recommendation:** add it. **Cost:** one FR, one route, one AC, a zero-diff branch in the acknowledgement logic.
3. **If it followed, where is the version recorded?** On the message only, guardian deliveries (null `message_id`) lose it; on the delivery only, the inbox body loses it.
   **Recommendation:** both, never rendered text. **Cost:** four columns, two foreign keys, provenance writes per recipient.
4. **Do budgets and the allowlist stay at publish?** At save the audience is unknown, so the SMS cap cannot be checked there.
   **Recommendation:** stay at publish, plus a save-time pre-check. **Cost:** a new refusal code, a reference-count read, a residual SMS hole.
5. **What does `template_required` mean without a freeze?** A **named** template per channel with recipients, plus `ussd`.
   **Recommendation:** yes, and `no_template` keeps its meaning. **Cost:** one code; a second `no_template` case needs an AC.
6. **Do replay and the failure report read the recorded revision?** The guardian replay is permitted deliberately and has no message row.
   **Recommendation:** read it, refuse when absent. **Cost:** a seventh refusal, an unknown-provenance state.
7. **If content followed, why do slots stay frozen?**
   **Recommendation:** keep the asymmetry and justify it - a moved instant is a promise, a rendered sentence is a rendition. **Cost:** a plan-detail marker and a mock state.
8. **Confine a following model to the assigned template.**
   **Recommendation:** yes. **Cost:** rules out the broadest model; the saving stays one `int` and one FK.
9. **Change it now or later?**
   **Recommendation:** now. **Cost:** one review round and a re-approval, against unreconstructable data later.
10. **The word.** "Pin" carries both the choice and the freeze.
    **Recommendation:** retire it for assignment / frozen revision / re-freeze. **Cost:** a sweep of ~99 lines.

**Round two - per-slot text and placeholders.** The owner's example has three different sentences at three moments.

11. **Which model?** One body plus variables; per-kind bodies; one template per `(channel, kind)`; composition.
    **Recommendation:** per-kind bodies, four templates still. **Cost:** N-7 and FR-54 restated, a kind selector, one resolution step.
12. **Where the map lives?** Generalise `whatsapp_kinds` into `kind_bodies`, default body in the existing columns.
    **Recommendation:** yes. **Cost:** three constraints, one validator branch per shape, a wire type that is free now.
13. **A kind with no variant?**
    **Recommendation:** fall back to `default`; never across kinds; never refuse. **Cost:** one branch and a preview line.
14. **Does `daysToGo` join the set?**
    **Recommendation:** yes, closed and code-defined. **Cost:** one atom, one context field, per-renderer tests.
15. **`daysToGo`'s semantics.** Occurrence anchor, floored whole days, series timezone else UTC, `0` today, empty after, plural-correct.
    **Recommendation:** yes. **Cost:** one rule and a test per edge.
16. **How do "2 weeks" and "3 days" differ if both are reminders?** A slot chooses its variant, `body_key` defaulting to its kind.
    **Recommendation:** variants chosen by the slot. **Cost:** `body_key` on pattern and plan slots, a per-slot selector, preview per slot, `body_key -> kind -> default`.
17. **Budgets and preview with four bodies per channel?**
    **Recommendation:** validate every authored body; preview per kind. **Cost:** FR-16 and AC-66 rewritten, a larger payload.
18. **Which names ship?** `reminderNumber`, `reminderCount`, `weekday`, `occurrenceDate`, `eventEndDate`; `kindName` out; positional counts of instances deferred.
    **Recommendation:** as listed. **Cost:** each name is a closed-set amendment, a validator entry, a WhatsApp eligibility check and a fixture; `eventEndDate` closes a real hole.
19. **Counts per occurrence or per plan?**
    **Recommendation:** the slot's own anchor frame, so a weekly run-up restarts at 1. **Cost:** one sentence, a test per anchor family.
20. **Scheduled or sent?**
    **Recommendation:** scheduled - a cadence filter must not change any member's text. **Cost:** zero; it is the cheaper branch.
21. **Rank by resolved instant or sort order?**
    **Recommendation:** `send_at`, tie-broken by `sort_order`. **Cost:** one comparator, one test.
22. **Where do the counters live?**
    **Recommendation:** `notification_plan_slots`, not the instance - an unchanged instant keeps its instance row and could disagree. **Cost:** two columns and a resolver change, and a migration gate.
23. **Ordinal or cardinal?**
    **Recommendation:** cardinal - `4`, not `4th`. **Cost:** a formatting function; a built-in ordinal is a later name.
24. **Empty or refused where a name has no value?**
    **Recommendation:** empty, with the palette filtered by kind. **Cost:** a palette filter and four tests.
25. **Leave a seam for per-event user-defined variables?**
    **Recommendation:** keep the set closed, record the registry shape with `scope`, and forbid four things that would foreclose it. **Cost:** a field, an indirection, a paragraph - no behaviour change.
26. **Which slot does a preview use?**
    **Recommendation:** the kind's real slot, with its stored position. **Cost:** a slot lookup in an existing handler.

## Plan

**Goal.** One behavioural amendment carrying the freeze decision, the per-kind model and the variable set, before any migration is written. Spec only.

1. **Vocabulary.** Retire "pin" for assignment / frozen revision / re-freeze, everywhere it survives.
2. **Re-freeze.** One action, `revision + 1`, no instance moves, no acknowledgement, FR-63 and its route.
3. **Per-kind bodies.** `kind_bodies` on the revision, default in the existing columns, channel-shaped payloads, fallback to default.
4. **Slot-chosen variants.** `body_key` on pattern and plan slots; `body_key -> kind -> default`.
5. **Variables.** Six new names with their semantics, the anchor frame, the scheduled basis, cardinal numerals and the empty rule.
6. **Storage and preview.** Counter columns on `notification_plan_slots`; preview per kind against the kind's real slot.
7. **The seam.** A registry with `scope`, closed in v1, and the four must-nots.
8. **Backlog.** The user-defined named variables feature, the built-in ordinal, and date-atom localisation.

**Out of scope.** Any migration, handler, test, mock or contract.

## Verification

| Gate      | Command               | Result |
| --------- | --------------------- | ------ |
| Format    | `npm run verify:fast` | pass   |
| Lint      | `npm run verify:fast` | pass   |
| Typecheck | `npm run verify:fast` | pass   |
| Test      | `npm run verify:fast` | pass   |

gate-run 2026-11-30T11:35:43.396Z profile=fast steps=4/4 lines=4 bytes=905

One test failed under load on the first run: `tests/api/ussd.test.ts` > "officer_required and writes no pledge when the
member has no shepherd", with the file taking 22.8s. It passed in isolation in 5.38s and the suite passed on the second
run - this round's one re-run under AGENTS §8. No code changed here; the failure is the known load flake.

## Review

Seat: `ollama-cloud/deepseek-v4-pro:0813` - the policy's first-choice reviewer, answered.

**Verdict: ACCEPT**, with five P2 findings and no P1. It read the whole working tree (2283 lines) and could not run
`git diff` (shell denied), so it judged the amendment against the seventh-round changelog entry rather than a line
diff - stated in its own reply.

| Finding                                                                                                                   | Fixed by                                                          |
| ------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| P2 "empty, never refused" (N-7 ~493) could read as _a missing body variant renders empty_, contradicting EC-24's fallback | reworded: the **variable** renders empty, the body falls back     |
| P2 WhatsApp's `kind_bodies` need not carry a `default`, so the fallback has nothing to fall to                            | the check now requires `default` on WhatsApp                      |
| P2 email variants require only `subject` + `body_json`, while FR-13 promises a plain-text alternative                     | each email variant carries its own alternative, generated on save |
| P2 the preview shows one block per kind, so five reminders show only "1 of 5"                                             | one block per **slot** of the kind, each with its own position    |
| P3 the counting frame is per occurrence while the counters are one value per slot                                         | the reconciliation (offset-stable ranking) is now stated          |

**Correcting the record.** Earlier in this round the seat was recorded as unreachable "out of weekly credits". That came
from one error message on 2026-11-29 and was carried forward without a probe; the same model answered on 2026-11-30. The
honest form is "observed unavailable on 2026-11-29, answered on 2026-11-30", not "unavailable". The planned override and
the planned outage note are withdrawn with this correction.

**Confirmation read** - the same seat, on the bytes after the fix pass. It returned **REWORK** on one P1: my fix landed
in FR-16 and N-7 but left **AC-66** and the **preview route row** still saying "one block per kind" - and AC-66 is the
criterion a test would be written from. Both were fixed, with its P3 (the `body_text?` reading), and the targeted
confirmation returned **ACCEPT**:

> "Lines 1689, 1241, and 1342 all now say one block per channel per **slot** carrying the slot's stored position
> ("1 of 5" through "5 of 5", `body_key` previews the chosen variant), no "per kind" describes the preview's block
> count anywhere, and line 455's `?` is explicitly _input_ optionality ... consistent with the non-null email checks."

The lesson for this round: the first fix pass repaired the places I remembered rather than sweeping for the claim, and
"one block per kind" stood in four places while two were changed.

## Git writes

| Brief | Actor  | Verb   | Variant | Reason                  |
| ----- | ------ | ------ | ------- | ----------------------- |
| 1     | parent | commit | direct  | attended; the amendment |
| 2     | parent | push   | direct  | the round's branch      |
| 3     | parent | pr     | direct  | `--base main`           |
| 4     | parent | merge  | direct  | squash, delete, pull    |

## Mock sign-off

No mock is cut or changed here. The per-kind model adds a kind selector to four editors and a per-slot text choice to the plan form, and the variable set adds a palette; all of that is drawn in the UI round, which re-cuts states 27-30 and signs them before its first code commit (§14).

## Acceptance

| Criterion                                          | Met | Evidence                                                                                       |
| -------------------------------------------------- | --- | ---------------------------------------------------------------------------------------------- |
| "pin" survives nowhere in the spec                 | yes | 4 survivors, all unrelated: the retirement note, pg-boss v10 "pinned", the catalogue "sha pin" |
| The freeze and the re-freeze action are declared   | yes | Vocabulary; FR-63; AC-78; the re-freeze route                                                  |
| Per-kind bodies and the default fallback are legal | yes | N-7 "The formats"; N-14 `kind_bodies` and its checks; EC-24                                    |
| A slot can choose its variant                      | yes | `body_key` on both slot tables; `body_key -> kind -> default`                                  |
| The six variables carry their semantics            | yes | N-7 bullets; FR-14; AC-66                                                                      |
| The anchor frame and scheduled basis are stated    | yes | N-7 counting-frame and basis bullets                                                           |
| The seam is stated with its must-nots              | yes | FR-14 `resolveVariable` and `scope`; Out of Scope                                              |
| The counter columns and their gate are declared    | yes | `position_in_kind`/`kind_count`; Gates names the migration                                     |
| The backlog carries the user-defined variables     | yes | three backlog rows: named variables, ordinal, date localisation                                |
| The owner re-approved the amended text             | yes | owner, 2026-11-30, after the confirmation read                                                 |
| No protected document changes                      | yes | `git status`: the spec, the backlog and this doc only                                          |

## Deviations

- **Mode is attended.** The owner answered both grill rounds directly ("all as recommended"); the previous round's `go on unattended` named no milestone, so it does not carry into this one.
- **The reviewer seat answered, and the earlier "unreachable" record was withdrawn.** The 2026-11-29 credit error was
  treated as a standing state without re-probing; `0813` answered on 2026-11-30 and returned ACCEPT with five P2
  findings, now fixed. Two consequences: no owner override is needed, and the "record the outage" backlog row is not
  written. The lesson is the parent's: an error observed once is a data point, not a state.
