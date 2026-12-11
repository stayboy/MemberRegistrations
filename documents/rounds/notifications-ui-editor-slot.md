# Round - notifications-ui-editor-slot

|                        |                                                                                                                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN - **building**: legs 1-4.4 and Stage 5 captures landed; round closes at merge                                                                                                                                                               |
| Tier                   | 2 - Reviewed (wire contract + server behaviour + a new dependency)                                                                                                                                                                               |
| Mode                   | `attended` (the re-run grill; the owner answered "all yes")                                                                                                                                                                                      |
| Base                   | `275ba43`                                                                                                                                                                                                                                        |
| Review rounds          | 3                                                                                                                                                                                                                                                |
| Gate runs in parent    | 1                                                                                                                                                                                                                                                |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-61, FR-70-FR-78, AC-72, AC-79, AC-85, AC-96; N-7)                                                                                                                              |
| Workers                | `single`                                                                                                                                                                                                                                         |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (the `worker-flash` class's outside-window first candidate, after the owner's `ollama-cloud/minimax-m3.1-flash` override produced no work); worker ollama-cloud/minimax-m3.1-flash (leg 4.3 wizard) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                                                                                          |
| Grill seat             | `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (inside 12:00-18:00, Wednesday 2026-12-09) - skill: `grilling`; `grill-me` read and quoted                                                                                        |

## Seats

| Seat                 | Picked (local) | Window | Class              | Candidate                                        | Basis                                                                                                 |
| -------------------- | -------------- | ------ | ------------------ | ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- |
| worker               | `2026-12-09`   | out    | `worker-flash`     | `ollama-cloud/deepseek-v4.1-flash:1017`          | outside the window this is the class's first candidate; the override ran first and produced no work   |
| plan review, round 1 | `2026-12-09`   | in     | `reviewer-pro`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | dispatched at 17:2x, inside 12:00-18:00, so the section 10a window seat                               |
| plan review, round 2 | `2026-12-09`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | the window closed at 18:00; section 10a's outside-window pin applies to the revised plan              |
| spec review          | `2026-12-09`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | the amendment has behavioural edits (N-7's variable wording, the link set), so it needs the same seat |
| code review          | `2026-12-09`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | the same, independent of the worker                                                                   |
| mock-builder         | `2026-12-09`   | any    | `mock-builder`     | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the class is unclocked; this is its first rung                                                        |
| protected-writer     | `2026-12-09`   | any    | `protected-writer` | `ollama-cloud/deepseek-v4.1-flash:1017`          | one rung, unclocked, no fallback                                                                      |
| git-executor         | `2026-12-09`   | any    | `git-executor`     | `ollama-cloud/mimo-v2.6-flash`                   | the free rung's replacement                                                                           |
| probe (reviewer-pro) | `2026-12-09`   | out    | `reviewer-pro`     | `ollama-cloud/deepseek-v4-pro:0813`              | answered at 19:2x; the day's probe for the class, recorded in `seats.json`                            |
| grill, round 2       | `2026-12-09`   | out    | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1017`          | outside the window this is the class's first candidate; `grill-me` read, quoted and invoked           |
| grill, round 3       | `2026-12-10`   | out    | `grill-flash`      | `ollama-cloud/deepseek-v4.1-flash:1017`          | 06:2x Thursday, outside the window; the day's probe for the class, answered                           |

**The window closed mid-round.** The grill and the first plan review were dispatched inside 12:00-18:00 and
legitimately took the in-window pins. At 19:20 local the window is closed, so every remaining review - the revised
plan, the spec amendment, the code - reverts to `reviewer-pro`'s outside-window first candidate,
`ollama-cloud/deepseek-v4-pro:0813` (AGENTS section 10a), and the worker leg runs on `worker-flash`'s outside-window
first candidate. `minimax-m3.1-flash` is not a rung in `documents/agents/seats.json`, so it entered as the owner's
override and leaves with it.

## Grill

The seat did the compliance step and proved it. The owner answered **"all yes"** to the re-run, which **overturned three
points of the first pass**:

- **The exclusion bar is not U1b's.** FR-93 is the plan page's channel counts (U4), and no U1b clause asks for the bar;
  the matching-events list already reflects exclusions. Drawing `29` is re-cut without it.
- **No CSP change.** A blob URL inherits the document origin, so `img-src 'self'` matches; the flier renders through
  `fetch -> blob`, as the avatar already can.
- **The gate names four properties, not one.**

**The split.** U1b is two rounds: **this one ("the slot")** - the schedule rows, the create preset, the wizard's
Message and Content steps with all four panes, TipTap, the Variables reference, the wire change, and the two server
fixes; **U1b-2 ("the page around it")** - the rail's In-force and Revisions disclosures, the flier, the FR-78 preview
dialog and the wizard's Preview step, with no wire.

**Q2-Q26 accepted**, in brief:

- **The wire**: `sampleEventTimezone` and `slots[]` (`{slotId, resolvedAt, occurrenceCount}`, `resolvedAt` null for the
  `revision` anchor) on the preview read; `bodyTextGenerated` optional on the email payload (absent means legacy =
  generated); the **derived inbox block** when a slot carries SMS and no stored `ussd`; and the **send path reads a
  customised inbox body** (`ussd ?? sms`), without which the pane would lie.
- **The schedule**: no drag reorder (positional ids would strand overrides); the client mirrors `withSlotIds` in one
  pure helper and remaps `slotOverrides` on every mutation; the kind is fixed after add; **five preset offsets** defined
  in one UI constant with a clarifying FR-70 line; the offset in words with the bounds disabled rather than refused.
- **The wizard**: Message (kind, anchor, offset, Inherits/Own) -> Content (four panes) -> Preview; a channel line lands
  on Content with its tab; Own copies all four channels; Revert deletes the key; the inbox pane is read-only when
  inheriting and editable when owning, and clearing SMS with USSD text is refused client-side.
- **TipTap**: `@tiptap/react` + `starter-kit` + `link`, pinned; the closed set only (`image` retired from the
  validator); a variable is **typed literal `{{name}}` with a decorative atom**, never an insert control; `bodyText`
  generated on save while the flag is true, with Regenerate; the SMS/USSD counters are pure client copies pinned by
  parity tests; drawing 46's "limit of three segments" is fabricated and is re-cut.
