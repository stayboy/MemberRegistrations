# Round - notifications-ui-editor-slot

|                        |                                                                                                                                                                                         |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - **building**: the wire gate is named and the amendment is being re-cut against the review                                                                                        |
| Tier                   | 2 - Reviewed (wire contract + server behaviour + a new dependency)                                                                                                                      |
| Mode                   | `attended` (the re-run grill; the owner answered "all yes")                                                                                                                             |
| Base                   | `275ba43`                                                                                                                                                                               |
| Review rounds          | 0                                                                                                                                                                                       |
| Gate runs in parent    | 0                                                                                                                                                                                       |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-61, FR-70-FR-78, AC-72, AC-79, AC-85, AC-96; N-7)                                                                     |
| Workers                | `single`                                                                                                                                                                                |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (the `worker-flash` class's outside-window first candidate, after the owner's `ollama-cloud/minimax-m3.1-flash` override produced no work) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                                 |
| Grill seat             | `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (inside 12:00-18:00, Wednesday 2026-12-09) - skill: `grilling`; `grill-me` read and quoted                               |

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

## Plan

**Goal.** Build U1b-1 ("the slot"): the schedule rows and their presets, the slot wizard's Message -> Content ->
Preview with all four panes, TipTap down to the closed set, the Variables reference, the create preset, the wire the
preview read needs, and the server fixes the panes promise - with the mocks and captures that prove the page.

**Scope.** Five stages, run in order; a stage does not start until the one before it is green. Stage 1 is documents
only; stages 2-4 are the build; stage 5 is evidence.

### Stage 1 - the spec amendment, its review, and the wire gate

- **Applied by this pass** in `documents/specs/member-registrations-event-notifications.md`: FR-78, AC-85 and the
  preview route gain `sampleEventTimezone`, the per-slot `slots[]` (`slotId`, `resolvedAt` as the first instant against
  the sample event in UTC with a past instant included and null for a `revision` anchor or an anchor with no live
  occurrence, `occurrenceCount`), the **derived inbox block** and the **no-sample branch**; FR-61 and AC-72 make
  `bodyText` optional on the write, generated when absent with `bodyTextGenerated: true`, `false` when edited, required
  on the read and normalised to `false` for a legacy row; FR-70 gains the whole-payload override, the removal
  promotion, no reorder, the fixed kind and the wizard's five presets; N-9 and FR-61 carry the flier across a revise as
  a new token with copied bytes; N-7 stores literal `{{name}}` text with a presentational atom, makes the Variables panel
  a reference, and fixes the `https:`/`mailto:` link set and StarterKit's closed configuration. The changelog names the
  two behavioural edits (N-7's wording and the link set).
- **Review first.** The behavioural amendment goes to the reviewer seat (`reviewer-pro`) before any code (AGENTS §2);
  a REWORK re-cuts the text, and nothing else starts until it returns ACCEPT.
- **The wire gate is a stop, not a note.** Stage 2 begins only when the owner gives the sentence in full:
  `notifications-ui-editor: the template preview read's per-slot resolved instants and sample-event timezone, its
derived inbox blocks, and the email payload's body-text generated flag`. Without it the contract is split into a
  contract-only PR that merges first and the UI builds against the snapshot; otherwise the round stays parked.

### Stage 2 - the wire, with no client mirror

- **Contract first**: `src/schemas/` gains the preview read's `sampleEventTimezone` and `slots[]`, and the email
  payload's `bodyText` (optional on the write) and `bodyTextGenerated` (required on the read); `openapi.json` is
  regenerated and the committed snapshot updated in the same PR, so the UI has a frozen seam (`parallel-ui-api`).
