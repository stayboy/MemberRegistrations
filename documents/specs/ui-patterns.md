# Spec — UI patterns

**Status:** **APPROVED 2026-11-25** by the owner, after the `0813` review of this text. A pattern is behaviour — it decides what a surface must look like —
so this file takes the spec gate: owner approval, then a `0813` review of the exact text. It is **not** in the
`AGENTS.md` §10a protected set, deliberately: patterns are added more often than any other spec, and a hash record per
pattern would make the gate the bottleneck.

**Read this before drawing or building a repeated shape.** One row, grid, dialog or form region that recurs is a
pattern here; a shape that appears once is not a pattern and belongs in its own FR.

## What admits a pattern

An entry needs all four. Anything failing one is not a pattern:

1. **It recurs** — the shape appears on at least two surfaces. A design that names a shape nothing then builds does not
   admit it; criterion 4 settles that.
2. **It is grammar, not data** — it decides what control sits where, which element carries the navigation, what a
   dialog's footer holds. A rule about which fields exist, who may read them or how they are calculated is an FR and
   stays in its own spec. The test is a pair: _"the row's identity is a link"_ is grammar; _"the row's identity shows
   the member's name"_ is data. If a sentence would survive moving the field to a different surface, it is data.
3. **Nothing already owns it** — the shell contract (§4 of the UI spec), the mock-build skill's shell and drift values,
   `ui-date-time-formatting.md` and the data FRs own their own domains. Where one of them already rules, an entry here
   is a **pointer**, not a second copy.
4. **It has at least one live instance.** A pattern with no instance is speculation; the register records shapes that
   exist, it does not invent them.

## What every entry carries

`id` and title · the rule in one sentence · its **variants** · the **Fluent composition** (component, trigger,
accessibility contract: role, name, keyboard, focus return) · its **anti-patterns**, naming the shape it replaced ·
its **instances** (surface, FR/AC, claim id) · its **provenance** (round, date, owner ruling) · its **status**
(`current` / `superseded by P-n` / `retired (date, reason)`).

Images are never cited, not even for illustration: a mock is a git-ignored local artefact, so a drawn example would
not resolve for anyone else. The instance list is the checkable record.

## Who enforces what

Four layers, and none of them can prove a pattern was followed — only that it was cited:

| layer                            | owns                                                  | mechanism                                                          | exists today?        |
| -------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------ | -------------------- |
| spec owner                       | approving the pattern and its variants                | the spec gate (owner + `0813`)                                     | yes                  |
| round parent                     | recording the instances a round adds or changes       | the round doc's instance line                                      | yes                  |
| `tests/meta/mock-claims.test.ts` | the claim → pattern link                              | a `pattern` field on an atom, which must resolve to a heading here | **no — to be built** |
| the build                        | the shape itself                                      | one shared `RowActionsMenu` with a `dom` accessibility test        | **no — to be built** |
| the reviewer                     | that a changed surface's instances appear in the diff | review, not a test                                                 | yes                  |
| the mock image screen            | depiction only                                        | **advisory**, never cited as enforcement                           | yes                  |

Two rows are **targets, not facts**, and are marked so: no `pattern` field exists on a claim yet, and no
`RowActionsMenu` exists — `RowActionMenu` is local to `ShepherdingRosterPage.tsx`. Until they are built, the link and the
shape are enforced by review alone, and a reader must not believe otherwise.

## Retirement

Append-only. A pattern is **superseded** (a new variant replaces the grammar) or **retired** (the shape leaves the
product); the entry keeps its id so existing `pattern:` references still resolve, and the round that retires it
migrates every instance in the same change. A live surface citing a dead pattern is a defect — and it is a **review
obligation, not a mechanical one**: a retired entry keeps its id so old references still resolve, which means the meta
test cannot tell a stale citation from a current one.

---

## P-1 — Data row

**Status:** **current** — approved by the owner and reviewed by `0813` on 2026-11-25. **Provenance:** owner rulings 2026-11-13 (page trigger), 2026-11-25 (row shape, after the periods
landing page was re-cut three times for want of this entry).

**Rule.** A row in a data grid presents its **identity as a link** and its **row actions in a trailing icon-only menu**;
it never carries a separate `Open` control, and its menu never repeats the navigation the identity already provides.

**Variants.**

- **`navigational`** — the row has no dominant task verb: the identity links to the record and the trailing menu holds
  whatever secondary actions exist. When there are none, the menu **column is omitted** rather than drawn empty; an
  empty menu advertises actions that do not exist.
