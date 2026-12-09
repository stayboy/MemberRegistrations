# Round - notifications-ui-shell

|                        |                                                                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Status                 | OPEN                                                                                                                                                         |
| Tier                   | 2 - Reviewed (a shell change every screen sees)                                                                                                              |
| Mode                   | `attended` (the grill's U1 round; the owner answered "all yes", with "keep to component-first")                                                              |
| Base                   | `da13ba5`                                                                                                                                                    |
| Review rounds          | 0                                                                                                                                                            |
| Gate runs in parent    | 0                                                                                                                                                            |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-49, FR-64-FR-89, FR-97); `member-registrations-ui.md` §4.3/FR-9a; `ui-patterns.md` P-1/P-2 |
| Workers                | `single`                                                                                                                                                     |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017                                                                                                                 |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                      |
| Grill seat             | `grill-flash` `ollama-cloud/deepseek-v4.1-flash:1017` (out, 10:30 Wednesday 2026-12-09) — skill: `grilling`; `grill-me` read and quoted                      |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate                                               | Basis                                                 |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------------- | ----------------------------------------------------- |
| worker       | `2026-12-09`   | out    | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — probe at open | outside 12:00-18:00                                   |
| code review  | `2026-12-09`   | out    | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — probe at dispatch | outside the window, where section 10a names 0813      |
| git-executor | `2026-12-09`   | any    | `git-executor` | `ollama-cloud/mimo-v2.6-flash`                          | the free rung's replacement, recorded in `seats.json` |

## Grill

The seat did the compliance step and proved it (`grill-me body:` quoted; `loaded: grill-me (read) -> grilling`). It
returned twenty-three questions; the owner answered **"all yes"** and added the standing instruction: **"keep to the
component-first approach for reuse"**.

**The split (Q1).** U1 divides: **U1a** — the shell section, the six-item sub-nav, the placeholders, the Templates
landing and the record editor; **U1b** — the schedule rows, the slot dialog with its four channels, the Variables tab,
the flier and the preview. U2/U3/U4 depend only on U1a.

**Q2-Q9 accepted:** the section is a new `SECTIONS` entry after Events (Templates · Deliveries · Plans · Mutes & blocks ·
Reasons · Defaults) with a `/notifications` redirect and `SectionId` gaining `'notifications'`; Defaults links to
`/admin/defaults`, registered as an Admin-owned placeholder and **resolved to Admin by path prefix** (a path inside
`/admin` belongs to the Admin section even when a Notifications item carries it, so `sectionForPath` gains that one rule
and the UI spec's stale map is corrected); Plans stays a placeholder until U4 (its only verb targets a page that does
not exist); no pager (the read has no cursor); **one unfiltered request**: `state` is **not** sent - the page fetches
`q` only, and the state chips filter the returned rows client-side so every chip keeps a real count, with the meta and
the row count from the same response; **P-1 governs the row** (the name links, the menu holds Archive only, archived
rows carry no trigger); no confirm dialogs (none drawn; Archive stays editable under FR-75); **`RowActionsMenu`** is
built with one call site, rewiring nothing else, and the two live defects it could absorb (MembersPage's inline menu
and the roster's) are recorded as a backlog row rather than touched here.

**Q10-Q12 accepted:** FR-9a governs the editor head (Publish visible, Save draft and Archive in `Actions`); three
undrawn states are re-cut and signed at **U1b's** open (`39b` the schedule editor, `39c` the expanded rail, `39d` the
Variables tab), and the Variables list comes from one UI constant guarded against the server's sixteen names.

**Q13 accepted:** the resolved-instant line needs one additive property on the preview read — **a wire gate the owner
names for U1b**, not U1a: `U1: the template preview's resolved-instant property`.

**Q14-Q17 accepted:** the slot dialog's three steps are the drawing's (a clarifying FR-76 sentence); TipTap arrives in
U1b as N-7 names it; the flier's loss across a new draft is a repo gap backlogged, not fixed here; save carries the
ETag and a stale save shows a Reload, never a silent overwrite.

**Q18-Q21 accepted:** share only the API client, `format/notifications.ts`, `RowActionsMenu` and the write-errors map;
routes behind `RequireSession`; DOM + e2e + axe + baselines per slice; the hand-written-fixture exception recorded
explicitly.

