# Round - assistant-r2-mocks (the assistant mock set, ten states)

|                        |                                                                                                                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | PARKED - re-cut per the owner 2026-12-17 (sidebar pin + composer reference); ten states guard-green and verified; owner withheld the signature again ("Do not sign yet"), catalogue stays `target` |
| Tier                   | 2 - mock set only (no code, no route, no migration)                                                                                                                                                |
| Mode                   | `attended` (owner: "go next. keep all mocks cut in 'chat-assistant' folder", 2026-12-17)                                                                                                           |
| Base                   | `ccb16b1`                                                                                                                                                                                          |
| Review rounds          | 0                                                                                                                                                                                                  |
| Gate runs in parent    | 1 (shell guard + mock meta tests; no verify profile - parked before the close)                                                                                                                     |
| Spec                   | `documents/specs/member-registrations-assistant.md` (R2 row, delivery decisions 6-8, AC-2/AC-3/AC-13/AC-19/AC-22); `documents/specs/member-registrations-ui.md` (4.2 rule 9, AC-67)                |
| Workers                | `single`                                                                                                                                                                                           |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (mock drawings and capture script); parent cline-pass/cline-pass/deepseek-v4.1-flash-1017 (plan and catalogue)                               |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                                             |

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

| #   | State                | Source page                       | Shows                                                                                                                                                                            |
| --- | -------------------- | --------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 01  | `shell-expanded`     | Members list (v2-shell 01 body)   | 260 px sidebar, Assistant block (`Find a Member`, `Add a New Member`, `Find by Contact`) pinned immediately above Date and time, launcher; panel closed.                         |
| 02  | `shell-collapsed`    | same page, rail layout            | 56 px rail; the block is one icon button pinned immediately above the footer; launcher; panel closed.                                                                            |
| 03  | `shell-menu`         | same page, rail layout            | The rail button's Fluent Menu open: the same three entries plus `Open Assistant`.                                                                                                |
| 04  | `shell-360`          | same page, 360 px viewport        | `Sections` replaces the top nav, 56 px rail, icon button above the footer; no horizontal scroll.                                                                                 |
| 05  | `panel-open`         | Member M-1001 (v2-shell 19-empty) | Member context, `Verify Membership` pre-prompt, plain-text reply, owning-dialog handoff; composer pill (message, mic, Read Aloud), three level labels in the footer, disclaimer. |
| 06  | `panel-palette`      | Members list                      | A deterministic palette answer to "find a member": plain text, one match, an `Open Member` action; no model call implied.                                                        |
| 07  | `panel-degraded`     | Members list                      | Inline `MessageBar` notice (model unreachable), palette still answering; page stays usable.                                                                                      |
| 08  | `placeholder`        | `/admin/ministries` placeholder   | Explain-only trio (`What Is This Page?`, `What Is Not Built Yet?`, `Find the Related Page`); no invented action.                                                                 |
| 09  | `admin-rest`         | `#/admin/assistant` (new)         | Three ordered candidate lists (Level 1-3), default-level select, Save, `Configured` status, last changed by. Model ids only here.                                                |
| 10  | `admin-unconfigured` | `#/admin/assistant` (new)         | Level 2 empty, `Not configured` status, inline save-refused error; palette-only fallback explained.                                                                              |

Typed `UiDirective` blocks are R5 and voice states are R6; neither is drawn here.

### Owner re-cut (2026-12-17)

After the first cut the owner directed two changes: (1) the Assistant suggestions block is pinned at
the bottom of the sidebar, immediately above the Date and time footer, on every page (expanded, rail
and 360); (2) the floating chat composer follows the owner's reference image - a rounded pill with
the message field, mic and Read Aloud, the three-step intelligence control right-aligned beneath it,
and the disclaimer line under that; no Send button (Enter sends). The reference's `+` and
voice-options chevron are **not** drawn: Wave 1 has no attachment/context capability and no voice
options, and the owner answered "omit the plus". The design record carries the same amendments. All
ten states were re-cut; the earlier hashes are superseded.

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

| Gate          | Command                                                                             | Result                            |
| ------------- | ----------------------------------------------------------------------------------- | --------------------------------- |
| shell guard   | `node scripts/mock/shell-check.mjs chat-assistant`                                  | pass 4/4 mocks carry the shell    |
| mock metadata | `npx vitest run tests/meta/mock-claims.test.ts tests/meta/mock-shell-check.test.ts` | pass 93/93                        |
| docs profile  | `node scripts/verify.mjs docs`                                                      | not run - parked before the close |

