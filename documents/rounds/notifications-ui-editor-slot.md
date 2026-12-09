# Round - notifications-ui-editor-slot

|                        |                                                                                                                                                  |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN - **parked at the wire gate**                                                                                                               |
| Tier                   | 2 - Reviewed (wire contract + server behaviour + a new dependency)                                                                               |
| Mode                   | `attended` (the re-run grill; the owner answered "all yes")                                                                                      |
| Base                   | `275ba43`                                                                                                                                        |
| Review rounds          | 0                                                                                                                                                |
| Gate runs in parent    | 0                                                                                                                                                |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-61, FR-70-FR-78, AC-72, AC-79, AC-85, AC-96; N-7)                              |
| Workers                | `single`                                                                                                                                         |
| Implementer            | worker ollama-cloud/minimax-m3.1-flash (the owner's standing override)                                                                           |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                          |
| Grill seat             | `grill-flash` `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (in-window, Wednesday 2026-12-09) — skill: `grilling`; `grill-me` read and quoted |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                              | Basis                                                                             |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------- |
| worker       | `2026-12-09`   | in     | `worker-flash` | `ollama-cloud/minimax-m3.1-flash` — **owner override** | the owner's "switch to minimax-m3.1-flash:cloud ... as the worker", recorded here |
| plan review  | `2026-12-09`   | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017`       | the amended section 10a's inside-window seat                                      |
| code review  | `2026-12-09`   | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017`       | the same, independent of the worker                                               |
| git-executor | `2026-12-09`   | any    | `git-executor` | `ollama-cloud/mimo-v2.6-flash`                         | the free rung's replacement                                                       |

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

## Plan

### Scope

- **The wire** (the gate): the four properties and the derived inbox block; the contract, `openapi.json`, the snapshot,
  the preview tests.
- **The send fix**: `bodyContext` reads `ussd ?? sms`.
- **The flier carry-forward**: `save` writing a new draft copies the head's flier row and pointer.
- **The schedule panel** and its pure helpers (id mirror, override remap, offset formatter, presets).
- **The wizard** with the four panes, TipTap, the plain-text generator, the counters and their parity tests.
- **The Variables reference**.
- **The create preset** from `GET /v1/notification-defaults`.
- **Spec edits** (clarifying except N-7's atom sentence, which is behavioural): FR-70's presets and the no-reorder /
  fixed-kind rule, FR-76's landing and "Preview shows the saved revision", N-7's variable text, FR-61's flier carry, and
  AC-72 against the flag.
- **The mock re-cuts**: `39b` (the slot wizard step 1), `39c` (the rail expanded), `39d` (the Variables list, 16), `29`
  without the exclusion bar, and `46` without the three-segment claim, signed at open; `NTF-SLOT-COUNTER`'s protected
  text corrected through the protected-writer.

### Gates

- **The wire contract** - **PARKED**: the owner must name it. The sentence the re-run requires:
  `notifications-ui-editor: the template preview read's per-slot resolved instants and sample-event timezone, its
derived inbox blocks, and the email payload's body-text generated flag`.
- The two server-behaviour fixes are not §17 gates but are named in the round doc (member-facing).
- The five mock re-cuts are §14 signatures at open.
- `npm run verify`; `npm run smoke` (wire-adjacent).

### Risk and rollback

- The id mirror is a duplicated algorithm; its parity test is the control.
- The inbox send fix changes what members receive for a customised inbox - the behaviour the pane promises.
- The flier carry-forward touches `save`; its test proves a ready-headed template keeps its flier on the new draft.
- Rollback is a revert of the contract, the repo and the UI together.

### Acceptance

1. The owner's gate sentence is recorded before any wire code lands.
2. The preview read carries the four properties and the derived inbox block; the send path honours a customised inbox.
3. The schedule panel adds and removes with the override remap; the wizard's panes match the closed set; TipTap cannot
   produce a node the renderer rejects.
4. The create route carries the preset's slots; the Variables reference matches the server's names.
5. `verify` and `smoke` pass; the five re-cuts are signed.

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

| State                                                | Drawing                                             | Status                  |
| ---------------------------------------------------- | --------------------------------------------------- | ----------------------- |
| `39b-slot-wizard` (new)                              | `mockups/notifications/39b-slot-wizard.png`         | to cut and sign at open |
| `39c-rail-expanded` (new)                            | `mockups/notifications/39c-rail-expanded.png`       | to cut and sign at open |
| `39d-variables` (new)                                | `mockups/notifications/39d-variables.png`           | to cut and sign at open |
| `29-notification-preview` (re-cut, no exclusion bar) | `mockups/notifications/29-notification-preview.png` | re-cut and sign at open |
| `46-slot-content` (re-cut, no three-segment claim)   | `mockups/notifications/46-slot-content.png`         | re-cut and sign at open |

Mock coverage: claimed 5 · e2e-only 0 · deferred 0 · prose 0.

## Mock parity

A row per built state in `documents/parity/events-implementation.md`, with its test name.

## Deviations

- **The re-run overturned the first grill on three points** (the exclusion bar, the CSP, the gate's breadth); the
  owner's "all yes" is to the re-run.
- **The wire gate is parked.** The owner accepted the frontier; the sentence that names the gate is separate and has
  not been given, so no wire code lands yet.
- **U1a's "backlog the flier carry" is reversed here**: the pane needs the carry, and the earlier call was made when no
  pane existed.
- **The worker override** (`ollama-cloud/minimax-m3.1-flash`) beats the window ranking and is recorded in the Seats row.