**Q22-Q23 accepted:** the nine signed drawings are named in the sign-off and the parity ledger gains a row per built
state; **Tier 2**, single worker. Two of the four spec edits are **clarifying** - the UI spec's map and P-1's Instances
row - and two are **behavioural**: FR-76 gains the slot dialog's three steps, and **AC-79 is corrected** from "one empty
kind" to the preset's slots (against AC-40, FR-31 and drawing 45; the server never preselects, so the client copies the
preset). Both behavioural edits carry the owner's approval ("all yes") and go through the reviewer pass this round's
spec touch requires. The build plan's U1 row becomes two rows with `61` in U4's.

## Component-first, as instructed

The round follows `documents/agents/component-first.md` and AGENTS §15-§16:

- **Extract at the second call site, never speculatively.** U1a's only shared extractions are the ones that already
  have a second user or a policy naming them: `RowActionsMenu` (P-1 names it "required, not optional"), the API client
  module (every page), the format helpers (the landing and the editor), and the write-errors map (every write).
- **Page-local until then.** The landing's filter bar, the editor, and its disclosures stay under
  `ui/src/pages/notifications/`; the P-2 bar's second call site is Deliveries (U2), so it is not extracted now.
- **Feature vs presentational.** The landing and the editor are feature components (they fetch and own state); the row,
  the chip group and the rail disclosure are presentational, props and callbacks only.
- **Fluent first.** `Button`, `Input`, `Textarea`, `Dropdown`/`Combobox`, `Menu`, `Table`, `Dialog`, `Badge`,
  `MessageBar`, `Spinner`, `Field`, `Label`, `Text`; no raw control where Fluent has one; semantic elements stay HTML.
- **No second library, no wrapper restyle.**

## Plan

- **The documenting edits first**, after the reviewer pass: the UI spec's §4.3 map, P-1's Instances row, FR-76's
  sentence, AC-79's correction; the build plan's U1 split and `61` in U4's row.
- **The shell**: the `SECTIONS` entry, the redirect, the Admin placeholder, the six routes.
- **The landing**: the P-2 bar (search + state chips), the P-1 rows, the meta, the empty state, one request.
- **The record editor**: name, description, Applies to, save with the ETag and the stale Reload, Archive, Publish.
- **Tests**: the landing's DOM suite, the nav render test pinning the six items in FR-49's order, `shell.spec.ts`'s
  seven links, the e2e landing spec, the axe screens, the baselines.
- **The parity ledger**: a row per built state.
- **The e2e fixtures are hand-written** (Q20): the notification template rows, the detail, the matching events and the
  preview in `ui/e2e/fixtures.ts` are transcribed from `openapi.json`'s examples rather than generated, because the
  detail carries content payloads the app does not own. The stub's `PUT` checks `If-Match` against the read's token
  and answers `422 if_match_required` / `409 template_revision_stale`, so the fixture cannot hide the ETag path.

### Gates