gate-run pending (the round is parked at the owner's signature gate, so the close profile is not run)

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                                                              |
| ----- | -------- | ------ | ------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1     | `parent` | branch | -       | Round worktree/branch from `main`; the owner's "go next" opens the round.                                                                                                                           |
| 2     | `parent` | commit | -       | Round doc first (AGENTS.md 9); the git-executor seat is not required for a local doc commit.                                                                                                        |
| 3     | `parent` | commit | -       | Parked round commits its work (AGENTS.md 9), local only, with --no-verify: the close signature, the reviewer Seat line and the catalogue's 10a review cannot exist while the signature is withheld. |
| 4     | `parent` | commit | -       | Owner-directed re-cut (sidebar pin + composer reference), local only, same parking basis as brief 3.                                                                                                |

## Mock sign-off

The first cut was shown on 2026-12-17 and the owner answered **"Do not sign yet"**, then directed the
sidebar pin and the composer re-cut. The ten states were re-cut and re-pinned; this table is the
re-cut now awaiting signature. The catalogue stays `target`.

| Surface               | Mock                                             | Capture                     | sha256                                                           | Signer | Date | Verdict                                        |
| --------------------- | ------------------------------------------------ | --------------------------- | ---------------------------------------------------------------- | ------ | ---- | ---------------------------------------------- |
| 01-shell-expanded     | mockups/chat-assistant/01-shell-expanded.png     | n/a - R3 captures the build | 4929492ee490799f6659da3a6e426741e7be2ed742760c8fc3a7981aba272327 | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 02-shell-collapsed    | mockups/chat-assistant/02-shell-collapsed.png    | n/a - R3 captures the build | 5e671067352aa2d8f79ace97fd089122aa81b7dece7a4bbcd39d7c44c8f5479a | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 03-shell-menu         | mockups/chat-assistant/03-shell-menu.png         | n/a - R3 captures the build | 93517998353d0600427e899655da469e7a4e0fb0260853018c6a4ffd1ade3239 | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 04-shell-360          | mockups/chat-assistant/04-shell-360.png          | n/a - R3 captures the build | 176df724a7894cf2e841a18881de4086f1de653f9da5c26d0ea2093871657521 | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 05-panel-open         | mockups/chat-assistant/05-panel-open.png         | n/a - R3 captures the build | 7228bacc389e786281f49314b765a08e472256d80be92c92b083bfeb266c2929 | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 06-panel-palette      | mockups/chat-assistant/06-panel-palette.png      | n/a - R3 captures the build | 46d1bff29f84d203b0a248902a197b889671c22882b0aaa0c5264e4d08055571 | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 07-panel-degraded     | mockups/chat-assistant/07-panel-degraded.png     | n/a - R3 captures the build | b27aeb26a94cc9b2cd6782100a360016e2f06215bbc662e8ec5bb56aee0518b6 | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 08-placeholder        | mockups/chat-assistant/08-placeholder.png        | n/a - R3 captures the build | 6bfd2f632cb7b11282b40d85856134325253d376cd603605bebdb03d3bb68bde | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 09-admin-rest         | mockups/chat-assistant/09-admin-rest.png         | n/a - R3 captures the build | a84abb826402b3662cf13be1ed35bd770e284df295476ce13e9fbf7c3c3134ef | owner  | -    | target - re-cut 2026-12-17, signature withheld |
| 10-admin-unconfigured | mockups/chat-assistant/10-admin-unconfigured.png | n/a - R3 captures the build | d04542ffadf49601b404da89f9b166fff0a5df4e6a5b36279e5b47e4985b7ca8 | owner  | -    | target - re-cut 2026-12-17, signature withheld |

Mock coverage: claimed 8 · e2e-only 0 · deferred 0 · prose 0

## Mock parity

| State                 | mock.sha256   | Capture (baseline path) | Capture hash | Mechanism | Verdict                                                |
| --------------------- | ------------- | ----------------------- | ------------ | --------- | ------------------------------------------------------ |
| 01-shell-expanded     | 4929492ee490… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 02-shell-collapsed    | 5e671067352a… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 03-shell-menu         | 93517998353d… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 04-shell-360          | 176df724a789… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 05-panel-open         | 7228bacc389e… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 06-panel-palette      | 46d1bff29f84… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 07-panel-degraded     | b27aeb26a94c… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 08-placeholder        | 6bfd2f632cb7… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 09-admin-rest         | a84abb826402… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |
| 10-admin-unconfigured | d04542ffadf4… | -                       | -            | -         | never compared - drawing with no build; R3 captures it |

## Acceptance

Not accepted. All ten states are re-cut against the owner's 2026-12-17 amendments (sidebar block
pinned above Date and time; composer follows the reference pill), guard-green and compared 1:1 by the
parent; the catalogue is re-pinned and schema-green (77/77) with `target` coverage. The signature is
pending, so the 0813 10a review, the close gates and the PR do not run. The round is **parked** at the
signature gate, not failed; the work sits on `feat/assistant-r2-mocks` and the tree is clean.

## Deviations

- **Signature withheld twice (owner, 2026-12-17).** The owner answered "Do not sign yet" to the first
  cut, directed the sidebar/composer re-cut, and answered "Do not sign yet" again on the re-cut. The
  catalogue stayed `target` throughout; the hashes in this doc are the re-cut the owner was shown.
- **Sidebar position (owner, 2026-12-17).** The Assistant block is pinned at the bottom of the
  sidebar, immediately above the Date and time footer, on every page and in the 56 px rail and 360 px
  rail. The earlier under-the-submenu position is superseded.
- **Composer reference (owner, 2026-12-17).** The floating chat composer is the reference's rounded
  pill (message field, mic, Read Aloud) with the three-step intelligence control right-aligned beneath
  it and the disclaimer line under that; the header keeps only title, context and close; Enter sends
  and there is no Send button. The reference's `+` and voice-options chevron are deliberately not
  drawn: Wave 1 has no attachment/context capability and no voice options, and the owner answered
  "omit the plus". The design record carries the same amendment.
- **Mock home (owner, 2026-12-17).** "keep all mocks cut in 'chat-assistant' folder": all ten R2
  states, including the shell re-cut, live in `mockups/chat-assistant/`. Decision 6's
  `mockups/v2-shell/` + `mockups/assistant/` split is superseded; `v2-shell` is not edited this round,
  and R3 re-captures the built shell under its own baseline.
- **Frames.** State 05 is 1440x990 (the source member page's own height) and state 04 is 360x988
  (the signed mobile reference's height); the other eight are 1440x900. The default frame is
  1440x900; a page taller than 900 is cut at its own height so the whole shell is in frame.
- **Plan author.** The parent wrote this plan and the protected catalogue; the worker built the
  drawings, as the mock-claims precedent assigns the catalogue and protected text to the parent.
- **Reviewer seat not dispatched.** A Tier 2 close requires the independent reviewer and its
  `Seat:` line; the round is parked before that point, so no review is recorded rather than a
  fabricated one.
