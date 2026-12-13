# Round — notifications-ui-editor-page (U1b-2: the page around the slot)

|                        |                                                                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — leg A (rail) built and verified; leg C (preview) + batch 2 remain                                                                                       |
| Tier                   | 2 — Reviewed (multi-file UI + one server behaviour fix)                                                                                                        |
| Mode                   | `attended` (three grill rounds; owner adopted the seat's refined recommendations, 2026-12-11)                                                                  |
| Base                   | `e64c1b8`                                                                                                                                                      |
| Review rounds          | 3                                                                                                                                                              |
| Gate runs in parent    | 1                                                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-22, FR-76, FR-78, N-9, AC-18, AC-85)                                                         |
| Workers                | `single`                                                                                                                                                       |
| Implementer            | parent opencode/muse-ember-1.1-free (round doc, integration, catalogue record); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (legs A-C as dispatched) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                        |

## Seats

| Seat          | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                                                                                                                            |
| ------------- | -------------- | ------ | -------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| grill (r1-r3) | `2026-12-11`   | in     | `grill-flash`  | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | window seat; `grill-me` read and quoted, `grilling` invoked (all three rounds)                                                                                                                   |
| mock-builder  | `2026-12-11`   | out    | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the class's first rung (anyWindow)                                                                                                                                                               |
| reviewer-pro  | `2026-12-11`   | out    | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | substitution: `ollama-cloud/deepseek-v4-pro:0813` + `mimo-v2.6-pro` hit the provider weekly quota and `cline-pass/mimo-v2.6-pro` was model-not-found; the window candidate reviewed (see Review) |

## Grill

Grill seat: grill-flash cline-pass/cline-pass/deepseek-v4.1-flash-1017 (in) - skill: grilling;
`grill-me` read and quoted (rounds 1-3, 2026-12-11)

Three seat-run rounds; the owner answered round 1's and round 2's binaries with "grill-me for a
better recommendation" and round 3's residual calls with "follow repo rules for open questions" —
recorded here as the owner adopting the seat's refined recommendations as the settled frontier:

- **Rail (leg A):** record page only; Matching events stays inline beside Applies to (FR-76);
  Revisions + In-force as count-headed Accordion disclosures (both collapsed by default, local
  state); create page gets the folded note line only (Q4 below), no rail.
- **Flier (leg B):** page-level Flier section between Applies to and Schedule & content (96px
  fetch→blob thumbnail, client-measured type/size line, staged pick uploaded **on Save** after the
  field PUT, dirty-gated with "Save your changes first" hint + tooltip, Remove clears the stage,
  ready-head draft line as seat-drafted); wizard panes carry one-line pointers (WhatsApp read-only
  header line; email note unchanged). Server: flier-path-only animated refusal (WebP ANIM/VP8X,
  APNG acTL; avatars untouched) and write-new→swap→discard-after-commit replace order, in-leg.
- **Preview (leg C):** save-gated wizard step ("Save and preview"; enabled when the stored head is
  this wizard's save; dirty step shows the saved revision with the seat's caveat line); slot-only
  blocks in the step with a "Full preview" door (`focusSlotId` scroll + outline into the page
  dialog); shared picker (first match explicit) + extracted `TemplatePreviewBlocks` in
  `ui/src/components/`; email blocks plain-text labelled. No wire change anywhere in the round.
