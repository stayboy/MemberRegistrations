# Round — applies-to-dialog-redesign

|                        |                                                                                                                                       |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — verified and committed locally; push/pr/merge on the owner's word                                                              |
| Tier                   | 1 — Plan (UI behaviour change, contained to one dialog)                                                                               |
| Mode                   | `attended` (owner-directed, 2026-12-11)                                                                                               |
| Base                   | `495bb39`                                                                                                                             |
| Review rounds          | 0                                                                                                                                     |
| Gate runs in parent    | 1                                                                                                                                     |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-88, FR-89, AC-95)                                                   |
| Workers                | `single`                                                                                                                              |
| Implementer            | parent opencode/muse-ember-1.1-free (round doc, integration); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (dialog redesign) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                               |

## Seats

| Seat   | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                             |
| ------ | -------------- | ------ | -------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| worker | `2026-12-11`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | outside-window first candidate under the 2026-12-11 seats ranking |

## Grill

Grill seat: none - parent-written frontier (see Deviations)

The owner directed the outcome directly on 2026-12-11, settling the frontier in one answer: asked
whether to sign the re-cut `42-applies-to-dialog` mock (which matches the shipped dropdown dialog)
or keep the previous mock, the owner chose **redesign the built dialog to the old mock**. The old
mock (v15, archived) is a two-pane dialog — type list on the left, values on the right — where the
shipped `ScopeTargetDialog` is a single-column Type dropdown + value Combobox. Recommendation
adopted: rebuild the dialog's presentation to the two-pane design, preserving its data logic
(candidate lists per type, Tag disabled, already-there refusal, `onAdd` contract).

## Plan

1. Redesign `ui/src/pages/notifications/ScopeTargetDialog.tsx` to the v15 two-pane design:
   side-aware title ("Add an include target" / except mirror), intro paragraph, left type list
   (Event preselected as drawn; Tag listed disabled with its "not available yet" subtext), right
   value list for the chosen type with the selected row checked, the Tag paragraph at the foot of
   the panes, foot Cancel + primary verb. Fluent primitives first (Listbox or equivalent) — no raw
   buttons/lists (§16).
2. Preserve behaviour contracts: candidate sources per type, `tag` never addable, `alreadyThere`
   disables the verb, type/value state resets per open (the page mounts it per open), `onAdd`
   callback shape unchanged.
3. Tests: DOM coverage for type switching, Tag disabled, add-include landing through the existing
   page flow, except-side titles/labels.

Acceptance criteria:

1. The built dialog matches the v15 design (two panes, drawn copy, side-aware titles/verbs) with
   Fluent primitives throughout.
2. All pre-existing behaviour (candidate lists, disabled states, onAdd) is preserved; existing
   applies-to flows keep passing.
3. Gates pass: `ui` test + DOM, typecheck, lint, format, `tests/meta`, notifications e2e locally.

## Verification

| Gate                      | Command                                                                               | Result                                                                                                         |
| ------------------------- | ------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| UI lanes + meta           | `npm run verify:fast`                                                                 | pass 4/4 (parent re-run on the final tree; worker lanes before environment repair excepted @tiptap resolution) |
| Notifications e2e (local) | `npm --prefix ui run e2e -- e2e/notifications.spec.ts`                                | pass 3/3 (parent)                                                                                              |
| Round doc shape           | `node scripts/check-round.mjs --files documents/rounds/applies-to-dialog-redesign.md` | pass (parent, at close)                                                                                        |

gate-run 2026-12-11T02:57:47.419Z profile=fast steps=4/4 lines=4 bytes=754

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                     |
| ----- | -------- | ------ | ------- | -------------------------------------------------------------------------- |
| 1     | `parent` | branch | `-`     | cut `feat/scope-target-dialog` from `main` (`495bb39`) in its own worktree |
| 2     | `parent` | commit | `-`     | this doc, the dialog redesign and its tests, in one commit                 |

`git-seat-budget` spend: 2 briefs by the parent (the git seat cannot act in a worktree; F4 backlogged).

## Mock sign-off

| Surface                                       | Mock                                             | Capture | sha256              | Signer | Date       | Verdict |
| --------------------------------------------- | ------------------------------------------------ | ------- | ------------------- | ------ | ---------- | ------- |
| Template editor - the applies-to dialog (v15) | `mockups/notifications/42-applies-to-dialog.png` | -       | `bfbb9171cd5adc8b…` | owner  | 2026-12-07 | signed  |

Mock coverage: claimed 1 · e2e-only 0 · deferred 0 · prose 0.

The v15 row above is the design being built to; after this leg the state is re-cut over the current
editor backdrop and re-signed in the slot round's Stage 5 (its hash in the catalogue still names
v15 until that signature).

## Mock parity

| Claim | Type | State                  | Answer (max prob) | Threshold | Confirmed by | Disposition                                                                                               |
| ----- | ---- | ---------------------- | ----------------- | --------- | ------------ | --------------------------------------------------------------------------------------------------------- |
| -     | -    | `42-applies-to-dialog` | -                 | -         | -            | never compared — built to v15 by this leg; the Stage 5 re-cut over the current backdrop is the comparison |

## Acceptance

| #   | Criterion                                                                   | Met | Evidence                                                                                               | Verdict  |
| --- | --------------------------------------------------------------------------- | --- | ------------------------------------------------------------------------------------------------------ | -------- |
| 1   | Built dialog matches the v15 two-pane design with Fluent primitives         | yes | `ScopeTargetDialog.tsx` rebuilt on two Fluent Listboxes; `ScopeTargetDialog.dom.test.tsx` (7) green    | ACCEPTED |
| 2   | Candidate data, Tag-disabled, already-there and `onAdd` behaviour preserved | yes | existing page-flow tests green (`TemplateEditorPage.dom.test.tsx` updated to the two-pane interaction) | ACCEPTED |
| 3   | Gates pass on the final tree                                                | yes | parent `verify:fast` 4/4 (gate line above), e2e notifications 3/3                                      | ACCEPTED |

## Deviations

- **No grill seat ran.** The owner answered the design question directly (§2 legal case) after the
  parent presented the drift evidence (built `ScopeTargetDialog` dropdown/combobox vs the v15
  two-pane mock): "Redesign built dialog to old mock" (2026-12-11).
- **The interim dropdown re-cut of `42` (Stage 5a capture) is superseded by this leg.** It remains
  in `history.json` as the record of the shipped dialog at sweep time; the signed re-cut follows
  this redesign, over the then-current editor backdrop.
- **Environment repair (parent-side at integration):** the worktree's junctioned `node_modules`
  predated TipTap in the lockfile, which failed the worker's typecheck/build lanes on `@tiptap/*`
  resolution only. The parent replaced the junction with a local install in this worktree (shared
  checkout untouched, no lockfile change) and re-ran every gate green before committing.
- **Worker judgement calls carried:** event rows draw name + date (no `eventNo`, as drawn); the
  intro renders 4 lines at body scale (token scale kept over a 13px literal); empty-pane states
  ("Loading…", "Nothing to choose here yet.") are additions the drawing does not show; the dialog
  still composes on `DialogSurface`, not `DialogShell` (known gap in `ui-patterns.md`, flagged
  for a later shell round rather than expanded here).
