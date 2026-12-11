# Round — shared-email-editor

|                        |                                                                                                                               |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — verified and committed locally; push/pr/merge on the owner's word                                                      |
| Tier                   | 1 — Plan (behaviour-preserving refactor + lazy boundary)                                                                      |
| Mode                   | `attended` (owner-directed, 2026-12-11)                                                                                       |
| Base                   | `1ff487a`                                                                                                                     |
| Review rounds          | 0                                                                                                                             |
| Gate runs in parent    | 1                                                                                                                             |
| Spec                   | `AGENTS.md` section 15 (component-first), section 16 (Fluent UI first)                                                        |
| Workers                | `single`                                                                                                                      |
| Implementer            | parent opencode/muse-ember-1.1-free (round doc, integration); worker ollama-cloud/deepseek-v4.1-flash:1017 (move + lazy seam) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                       |

## Seats

| Seat   | Picked (local) | Window | Class          | Candidate probed                        | Basis                                                                             |
| ------ | -------------- | ------ | -------------- | --------------------------------------- | --------------------------------------------------------------------------------- |
| worker | `2026-12-11`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | outside-window first candidate (00:41 Friday); the move + lazy boundary machinery |

## Grill

Grill seat: none - parent-written frontier (see Deviations)

The owner directed the move directly ("for such heavy component, serve it from a shared source and
point it in ui pattern for subsequent use", 2026-12-11) after the parent verified TipTap is
instantiated in exactly one production component (`EmailContentPane`, page-local in
`ui/src/pages/notifications/`, sole call site `SlotWizardDialog`). No open design question remained
except the loading boundary, settled in the plan below.

## Plan

1. Move `EmailContentPane.tsx` and `email-editor.ts` to `ui/src/components/` (the flat shared
   pattern every sibling component follows), with the DOM test moved beside them. The component
   becomes self-contained: its styles (variable chip, editor surface/content, toolbar, pane fields,
   link popover, actions, muted text) move into a local `makeStyles` copied from
   `templates-styles.ts`; the page styles file keeps its copies for the other panes.
2. `SlotWizardDialog` imports the shared component through `React.lazy` + `Suspense` (Fluent
   `PageSpinner` fallback from the same shared folder), so the `tiptap` chunk loads when the Email
   pane first mounts instead of riding the editor page's static import chain. No other behaviour
   changes; props contract (`body`, `readOnly`, `onChange`) unchanged.
3. Update imports/tests only where the move or the lazy boundary forces it.

Acceptance criteria:

1. `@tiptap` imports under `ui/src` live only in `ui/src/components/email-editor.ts`,
   `ui/src/components/EmailContentPane.tsx` and their test; `ui/src/pages/notifications/` holds no
   TipTap wiring and imports the shared component.
2. The wizard loads the editor lazily (code inspection: `React.lazy` at the Email pane render point,
   mounted only when that pane is active).
3. Gates pass on the final tree: `ui` test + DOM, typecheck, lint, format, `tests/meta`,
   root `verify:fast`, and the notifications e2e spec locally.

## Verification

| Gate                      | Command                                                                        | Result                                                                                                          |
| ------------------------- | ------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------- |
| Shared-source placement   | grep `@tiptap/` under `ui/src` (worker + parent)                               | pass - imports only in `ui/src/components/email-editor.ts`, `EmailContentPane.tsx` and their test (parent grep) |
| UI lanes + meta           | `npm run verify:fast`                                                          | pass 4/4 (parent re-run at close; gate-run line below)                                                          |
| Notifications e2e (local) | `npm --prefix ui run e2e -- e2e/notifications.spec.ts`                         | pass 3/3 (worker)                                                                                               |
| Round doc shape           | `node scripts/check-round.mjs --files documents/rounds/shared-email-editor.md` | pass (parent, at close)                                                                                         |

gate-run 2026-12-11T00:56:50.958Z profile=fast steps=4/4 lines=4 bytes=953

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                      |
| ----- | -------- | ------ | ------- | --------------------------------------------------------------------------- |
| 1     | `parent` | branch | `-`     | cut `chore/shared-email-editor` from `main` (`1ff487a`) in its own worktree |
| 2     | `parent` | commit | `-`     | this doc, the move, the lazy seam and test updates, in one commit           |

`git-seat-budget` spend: 2 briefs by the parent (the git seat cannot act in a worktree; F4 backlogged).

## Mock sign-off

| Surface                                                          | Mock                                                 | Capture | sha256              | Signer | Date       | Verdict |
| ---------------------------------------------------------------- | ---------------------------------------------------- | ------- | ------------------- | ------ | ---------- | ------- |
| Template editor - the email pane (unchanged surface, moved code) | `mockups/notifications/39-template-editor-email.png` | -       | `84bc2a7854f56d53…` | owner  | 2026-12-07 | signed  |

Mock coverage: claimed 1 · e2e-only 0 · deferred 0 · prose 0.

The loaded Email pane is pixel-identical (a spinner may show while its chunk loads); the drawing
itself is the stale pair already recorded in the slot round and re-cut in its Stage 5 sweep.

## Mock parity

| Claim | Type | State                      | Answer (max prob) | Threshold | Confirmed by | Disposition                                                                                          |
| ----- | ---- | -------------------------- | ----------------- | --------- | ------------ | ---------------------------------------------------------------------------------------------------- |
| -     | -    | `39-template-editor-email` | -                 | -         | -            | never compared — the surface is unchanged by this move; its re-cut is the slot round's Stage 5 sweep |

## Acceptance

| #   | Criterion                                                                                      | Met | Evidence                                                                                                                                                                | Verdict  |
| --- | ---------------------------------------------------------------------------------------------- | --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------- |
| 1   | TipTap wiring only under `ui/src/components/`; notifications pages import the shared component | yes | parent grep: `@tiptap/` hits only the moved trio; wizard imports shared `EmailContentPane` lazily                                                                       | ACCEPTED |
| 2   | Email pane lazy-loads through `React.lazy` + `Suspense` at its render point                    | yes | `SlotWizardDialog.tsx` module-scope lazy wrapper + `Suspense`/`PageSpinner` at the email render point; build emits separate `tiptap` chunk requested only on pane mount | ACCEPTED |
| 3   | All gates above pass on the final tree                                                         | yes | `verify:fast` 4/4 parent-run; UI unit 643 + DOM 375, meta 273 (worker, parent spot re-runs green)                                                                       | ACCEPTED |

## Deviations

- **No grill seat ran.** The owner answered the design question directly (§2 legal case); the
  parent's verified facts (single component, single factory, page-local today) are recorded in
  `## Grill` rather than a seat frontier being simulated.
- **Style duplication, accepted:** the shared component carries its own `makeStyles` copies of the
  pane/editor classes (same token values) because a shared component must not import a page's style
  hook; `templates-styles.ts` keeps its copies for the remaining panes. If the two drift, the shared
  component's copy is the one future email surfaces use.
- **Environment repair by the worker (recorded, no source change):** the worktree's junctioned
  `node_modules` predated TipTap in the lockfile, so the worker ran `npm install` at the worktree
  root (replacing the junction with a local install; shared checkout untouched, no lockfile change).
  The parent's later gate runs used the same tree.