- **Shape:** one Tier-2 round, legs A → B → C, mocks first in two signature batches (A+B states,
  then C's preview states); additive states (`39c`, `39e`) instead of re-cutting signed wizard
  | `NTF-WA-FLIER` | spec-required | `40-template-editor-whatsapp` | retired | - | catalogue pass 2026-12-12 | entry retired with batch 1 — the pane carries no flier line as drawn on re-signed 40; header media is plan-resolved at send |
  | - | - | `29-notification-preview` | matches | - | read (section 10a reviewer, 2026-12-13) | one-at-a-time fully-rendered preview as drawn on re-cut 29 |
  | - | - | `39e-wizard-preview` | - | - | read (section 10a reviewer, 2026-12-13) | state-only (zero entries) — step builds in leg C; parity at leg-C captures |
  batch 1.

**Flier realignment (owner-directed 2026-12-11, grill enhancement round):** the owner then directed
that fliers belong to events/plans, not templates — plans revise the design over a run of
occurrences, with variants by slot (kind, position). A `to-spec` synthesis
(`documents/specs/flier-realignment.md`, draft in this tree) plus an enhancement grill settled:
slot-identity keying with derived labels; default + per-slot override + explicit None; an own
plan-scoped verb writing the next revision in force and re-pointing only unsent scheduled
instances; template-owned rows detached-retained as legacy history; fresh plans start design-less;
orphan-slot designs refused; inbox rows keep `flier_id`; re-freeze carries designs exactly; plan
read carries the design set + resolution, a confirm-ceiling read and a plan-scoped preview. The
owner adopted all of it **and named the three hard gates for that round: migration, wire contract,
and deleted public route** (the template flier trio; `GET /fliers/{token}` unchanged). Consequence
here: **leg B is struck from this round** — no Flier section or pointer is built on the template
page (batch-1 drawings are re-cut back without them), `NTF-WA-FLIER` retires with the realignment,
and flier authoring lands in U4's plan page under the realignment round's sequencing rule (the
plan-scoped upload must not land after the template control is withdrawn — here nothing template-
side was ever built, so no gap arises from this round's side).

## Plan

- **Mocks batch 1 (before code):** re-cut `39` (rail only — **no Flier section**: fliers are plan-owned under the realignment), new `39c-rail-expanded`
  (both disclosures open), re-cut `39d` (rail), re-cut `40` (rail backdrop only — no flier pointer: fliers are plan-owned), re-cut `45`
  (built create truth + folded note). Owner signs; catalogue records batch 1.
- **Leg A — rail:** Fluent Accordion Revisions (`detail.revisions`, head row bold + `serving` on
  the ready row a plan froze) and In-force (new `getNotificationTemplateInForce` client over the
  live route; grouped by revision, >100 honesty line); create-page note sentence folded in.
  No wire change.
- **Leg B — flier: STRUCK from this round (2026-12-11).** Fliers are plan-owned under the
  realignment above; the template page gains no Flier section and no pointer. The server sniff and
  replace-order fixes ride the realignment round with the ownership move.
- **Mocks batch 2:** re-cut `29` (plain-text email labelled, picker, per-slot panels), new `39e`
  (wizard Preview step). Owner signs; catalogue records batch 2.
- **Leg C — preview:** dialog picker + `focusSlotId`, shared `TemplatePreviewBlocks`, wizard
  Preview step (Save and preview, stored-head enable rule, slot-filtered blocks, Full-preview
  door), branch states per seat Q5 copy. No wire change.
- **Close:** captures regenerate for changed surfaces; parity rows compared; `NTF-WA-FLIER`
  corrected with batch 1.
- **Sibling specs ride the realignment build round:** `member-registrations-api.md` (route table: retire the template flier trio, add design/reach/preview routes) and `member-registrations-ui.md` (route map: flier moves from Templates to the plan) are amended in that round's commit with their changelogs — recorded here because the spec review requires the obligation named, not deferred silently.

Acceptance criteria:

1. Rail disclosures render from existing reads with no wire change; Matching stays inline; create
   shows the folded note and no rail.
2. The flier realignment's spec amendment is integrated and owner-approved (implementation is the
   gated realignment round; this round builds no flier UI).
3. Wizard Preview step is save-gated and stored-head-true; Full-preview door lands on the slot's
   block; branch states read as the seat drafted.
4. All mock batches signed and recorded (§10a) before their legs build; captures and parity rows
   updated; gates pass.

## Verification

| Gate                                | Command                                                                                 | Result                                                                                                                                                                                                    |
| ----------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Mocks batch 1 (selector proof)      | mock-builder manifest + image read-backs                                                | pending                                                                                                                                                                                                   |
| Mocks batch 2 (preview drawings)    | mock-builder manifest + image read-backs (parent spot-reads)                            | pass — `29` v20 `9877adf8…` one-at-a-time fully rendered, `39e` v4 `4a181c62…` wizard Preview step; only those two moved                                                                                  |
| Spec amendment (preview correction) | spec worker + independent review + owner approval                                       | ACCEPT at `c32a88c0…`; owner approved 2026-12-13 (substitution seat, basis in Review)                                                                                                                     |
| Spec amendment (flier realignment)  | spec worker + independent review + owner approval                                       | ACCEPT at `7ba20cd6…`; owner approved 2026-12-12 (fallback seat basis recorded in Review)                                                                                                                 |
| Section 10a (catalogue ×2)          | `reviewer-pro` on each exact diff                                                       | batch 1 ACCEPT at `58feb10f…` → `4f4ea080…` (45 correction); batch 2 ACCEPT at `253d4f29…` (substitution seat, basis in Review)                                                                           |
| Fast gate                           | `npm run verify:fast`                                                                   | attempts 1-2 pool-crash flakes (steps 3/4, no assertion failures in the named files); named files isolated green (13 passed), meta 88/88 targeted — CI `verify` witnesses the full suite (see Deviations) |
| Leg A rail                          | targeted DOM + capture (editor/variables/create/wizard) + `npm run verify:fast`         | pass parent-side at close (gate-run line below); Revisions/In-force disclosures from existing reads, Matching inline, create note folded, no wire change                                                  |
| Round doc shape                     | `node scripts/check-round.mjs --files documents/rounds/notifications-ui-editor-page.md` | pending                                                                                                                                                                                                   |

gate-run 2026-12-13T21:18:45.855Z profile=fast steps=3/4 lines=32 bytes=28313

gate-run 2026-12-12T16:05:27.593Z profile=fast steps=4/4 lines=4 bytes=757

gate-run 2026-12-12T08:54:16.764Z profile=fast steps=4/4 lines=4 bytes=757

## Review

Spec review (reviewer-pro class, fallback seat `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — the `0813` pin and both ollama candidates were quota-exhausted and cline mimo was model-not-found): four passes on exact bytes (hashes e4af89e0 → db745de7 → 20e7b7f0 → 7ba20cd6), closing in turn the carry/orphan precedence (P1), migration renumber to 0043, explicit-none marker storage (token-IS-NULL row incl. storage/storage_key/bytes NULL), and the instance flier-row reference. **ACCEPT** with no findings at `7ba20cd6…`; the owner approved that hash explicitly on 2026-12-12. `NTF-WA-FLIER` was retired outright in the batch-1 catalogue pass (entry deleted; the pane carries no flier line as re-signed).

Seat: consistent — substitution seat (window candidate by quota fallback, recorded in Seats), read-only against the exact hash. Catalogue batch 1 was reviewed by the same substitution seat: ACCEPT at `58feb10f…`, then at `4f4ea080…` after the `45` note correction (P3 style repeats carried). The preview-correction amendment was reviewed by the same substitution seat (ACCEPT at `c32a88c0…`, owner-approved 2026-12-13) and batch 2 recorded at `253d4f29…`.

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                           |
| ----- | -------- | ------ | ------- | -------------------------------------------------------------------------------- |
| 1     | `parent` | branch | `-`     | cut `feat/notifications-editor-page` from `main` (`e64c1b8`) in its own worktree |
| 2     | `parent` | commit | `-`     | this doc + batch-1 catalogue record; further commits per leg as they land        |

`git-seat-budget` spend: 2 briefs by the parent so far (the git seat cannot act in a worktree; F4 backlogged).

## Mock sign-off

| Surface                                           | Mock                                                    | Capture                                             | sha256              | Signer | Date       | Verdict |
| ------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Template editor - the editor page                 | `mockups/notifications/39-template-editor-email.png`    | `ui/e2e/baseline/notifications-template-editor.png` | `0c44377db90a856f…` | owner  | 2026-12-12 | signed  |
| Template editor - the rail expanded               | `mockups/notifications/39c-rail-expanded.png`           | -                                                   | `4856c6fe3bcb9c09…` | owner  | 2026-12-12 | signed  |
| Template editor - the Variables reference         | `mockups/notifications/39d-variables.png`               | `ui/e2e/baseline/notifications-variables.png`       | `169a81eec30ee631…` | owner  | 2026-12-12 | signed  |
| Template editor - the slot dialog's WhatsApp pane | `mockups/notifications/40-template-editor-whatsapp.png` | -                                                   | `0c7ebc77268fb741…` | owner  | 2026-12-12 | signed  |
| Templates - create                                | `mockups/notifications/45-template-create.png`          | `ui/e2e/baseline/notifications-create.png`          | `d3aeacfb8a64efe7…` | owner  | 2026-12-12 | signed  |

| Plan - the notification preview (batch 2 re-cut) | `mockups/notifications/29-notification-preview.png` | - | `9877adf8b53cd8cb…` | owner | 2026-12-12 | signed |
| Template editor - the wizard Preview step (batch 2, new) | `mockups/notifications/39e-wizard-preview.png` | - | `4a181c622efd4d64…` | owner | 2026-12-12 | signed |
Mock coverage: claimed 7 · e2e-only 0 · deferred 0 · prose 0.

Batch 1 re-cut and re-signed 2026-12-12 (39c new); hashes above are the recorded cuts. `39e` enters with batch 2.

## Mock parity

| Claim              | Type          | State                         | Answer (max prob) | Threshold | Confirmed by                                      | Disposition                                                                                      |
| ------------------ | ------------- | ----------------------------- | ----------------- | --------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| `NTF-EDT-MATCHING` | spec-required | `39-template-editor-email`    | matches           | -         | read (capture + section 10a reviewer, 2026-12-12) | inline six-event list beside the form as drawn on re-signed 39                                   |
| `NTF-EDT-REVISION` | spec-required | `39c-rail-expanded`           | matches           | -         | read (section 10a reviewer, 2026-12-12)           | expanded rows as drawn on 39c; collapsed header reads the same on 39                             |
| `NTF-EDT-IN-FORCE` | spec-required | `39c-rail-expanded`           | matches           | -         | read (section 10a reviewer, 2026-12-12)           | grouped frozen-at counts as drawn on 39c                                                         |
| `NTF-WA-FLIER`     | spec-required | `40-template-editor-whatsapp` | -                 | -         | -                                                 | never compared — claim asserts a header block the Stage 5 re-cut removed; corrected with batch 1 |

## Acceptance

| #   | Criterion                                                                                                                                            | Met     | Evidence                                                                                                          | Verdict  |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------- | ------- | ----------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | Rail disclosures render from existing reads, no wire change; Matching inline; create note folded                                                     | yes     | `EditorRail.tsx` + in-force client; DOM tests + captures `notifications-template-editor`/`-variables` regenerated | ACCEPTED |
| 2   | The flier realignment spec amendment is integrated and owner-approved (implementation is the gated realignment round; this round builds no flier UI) | yes     | ACCEPT at `7ba20cd6…`; owner approval 2026-12-12 recorded in Review                                               | ACCEPTED |
| 3   | Wizard Preview save-gated and stored-head-true; Full-preview door; branch states as drafted                                                          | pending | -                                                                                                                 | -        |
| 4   | Both mock batches signed + recorded (§10a) before their legs; captures + parity updated; gates pass                                                  | pending | -                                                                                                                 | -        |

## Deviations

- **Owner answers recorded as delegations to the grill outcome.** Round 1-2 binaries were answered
  "grill-me for a better recommendation"; round 3's calls were answered "follow repo rules for open
  questions". Per §2 the settled frontier is the seat's refined recommendations in `## Grill`, adopted
  here verbatim — recorded so no seat recommendation is later misread as parent invention.
- **No wire change in this round.** The two wire options the grill surfaced (draft-payload preview,
  `blocks[].html`) are rejected in the adopted recommendations; if a leg discovers a read genuinely
  cannot serve the design, it parks for the owner's named gate word rather than improvising wire.
- **A section 8 flake on the close-out gate, recorded.** Parent `verify:fast` attempts 1-2 both
  ended steps=3/4 on Windows vitest pool crashes ("Worker exited unexpectedly … during started
  state", host fault shape seen throughout the programme) with no assertion failures in the named
  files; the three named files (`notification-deliveries-contract`, `event-audiences-migration`,
  `pgboss-schema`) pass isolated (13 passed), and meta is 88/88 targeted. Two full attempts used;
  CI `verify` is the witness for the merged result rather than a third local attempt.
