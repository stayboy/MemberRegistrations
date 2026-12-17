# Round - assistant-r2-mocks (the assistant mock set, ten states)

|                        |                                                                                                                                                                                     |
| ---------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - building the ten states and the catalogue; owner signature pending                                                                                                           |
| Tier                   | 2 - mock set only (no code, no route, no migration)                                                                                                                                 |
| Mode                   | `attended` (owner: "go next. keep all mocks cut in 'chat-assistant' folder", 2026-12-17)                                                                                            |
| Base                   | `ccb16b1`                                                                                                                                                                           |
| Review rounds          | 0                                                                                                                                                                                   |
| Gate runs in parent    | 0                                                                                                                                                                                   |
| Spec                   | `documents/specs/member-registrations-assistant.md` (R2 row, delivery decisions 6-8, AC-2/AC-3/AC-13/AC-19/AC-22); `documents/specs/member-registrations-ui.md` (4.2 rule 9, AC-67) |
| Workers                | `single`                                                                                                                                                                            |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (mock drawings and capture script); parent cline-pass/cline-pass/deepseek-v4.1-flash-1017 (plan and catalogue)                |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                              |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                                                                                          |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ |
| mock-builder | 2026-12-17     | peak   | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | mock-builder peak rung 1; unclocked class. Probe: the seat answered a one-line dispatch and returned the true `HEAD`.          |
| reviewer     | 2026-12-17     | peak   | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free`              | Tier 2 code reviewer; the worker did not run 1214, so the first rung serves. Standards + Spec against this round and the spec. |
| reviewer-pro | 2026-12-17     | peak   | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813`              | Non-code 10a review of the new protected catalogue `documents/mock-claims/assistant.json`; 0813 only (AGENTS.md 3/10a).        |

## Plan

R2 is the drawing round for the approved assistant: the shell re-cut and the feature set, no code.
The arrangement is already settled by the spec and the design record (`mockups/chat-directive-panel.md`
2.7-2.8, 3.9, 4); no new frontier is opened, so no grill round is needed.

Owner instruction 2026-12-17: **all R2 mocks are cut in `mockups/chat-assistant/`**, including the
shell re-cut states. The assistant spec's R2 row and decision 6 named `mockups/v2-shell/` for the shell
re-cut and `mockups/assistant/`; the owner's later instruction supersedes both (recorded in Deviations).

### State inventory (ten live images)

The ten states below map one-to-one onto the spec's R2 row; `panel closed` is drawn on the two shell
resting states, so the count is ten.

| #   | State                | Source page                       | Shows                                                                                                                                                               |
| --- | -------------------- | --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | `shell-expanded`     | Members list (v2-shell 01 body)   | 260 px sidebar, Assistant block (`Find a Member`, `Add a New Member`, `Find by Contact`), launcher; panel closed.                                                   |
| 02  | `shell-collapsed`    | same page, rail layout            | 56 px rail; Assistant block is one icon button with Tooltip; launcher; panel closed.                                                                                |
| 03  | `shell-menu`         | same page, rail layout            | The rail button's Fluent Menu open: the same three entries plus `Open Assistant`.                                                                                   |
| 04  | `shell-360`          | same page, 360 px viewport        | `Sections` replaces the top nav, 56 px rail, icon button; no horizontal scroll.                                                                                     |
| 05  | `panel-open`         | Member M-1001 (v2-shell 19-empty) | Member context in the header, `Verify Membership` pre-prompt as the officer's message, plain-text reply, owning-dialog handoff, three-level toggle, mic/Read Aloud. |
| 06  | `panel-palette`      | Members list                      | A deterministic palette answer to "find a member": plain text, one match, an `Open Member` action; no model call implied.                                           |
| 07  | `panel-degraded`     | Members list                      | Inline `MessageBar` notice (model unreachable), palette still answering; page stays usable.                                                                         |
| 08  | `placeholder`        | `/admin/ministries` placeholder   | Explain-only trio (`What Is This Page?`, `What Is Not Built Yet?`, `Find the Related Page`); no invented action.                                                    |
| 09  | `admin-rest`         | `#/admin/assistant` (new)         | Three ordered candidate lists (Level 1-3), default-level select, Save, `Configured` status, last changed by. Model ids only here.                                   |
| 10  | `admin-unconfigured` | `#/admin/assistant` (new)         | Level 2 empty, `Not configured` status, inline save-refused error; palette-only fallback explained.                                                                 |

Typed `UiDirective` blocks are R5 and voice states are R6; neither is drawn here.

### Acceptance criteria (R2)

1. Ten live PNG states under `mockups/chat-assistant/`, one source HTML family and one recorder, at
   1440 x 900 (desktop) and 360 px (state 04).
2. `node scripts/mock/shell-check.mjs chat-assistant` passes; `chat-assistant` is added to the sweep
   set list.
3. The shell matches the reference: top bar, section head + collapse, submenu with an icon on every
   item, Date and time above Appearance, the shared switch/format sizes.
4. The numbers add up on every page (list counts, footer rows, priority lists).
5. No provider/model name on any officer-facing surface; model ids appear only on the Admin page.
6. `documents/mock-claims/assistant.json` carries the ten states with `coverage: "target"`, then
   `signed` after the owner's signature; `tests/meta/mock-claims.test.ts` passes.
7. The catalogue's 10a review is recorded before merge (0813), and no new dependency is introduced.

## Verification

| Gate          | Command                                                                          | Result  |
| ------------- | -------------------------------------------------------------------------------- | ------- |
| shell guard   | `node scripts/mock/shell-check.mjs chat-assistant`                               | pending |
| mock metadata | `npm test -- tests/meta/mock-claims.test.ts tests/meta/mock-shell-check.test.ts` | pending |
| docs profile  | `node scripts/verify.mjs docs`                                                   | pending |

gate-run pending

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                       |
| ----- | -------- | ------ | ------- | -------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | -       | Round worktree/branch from `main`; the owner's "go next" opens the round.                    |
| 2     | `parent` | commit | -       | Round doc first (AGENTS.md 9); the git-executor seat is not required for a local doc commit. |

## Mock sign-off

| Surface | Mock    | Capture                     | sha256  | Signer | Date    | Verdict |
| ------- | ------- | --------------------------- | ------- | ------ | ------- | ------- |
| pending | pending | n/a - R3 captures the build | pending | owner  | pending | pending |

## Mock parity

No build exists yet; R3 re-captures every state it builds under `ui/e2e/baseline/`. The ten drawings
are the target the build is compared against.

## Acceptance

Pending: ten states cut and compared 1:1, catalogue written, owner signature, 10a catalogue review,
docs profile green.

## Deviations

- **Mock home (owner, 2026-12-17).** "keep all mocks cut in 'chat-assistant' folder": all ten R2
  states, including the shell re-cut, live in `mockups/chat-assistant/`. Decision 6's
  `mockups/v2-shell/` + `mockups/assistant/` split is superseded; `v2-shell` is not edited this round,
  and R3 re-captures the built shell under its own baseline.
- **Plan author.** The parent wrote this plan and will write the protected catalogue; the worker
  builds the drawings, as the mock-claims precedent assigns the catalogue and protected text to the
  parent.