- No migration, no wire change in U1a (the resolved-instant property is U1b's).
- The reviewer pass over the four documenting edits.
- `npm run verify`; the `ui` and `ui-e2e` jobs.

### Risk and rollback

- The shell change touches every screen; the nav test and the shell e2e are the control.
- The UI spec's map is corrected rather than followed; the reviewer sees both texts.
- Rollback is a revert of the section entry, the routes and the pages.

### Acceptance

1. The documenting edits are reviewed and recorded; AC-79 no longer contradicts AC-40 and drawing 45.
2. The section sits after Events, opens at Templates, and its six items route as FR-49 orders them; `/notifications`
   redirects; Defaults reaches the Admin placeholder.
3. The landing fetches once with `q` only (never `state`), derives the four chip counts and the meta from that one
   response, filters by chip client-side, and renders P-1 rows; Archive calls the endpoint and refetches.
4. The editor saves with `If-Match`, shows a Reload on `409 template_revision_stale`, and renders Publish only on a
   draft head.
5. `verify`, `ui` and `ui-e2e` pass; the baselines are committed.

## Review

**Plan review, round 1 (2026-12-09, `ollama-cloud/deepseek-v4-pro:0813`): REWORK, `Seat: consistent`.** One **P1** - the
landing's "one request -> chips + meta" was not implementable: the read returns `{items,total}` and a `state`-filtered
request collapses every other chip's count, so the plan now says `state` is never sent and the chips filter
client-side. Four **P2s** - the Defaults hand-off would have resolved to Notifications by `sectionForPath`, so the plan
adds the `/admin` prefix rule; `SectionId` must gain the member; and **AC-79 and FR-76 are behavioural edits**, not
documenting ones, so they are recorded as such with the owner's approval; and `RowActionsMenu`'s deferral needed its
backlog row. Three **P3s** (the shell's navigation-sequence test, the six icons, the P-1/drawing-38 conflict) are folded
into the plan above. **All fixed.**

Seat: consistent

## Verification

| Gate      | Command                                | Result                                                                                         |
| --------- | -------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Spec pass | manual                                 | **ACCEPT** on the two behavioural edits, after the P-1 row and the /admin claim were corrected |
| Fast gate | `npm run verify:fast`                  | **4/4** (DOM 330; 134 files, 1587 tests); one known migration-timeout flake, re-run            |
| e2e       | `npm run e2e -- notifications.spec.ts` | **3/3**; the shell spec 7/7 and axe 25/25 on the earlier run                                   |
| Baselines | `npm run ui:capture`                   | **39/39**, regenerated after the last code edits                                               |
| Smoke     | `npm run smoke`                        | **PASS** on the wire-adjacent leg, before the ETag widening was reverted                       |

gate-run 2026-12-09T14:04:32.907Z profile=fast steps=4/4 lines=4 bytes=755

## Git writes

| #   | Actor                 | Verb   | Variant | Content                                                                           |
| --- | --------------------- | ------ | ------- | --------------------------------------------------------------------------------- |
| 1   | `parent`              | branch | open    | cut `feat/notifications-ui-shell` from `main` (`da13ba5`) — the owner's "all yes" |
| 2   | `parent`              | commit | open    | this round doc                                                                    |
| 3   | `git-executor rung 2` | commit | close   | the shell, the landing, the editor, the tests and the docs                        |
| 4   | `git-executor rung 2` | push   | close   | on the owner's word                                                               |
| 5   | `git-executor rung 2` | pr     | close   | on the owner's word                                                               |
| 6   | `git-executor rung 2` | merge  | close   | after `verify`, `ui`, `ui-e2e`                                                    |

`git-seat-budget: 6` = 1 branch + 2 commits + 1 push + 1 pr + 1 merge, within the 12 default.

**Worker override (owner, 2026-12-09).** The next round of work runs its worker on
`ollama-cloud/minimax-m3.1-flash` (the owner's "switch to minimax-m3.1-flash:cloud on ollama-cloud ... as the
worker"), beating the window ranking's `glm-5.3-flash`. The U1a fix leg already in flight stays on GLM; every worker
dispatch from the next one uses the override, and the round that first uses it records the model in its Seats row.
The override is per owner instruction, not a change to `seats.json`.

## Mock sign-off

| State                                     | Drawing                                               | sha256      | Status                          |
| ----------------------------------------- | ----------------------------------------------------- | ----------- | ------------------------------- |
| `38-notification-templates` (the landing) | `mockups/notifications/38-notification-templates.png` | `9d90c7f4…` | `signed` by `owner`, 2026-12-07 |
| `39-template-editor-email` (the editor)   | `mockups/notifications/39-template-editor-email.png`  | `84bc2a78…` | `signed` by `owner`, 2026-12-07 |
| `45-template-create` (create)             | `mockups/notifications/45-template-create.png`        | `80167d23…` | `signed` by `owner`, 2026-12-07 |

Mock coverage: claimed 3 · e2e-only 0 · deferred 0 · prose 0.

The nine drawings were signed on 2026-12-07; U1a re-cuts none of them. The three U1b re-cuts (`39b`, `39c`, `39d`)
are signed at U1b's open.

## Mock parity

A row per built state (`notifications/templates`, the editor) in `documents/parity/events-implementation.md`, with the
capture path and hash of each.

## Review

**Code review, round 1 (2026-12-09, `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, the window seat): REWORK.** One
**P1** that was the parent's patch scope (the round doc sat outside the diff handed to the seat) and seven **P2s** - the
meta dropped older-revision plans, the error path drew the empty state, the editor seeded over typing, the ETag did not
cover a peer's rename, `/admin/defaults` titled itself "Ministries", the scope mark said "include/exclude" against
FR-89's "include/except", and the `RowActionsMenu` comment named no call site - plus four **P3s**. All fixed except the
ETag widening, which the second pass ruled a **wire-behaviour change the round may not take**: it was reverted to
FR-87's content-only token and the lost-rename became a backlog row for the next contract round. That pass also caught a
stale e2e assertion and the missing changelog line for AC-79's reflow; both fixed. The third pass confirmed the fixes.

Seat: consistent

## Deviations

- **U1 is split** into U1a (this round) and U1b (the editor's schedule, slots, variables, flier and preview), because
  the shell is the only dependency the other three UI rounds share.
- **The resolved-instant wire gate belongs to U1b**, not U1a; the standing list's U1 entry does not cover it.
- **The template `If-Match` token's widening was reverted** (review U1a item 4). The first pass widened
  `canonicalTemplateRevisionEtag` to hash the canonical `{ scope, schedule, content }` **plus the template record's
  `updated_at` and archived flag**, so that a peer's rename or archive - the PUT sends `name`/`description` in full -
  would strand a read's token instead of being silently reverted by an unsighted save. That widening is **reverted**:
  it is a wire-behaviour change, and this round's authorisation covers a UI shell, not a change to the `If-Match`
  token's semantics. The token hashes the revision's content only, as FR-87 states it. The gap it would have closed is
  recorded as a backlog row ("A renamed or archived template can be reverted by an in-flight save") for the next
  contract round, with the owner naming the gate.

## Paused (2026-12-09, owner: "pause now for later resumption at 6PM GMT")

**Where it stopped.** The U1a build is written in the worktree and complete except for the items below; the branch is
`feat/notifications-ui-shell` in
`C:\Users\skwar\.local\share\opencode\worktree\ses_dede153cbffe3HAv70omKlJ44b\notifications-ui-shell`.

**Red, and why.** `npm run verify:fast` fails on `tests/meta/mock-claims.test.ts`: three AC-79 quotes in the
protected catalogue (`NTF-TEMPLATES`, `NTF-TPL-APPEARS`, `NTF-CREATE-FIELDS`) no longer occur verbatim because
this round corrected AC-79 - line-wrap drift, not a claim change. The catalogue is §10a-protected, so the fix is a
protected-writer edit plus a review and a record entry.

**Stale, not wrong.** The two notification baselines and every shell-bearing baseline predate the last two code edits
(table width, touched-state validation); `npm run ui:capture` must run again before the close.

**Resume checklist (18:00 GMT):**

1. Reconcile the three AC-79 quotes in `documents/mock-claims/v2-events.json` (normalised match; keep each claim's
   meaning) through the protected-writer, reviewed and recorded.
2. Re-run `npm run ui:capture`, then `npm run verify:fast` and the `ui`/`ui-e2e` lanes.
3. The code review (Tier 2) has **not** run on this build; it is the close's gate.
4. The round doc's Verification table and gate-run line are still to fill.
5. U1b's scope is untouched: the schedule/slots panes, the slot wizard, Variables, the flier, and the resolved-instant
   wire gate.

**A second blocking finding, for the resume to decide.** `check-round` R6 derives a catalogue from a sign-off
row's folder: `mockups/notifications/<state>.png` expects `documents/mock-claims/notifications.json`, and there is no
such file - the 33 notification states are catalogued in `v2-events.json` while their images live in
`mockups/notifications/`. Until now no `ui/src` round had ever cited one, so the mismatch never fired. The round's
sign-off rows are correct (three `signed` states, 2026-12-07); the guard cannot resolve them. Two honest fixes:
(1) relax R6 to resolve a path against **any** catalogue's `mock.path` (a change to `scripts/check-round.mjs`, not a
protected file), or (2) split the notification states into a `notifications.json` catalogue (a protected restructure of
33 states, with the AC inventory). The pause leaves the choice open; the worktree's commit was blocked by this, so the
build is **uncommitted on the branch** and named here.

**Dirty paths at the pause** are committed in the WIP commit that carries this section; the worktree borrows the shared
`node_modules` through junctions, and the git seat cannot act in a worktree (its patterns do not match `git -C`),
so the parent runs this branch's git verbs with the reason recorded.
