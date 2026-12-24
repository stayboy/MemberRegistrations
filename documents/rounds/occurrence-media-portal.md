# Round - occurrence-media-portal (build round 2 of 3: portal event detail, template editor trigger content, plan preview, mocks/baselines)

|                        |                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — round opened 2026-12-23; mocks to be cut and signed before worker dispatch                                                     |
| Tier                   | 2 — multi-file UI behaviour + mocks/baselines + independent review                                                                    |
| Mode                   | `attended` (mocks signed by owner; verbs wait for explicit words)                                                                     |
| Base                   | `def2beb` (merged `main` after PR #393)                                                                                               |
| Review rounds          | 0                                                                                                                                     |
| Gate runs in parent    | 0                                                                                                                                     |
| Spec                   | `documents/specs/member-registrations-event-occurrence-media.md` (APPROVED 2026-12-23)                                                |
| Workers                | `single`                                                                                                                              |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1214 (pending dispatch, off-peak); parent ollama-cloud/deepseek-v4.1-flash:1214 (integration) |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                     |

Worktree `wt-occ-r2`, branch `feat/occurrence-media-portal`, cut from `def2beb` (`origin/main`).

## Context

Build round **2 of 3** of the approved occurrence-media spec (Q26 delivery order). Round 1 landed the
migration, repositories, routes and trigger engine (PR #393, `def2beb`). This round builds the portal
surfaces against those APIs and commits the signed portal mocks and their Playwright baselines:

- **Event detail occurrence panels/dialogs (Q4, Q5, Q6, Q7, Q8, Q15, Q18, Q21, Q22).** Occurrence-row
  actions/panels for **Mark opened** (today-only manual open, confirmation copy naming occurrence/date,
  server-computed projected recipient/channel counts, typed acknowledgement when projected SMS reach
  exceeds `sms_confirm_threshold` unless suppressed/no SMS body, or the "no trigger notice will send"
  state when no plan/content), **Scheduled open** (explicit future-only officer-set instant, clear),
  **Void opening** with reason (append-only correction, no second automatic notice), the separate
  **Opened · time** marker, **sub-activities** per occurrence (create/edit/cancel with name, required
  start, optional end, inherited venue; no automatic change notice), and **occurrence media**
  (draft/add HTTPS link or PDF with the shareable/no-personal-data warning, edit metadata, replace
  revision under a stable token, Post with confirmation counts/typed ack/no-notice, withdraw with
  reason, optional visible-until, Copy to future occurrences on save). Archived events and cancelled
  occurrences are read-only; draft events allow preparation; active events allow occurrence-level
  writes; no per-member recipient list and no per-officer authorization implication.
- **Template editor trigger content (Q14).** The existing template editor gains content for the three
  trigger kinds (`occurrence_opened`, `activity_start`, `media_posted`) alongside its 1–20 scheduled
  slots, per channel (email subject/body, SMS, inbox/USSD, WhatsApp), with the closed variables
  `{{subActivityName}}`, `{{mediaTitle}}`, `{{mediaUrl}}`; `mediaUrl` is refused in WhatsApp parameters.
- **Plan/template preview (Q14, Q22).** The preview renders each trigger kind per channel with sample
  sub-activity/media values; no file attachment is shown on any channel.
- **Mocks first.** Round-2 portal mock states are cut in the tracked `mockups/` stores (`v2-events`
  event-detail additions and `notifications` template-editor/preview additions), presented to the
  owner for signature with the folder, state and hash, catalogued in `documents/mock-claims/*.json`
  through the protected-writer and §10a review path, and only then built. The worker's UI adds DOM,
  e2e, axe and `capture.spec.ts`/`capture-verify.spec.ts` cases and the baselines in the same round.

## Grill

Grill seat: grill-flash ollama-cloud/deepseek-v4.1-flash:1214 (off-peak) - skill: grill-me (wrapper resolved; grilling loaded)

Arrangement frontier `documents/rounds/occurrence-media-portal-arrangement-grill.md` (8 questions, each
with a recommendation and cost). **Owner answers 2026-12-24:**

- **Q1 delta:** keep the kebab. Row growth is not appreciated because it drags the page downward. **All
  row verbs go into the per-row kebab menu** (`More actions for <date>`, `RowActionsMenu` idiom);
  `View rows` navigation works off the occurrence date as navigation (the date cell is the link to the
  attendance rows/occurrence view), with no inline `.row-actions` verb run. Row height stays compact;
  the kebab holds the opening-family verb, Sub-activities, Media and Cancel (separator before Cancel),
  omitting the kebab when it has no items; a disabled draft Cancel keeps its reason visibly shown
  outside the closed menu (AC-62). Mocks draw at least one open kebab; the two-visible-controls
  deviation in the Q1 recommendation is superseded by the kebab + date-navigation arrangement.
- **Q2–Q8 accepted as recommended:** status/state verb matrix (active: Mark opened today-only,
  Scheduled open future unopened incl. when already set, Void opening every unvoided opened occurrence,
  Sub-activities/Media/Cancel every active non-cancelled row; draft: Sub-activities/Media preparation,
  no opening verbs, Cancel disabled with visible reason; archived/cancelled: date nav plus read-only
  Sub-activities/Media entries, no writes; member_date none); read-only panels stay reachable on
  archived events/cancelled occurrences; re-cut `13` + `28`–`32`, `14`, `22`; leave `08`/`09`
  (`09` recorded as a legacy/retire candidate in `documents/backlog.md`); every new/re-cut state is
  recorded `target` pending owner re-signature, catalogue via `protected-writer` + §10a review,
  baselines recaptured for the touched surfaces, worker dispatched only against owner-signed states.

Settled arrangement (round-2 mock-build): occurrence rows stay compact; occurrence date is the View
rows navigation; all occurrence verbs live in the trailing kebab menu; panels sit below the occurrence
table.

## Gates §17 must name

**No migration, wire-contract change or auth/visibility change is expected in round 2**: the round-1
APIs already expose the officer commands, member-scoped read, preview counts/acknowledgement and
template trigger content. If the UI work reveals a missing endpoint or a contract gap, stop and bring
the gate to the owner before proceeding. The owner's mock signature is required before the worker
builds against the new states.

## Seats

| Seat         | Picked (local) | Window   | Class          | Candidate probed                                        | Basis                                                        |
| ------------ | -------------- | -------- | -------------- | ------------------------------------------------------- | ------------------------------------------------------------ |
| mock-builder | 2026-12-23     | off-peak | `mock-builder` | `ollama-cloud/deepseek-v4.1-flash:1017` (pending probe) | off-peak lead per seats.json; peak cline-pass serving second |

Peak window (owner note, 2026-12-24 13:27 local): 12:00–18:00 Mon–Fri now applies to model selection for
fresh dispatches — `worker-flash`/`grill-flash`/`git-executor` free rung first where listed (free rung
acceptable), `mock-builder`/`protected-writer` peak lead `cline-pass/cline-pass/deepseek-v4.1-flash-1017`,
`reviewer-pro` peak lead `ollama-cloud/mimo-v2.6-pro`. A seat session already dispatched continues on its
dispatched model.

## Mock sign-off

Pending: round-2 portal mocks to be cut and presented for the owner's signature.

Mock coverage: pending

## Mock parity

Pending: states not yet cut.

## Plan

1. Cut round-2 mock states in `mockups/v2-events` (event detail occurrence panels/dialogs) and
   `mockups/notifications` (template editor trigger kinds/content/variables, preview trigger kinds)
   following `.opencode/skills/mock-build/SKILL.md`; run the shell guard and capture at 1440×900.
2. Present the states (folder, state, hash, what changed) to the owner for signature.
3. Update `documents/mock-claims/*.json` via the protected-writer seat and record the §10a review in
   `documents/agents/protected-doc-reviews.json` in the same commit.
4. Dispatch the worker to build the portal UI against the signed mocks (Fluent UI v9 first, component-
   first at the second call site), with DOM tests, e2e/axe/capture baselines and the signed-mock
   parity cases.
5. Parent runs `verify:fast`, UI gates (`ui:test:dom`, `ui:lint`, `ui:typecheck`, build, e2e/capture/
   axe), records the baselines and parity table, then Tier 2 independent review (Standards + Spec).
6. Owner words for push, PR, checks, merge.

Acceptance criteria:

1. Event detail provides occurrence-row actions/panels/dialogs for Mark opened, scheduled open, void
   opening, sub-activities and occurrence media with the spec's confirmation, no-notice, typed-ack,
   read-only and Copy-to-future behaviours.
2. Template editor defines trigger-kind content per channel with the closed variables and WhatsApp
   `mediaUrl` refusal; preview renders trigger kinds with sample values.
3. Round-2 mocks are cut, owner-signed, catalogued, and captured baselines match the drawings.
4. DOM/e2e/axe tests cover the new dialogs/panels and template trigger editor/preview.
5. `npm run verify` (or the repo's full gate) passes; no new direct dependency.
6. No migration or wire-contract change lands without the owner naming it.

## Verification

Base (branch cut from merged `main` `def2beb`, 2026-12-23):

gate-run 2026-12-23T19:09:33.407Z profile=docs steps=4/4 lines=4 bytes=730

## Acceptance

Pending.

## Review

Seat: consistent (placeholder — independent Tier 2 Standards + Spec review pending at round close; worker `ollama-cloud/deepseek-v4.1-flash:1214`, off-peak reviewer `ollama-cloud/mistral-large-4`).

## Deviations

- Round opened on the owner's "Go to round 2" (2026-12-23) after PR #393 merged; off-peak window
  (19:0x local). The Docker `TEST_DATABASE_URL` frontier and the earlier testing-grill Q1–Q16 are on
  hold/dropped per the owner and do not enter this round.