- **The slot id stays the server's.** The template read returns each schedule slot's `slotId`, and the schedule panel's
  **add and remove persist the draft through the PUT before the wizard opens**, so every row the wizard edits already
  carries a server id and a new slot's override is authored after the write that created it. There is **no client copy
  of `withSlotIds`**: one server function assigns and returns ids for save and read, and the UI only carries back the
  ids it was given (the plan review's P1 3 removed the mirror).
- **The server normalises the two content invariants on every write**: an override replaces the whole kind payload, and
  removing a kind's first slot promotes the survivor's override into `content.kinds[kind]`.
- **Tests**: the preview read's four properties, the derived inbox block, the no-sample `200`, and `bodyTextGenerated`
  with a legacy row normalised to `false`.

### Stage 3 - the server fixes

- **One inbox helper**, shared by the preview read and the fan-out (`ussd ?? sms`), so the derived block the officer
  sees is the body the member receives (FR-70, AC-90). The send path's `bodyContext` calls it; the preview calls it.
- **The flier carry**: the save that writes a new revision mints a **new token** and **copies the object** through
  `FlierStore`, so the old `/fliers/{token}` still resolves and the new draft shows the poster; a delete on the new draft
  removes only the new row. Tests: the old token resolves after the save, the new draft reads the flier, a delete on
  the new draft leaves the old row intact.
- **`bodyText` generated in `save` when absent**, with `body_text_generated` true; an edited alternative stores false;
  Regenerate sets it back to true.
- **`image` retired** from the validator's node set, with the **fixture sweep**: every fixture document carrying an
  `image` node is converted or removed, so no fixture fails the new validator.
- **The link allowlist**: `https:` and `mailto:` only, refused as `422 body_not_allowed` naming the mark.

### Stage 4 - the UI

- **The schedule panel** (page-local under `ui/src/pages/notifications/`): rows carrying the kind, the offset in words,
  the resolved instant and the channel lines; add and remove (remove + add is the only way to change a kind); no drag,
  no reorder; the five presets land their anchor and offset in one choice; controls disabled at the 20-slot cap and the
  ±14-day bound. The removal's promotion and the override's whole-payload copy are the server's rules, stated in the
  UI's copy.
- **The wizard**: Message (kind, anchor, offset, Inherits/Own) -> Content (four panes: Email, SMS, WhatsApp, Inbox) ->
  Preview. TipTap from `@tiptap/react` + `starter-kit` + `link`, pinned, with StarterKit configured **down to the closed
  set** and `link` limited to `https:`/`mailto:`; a variable is typed `{{name}}` text shown as a presentational atom;
  `bodyText` generated on save while the flag is true, with Regenerate; the inbox pane read-only when inheriting.
- **The counters**: SMS segment and USSD screen counts are **pure client copies** of the server rules, **parity-tested**
  against the server's functions. The `sms_max_segments` cap comes from **`GET /v1/notification-defaults`** - the same
  read that seeds the create preset - not from the preview wire, so the gate stays exactly the four properties above.
- **The Variables reference**: the sixteen names, kind-filtered, from one guarded constant, with no insert control.
- **The create preset**: `POST /v1/notification-templates` with the defaults' `slots` copied in and edited in place.
- **`If-Match`** on every PUT (the head revision's ETag) and the **six save refusals** surfaced in the UI:
  `422 body_not_allowed`, `422 unknown_variable`, `422 template_empty`, `422 slot_override_invalid`,
  `422 inbox_without_sms` and `422 unknown_target`, plus `409 template_revision_stale` and `422 if_match_required` for a
  stale or missing header.

### Stage 5 - the mocks, the captures and the parity rows

- **The re-cuts**: `39b-slot-wizard` (new), `39c-rail-expanded` (new), `39d-variables` (new), `29-notification-preview`
  without the exclusion bar, `46-template-slot-dialog-sms` without the three-segment claim, and
  `40-template-editor-whatsapp` and `45-template-create`, which show the same wizard and reference. Each is a §14
  signature request at open and names the folder `mockups/notifications/`.
- **The capture spec**: new entries for the slot wizard, the rail and the Variables reference, and re-captured
  baselines for the template editor and the create screen (`ui/e2e/capture.spec.ts`, `ui/e2e/baseline/`); every
  `## Mock sign-off` row and `## Parity` row names its baseline and hash.
- **`NTF-SLOT-COUNTER`**'s protected claim says "against the church's limit of three segments"; the cap is a church
  default, so the catalogue text is corrected **through the protected-writer seat**, re-hashed, and the mock re-cut.
- **The parity rows**: one per built state in `documents/parity/events-implementation.md`, with its test name.

### Gates

- **The wire contract - NAMED by the owner, 2026-12-09** ("all yes"), verbatim: _"notifications-ui-editor: the
  template preview read's per-slot resolved instants and sample-event timezone, its derived inbox blocks, and the email
  payload's body-text flag with the body text optional on the write."_ The approval of the re-cut text follows its
  `sha256`, beside the reviewer's verdict.
- The two server-behaviour fixes are not §17 gates but are named in the round doc (member-facing).
- The seven mock re-cuts are §14 signatures at open.
- `npm run verify`; `npm run smoke` (wire-adjacent).

### Risk and rollback

- **Add/remove writes the draft** so the server assigns the id; the cost is a write on the officer's first click, and
  the test proves a failed write leaves the panel unchanged.
- The inbox fix changes what members receive for a customised inbox - the behaviour the pane promises.
- The flier carry touches `save`; its test proves a ready-headed template keeps its flier on the new draft while the old
  token still resolves.
- Retiring `image` breaks any stored fixture that carries one; the sweep is the control.
- Rollback is a revert of the contract, the repo, the UI and the fixtures together.

### Acceptance

1. The spec amendment is reviewed ACCEPT and the owner's gate sentence is recorded before any wire code lands.
2. The preview read carries the four properties and the derived inbox block; the send path honours a customised inbox.
3. The schedule panel adds and removes with the server's ids and promotion; the wizard's panes match the closed set;
   TipTap cannot produce a node the renderer rejects, and the link set is `https:`/`mailto:`.
4. The create route carries the preset's slots; the counters match the server's rules in a parity test; the Variables
   reference matches the server's names and has no insert control.
5. `verify` and `smoke` pass; the seven re-cuts are signed and their captures recorded.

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

## Verification

| Gate      | Command          | Result |
| --------- | ---------------- | ------ |
| Spec pass | manual           |        |
| Full gate | `npm run verify` |        |
| Smoke     | `npm run smoke`  |        |

gate-run 2026-12-09T17:18:32.388Z profile=fast steps=4/4 lines=4 bytes=963

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                                         |
| --- | --------------------- | ------ | ------- | ----------------------------------------------------------------------------------------------- |
| 1   | `parent`              | branch | open    | cut `feat/notifications-ui-editor-slot` from `main` (`275ba43`) in its own worktree — "all yes" |
| 2   | `parent`              | commit | open    | this round doc                                                                                  |
| 3   | `git-executor rung 2` | commit | close   | the wire, the server fixes, the UI and the tests                                                |
| 4   | `git-executor rung 2` | push   | close   | on the owner's word                                                                             |
| 5   | `git-executor rung 2` | pr     | close   | on the owner's word                                                                             |
| 6   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`                                                                  |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default.

## Mock sign-off

| State                                                          | Drawing                                                 | Status                  |
| -------------------------------------------------------------- | ------------------------------------------------------- | ----------------------- |
| `39b-slot-wizard` (new)                                        | `mockups/notifications/39b-slot-wizard.png`             | to cut and sign at open |
| `39c-rail-expanded` (new)                                      | `mockups/notifications/39c-rail-expanded.png`           | to cut and sign at open |
| `39d-variables` (new)                                          | `mockups/notifications/39d-variables.png`               | to cut and sign at open |
| `29-notification-preview` (re-cut, no exclusion bar)           | `mockups/notifications/29-notification-preview.png`     | re-cut and sign at open |
| `46-template-slot-dialog-sms` (re-cut, no three-segment claim) | `mockups/notifications/46-template-slot-dialog-sms.png` | re-cut and sign at open |
| `40-template-editor-whatsapp` (re-cut)                         | `mockups/notifications/40-template-editor-whatsapp.png` | re-cut and sign at open |
| `45-template-create` (re-cut)                                  | `mockups/notifications/45-template-create.png`          | re-cut and sign at open |

Mock coverage: claimed 7 · e2e-only 0 · deferred 0 · prose 0.

## Mock parity

A row per built state in `documents/parity/events-implementation.md`, with its test name.

## Deviations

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