- **The Variables reference**: the sixteen names, kind-filtered, from one guarded constant; no insert control.
- **The flier is carried across a revise** (a save writing a new draft keeps the previous head's flier row and pointer),
  because building the pane without it ships a trap.
- **Component-first**: schedule panel, slot row, wizard and panes stay page-local; the pure helpers go to
  `ui/src/format/`; the object-URL hook is reused, not re-extracted.

**Note beside the round (2026-12-09, after the plan review).** Two bullets above are superseded and are corrected in
`## Plan` rather than rewritten here: the wire bullet's "absent means legacy = generated" is replaced by FR-61's read
rule (`bodyTextGenerated` is required on the read and a stored row without it normalises to `false`, i.e. edited), and
the schedule bullet's "the client mirrors `withSlotIds`" is replaced by the server returning each slot's `slotId` (the
plan review's P1 3 and P1 6).

## Grill round 2 (the review's findings)

The outside-window `grill-flash` seat (`ollama-cloud/deepseek-v4.1-flash:1017`, 19:3x Wednesday) read the round, the
amendment and the code, and proved the compliance step. Its answers **shrink** the plan except for two additions.

- **Q1 - slot identity: remove only a kind's last slot.** The write schema cannot carry a `slotId` today
  (`notificationTemplateScheduleSlotInputSchema` is strict over `kind|anchor|offsetMinutes`), so both the carried-id and
  the stable-id options are wire changes, and the first needs a total remap whose failure mode is **silent** content
  re-pointing: `checkNotificationTemplateDraft` matches overrides by id alone, so a key that survives at a shifted
  position attaches to a different slot with no error. So removal is offered on the last row of a kind, with one line
  of copy; FR-70's **promotion sentence is withdrawn** (under this rule its only trigger promotes nothing); the server
  refuses `422 slot_override_invalid` on a save that renumbers a kind while an override names a later slot, and never
  re-keys an override. The gate keeps four properties.
- **Q2 - the link set is editor-side, with a census as the control.** `SAFE_LINK` accepts `http:` and `/`, and
  `EMAIL_NODE_TYPES` still contains `image`; both would refuse a **stored** body on its next save, and FR-72's
  immutability makes a sweep a rewrite of history. So the editor's extension is configured to `https:`/`mailto:` and to
  the closed set; the validator tightens only if a read-only census over stored revisions finds zero `http:`/`/`
  targets and zero `image` nodes. The spec states the two layers explicitly.
- **Q3 - `occurrenceCount` is null for the `revision` anchor**, together with `resolvedAt`, because the slot resolves
  at the act of revising and has no instant to count.
- **Q4 - three branches, keyed on the request.** An unnamed read with no matching event is the `200` no-sample branch; a
  named, unselected id is `422 validation_error`; a named, selected event whose slots have no live occurrence is `200`
  with every `resolvedAt` null and every `occurrenceCount` 0.
- **Q5 - no segment cap in U1b-1.** No `sms_max_segments` exists anywhere; the only cap is a hardcoded `3` in
  `notification-change-notices.ts`, and template save enforces none - so AC-64 and N-7 are false today and are
  corrected here, with a backlog row for the field. The counters show the measured count with no limit.
- **Q6 - the changelog becomes three groups** (wire, behavioural, wording), and the owner's "all yes" covers the
  substance but not the re-cut text: approval is one explicit line against the text's hash.
- **Q7 - eight sequential worker legs in one round**, not two rounds: 3.1 `bodyText`; 3.2 the inbox helper; 3.3 the
  flier carry; 4.1 the pure helpers; 4.2 the schedule panel; 4.3 the wizard with its three panes; 4.4 the create preset,
  `If-Match` and the refusals; 5 the mocks and evidence.
- **Q8 - the gate sentence gains the write side**, because the flag alone under-covers a `bodyText` that becomes
  optional on the write.

**What the eight missed**, recorded because each one changes a leg: the echoed flag must be **accepted and ignored** by
the write schema (it is `.strict()`, so an echo would `422` on every save), and `bodyText`'s `min(1)` must move to the
write variant's absence rule, with generation running **before** `assertNonEmptyBodies`; `image`'s retirement is the
link set's twin and shares its census; the parity tests become a **fixture pair**, because a cross-workspace import has
no path in this repo (the root suite excludes `ui`); the five presets must name the **anchor they pair with** ("30
minutes after each occurrence" is `occurrence_end +30`); add or remove on a ready head mints a draft on the first
click, so the risk table says a draft is the editor's normal state; and this seat's round is recorded here because it
overturns a clause the previous round accepted.

Seat: consistent

## Grill round 3 (finishing the round)

The outside-window `grill-flash` seat (`ollama-cloud/deepseek-v4.1-flash:1017`, 06:2x Thursday 2026-12-10, today's
probe, answered) read the round, the spec and the code, and settled how the round closes. The owner answered **"all 2
approved and yes"**.

- **Q1 - one approval line covers all eight legs.** A later **behavioural** edit parks that leg for a second line; a
  typo or clarifying edit is allowed with a changelog line and a note here.
- **Q2 - the census cannot run here.** No database is reachable, and a scratch database would return zero because it is
  empty - a false control. The produce-set narrows unconditionally in the editor; the validator's accept-set stays wide
  and the tightening stays backlogged. Recorded as **unrun**, with the query text.
- **Q3 - the contract merges first.** Stage 2 lands as a **contract-only PR** (the amendment, the contract, the
  `openapi.json` snapshot), then the UI legs cut from the merged `main`. The seam is not mechanical here (no generator,
  hand-written UI types and fixtures), so the split buys review isolation and unblocks U1b-2, not generated mocks.
- **Q4 - merge `main` in, do not rebase.** It preserves the hashes this doc cites, the repo squash-merges, and only
  `backlog.md` conflicts. Done: `1670b7f`. **`main` had moved again** (`9aec6f4`, the block notice's transport), so the
  merge also carries that round's N-10/FR-28/AC-22 change and its changelog entry.
- **Q5 - five signatures, not seven.** `39b`, `39d`, `46`, `45` and `29`; **`39c` is deferred to U1b-2** (the rail is
  that round's surface) and **`40` needs no re-cut** (it shows no Variables tab and no preset list). A refused
  signature drops the state to `target` and acceptance 5 cannot close.
- **Q6 - TipTap stays outside the named gate**, but the plan's package list was wrong for v3: StarterKit already ships
  `link` and `underline`, and also ships `code`, `codeBlock`, `blockquote` and `horizontalRule`, which the validator
  rejects. Configure them **off**, add a `tiptap` chunk group in `ui/vite.config.ts`, and commit the lockfile with the
  manifest.
- **Q7 - a leg is proved stopped, not assumed.** Interrupt it (`session.interrupt`), then prove quiet: `git status
--porcelain` empty, `git log -1` unchanged, the diff's file set equal to the brief's `files:`.
- **Q8 - the per-leg gate is `verify:fast` plus the UI lanes**; `verify` needs `TEST_DATABASE_URL` and fails by policy
  without it, so a `db` container and a migration run are a prerequisite for the final gate, not an optional extra.
- **Q9 - the verbs, in order**: commit the contract, push, pr, merge on separate words, then re-branch the UI legs.
  The git seat cannot act inside a worktree (`git -C` matches no pattern), so either its session moves to the worktree
  or the parent runs the verb with the reason recorded.
- **Q10 - the hazards it named**: the parent checkout is the wrong tree (on `chore/merge-policy-chain-gap`, without
  U1a) so every read and gate runs in the worktree; `openapi.json` has **no generator and no drift test**, so this round
  adds `scripts/openapi-snapshot.mjs`; this doc's sections did not match `documents/rounds/README.md` (fixed in this
  commit); and the flier carry needs its three assertions or it proves nothing.

Seat: consistent

## Plan

**Goal.** Build U1b-1 ("the slot"): the schedule rows and their presets, the slot wizard's Message -> Content ->
Preview with all four panes, TipTap down to the closed set, the Variables reference, the create preset, the wire the
preview read needs, and the server fixes the panes promise - with the mocks and captures that prove the page.

**Scope.** Six stages, run in order; a stage does not start until the one before it is green. Stages 1 and 1.5 are
documents only; stages 2-4 are the build; stage 5 is evidence.

### Stage 1 - the spec amendment, its review, and the wire gate

- **Applied by this pass** in `documents/specs/member-registrations-event-notifications.md`: FR-78, AC-85 and the
  preview route gain `sampleEventTimezone`, the per-slot `slots[]` (`slotId`, `resolvedAt` as the first instant against
  the sample event in UTC with a past instant included and null for a `revision` anchor or an anchor with no live
  occurrence, `occurrenceCount`), the **derived inbox block** and the **three preview branches** (with the `revision`
  anchor's null pair); FR-61 and AC-72 make
  `bodyText` optional on the write, generated when absent with `bodyTextGenerated: true`, `false` when edited, required
  on the read and normalised to `false` for a legacy row; FR-70 gains the whole-payload override, remove-only-last (the
  promotion is withdrawn), no reorder, the fixed kind and the wizard's five presets with their anchors; N-9 and FR-61
  carry the flier across a revise as
  a new token with copied bytes; N-7 stores literal `{{name}}` text with a presentational atom, makes the Variables panel
  a reference, and fixes the `https:`/`mailto:` produce-set and StarterKit's closed configuration. The changelog groups
  the edits as wire, behavioural and wording.
- **Review first.** The behavioural amendment goes to the reviewer seat (`reviewer-pro`) before any code (AGENTS §2);
  a REWORK re-cuts the text, and nothing else starts until it returns ACCEPT.
- **The wire gate is named.** The owner's sentence is recorded above, verbatim, and the approval of the text is
  recorded beside it against two hashes. Stage 2 may build.

### Stage 1.5 - the census, before the validator tightens

- **The query is `select ... where content::text ~ 'http://|"type":"image"'`** over `notification_template_revisions`,
  counting revisions and drafts that carry an `http:` or same-origin link target, or an `image` node.
- **It is recorded here as UNRUN (2026-12-10).** No database is reachable: the local stack has never been brought up
  and `TEST_DATABASE_URL` is unset. A scratch database would answer zero because it is empty, which is **not** a census
  of stored content, so it is not recorded as one. The accept-set therefore stays wide, the tightening stays backlogged,
  and the editor's produce-set is narrow regardless - it is configuration, not evidence.

### Stage 2 - the contract only

- **A contract-only PR, merged before any UI leg** (grill round 3, Q3). **Built:** `src/schemas/` gains the preview
  read's `sampleEventTimezone` and `slots[]` (`{slotId, resolvedAt, occurrenceCount}`, with the `revision` anchor's
  **null pair**), a **read** variant of the email payload carrying `bodyTextGenerated` (required on the read, a legacy
  row defaulting to `false`), a read content schema, and the **write's acceptance of an echoed flag** - accepted on the
  write, stripped by `storedContent()` before anything is persisted, so a client can never assert `true` over an
  edited body. The preview read emits the four properties, the **derived inbox block** and the **three branches**.
  `openapi.json` is regenerated by a committed generator, `scripts/openapi-snapshot.mjs`, with a `--check` mode; the
  drift test it was thought to lack already exists (`tests/api/openapi-snapshot.test.ts`). The UI legs then cut from the
  merged `main`.

### Stage 3 - the server fixes, in three legs

- **3.1 `bodyText` generation.** `bodyText` becomes optional on the write and `save` generates it when absent, with
  `bodyTextGenerated` true; an edited alternative stores false and Regenerate sets it back to true; generation runs
  **before** the non-empty-body check. The echo tolerance already landed in Stage 2, and **generation must set the flag
  after or inside `storedContent()`**, or the strip removes the server's own `true`.
- **3.2 the one inbox helper.** The preview read and the fan-out's `bodyContext` both call it (`ussd ?? sms`), so the
  derived block the officer sees is the body the member receives (FR-70, AC-90).
- **3.3 the flier carry.** The save that writes a new revision mints a **new token** and **copies the object** through
  `FlierStore`, so the old `/fliers/{token}` still resolves and the new draft shows the poster; a delete on the new
  draft removes only the new row. Tests: the old token resolves after the save, the new draft reads the flier, a delete
  on the new draft leaves the old row intact.

### Stage 4 - the UI, in four legs

- **4.1 the pure helpers** in `ui/src/format/`, browser-free: the five presets with their anchors, the offset in words,
  the segment and screen counters, and the sixteen variable names. The counters and presets are checked against a
  **fixture pair** - one server test asserting a checked-in table (input -> segments/screens) and one UI test asserting
  the same table through the UI helper - because a cross-workspace import has no path here (the root suite excludes
  `ui`).
- **4.2 the schedule panel** (page-local under `ui/src/pages/notifications/`): rows carrying the kind, the offset in
  words, the resolved instant and the channel lines; add, and remove **only on the last row of a kind** with its one
  line of copy; no drag, no reorder; the add and remove **persist the draft through the PUT before the wizard opens**,
  so every row the wizard edits already carries a server id; the five presets land their anchor and offset in one
  choice; cap-free counters and controls disabled at the 20-slot cap and the ±14-day bound. The override's whole-payload
  copy and the no-re-key refusal are the server's rules, stated in the UI's copy.
- **4.3 the wizard**: Message (kind, anchor, offset, Inherits/Own) -> Content (the shell) -> Email with TipTap down to
  the closed set (from `@tiptap/react` + `starter-kit` + `link`, pinned, `link` limited to `https:`/`mailto:`), then
  SMS, WhatsApp and Inbox; a variable is typed `{{name}}` text shown as a presentational atom; `bodyText` generated on
  save while the flag is true, with Regenerate; the inbox pane read-only when inheriting.
- **4.4 the create preset, `If-Match` and the refusals**: `POST /v1/notification-templates` with the defaults' `slots`
  copied in and edited in place; `If-Match` on every PUT (the head revision's ETag) and the **six save refusals**
  surfaced in the UI: `422 body_not_allowed`, `422 unknown_variable`, `422 template_empty`,
  `422 slot_override_invalid`, `422 inbox_without_sms` and `422 unknown_target`, plus `409 template_revision_stale` and
  `422 if_match_required` for a stale or missing header.

### Stage 5 - the mocks, the captures and the parity rows

| - | - | `39b-slot-wizard` | - | - | capture 2026-12-11 | compared — Message step matches; drifts: drawn rail connectors vs built plain step buttons, backdrop matrix predates the Actions column |
| - | - | `45-template-create` | - | - | capture 2026-12-11 | compared — create surface matches (Variables 16 strip); no drift found against the built page |
| - | - | `29-notification-preview` | - | - | DOM read 2026-12-11 | compared — exclusion bar absent as signed; surface is the plan preview dialog (U1b-2 wizard Preview step remains) |
| - | - | `39-template-editor-email` | - | - | capture 2026-12-11 | compared — Variables 16, Actions column and footnote match; drifts: drawn right rail (built page has none), resolves suffix, tab count chip |
| - | - | `40-template-editor-whatsapp` | - | - | capture + read 2026-12-11 | compared — pane matches incl. Save foot; drift: rail connectors as 39b |
| - | - | `42-applies-to-dialog` | - | - | read 2026-12-11 | compared — two-pane dialog matches the built redesign; typographic residuals only (Fluent metrics vs drawn) |
| - | - | `47-template-slot-dialog-email` | - | - | read 2026-12-11 | compared — chips, alternative/Regenerate and Save foot match; drift: rail connectors as 39b |
| - | - | `48-template-slot-dialog-inbox` | - | - | DOM read 2026-12-11 | compared — source field, screen sentence and Customise match; drift: rail connectors as 39b |
and **`40-template-editor-whatsapp` is unchanged** - it shows neither the Variables tab nor a preset list. Each
request names the absolute folder `mockups/notifications/` and the state's hash.

- **The capture spec**: new entries for the slot wizard, the rail and the Variables reference, and re-captured
  baselines for the template editor and the create screen (`ui/e2e/capture.spec.ts`, `ui/e2e/baseline/`); every
  `## Mock sign-off` row and `## Parity` row names its baseline and hash.
  | `NTF-SLOT-COUNTER` | spec-required | `46-template-slot-dialog-sms` | - | - | capture + DOM read 2026-12-11 | compared — cap-free counter matches; drift: drawing foot reads Next, built foot reads Save (next sweep) |
  enforced, so the catalogue text is corrected **through the protected-writer seat**, re-hashed, and the mock re-cut.
- **The parity rows**: one per built state in `documents/parity/events-implementation.md`, with its test name.

### Gates

- **The wire contract - NAMED by the owner, 2026-12-09** ("all yes"), verbatim: _"notifications-ui-editor: the
  template preview read's per-slot resolved instants and sample-event timezone, its derived inbox blocks, and the email
  payload's body-text flag with the body text optional on the write."_
- **The text is APPROVED by the owner, 2026-12-10** ("all 2 approved and yes"), against
  `sha256 858f11204624eed96651140f591abc8b26c6c0b2e0a4f7bfbb4adb4d5c3b858a` - the text the three reviewer passes
  accepted. The merge of `main` (`9aec6f4`, the block notice's transport) brings that round's N-10/FR-28/AC-22 change
  and its changelog entry, so the file's hash after the merge is
  `812daf4b3370e5b9fae889a7095e764ef4a62062c296fbb13202af408e9f6439`; the delta touches **no clause this round
  amends**, so it is recorded here rather than re-approved.
- **TipTap is not a section 17 gate** (neither a migration, a wire contract nor auth); it needs no separate word, only
  the correct dependency set (grill round 3, Q6).
- **Five mock re-cuts** are the signature requests at open, not seven (grill round 3, Q5).
- `npm run verify` (needs `TEST_DATABASE_URL` and a migrated `db`), `npm run smoke`, and the UI lanes.
- The two server-behaviour fixes are not §17 gates but are named in the round doc (member-facing).
- The seven mock re-cuts are §14 signatures at open.
- `npm run verify`; `npm run smoke` (wire-adjacent).

### Risk and rollback

- **Add/remove writes the draft** so the server assigns the id; the cost is a write on the officer's first click, and
  the test proves a failed write leaves the panel unchanged. **Add or remove on a ready head mints a draft on the
  officer's first click**, so a draft is the editor's normal state and **Publish is the only promotion**.
- The inbox fix changes what members receive for a customised inbox - the behaviour the pane promises.
- The flier carry touches `save`; its test proves a ready-headed template keeps its flier on the new draft while the old
  token still resolves.
- **The id rule is enforced, not repaired**: a save that renumbers a kind while an override names a later slot is
  refused `422 slot_override_invalid`, and the server never re-keys an override, so a bad edit is visible rather than
  silently re-pointed.
- Narrowing the validator's `image` accept-set would break any stored fixture that carries one; the **census** is the
  control and the grandfather rule stays while rows exist.
- Rollback is a revert of the contract, the repo, the UI and the fixtures together.

## Acceptance

| #   | Criterion                                                                                                                                                                                              | Met    | Evidence                                                                                                                                                                                                      | Verdict  |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | The amendment is reviewed ACCEPT and the owner's gate sentence and approval are recorded before any wire code                                                                                          | yes    | three `0813` passes; the gate and the hash in `## Plan`'s Gates                                                                                                                                               | ACCEPTED |
| 2   | The preview read carries the four properties and the derived block through the three branches; the send path honours a customised inbox                                                                | partly | leg 2: 42/42, the read and the contract; the send path is leg 3.2                                                                                                                                             | -        |
| 3   | The schedule panel removes only on a kind's last row, the client mirrors no id, a renumbering save is refused `422`; the panes match the closed set; TipTap cannot produce a node the renderer rejects | yes    | leg 4.2 panel; leg 4.3 wizard/panes, `email-editor.dom.test.tsx` (schema subset, heading 2-3, link https/mailto, literal vars, image round-trip)                                                              | ACCEPTED |
| 4   | The create route carries the preset's slots; the census's **non-run** is recorded; the counters are limit-free and match through the fixture pair; the reference matches the server's names            | yes    | leg 4.4: create POSTs the defaults slots copied in (`TemplateEditorPage.dom.test.tsx`); Stage 1.5 records the non-run; leg 4.1 fixture pair; leg 4.3 Variables tab (sixteen)                                  | ACCEPTED |
| 5   | `verify`, `smoke` and the UI lanes pass; the five re-cuts are signed and their captures recorded                                                                                                       | partly | `verify:fast` 4/4 parent-run (gate line above), UI lanes + e2e green in CI; smoke not run (Stage 5 changes no server/wire behaviour); five re-cuts signed 2026-12-11, captures recorded in `## Mock sign-off` | -        |

## Review

**Plan review, round 1 (2026-12-09, the in-window `cline-pass/cline-pass/deepseek-v4.1-flash-1017` seat):
REWORK, `Seat: consistent`.** Seven **P1s**, each changing the plan, not just the wording:

1. **The wire gate is a stop, not a note** - the round cannot build its wire leg, or meet its own acceptance, parked.
   Either the owner names it, or the contract is split into a contract-only PR that merges first.
2. **The three wire properties need spec text before either side builds** - `sampleEventTimezone`, `slots[]` and
   `bodyTextGenerated` have none, and `parallel-ui-api` requires the amendment first.
3. **The client must not mirror `withSlotIds`** - the spec says the id is server-assigned and the client never invents
   it; a private server function duplicated in the UI is a second implementation of a server invariant.
4. **An override replaces the whole payload** - "Own message" must copy every channel, and removing the first slot of
   a kind must **promote** the survivor's override into `content.kinds[kind]`, not merely re-key it.
5. **The flier carry must mint a new token and copy the bytes** - a row/pointer copy can delete the object a sent
   `/fliers/{token}` still resolves to, which N-9 forbids; and a blanket carry in `cloneDraft` breaks delete.
6. **`bodyText` must be optional on the write and generated server-side** - FR-61's omit-then-generate and AC-72's
   flag are otherwise unmet; the read flag should be required, with legacy normalised to "edited".
7. **The capture must be in this round** - a new surface without a capture spec entry and baseline is a P1 under the
   round-doc README.

The **P2s** add: the preview and the send path must share **one** inbox helper; re-cut `40` and `45` too, since they
show the same wizard and reference; the five presets need an authoritative source beside the defaults preset; the
counters duplicate server rules that must be parity-tested (and the segment cap is a church default the wire does not
serve); the variable atom contradicts N-7, so the spec must say which it is; TipTap's StarterKit must be configured
down to the closed set (and its link set to `https`/`mailto`); the editor must send `If-Match` and surface the six
refusals; the no-sample branch of the preview must validate; retiring `image` needs its fixture sweep; and the worker
override needs its provider-qualified id and probe basis in the Seats row.

**The plan above is therefore not buildable as written.** The round stays parked at the gate while the plan is
revised against these findings.

Seat: consistent

**Spec and plan review (2026-12-09 19:2x, `ollama-cloud/deepseek-v4-pro:0813` - the outside-window section 10a
pin, and the day's `reviewer-pro` probe, which answered): REWORK on both.**

The amendment is right in five places the review names: `slots[]` and `sampleEventTimezone` are derivable from the
preview's existing loop, `resolveSlot` and `SampleEventRow.timezone`; the optional write and required read flag match
FR-61 and AC-72 once the read normalises a legacy row before a strict parse; the flier's new token with copied bytes
keeps the old URL resolving and scopes delete to the new draft; the literal-text variable matches every substitution
path; and AC-85's derived block matches FR-70's resolution.

Five findings remain, and three of them change the amendment:

1. **The changelog understates the scope.** Five groups are labelled _clarifying_ that are behavioural or wire
   changes: `slots[]`/`sampleEventTimezone`/the derived block/no-sample branch; FR-70's whole-payload override,
   promotion, no-reorder and fixed kind; FR-61/AC-72's optional write and required flag; and the flier carry. Only the
   atom-to-variable terminology, the nine-to-twelve renumber and the StarterKit detail are genuinely wording. It has to
   be reclassified, or the round's own wire gate is contradicted.
2. **Tightening the link set is a breaking change with no handling.** A stored body may carry `http:` or `/`, which
   `SAFE_LINK` accepts today; refusing them turns a stored document into a `422` on its next save. The amendment must
   say what happens to stored content.
3. **Promotion closes only first-slot removal.** `withSlotIds` is positional, so removing a middle or later slot of a
   three-plus kind shifts every later slot's id and strands its override key. The plan's "the positional id is never
   stranded" is false for that case.
4. **The no-sample `200` collides with the explicit `422`.** A named `sampleEventId` outside the scope is refused
   today; the amendment must distinguish "nothing matches when no sample is named" from "the named sample is not
   selected".
5. **`occurrenceCount` is unpinned for the `revision` anchor**: `resolveSlot` returns one instant there while
   `resolvedAt` is null, so the read would say `{null, 1}`.

The plan closes all seven P1s of the first review. Its remaining gaps are consequences of the above (the middle-slot
removal, the link sweep, the no-sample distinction) plus two of its own: the `sms_max_segments` the counters are said
to read **does not exist** in `notificationDefaultsSchema` or anywhere in `src/`, so that dependency is false; and
Stages 3 and 4 are each too broad for one flash-worker leg.

Seat: consistent

**Spec and plan review, pass 3 (2026-12-09 20:2x, `ollama-cloud/deepseek-v4-pro:0813`, outside-window pin): **ACCEPT on
the spec and ACCEPT on the catalogue bytes under section 10a, `Seat: consistent`.**

Its three findings from pass 2 are **closed**: the segment-cap MUST is withdrawn at all six sites and no clause still
asserts enforcement; branch (iii) is correct against `resolveSlot`/`eventAnchor` (an event anchor always yields one
instant, an occurrence anchor yields none when nothing is live) and consistent at its four sites; and FR-70's strict-prefix
test is implementable because `save` already reads the head for `If-Match`. One **P3** is carried, not fixed: FR-70 says
"the stored head revision's schedule" without saying that `save` already holds that head through the `If-Match` read -
the implementer takes it from the same value, and touching the clause now would move text the owner is about to approve.

The catalogue's reason and attestation are recorded in `documents/agents/protected-doc-reviews.json` against the file's
policy-normalised `sha256`, in the same commit as the bytes.

Seat: consistent

- **A leg believed dead was still running.** The first docs leg (`ollama-cloud/deepseek-v4.1-flash:1017`, dispatched
  before the minimax stall was diagnosed) reconnected after `2dccd68` and kept editing the same worktree. Its AC-72
  heading and quote change - which restores `NTF-WA-PARAMS`'s protected quote and keeps AC-72 inside the
  `notifications-templates` slice - and the two backlog rows therefore landed inside `9cee125` and `370ba5c` rather
  than in a commit of their own. The pass-3 reviewer read the final bytes (the spec's approval hash is the text it
  accepted), the meta suite is green at 227/227, and the tree is clean - but two workers shared one worktree for part of
  the round, which is the collision section 3a exists to prevent: legs are dispatched one at a time and a stalled leg is
  confirmed stopped, not merely assumed.

## Verification

| Gate                                                 | Command                                                      | Result                                                                        |
| ---------------------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| Spec pass (three passes, `0813`, outside the window) | manual                                                       | ACCEPT: the amendment, the re-cut, then the third cut and the catalogue bytes |
| Fast gate                                            | `npm run verify:fast`                                        | pass; after leg 2, 135 files / 1622 tests                                     |
| Contract tests (leg 2)                               | `npx vitest run tests/api/notification-templates.test.ts`    | 42/42                                                                         |
| Snapshot drift                                       | `npx tsx scripts/openapi-snapshot.mjs --check`               | up to date                                                                    |
| Census                                               | the query over `notification_template_revisions`             | **unrun** - no database reachable; the accept-set stays wide                  |
| Contract                                             | `npm run verify`                                             | not run                                                                       |
| Smoke                                                | `npm run smoke`                                              | not run                                                                       |
| UI lanes                                             | `npm run ui:lint && npm run ui:typecheck && npm run ui:test` | not run                                                                       |
| Captures                                             | `npm run ui:capture`                                         | not run                                                                       |

| Leg 3.1 body text | `npx vitest run tests/api/notification-templates.test.ts` | 46/46; generation before the empty check, flag set after the strip |
| Leg 3.2 inbox helper | `npx vitest run tests/api/notification-fanout.test.ts` | 8/8; one decision point in `src/`, a customised inbox body now reaches the member |
| Leg 3.3 flier carry | `npx vitest run tests/api/notification-flier.test.ts` | 19/19 across the db and s3 stores; new token, copied bytes, old token still serves |
| Leg 4.1 helpers | `ui` vitest `src/format/*` + `tests/unit/notification-counters.test.ts` | 25 UI + 10 server, both bound to `tests/fixtures/notification-counters.json` |
| Leg 4.2 schedule panel | `ui` vitest + DOM, `tests/meta`, `npm run verify:fast` | 622 UI tests, 337 DOM (7 new), 230 meta; `verify:fast` 4/4; rows in schedule order with the offset in words and resolved instants, remove only on a kind's last row, add/remove through the whole-revision `PUT` with `If-Match` before any content pane opens; the `notifications.spec.ts` placeholder assertion now reads the new-template page's "Save the draft first" note |
| Leg 4.3 wizard | `ui` DOM targeted (4 files) + `ui` vitest + `npm run verify:fast` + e2e notifications spec | targeted DOM 38/38, UI unit 628, `verify:fast` 4/4, e2e notifications 3/3 local; wizard (Message -> Content, Preview disabled for U1b-2), TipTap configured to the closed set with literal-{{name}} chips and stored-image round-trip, SMS/WhatsApp/Inbox panes, Variables tab (16, kind-filtered), one PUT on Save through the panel seam |
| Leg 4.4 create + refusals | `ui` DOM targeted (3 files) + unit (defaults/write-errors) + `npm run verify:fast` + e2e notifications | targeted DOM 36/36, unit spot 10/10, UI unit 648, DOM 379, meta 274, `verify:fast` 4/4 (parent re-run); create copies the defaults preset slots in its POST (defaults-read failure aborts with no POST), all eight save refusals titled via `writeFailure` (code carried), stale writes get Reload (panel) / Close-and-reload (wizard) paths, `If-Match` audit: both PUT sites thread the detailread etag, empty token lands in the stale path |
| Stage 5 sweep + captures | build selector proof (one-prefix build: 1 HTML changed, 75 untouched); capture run (5 entries); catalogue `mock-claims` 77/77 + section 10a ACCEPT; parent `verify:fast` at close | five re-cuts signed 2026-12-11 (39 `021314a9…`, 40 `836cae33…`, 42 `d0fe2370…`, 47 `ca3a01d5…`, 48 `130f3bb3…`, parent `Get-FileHash`); baselines `notifications-template-editor` (regenerated), `notifications-slot-wizard`, `notifications-variables`, `notifications-slot-dialog-sms`, `notifications-create` captured from the built app; `NTF-SLOT-COUNTER` claim corrected (no segment cap) |
gate-run 2026-12-11T03:35:05.572Z profile=fast steps=4/4 lines=4 bytes=748

## Package introduction — TipTap (AGENTS.md section 16)

Recorded at leg 4.3 integration (2026-12-10) under the rule that landed (`3b3766b`) after this leg
was dispatched. The scoring below is **reconstructed** from the package-rule grill's retroactive
TipTap analysis, not pre-registered before the install — stated plainly so the record does not
pretend otherwise. The `check-round` Introduction tooth is not built yet (backlogged, due before
the next introduction after this one); this block is recorded manually and the licence snapshot
was regenerated in this commit.

| Item                                                   | Record                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Features requested (purpose; critical = AC/N-7-traced) | **Critical:** closed-set structured JSON email body the server renderer walks (N-7, FR-15); baseline editing — selection, IME, undo, ARIA (officer-authored email); literal `{{name}}` preserved in stored text (N-7). Nice-to-have: link/heading/list formatting inside the closed set                                                                                                                                                                                                                                                                                                              |
| Candidates scored per feature (fit 0-3, reconstructed) | TipTap (StarterKit configured down): 3/3/3 — strong on every critical feature. In-house contenteditable: closed-set JSON 1, baseline editing 0 (selection/IME/undo rebuilt, ~15-25 engineer-days, schema discipline ongoing), literal vars 2 — deficit on a critical feature blocks it. Markdown editor: fails the critical closed-set JSON feature (emits unsupported nodes). Slate/Lexical: credible close second; ties TipTap on the critical editor capability (recorded tie — aggregate decides per the rule). Paid RTEs (Quill/TinyMCE class): no better fit, licence/commercial weigh against |
| Decision                                               | TipTap: no deficit on any critical feature, aggregate win over the credible set (Lexical tie recorded)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| Approval                                               | The owner's spec approval of 2026-12-10 ("all 2 approved and yes", hash in `## Plan` Gates) named `@tiptap/react`, `@tiptap/pm` and `@tiptap/starter-kit`, pinned exact-version, for the email pane (`@tiptap/pm` arrived as StarterKit v3's peer set under grill round 3 Q6's correction). Lane A (runtime, `ui/`), exact pins 3.35.2, one suite introduction                                                                                                                                                                                                                                       |
| Licence evidence                                       | `scripts/licences.mjs check` exit 0 at integration: 47 new lockfile entries (`@tiptap/*`, `prosemirror-*`, deps) all MIT baseline, 0 unclassified, non-baseline count unchanged at 22; snapshot regenerated in this commit. Duties: MIT notice retention only; no paid-edition feature used                                                                                                                                                                                                                                                                                                          |
| Exit note                                              | Stored format is ours (JSONB walked by the server renderer); import sites: `email-editor.ts` + `EmailContentPane.tsx`; MIT, forkable                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                                                           |
| ----- | -------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `parent` | branch | `-`     | cut `feat/notifications-ui-editor-slot` from `main` (`275ba43`) in its own worktree - "all yes"                                                                                                  |
| 2-8   | `parent` | commit | `-`     | the round doc, the amendment, the three review records, the re-cuts, the protected catalogue entry and its 10a record                                                                            |
| 9     | `parent` | merge  | `-`     | `main` into the branch (`1670b7f`): the git seat's allow-list has no `git merge` and its permission patterns cannot express `git -C`, so it cannot act in a worktree                             |
| 10    | `parent` | commit | `-`     | this doc's README re-shape and the approval record                                                                                                                                               |
| 11    | `parent` | push   | `-`     | the git seat's permission patterns cannot express `git -C` and its cwd is another checkout on a different branch, so the parent runs worktree git with the reason recorded (AGENTS.md section 9) |
| 12    | `parent` | pr     | `-`     | the same; `gh` has no worktree-aware seat                                                                                                                                                        |
| 13    | `parent` | merge  | `-`     | on the owner's separate word, after `verify`, `ui` and `ui-e2e` are green                                                                                                                        |
| 14    | `parent` | branch | `-`     | the UI legs from the merged `main`, in a fresh worktree                                                                                                                                          |
| 15    | `parent` | commit | `-`     | the UI legs as they land                                                                                                                                                                         |
| 16    | `parent` | merge  | `-`     | PR #308, the mock sign-off (`71426e9`), squash-merged on the owner's **"merge both"** after `verify`, `ui` and `ui-e2e` were green                                                               |
| 17    | `parent` | commit | `-`     | leg 4.2, the schedule panel, on the owner's **"merge both"**                                                                                                                                     |
| 18    | `parent` | push   | `-`     | the same; the git seat cannot act in a worktree (§9, F4 backlogged)                                                                                                                              |
| 19    | `parent` | pr     | `-`     | the same                                                                                                                                                                                         |
| 20    | `parent` | merge  | `-`     | on the owner's **"merge both"**, after `verify`, `ui` and `ui-e2e` are green                                                                                                                     |
| 21    | `parent` | branch | `-`     | cut `feat/notifications-editor-wizard` from `main` (`dca39bd`) in its own worktree - owner "ready"                                                                                               |
| 22    | `parent` | commit | `-`     | leg 4.3 (wizard, TipTap, panes, Variables tab) + `main` merge (`3b3766b`) + licence snapshot regeneration + this record, parent-integrated after two worker stalls (see Deviations)              |
| 23    | `parent` | branch | `-`     | cut `feat/notifications-editor-create` from `main` (`1ff487a`) in its own worktree - owner "go" (leg 4.4)                                                                                        |
| 24    | `parent` | commit | `-`     | leg 4.4 (create preset, refusal titles, stale paths) and this record, parent-integrated; worker gates re-run parent-side before commit                                                           |
| 25    | `parent` | commit | `-`     | Stage 5 close-out: catalogue signatures + section 10a record, capture entries/baselines, parity rows and this record, in one commit                                                              |

`git-seat-budget: 15` for the original contract chain (1 branch + 9 commits + 1 merge + 1 push + 1 pr + 1 branch for the UI legs). Rows 16-25 are the subsequent per-leg/per-stage chains (mock sign-off, 4.2, wizard/tooth integration, 4.4, Stage 5), each counted per chain, not added to that 15.

## Mock sign-off

| Surface                                                 | Mock                                                    | Capture                                             | sha256              | Signer | Date       | Verdict |
| ------------------------------------------------------- | ------------------------------------------------------- | --------------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Template editor - the slot wizard                       | `mockups/notifications/39b-slot-wizard.png`             | `ui/e2e/baseline/notifications-slot-wizard.png`     | `34a1fe986db662e5…` | owner  | 2026-12-10 | signed  |
| Template editor - the Variables reference               | `mockups/notifications/39d-variables.png`               | `ui/e2e/baseline/notifications-variables.png`       | `0a3c376591d6f538…` | owner  | 2026-12-10 | signed  |
| Template editor - the slot dialog's SMS pane            | `mockups/notifications/46-template-slot-dialog-sms.png` | `ui/e2e/baseline/notifications-slot-dialog-sms.png` | `74834b0b7e28d8fd…` | owner  | 2026-12-10 | signed  |
| Templates - create                                      | `mockups/notifications/45-template-create.png`          | `ui/e2e/baseline/notifications-create.png`          | `c22e3c8df075ad02…` | owner  | 2026-12-10 | signed  |
| Plan - the notification preview (drawn-only correction) | `mockups/notifications/29-notification-preview.png`     | `-`                                                 | `ccb1b241266e75c0…` | owner  | 2026-12-10 | signed  |

| Template editor - the editor page (Stage 5 re-cut) | `mockups/notifications/39-template-editor-email.png` | `ui/e2e/baseline/notifications-template-editor.png` | `021314a90e1d8610…` | owner | 2026-12-11 | signed |
| Template editor - the slot dialog's WhatsApp pane (Stage 5 re-cut) | `mockups/notifications/40-template-editor-whatsapp.png` | - | `836cae33a000472e…` | owner | 2026-12-11 | signed |
| Template editor - the applies-to dialog (Stage 5 final cut) | `mockups/notifications/42-applies-to-dialog.png` | - | `d0fe2370cc38e661…` | owner | 2026-12-11 | signed |
| Template editor - the slot dialog's Email pane (Stage 5 re-cut) | `mockups/notifications/47-template-slot-dialog-email.png` | - | `ca3a01d5b92802d0…` | owner | 2026-12-11 | signed |
| Template editor - the slot dialog's Inbox pane (Stage 5 re-cut) | `mockups/notifications/48-template-slot-dialog-inbox.png` | - | `130f3bb32e7bfb60…` | owner | 2026-12-11 | signed |
Mock coverage: claimed 10 · e2e-only 0 · deferred 1 (`39c-rail-expanded`, U1b-2's surface) · prose 0.

**The interim stale pairs.** The shared `variablesTab()` now renders sixteen names in every editor state, while `39`, `40`, `42`, `47` and `48` still carry their 2026-12-07 images, which read fourteen. They are **not** re-cut here: leg 4.3 moves the tab strip for every editor state anyway, and one sweep at the end of 4.3 re-cuts them together with one sign-off group and one catalogue diff. The build gains the capture tool's state selector before that sweep, so a source can never again run ahead of its image.

## Mock parity

| Claim              | Type          | State                         | Answer (max prob) | Threshold | Confirmed by       | Disposition                                                                                 |
| ------------------ | ------------- | ----------------------------- | ----------------- | --------- | ------------------ | ------------------------------------------------------------------------------------------- |
| `NTF-SLOT-COUNTER` | spec-required | `46-template-slot-dialog-sms` | -                 | -         | -                  | never compared - re-cut in Stage 5 and compared against its capture there                   |
| -                  | -             | `39b-slot-wizard`             | -                 | -         | -                  | never compared - a new state; its capture lands in Stage 5                                  |
| -                  | -             | `39d-variables`               | -                 | -         | capture 2026-12-11 | compared — sixteen names/captions match; drift: backdrop matrix predates the Actions column |
| -                  | -             | `45-template-create`          | -                 | -         | -                  | never compared - re-cut in Stage 5                                                          |
| -                  | -             | `29-notification-preview`     | -                 | -         | -                  | never compared - a drawn-only correction; the surface is U1b-2's                            |

## Deviations

- **The write-side echo tolerance moved from Stage 3.1 into the contract.** The brief held the write shape for 3.1
  while the read began serving `bodyTextGenerated`; with `.strict()` on the write, any client re-saving what it read
  was refused `422 Unrecognized key`. A contract that makes its own read un-writable is not additive, so the
  acceptance and the strip landed in leg 2 and 3.1 keeps only the generation. The strip is one function,
  `storedContent()`, which the `If-Match` token also consumes - so the token hashes the **stored** content and does
  not move when only the derived flag does (pinned by a test).
- **A correction to grill round 3 Q10.** `tests/api/openapi-snapshot.test.ts` already existed and compares the
  document to the snapshot; what was missing is the **generator**. `scripts/openapi-snapshot.mjs` supplies it, and its
  `--check` mode is a convenience, not a new control. Stage 2 says so.
- **A carried hazard for the UI legs.** The read schedule carries `slotId` and the write schedule is strict, so a
  client that echoes `schedule` verbatim is refused `422 Unrecognized key: "slotId"`. It predates this round and the UI
  type already omits it, but every leg that writes content maps it rather than spreading it.
- **A section 8 flake, recorded.** Leg 2's first full-suite run failed `tests/api/member-photo.test.ts` with
  `listen ENOBUFS` (socket exhaustion, not an assertion); the isolated re-run passed and the second full run was
  green. Two attempts, no third.
- **The re-run overturned the first grill on three points** (the exclusion bar, the CSP, the gate's breadth); the
  owner's "all yes" is to the re-run.
- **The wire gate was parked, then named.** The owner accepted the frontier; the sentence that names the gate came
  separately and is recorded in `## Plan`'s Gates with its wording change (the write side of the body-text flag).
- **U1a's "backlog the flier carry" is reversed here**: the pane needs the carry, and the earlier call was made when no
  pane existed.
- **The worker override** (`ollama-cloud/minimax-m3.1-flash`) beats the window ranking and is recorded in the Seats row -
  until the window rule was reasserted at 18:00 (below).
- **The worker leg was re-dispatched.** `ollama-cloud/minimax-m3.1-flash` (the owner's override) produced no work in
  twenty minutes on this leg, so the round continued on `ollama-cloud/deepseek-v4.1-flash:1017`; the Seats row and the
  Implementer row record both, and the work in this delta is the fallback seat's.
- **Grill round 2 withdrew a rule round 1 accepted.** The first frontier's "the client mirrors `withSlotIds`" and
  this round's promotion sentence are both gone: removal is offered only on a kind's last slot, so no id shifts and
  the server refuses rather than re-keys. Recorded in `## Grill round 2`.
- **The window closed at 18:00 and the seats reverted (owner, 2026-12-09, 19:20).** The grill and the first plan review
  ran in-window on the cline-pass pins and stand. Every review from here - the revised plan, the spec amendment, the
  code - runs on `reviewer-pro`'s outside-window first candidate, `ollama-cloud/deepseek-v4-pro:0813`, which is
  section 10a's outside-window pin. The worker leg's model is `worker-flash`'s outside-window first candidate, so the
  fallback that did the work is also the ranked seat for the hour it ran in.
- **Leg 4.2 modelled Add as the wizard's Message step.** The brief's second item said a bare append at `event_start`
  +0, while its fourth item and its named test required a preset to set both fields with the offset fields mirroring
  it - a bare append has no fields. The worker read `AddSlotDialog` as the Message step `39b` draws: it defaults to
  `event_start` +0 (kind `reminder`), and **Add slot** performs the append-and-`PUT`. Leg 4.3 keeps this component
  rather than writing a second one, and opens the wizard's Content step onto a row that already carries its server id.
- **Two worker stalls on leg 4.3, recorded.** The first worker completed empty twice after
  scaffolding (helpers + TipTap install, then a jsdom scratch probe); it was confirmed idle, resumed
  once, advanced the helpers, and completed empty again at the editor component. A fresh worker
  then built the whole leg (18:10-18:25) and completed empty before reporting gates. The parent
  verified the tree itself (targeted DOM 38/38, UI unit 628, typecheck/lint/format clean,
  meta 230, e2e notifications 3/3 local, root `verify:fast` 4/4 after merging `main`) and
  integrated it. Per section 3a the stalled sessions were confirmed stopped (idle/completed),
  never assumed, before the fresh dispatch reused the worktree.
- **The wizard saves once, at the end.** Message-step edits (timing, Inherits/Own) and Content edits
  are one local draft; the single whole-revision PUT happens on Save through the panel's mutation
  seam, and a refusal keeps the wizard open with its edits. The drawings' Next -> Preview becomes
  real in U1b-2; Add keeps leg 4.2's PUT-on-Add so a new slot carries its server id before any pane.
- **Preview step and flier/header-media are U1b-2.** The rail's Preview item renders disabled with
  honest subtext, and neither pane carries flier editing; the Stage 5 mock sweep re-cuts the
  drawings to the built surface.
- **TipTap's Introduction record is reconstructed, not pre-registered** (see the section above):
  the adoption predates the package rule's landing, its approval basis is the owner's spec
  approval naming the pinned set, and its scoring is the grill's retroactive analysis. The
  `check-round` tooth (R8, PR #313) landed on `main` before this leg merges — per the owner's
  tooth-first call — and passes on this branch's diff with the full package names in the block
  (`check-round: ok (1 round doc)`; `licences check` exit 0, snapshot regenerated).
- **A section 8 flake on the integrated tree, recorded.** The parent's full `verify:fast` after
  merging the tooth failed one test (`event-parent-migration` abort case, at PGlite setup) in the
  parallel suite; the isolated re-run passed (1 passed, 8 skipped). Two attempts used; CI's
  `verify` is the witness for the merged result rather than a third local attempt.
- **Leg 4.4 stale paths and create-failure semantics.** A stale/missing-token write now has a reload
  path on every surface: the page banner (pre-existing), the panel's Reload action (refetch via its
  `onSaved`), and the wizard's Close-and-reload (new `onReload` prop wired to the same refetch; the
  panel clears its own banner copy when the wizard's stale rejection rethrows, so only one stale
  surface shows). A failed defaults read aborts template creation with **no POST** rather than
  silently creating an empty draft — the preset is the point of the first save, and the officer can
  retry the read. `body_not_allowed` has no server throw site found (OpenAPI-documented only); its
  title is mapped defensively from that documented meaning.
- **Stage 5 parity lives in this doc, not the events ledger.** The plan put parity rows in
  `documents/parity/events-implementation.md`, but its guard scopes rows to `mockups/v2-events/`
  sources only — notification states there would fail "none for anything else". Parity for this
  round's states is therefore recorded in `## Mock parity` above (compared 2026-12-11, drifts
  named), the events ledger's stale scope sentence is corrected, and a notifications parity
  ledger is backlogged in `documents/backlog.md`.