- **`primary-action`** — the row has one dominant task verb (the roster's `Log call`): that verb renders as a **visible
  button**, the trailing menu holds the rest, and the identity still links.

**Choosing between them.** One dominant task verb the officer performs _from the row_ → `primary-action`; otherwise
`navigational`. A verb that belongs to the page, not the row, is a page action and stays in the page's `Actions` button
(FR-9a).

**Fluent composition.** Identity: a Fluent `Link` (or the table's anchor) carrying the record's name. Trailing menu:
Fluent `Menu` with a `MenuTrigger` wrapping a Fluent `Button` whose content is an icon-only affordance — **an icon-only
trigger is correct at row scope** and forbidden at page scope (FR-9a). The trigger must expose `aria-haspopup` and, while
open, `aria-expanded`, both supplied by the Fluent trigger; a hand-set `aria-expanded="false"` is not added. Items are
Fluent `MenuItem`s; the destructive item follows a separator; focus returns to the trigger when the menu closes.

**Component.** `RowActionsMenu` in `ui/src/components/` — required, not optional: two hand-rolled row menus exist today
(`MembersPage.tsx`'s inline menu, `ShepherdingRosterPage.tsx`'s `RowActionMenu`), so `component-first.md` §2's second call
site has arrived. Its `dom` test **will assert** the accessibility contract above, not its appearance, once it exists.

**Anti-patterns.**

- a separate `Open` link at the row's end (retired: `EVA-NO-OPEN`);
- a text `Actions` trigger on a row (that is the page grammar, FR-9a);
- an empty kebab: a menu with no items must be omitted;
- duplicating the identity's navigation inside the menu.

**Instances.**

| surface                               | FR / AC                                                                  | claim                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------------------------------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| events list                           | FR-42a, AC-56                                                            | `EVA-NO-OPEN` only - the list carries **no** row menu (FR-42; AC-50’s one verb)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| roster                                | FR-59a, **AC-35a**                                                       | **no atom yet** — the overflow and `Log call` live in FR-59a only                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| members list                          | FR-29                                                                    | `ML-ROW-MENU` (`mock-only`: "each row ends in an overflow menu rather than a bare open icon")                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| notification templates (`38`)         | FR-77, FR-49, AC-79, AC-84                                               | `NTF-TPL-ROWS` - the identity link is the template name; the trailing menu holds **Archive** only, the drawing's `Edit` item being dropped as a P-1 duplicate; an archived row draws no trigger because its name still links to the editor (FR-75 keeps it editable); the second call site is owed and the two hand-rolled menus are the live defects named below                                                                                                                                                                                                                                  |
| mutes & blocks (`43`, v10)            | FR-44, AC-54                                                             | `NTF-MB-ROWS` - the **navigational** variant: the identity link opens the member's own preference list, the trailing menu holds **Open member record** and **New mute or block for this member**, and the landing carries **no** lift. The categorical status reads as a **badge pair** — `Muted` in the subtle tint and `Blocked` in the warning tint, both `size="small"` — beside the counts                                                                                                                                                                                                    |
| mutes & blocks, member detail (`43d`) | FR-44, AC-54, AC-107                                                     | the **`primary-action`** variant: each preference row carries its own visible **Unmute**/**Unblock** button, the identity link is absent (the page _is_ the member's list), and the status reads as the same badge pair without counts                                                                                                                                                                                                                                                                                                                                                             |
| deliveries (`27`)                     | FR-49, AC-53, AC-57                                                      | `NTF-DEL-ROW` - the **`primary-action`** variant, one visible verb per row: a sent row offers **Replay** (never a `change` notice, which FR-52 forbids replaying), a retryable failed row **Retry**, a skipped row **Open preferences**, the door to the member's Mutes & blocks detail, and a terminal failed or pending row none. The member cell is a state-only button that opens the drawer; the Event cell carries the event link (the plan page's door lands with its own round). Selection is a checkbox column in the Failed / Retryable filters only, and the page verb names its reach. |
| periods list                          | `member-registrations-event-periods.md`, "Managing the period catalogue" | none yet — the admin surface is unapproved                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |

**Known gap.** P-1 is `current`, so the two hand-rolled row menus are now **live defects**: the roster’s `RowActionMenu` and `MembersPage.tsx`’s inline menu. `RowActionsMenu` is required, and the next UI round that touches either surface must extract it and rewire both, recording that in its plan; until then the defect is named here rather than silently tolerated.

---

## P-2 — Landing filter bar

**Status:** **current** — owner-approved 2026-12-07 after the `0813` review returned ACCEPT, `Seat: consistent`, no P1/P2
(Grill 5 criterion 24, round `notifications-mocks-final`). **Provenance:** owner
rulings 2026-12-07 — Grill 4 Q1–Q7 (“all yes”), after batch 1 had drawn the chip row inside the panel and no search box
in the Notifications set carried an icon, and Grill 5 rounds 2–3 (“all yes”) — plus FR-9a as the parent rule and the
reference family the grill verified.

**Rule.** On a landing page with a grid, **FR-9a’s visible filter row becomes one bar** — a landing that carries a
filter bar draws it this way — and the bar holds the **search first, then the filters that landing’s own spec names**.
The rule is conditional, not universal: a surface with no landing grid keeps whatever FR-9a already allows, and this
entry does not condemn an existing toolbar. FR-9a itself is untouched; this is its specialisation.

**Placement.** The bar sits **between the page head and the panel it filters — below any summary tiles, immediately
above the panel, never between the title and the tiles**. On `27` it sits below the four digest tiles and above the
channel and delivery panels. The panel head keeps only its title and meta: a filter never sits inside the panel’s
border. The tile clause is P-2’s one genuinely new rule.

**Contents and order.** Search first, and the search textbox carries a **magnifier icon inside the field** — an
inline SVG, with the input’s left padding clearing it. Then the landing’s own filters: its chip row and, only where
that landing’s spec names them, a select and a date range. Nothing else — no dropdown or switch a landing’s spec does
not name. A control whose value displays itself carries no visible label (“Any status”, the range’s two dates); the
build carries the `aria-label`s the drawing cannot show. Controls the page head keeps stay in the head: range preset
chips, a _Message search_ verb, a _Send failure report_ verb. A bar search input and a head search verb are different
shapes with different corpora — the input filters the grid, the verb opens a search across the inbox — and a page may
carry both without either reading as a duplicate.

**Variants.**

- **`chips-only`** — the landing’s filters are its search and a chip row: `38`, `43`, `50`, `61`. The chips keep their
  counts and the tones the set draws; the search keeps the landing’s own placeholder.
- **`chips + select + range`** — the landing’s spec also names a status select and a date range: `27`, whose order is
  search → channel chips → status select → date range. The select’s list may be drawn open to prove a derived option;
  that is a drawing choice, not bar grammar.
- **`pending`** — the events list (`01-events-list`) will draw `chips-only` with FR-42a’s filters. It has no variant of
  its own yet; the instance table records it as pending rather than claiming it.

**Fluent composition.** Search: Fluent `SearchBox` (the library’s `Input` with the glyph in `contentBefore`), never a
hand-built input with a manually padded SVG — the drawing’s inline SVG is the mock’s depiction of that control. Status
select: Fluent `Dropdown` with its `aria-label`; a landing that wants the native picker uses Fluent `Select`. Date
range: the two Fluent `Input`s of type `date` that `DateWindowControl` composes, passed without the control’s visible
`From`/`To` labels in this bar, the inputs and their group carrying accessible names instead. Chips: Fluent
`ToggleButton`s (or Fluent `Button`s carrying `aria-pressed`) inside a named group, so a chip announces its pressed
state; a chip is never a hand-rolled `span` with a click handler. Each primitive is composed through its own props and
tokens — none is wrapped to be restyled (`component-first.md`).

**Anti-patterns.**

- filters drawn inside the panel border (the pre-Grill-4 Notifications landings);
- a plain search box beside an icon-bearing one in the same set;
- a global `.input` icon rule — it would redraw 109 files across six sets; the magnifier is CSS scoped to the set;
- a dropdown or switch the landing’s spec does not name (Grill 4 Q2’s “nothing else”);
- a visible `Status`, `From` or `To` label on a control that already displays its value;
- the bar placed between the title and the summary tiles;
- two search fields on one page that read as duplicates (the head verb and the bar input are distinct shapes).

**Instances.**

| surface                           | FR / AC               | claim                                                                                                                                                                                                                                                                                                                                                                           |
| --------------------------------- | --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| notification templates (`38`, v8) | FR-49, FR-77          | built: the bar is the shared `NotificationFilterBar` (`ui/src/components/`), the **first call site**; the search is sent server-side and the chips filter the returned rows client-side                                                                                                                                                                                         |
| mutes & blocks (`43`, v10)        | FR-44, AC-54          | built: the bar is the shared `NotificationFilterBar` (`ui/src/components/`), the **second call site** that extracts it; the search filters the member rows client-side and the chips count members over the unfiltered rows                                                                                                                                                     |
| change reasons (`50`, v6)         | AC-105 (FR-83, FR-31) | drawn; no atom yet (the state’s note records the v5 chip row holding the search)                                                                                                                                                                                                                                                                                                |
| notification plans (`61`, v2)     | FR-97                 | drawn; the state carries no atoms yet                                                                                                                                                                                                                                                                                                                                           |
| deliveries (`27`)                 | FR-32, FR-49, AC-50   | built: the **`chips + select + range`** variant on the shared `NotificationFilterBar` (the third call site), with the derived **Queued** and **Retryable failures (N)** options and the two `DateWindowControl` inputs without visible `From`/`To` labels; the search, chip, status and range all go server-side. The capture is `ui/e2e/baseline/notifications-deliveries.png` |
| events list (`01-events-list`)    | FR-42, FR-42a, AC-55  | **pending** — the events round re-cuts it per this pattern (backlog: “The signed `01-events-list` image is lost and the live pin is stale”)                                                                                                                                                                                                                                     |

**Known gap.** `NTF-DEL-FILTERS` names the deliveries bar after the catalogue pass; the other four
drawn landings gain an atom when their next pass runs, so the bar is otherwise enforced by review. The reference family — four landings in two sets, named by the round
that verified them (`mockups/v2-shell/01-shell-expanded-light`, `mockups/v2-shell/08-shepherding-roster`,
`mockups/v2-shell/22-members-list-photos`, `mockups/v2-events/24-periods-list`) — is a local, git-ignored drawing:
**the instance table above, not the images, is the checkable record**.

---

## P-3 — Dialog shell

**Status:** **current** — approved by the owner and reviewed by `0813` on 2026-12-11 (ACCEPT, seat consistent). **Provenance:** round `notifications-mutes-blocks` Q10a (the owner:
“pay for `DialogShell` now”) — extracted and wired into four dialogs 2026-12-10, merged in #314; recorded here at the
owner’s direction on 2026-12-11 after verification found no pointer to it in this file or in `AGENTS.md` /
`component-first.md`.

**Rule.** Every dialog starts from the shared **`DialogShell`** (`ui/src/components/DialogShell.tsx`): a new dialog
composes the shell, never `Dialog`/`DialogSurface`/`DialogBody`/`DialogTitle`/`DialogActions` itself. The shell owns
the frame only — open state, title, content region, actions row, close behaviour — and the caller owns the body, the
footer wording and its pending state.

**Variants.**

- **`form`** — the dialog collects input and owns its draft: `ReasonDialog` (clears its draft on close),
  `LiftPreferenceDialog` and `AddPreferenceDialog` (the notifications-mutes-blocks round).
- **`confirm`** — the dialog asks one decision and holds no draft: `ConfirmDialog`, whose close is blocked while its
  action is busy (`closeBlocked`).

**Fluent composition.** `DialogShell` composes Fluent’s `Dialog`, `DialogSurface`, `DialogBody`, `DialogTitle`,
`DialogContent` and `DialogActions` — it is not a rewrite of them, so focus management, the Escape key and the ARIA
wiring stay Fluent’s (AGENTS §16). The surface carries `aria-label={title}` as its accessible name — the explicit label
overrides Fluent’s `aria-labelledby`, so the announced name is the title string and the visible `DialogTitle` heading
carries the same text; an attempt to close reaches `onCancel` unless `closeBlocked` refuses it; `pending`
disables both action buttons, and `confirmDisabled` disables the confirm alone for a form’s own readiness rule. The
caller composes its body from Fluent primitives through their own props and tokens — none is wrapped to be restyled
(`component-first.md`), and a grouped control uses `Label` with `aria-labelledby` where a `Field` would hand its
control id to every descendant.

**Component.** `DialogShell` in `ui/src/components/` — the required base, not an optional convenience. Its props are
the variant surface: `title`, `open`, `children` and `onCancel` always; `confirmLabel`/`onConfirm` for a confirm
footer, `cancelLabel` (default `Cancel`) for its wording, `pending`/`pendingLabel`/`confirmDisabled`/`closeBlocked`
for in-flight rules, `contentClassName` for a caller’s own body layout, and `actionsContent` for extra actions-row
content (no current caller — it exists for a caller that needs a third action).

**Anti-patterns.**

- composing `DialogSurface` (or its siblings) directly in a dialog — the shape this pattern replaces; the 26 files
  named under Known gap are its surviving instances;
- re-implementing shell behaviour per dialog (close-blocking, pending disables, title wiring) instead of composing
  the shell’s props;
- wrapping a Fluent dialog primitive merely to restyle it (`component-first.md`, AGENTS §16).

**Instances.**

| surface                                         | FR / AC                            | claim                                                                                        |
| ----------------------------------------------- | ---------------------------------- | -------------------------------------------------------------------------------------------- |
| lift dialog (`33`)                              | FR-44, FR-50, AC-54                | `NTF-MUT-AUTH` — `LiftPreferenceDialog` on the shell, with its own draft                     |
| create dialog (`43b`/`43c`)                     | FR-27, FR-28, FR-44, FR-50, AC-107 | `NTF-MUT-CREATE`, `NTF-MUT-BLOCK` — `AddPreferenceDialog` on the shell                       |
| reason prompt (Codes, Registrations, Offerings) | FR-42g, FR-34                      | `ReasonDialog` on the shell; the draft and its clear-on-close stay the caller’s; no atom yet |
| destructive confirmation (shared)               | FR-54                              | `ConfirmDialog` on the shell; the close stays blocked while it is busy; no atom yet          |

**Known gap.** 26 files still compose `DialogSurface` directly (`AssignShepherdDialog`, `AudienceDialog`,
`ContactsDialog`, `HeadcountDialog`, `MemberPhotoDialog`, `SchedulePreview`, `SessionImportPanel`, `TermsDialog`,
the USSD dialogs in `pages/ussd/`, `AddSlotDialog`, `ScopeTargetDialog`, `TemplatePreviewDialog`, and the
single-purpose dialogs under `pages/`). They predate this entry and are named here as debt, in P-1’s manner: a round
that touches one of them for behaviour migrates it onto `DialogShell` in the same change, and a new dialog must not
add to the list — that last clause is a reviewer obligation until a meta test can prove it. A dialog that genuinely
cannot compose the shell records why in its round doc, at the same bar AGENTS §16 sets for replacing a Fluent
component.
---

## P-4 — Labels and headings are Title Case

**Status:** **current** — owner ruling 2026-12-16 (accepted with the template-editor page-level tab strip).
**Provenance:** grill round `template-editor-revisions-tab` Q1/Q2 (2026-12-16); owner: "always titlelize for such headings".

**The rule.** Every officer-facing label in the product's chrome is **Title Case** — tab labels, panel and section
headings, dialog titles, column headers, menu items and button verbs. Counts follow the label after a space and are
never part of the cased phrase: `Revisions 4`, `Content Variables 16`, `Schedule 4`.

**Variants.**

- A heading that reads as a sentence, with a verb or a clause, stays sentence case — Title Case is for the short
  noun-phrase labels above, not for a sentence the page happens to set large.
- Field labels and help text are sentence case; a `Label` above an input is a field label, not a heading.
- Acronyms and product names keep their own casing (`SMS`, `WhatsApp`, `Fluent`); do not "fix" them to title case.
- Never all-caps, never a trailing colon on a heading.

**Fluent composition.** The casing is a property of the string, not of a component: `TabList`/`Tab`, `DialogTitle`,
`TableHeaderCell`, `Menu` items and `Button` keep their own Fluent shape and take the cased text. No wrapper, no CSS
`text-transform` — the string itself is cased, so it survives screen readers, tests and the mock drawings unchanged.

**Anti-patterns.**

- CSS `text-transform: capitalize` (or `uppercase`) standing in for a cased string — the accessible name keeps the
  uncased text, so a reader hears one thing and sees another;
- sentence case on a tab or panel head (`Schedule and contents`), which is the shape this pattern replaces;
- a count welded into the cased phrase (`Slots 4` as the cased string) — case the label, append the count.

**Instances.**

| surface                                                                                          | FR / AC      | claim                   |
| ------------------------------------------------------------------------------------------------ | ------------ | ----------------------- |
| template editor page-level tab strip                                                             | FR-76, FR-87 | `NTF-EDT-TABS`          |
| template editor Revisions pane                                                                   | FR-87        | `NTF-EDT-REVISION`      |
| plan page tab strip (`Instances`, `Deliveries`, `Change Notices`, `Poster Designs`, `Revisions`) | AC-92        | `NTF-PLN-GROUPS` family |

**Known gap.** The existing drawings and build predate the ruling and carry sentence-case labels in places
(`Change notices`, `Poster designs`, `Mute or block`); a surface this round touches is cased in the same change, and
every other one is cased by the round that next touches it — a reviewer obligation, the same bar P-1 sets.
