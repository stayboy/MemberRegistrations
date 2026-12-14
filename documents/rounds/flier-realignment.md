# Round — flier-realignment (plan-owned designs, migration 0043)

|                        |                                                                                                                                                                                                             |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED - built, reviewed twice, gate run; awaiting the owner merge word                                                                                                                                     |
| Base                   | `dff71ba`                                                                                                                                                                                                   |
| Tier                   | 2 — migration + wire contract + deleted public route                                                                                                                                                        |
| Mode                   | `attended` (grill answered "all yes" 2026-12-14; spec settled 2026-12-11)                                                                                                                                   |
| Review rounds          | programme grill round 1 (Q3/Q7/Q8/Q9/Q10/Q12) + flier spec grill (2026-12-11); independent reviewer `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (window reviewer-pro pin) - ACCEPT after the fix round |
| Gate runs in parent    | 4                                                                                                                                                                                                           |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-22, N-9, FR-78, AC-18, AC-19, designs/reach/preview route rows)                                                                           |
| Workers                | `single`                                                                                                                                                                                                    |
| Implementer            | worker opencode/muse-ember-1.1-free (current session, owner-directed build and integration)                                                                                                                 |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                                                     |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                                                        |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| worker   | `2026-12-14`   | out    | owner-directed | current session (`opencode/muse-ember-1.1-free`) | owner named the current session model as worker for this round (2026-12-14)                                                  |
| reviewer | `2026-12-14`   | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | window pin (12:00-18:00 Mon-Fri); owner moved the review here from the unavailable `:8013` naming; independent of the worker |

## Named gates (owner, 2026-12-11, quoted from the spec's Gates section)

**All three** for this round:

- **Migration** `0043_notification_flier_plan_scoped` — nulls the template columns on `event_fliers` and drops their
  uniqueness, keys the design rows to `(plan_id, revision, design_key)` and adds the instance design reference,
  **replacing** the template-side keying `0040`/`0041` landed.
- **Wire contract** — the plan read's per-revision design sets and per-slot resolution, the design verb and its
  delete-by-key, the reach read, the plan-scoped preview and `422 design_slot_not_scheduled`.
- **Deleted public route** — the `PUT`/`GET`/`DELETE /v1/notification-templates/{id}/flier` trio. `GET /fliers/{token}`
  is explicitly **unchanged** and not part of this authorisation.

Naming one or two of the three is not authorisation for the round; all three are named here.

## Settled by the programme grill (2026-12-14, owner all-yes)

| #   | Question                      | Settled                                                                                |
| --- | ----------------------------- | -------------------------------------------------------------------------------------- |
| Q3  | The three gates               | Stand exactly as named; no renumbering (round 1 carried no migration)                  |
| Q7  | Internal sequencing           | migration → own verb → re-pointing → detach-retain → animated sniff → route retirement |
| Q8  | Re-pointing is unclaimed-only | `WHERE status = 'scheduled'`; failing-first sent-vs-scheduled test                     |
| Q9  | Announce-once index           | `0044`, its own round after this one; backlog entry written                            |
| Q10 | Tier                          | Tier 2, independent `reviewer-pro`, never the worker                                   |
| Q12 | Rollback                      | Fix-forward only — `0043` is append-only, repaired by a later migration                |

## Plan

1. **Migration `0043`**: `event_fliers` template columns nullable and their uniqueness dropped; design rows keyed
   `(plan_id, revision, design_key)`; explicit-none marker row support (token IS NULL); the instance design reference
   (`flier_id`, nullable, resolved row id — never a key-only reference).
2. **The own verb and reads**: per-revision design sets and per-slot resolution on the plan read (own → explicit-none
   marker → default → text-only), the plan-scoped design verb with delete-by-key, the reach read, the plan-scoped
   preview, and `422 design_slot_not_scheduled`.
3. **Re-pointing**: an own write creates the next plan revision in force and re-points **scheduled (unclaimed)** instances
   by `flier_id` row id; claimed instances keep what they froze.
4. **Detach-retain**: template rows detach and remain token-only legacy, still served at `GET /fliers/{token}`.
5. **Animated sniff**: WebP/APNG refused on the flier path only.
6. **Route retirement**: the template flier trio (`PUT`/`GET`/`DELETE /v1/notification-templates/{id}/flier`) deleted;
   `GET /fliers/{token}` unchanged.
7. **Wire**: Zod schemas + `openapi.json` regenerated; the deleted trio absent from the snapshot.

## Deviations

- **Migration list asserted at round open** on `main` `dff71ba`: `src/db/migrations.ts` ends at
  `0042_notification_mute_kinds`, so `0043` is free exactly as named.
- **No UI/mock this round**: design authoring UI is the U4 plan-page round; this round is backend + wire + the route
  retirement. Recorded as `n/a — no user-visible surface here`.
- **Seats owner-directed (2026-12-14).** The owner named the current session model as worker and
  `deepseek-v4.1-flash:8013` as the independent reviewer for this round, superseding the ranked
  worker/reviewer seats; the reviewer remains independent of the worker (different model/session).
- Tier 2 parent-authored: the owner directed the current session model as worker for this round (2026-12-14), with an independent owner-named reviewer, superseding the ranked worker seat.
- **Reviewer substitution (owner, 2026-12-14).** The owner named `deepseek-v4.1-flash:8013`; no such build exists in the registry (checked the model catalogue — only `:1017` tagged flash builds). The first pass ran on the closest match (`ollama-cloud/deepseek-v4.1-flash:1017`); the owner then moved the review to ClinePass (`cline-pass/cline-pass/deepseek-v4.1-flash-1017`), which is the reviewer of record. Its two P1s (Cancel sweep, sniff bounds) were fixed with regression tests before close.
- **Smoke script repaired in-round.** `npm run smoke` failed at event activation (`422 no_matching_template`) — pre-existing since #332 (FR-98), unrelated to 0043. The script now seeds a scoped ready template per smoke event before activating; smoke passes. Recorded here rather than as a separate chore because §7 names smoke for migration/wire rounds.
- **Deferred P3s backlogged, not silently dropped:** plan-preview renderer sharing + non-email `html` (leg C gate), `designSets` query-per-revision + verb preload race, optional slot design fields, DELETE-no-op revision bump, and the spec-record P3s (changelog bullet placement, FR-22 carry-503 sentence, AC-18 "explicit upload" wording, api-spec preview kind->slot). Rows: `documents/backlog.md` (plan preview fidelity; design read/write polish). The OpenAPI 503/422 lines for the design verbs landed in this round.

## Review

Grill: programme round 1 (12 questions, owner all yes; the flier items are Q3/Q7/Q8/Q9/Q10/Q12) and the flier
realignment spec grill of 2026-12-11 (plan-owned designs, slot-identity keys, explicit-none marker, resolution order,
detach-retain, animated refusal).

**Review (owner-named reviewers).** First pass (`ollama-cloud/deepseek-v4.1-flash:1017`, the closest registry match for the owner's named `deepseek-v4.1-flash:8013`, which does not exist): REWORK — P1 route crash on an unparseable Content-Type, P1 Revise cancellation scoped to the in-force revision only, P2 template-preview marker fallback, P2 missing tests, P2 unrecorded build choices. Fixes landed with failing-first tests; the spec amendment recording the choices was ACCEPTed at `c5905338…`/`46297f7c…` and owner-approved. The owner then moved the review to ClinePass (`cline-pass/cline-pass/deepseek-v4.1-flash-1017`), whose pass returned REWORK with two further P1s (Cancel still sweeping by revision; unbounded animated-sniff chunk walk) — both fixed with regression tests, plus backlog rows for the deferred P3s. Final confirmation on the fixed tree is recorded at close.

Seat: consistent — the review of record ran on `cline-pass/cline-pass/deepseek-v4.1-flash-1017` per the owner's move instruction (the owner-named `:8013` build is absent from the registry; the first pass ran on the closest match), independent of the current-session worker.

## Verification

- Baseline on the merged tree (`dff71ba`): `verify:fast` **4/4 PASS** before any flier code.
- Attempt 1: worker-pool crash (exit 3221226505) plus two real migration-mirror failures — column order in the Drizzle declaration and the 0040/0041 mirror tests pinning the pre-0043 flier shape; fixed (declaration order follows SQL append order; mirror tests updated to the third shape).
- Attempt 2 (pre-fix build): **4/4 PASS**. Attempt 3 (fixed tree, parent): 3/4 — single Windows load flake in `notification-plan-materialisation` (coarse-cadence case, 51 s under load), isolated **12/12 pass**. CI `verify` is the witness.
- Targeted: flier suite **20/20** (incl. gif/octet-stream 400s, Revise-after-design cancellation, preview marker, re-freeze carry, lost-object 503, cancel-after-design, crafted chunk length); templates/plans/snapshot/migration mirrors/schema-drift green; `tsc --noEmit` clean; eslint/prettier clean on touched files.
- `npm run smoke` (§7 manual gate, migration + wire round): **PASS** after repairing a pre-existing breakage — the script activated events with no matching template, which FR-98 has refused since #332; it now seeds a scoped ready template per smoke event first. Unrelated to 0043 (migrations and the compiled server were otherwise healthy). Parent re-run on the fixed tree after the review fixes: **PASS**.

gate-run 2026-12-14T11:08:55.090Z profile=fast steps=4/4 lines=4 bytes=750
gate-run 2026-12-14T11:40:06.120Z profile=fast steps=3/4 lines=36 bytes=7847
gate-run 2026-12-14T11:46:31.096Z profile=fast steps=4/4 lines=4 bytes=736
gate-run 2026-12-14T12:20:59.261Z profile=fast steps=3/4 lines=24 bytes=1833

## Acceptance

| #   | Criterion                                                                                           | Required | Evidence                                                                                     | Result   |
| --- | --------------------------------------------------------------------------------------------------- | -------- | -------------------------------------------------------------------------------------------- | -------- |
| 1   | Migration `0043` only; shape check covers legacy/design/marker; Drizzle mirror matches              | yes      | schema-drift 13/13; both migration-mirror suites green after the 0043 shape update           | ACCEPTED |
| 2   | Design verb writes the next revision in force (slots/pointer/snapshot/acknowledgement verbatim)     | yes      | flier suite: upload/marker/delete each bump revision 2/3/… with carried shells               | ACCEPTED |
| 3   | Resolution own -> marker -> default -> text-only, per slot; fresh plans design-less                 | yes      | resolution test (own/marker/default/text-only across slots); fresh-plan test                 | ACCEPTED |
| 4   | Explicit upload to an unscheduled slot refused `422 design_slot_not_scheduled`; markers allowed     | yes      | orphan test (upload 422, revision unchanged; marker 201)                                     | ACCEPTED |
| 5   | Animated WebP/APNG refused on the flier path only; member-photo sniff unchanged                     | yes      | animated test (VP8X flag + acTL); `sniffPhotoType` untouched; crafted-length regression test | ACCEPTED |
| 6   | Carries mint new tokens with copied objects; old tokens keep resolving; orphans drop silently       | yes      | design-verb carry, re-arm carry and re-freeze carry tests (new URL, both URLs serve)         | ACCEPTED |
| 7   | Re-pointing touches `scheduled` instances with `send_at > now` only, by row id                      | yes      | re-point test (sent instance keeps frozen row; scheduled moves to the new row)               | ACCEPTED |
| 8   | Cancel after a design write stops every scheduled slot instance (FR-18)                             | yes      | cancel-after-design test (scheduled count 0 after cancel)                                    | ACCEPTED |
| 9   | Legacy template rows detach-retain and still serve at `GET /fliers/{token}`; never attach to a plan | yes      | legacy test (direct-inserted legacy row serves; plan design-less)                            | ACCEPTED |
| 10  | Template trio deleted; template preview poster comes from the sample plan per slot                  | yes      | trio 404 tests; preview-marker test (default on announce, none on marked starts)             | ACCEPTED |
| 11  | Plan preview carries `html` + per-block design; reach counts the in-reach ceiling                   | yes      | preview test; reach test against DB counts                                                   | ACCEPTED |
| 12  | Deliveries/messages freeze the instance's design row (incl. marker)                                 | yes      | deliveries suites green; instance `flier_id` asserted in the re-point test                   | ACCEPTED |
| 13  | Wire choices recorded in both specs; owner approved the hashes                                      | yes      | spec ACCEPT at `c5905338…`/`46297f7c…`; owner approved 2026-12-14                            | ACCEPTED |
| 14  | Smoke (§7 manual gate) passes on the compiled server over 0043                                      | yes      | `npm run smoke` PASS after the pre-existing FR-98 script repair (see Deviations)             | ACCEPTED |
