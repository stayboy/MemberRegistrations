# Round - occurrence-media-engine (build round 1 of 3: data, API, shared fan-out/metering, member read, /m route)

|                        |                                                                                                                                        |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — slice implemented, gates green, Tier 2 + auth/visibility/security review ACCEPT (2026-12-23); owner push/pr/merge words pending |
| Tier                   | 2 — migration + wire contract + auth/visibility/security + independent review                                                          |
| Mode                   | `attended` (gates named by the owner's word; verbs wait for separate words)                                                            |
| Base                   | `d2701ba` (merged `main` after PR #392)                                                                                                |
| Review rounds          | 1 (spec review of `member-registrations-event-occurrence-media.md`; §2 ACCEPT on `mistral-large-4`; owner approved 2026-12-23)         |
| Gate runs in parent    | 1                                                                                                                                      |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (APPROVED 2026-12-23)                                                 |
| Workers                | `single`                                                                                                                               |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1214 (slice, peak); parent ollama-cloud/deepseek-v4.1-flash:1214 (integration)        |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                      |

Worktree `wt-occ-r1`, branch `feat/occurrence-media-engine`, cut from `d2701ba`.

## Context

Build round **1 of 3** of the approved `member-registrations-event-occurrence-media.md` spec (Q26
delivery order: (1) data, API, shared fan-out/metering, member-scoped read and public `/m` capability
route; (2) portal event detail + template editor/plan preview, with mocks/baselines; (3) USSD media
screen + inbox/activity-detail re-cut). This round carries **no UI / USSD surfaces and no new mocks**;
the portal mocks come at the head of round 2 and USSD mocks at round 3.

Round-1 engine scope (all red-first, both drivers for every migration):

- **Opened facts and scheduled open (Q4–Q5).** Append-only occurrence opened/void facts; explicit
  officer Mark opened (today-only, active non-cancelled occurrence, event timezone); officer-set
  scheduled open instant (future-only, tick-fired, explicit — no default); `opening_voided` suppresses
  a pending trigger if not fanned out; repeated open idempotent, no re-notify after void; FR-4b/HC-6
  amendment lines land in this round.
- **Sub-activities (Q6–Q7).** `occurrence_sub_activities` child of one `event_occurrences` row (name,
  required start_time, optional end_time, scheduled|cancelled, actor/times, venue inherited);
  per-occurrence authoring; `activity_start` tick-fired at start time in event timezone; no past-start
  trigger; retime/cancel before start; no automatic sub-activity change notice.
- **Occurrence media (Q15–Q18).** Attachment owned by exactly one occurrence or sub-activity, never
  parent-inherited; Copy to future occurrences action; draft→Post one-shot `media_posted`; edit/replace
  no retrigger; post allowed before/after occurrence end on active non-cancelled occurrence; archived/
  cancelled read-only; HTTPS link (max 2048, validated, never fetched) or PDF (`application/pdf`,
  magic-byte sniffed, max 10 MiB), short required title, optional <=280 description; shared asset-store
  port extracted from `FlierStore` with `media/` namespace, `event_fliers` untouched; unguessable
  `/m/{token}` capability URL (short `/m/<16-hex>` for SMS/USSD) outside `/v1`: PDFs stream with
  `application/pdf`, `Content-Disposition: attachment`, `X-Content-Type-Options: nosniff`,
  `Cache-Control: private, no-store`; links 302 to stored HTTPS target (live token check) with
  `Cache-Control: no-store`; withdrawn/expired/cancelled 404/410; stable-token revisions; draft/
  published/withdrawn + optional `visibleUntil`; upload warns shareable/no personal data.
- **Engine and triggers (Q8–Q14, Q23).** Template revisions can define content for the three trigger
  kinds (`occurrence_opened`, `activity_start`, `media_posted`) alongside 1–20 slots, with closed
  variables `{{subActivityName}}`, `{{mediaTitle}}`, `{{mediaUrl}}` (URL refused in WhatsApp params;
  no file attachments); plan-in-force requirement (no plan/content → fact recorded, no notice, UI/
  response says so); slot-less `notification_slot_instances` created at trigger instant linked to
  append-only trigger source with unique idempotency key (source, plan, kind); immediate vs tick timing;
  quiet-hours classification (opened/activity-start bypass like `starts`; media_posted held);
  audience-at-occurrence-date recipients (not attendees/opened; guardian N-4); shared occurrences only
  (`member_date` excluded); trigger kinds first-class in gates/mutes/suppressions/cadence (opened/
  activity-start essential-like; media-posted announce-like); Deliveries grid/digest/retry/replay rules.
- **Shared SP-FR-4 metering (Q24).** Admission once in shared fan-out for existing plan slots and
  triggers alike: reserve `channel_out` per projected channel, finalise actual sent count (0 on
  failed/skipped/cancelled), atomic `plan_allowance` refusal per instance with fact still committed, no
  inbox/delivery for refused notice, instance records `plan_allowance`, officer response names
  shortfall; event-notifications/service-plans cross-spec amendment lines land in this round.
- **Access and API (Q17, Q19–Q22).** Member-scoped audience/guardian read (A-4 direct guardian sees
  minor's media; anonymous no media listing; USSD guardian visibility gap reconciled under the
  auth/visibility gate); member-scoped `GET /v1/members/{memberNo}/occurrences/{occurrenceId}/media`
  no-store; officer authoring APIs (X-Actor-Id required + audit; FR-39 active-event lock exception for
  occurrence-level acts; confirmation data incl. projected recipient/channel counts and typed
  acknowledgement over `sms_confirm_threshold`; no per-member list); portal UI/template editor surface
  is round 2 (API contracts may be exercised by tests only here); church-owned media retained on
  member purge (purge scope unchanged); no new direct dependency.

## Gates §17 must name

1. **Migration:** opened/void facts, `occurrence_sub_activities`, occurrence media/revisions/tokens,
   trigger source linkage + slot-less instance kinds, trigger content kinds in template revisions, and
   the SP-FR-4 admission touch — additive, both drivers.
2. **Wire contract:** officer occurrence-level commands (open/scheduled open/void, sub-activities,
   media draft/post/replace/withdraw, Copy to future occurrences, preview/acknowledgement), member-
   scoped media read, public `/m/{token}` capability route, trigger content — regenerated
   `openapi.json` + Zod schemas.
3. **Auth/visibility + security review:** public `/m/{token}` capability route (PDF serving headers,
   302 redirect, no-store, 404/410) and member-scoped audience/guardian access (A-4 direct guardian,
   anonymous exclusion, USSD guardian gap reconciliation); security review of PDF serving/redirect.

**Neither the migration nor the wire half may be dispatched until the owner's word names them**
(§17); the auth/visibility/security review runs in the round once named.

**Owner word 2026-12-23: "Name all three (Recommended)" — migration, wire contract and auth/visibility/security review all named; worker dispatch authorised.**

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                |
| -------- | -------------- | ------ | -------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------ |
| worker   | 2026-12-23     | peak   | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1214` | free opencode 1214 rung exhausted today (disabled for the day) → peak paid 1214 rung |
| reviewer | 2026-12-23     | peak   | `reviewer-pro` | `ollama-cloud/mimo-v2.6-pro`                     | peak lead mimo pro (owner, 2026-12-21); off-peak lead is mistral-large-4 after 18:00 |

## Mock sign-off

No UI or USSD surface is built in round 1; no mock is cut or changed. Portal mocks come at the head of
round 2 and USSD mocks at round 3 (Q26), each signed before its worker builds.

Mock coverage: claimed 0 · e2e-only 0 · deferred 0 · prose 0

## Plan

Owner names the three gates → worker implements the engine red-first → parent `verify:fast` + `smoke`
(migration) → Tier 2 review + named auth/visibility/security review → owner words for push/pr/merge.

## Verification

Base (branch cut from merged `main` `d2701ba`, 2026-12-23):

gate-run 2026-12-23T16:16:45.851Z profile=docs steps=4/4 lines=4 bytes=731

Worker slice: 38 new tests (migration both drivers, API, trigger engine, USSD guardian reconciliation, policy unit) + updated suites; worker `verify:fast` 3/4 with one 15 s load timeout (`announce-once-migration`) isolated 4/4; after review fixes `verify:fast` **4/4** (2070 passed / 83 skipped, `gate-run 2026-12-23T17:20:34.229Z profile=fast steps=4/4 lines=4 bytes=910`). Parent run racing red-first tests noted, then clean parent run: `gate-run 2026-12-23T17:24:39.218Z profile=fast steps=4/4 lines=4 bytes=910`. `npm run smoke`: **PASS** (compiled server on PGlite, 2026-12-23). `npm run build` PASS (worker).

## Acceptance

**ACCEPTED** by the parent at Tier 2 (2026-12-23) after independent review ACCEPT + security gate PASS + confirmation ACCEPT. Gates named by the owner (migration + wire + auth/visibility/security review). Commit is the parent integration step; push, PR and merge await the owner's words.

Deferred to rounds 2–3: portal event detail/template editor UI + mocks (round 2), USSD Media screen + inbox/activity-detail re-cut + mocks (round 3). Cross-spec amendment lines (events FR-4b, headcount HC-6, service-plans SP-FR-4, event-notifications Trigger instance + changelogs) landed in this round and were confirmed coherent by the reviewer.

## Review

Seat: consistent — Tier 2 + named auth/visibility/security review by `ollama-cloud/mimo-v2.6-pro` (peak lead, independent of worker `cline-pass/cline-pass/deepseek-v4.1-flash-1214`): **ACCEPT**, security gate **PASS** (256-bit tokens, short-prefix ambiguity 404, no open redirect, PDF sniff/10 MiB/headers/nosniff/private no-store, link 302 live-checked no-store, 404/410 no leak, member-scoped bearer/404/no-store). One P2 (`withdraw` missing read-only guard) and four P3s (hidden media 410-before-state ordering, preview eventId pairing, unused param, credentialed links) were fixed red-first and confirmed **ACCEPT**; cross-spec amendment lines confirmed coherent.

## Deviations

- Peak seats used (17:xx local): worker `cline-pass 1214` (free rung exhausted today), reviewer `mimo-v2.6-pro`; off-peak leads apply after 18:00.

- Opened directly on the owner's "Go to round" (2026-12-23) after the spec landed (`#391`).
