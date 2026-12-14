# Round — flier-realignment (plan-owned designs, migration 0043)

|                        |                                                                                                                                                      |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — gates named (2026-12-11); build starts                                                                                                        |
| Base                   | `dff71ba`                                                                                                                                            |
| Tier                   | 2 — migration + wire contract + deleted public route                                                                                                 |
| Mode                   | `attended` (grill answered "all yes" 2026-12-14; spec settled 2026-12-11)                                                                            |
| Review rounds          | programme grill round 1 (Q3/Q7/Q8/Q9/Q10/Q12) + flier spec grill (2026-12-11); owner-named independent reviewer (`deepseek-v4.1-flash:8013`) pending |
| Gate runs in parent    | 1                                                                                                                                                    |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-22, N-9, FR-79/FR-80, AC-86, AC-92, FR-98 route rows)                              |
| Workers                | `single`                                                                                                                                             |
| Implementer            | worker opencode/muse-ember-1.1-free (current session, owner-directed build and integration)                                                          |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                              |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                            |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | -------------------------------------------------------------------------------- |
| worker   | `2026-12-14`   | out    | owner-directed | current session (`opencode/muse-ember-1.1-free`) | owner named the current session model as worker for this round (2026-12-14)      |
| reviewer | pending        | out    | owner-named    | `ollama-cloud/deepseek-v4.1-flash:8013`          | owner named this reviewer for this round (2026-12-14); independent of the worker |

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

## Review

Grill: programme round 1 (12 questions, owner all yes; the flier items are Q3/Q7/Q8/Q9/Q10/Q12) and the flier
realignment spec grill of 2026-12-11 (plan-owned designs, slot-identity keys, explicit-none marker, resolution order,
detach-retain, animated refusal). The independent `reviewer-pro` code review (Standards + Spec) is the gate at close;
its verdict replaces this paragraph.

Seat: consistent — the worker runs on the ranked `worker-flash` rung and the reviewer on the outside-window
`reviewer-pro` pin; no fallback needed at dispatch.

## Verification

- Baseline on the merged tree (`dff71ba`): `verify:fast` **4/4 PASS** before any flier code.

gate-run 2026-12-14T11:08:55.090Z profile=fast steps=4/4 lines=4 bytes=750

## Acceptance

Pending.
