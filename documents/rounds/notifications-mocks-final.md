# Round — notifications-mocks-final

|                        |                                                                                                                                                                                                |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN                                                                                                                                                                                           |
| Tier                   | 2                                                                                                                                                                                              |
| Mode                   | `attended`                                                                                                                                                                                     |
| Base                   | `054d5a0`                                                                                                                                                                                      |
| Review rounds          | 2                                                                                                                                                                                              |
| Gate runs in parent    | 0                                                                                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md`                                                                                                                                  |
| Workers                | `parallel (tracks: the mock wave in mockups/notifications/ via mock-builder; the P-2 pen in documents/specs/ui-patterns.md via worker-flash — file-disjoint, no shared symbols or wire seams)` |
| Implementer            | `parent cline-pass/glm-5.3-flash (round doc, integration, git); worker ollama-cloud/deepseek-v4.1-flash:1017 (drawings, spec amendment, catalogue)`                                            |
| Verbs this round needs | `commit, push, pr, merge`                                                                                                                                                                      |

Branch: `feat/notifications-mocks-final`, cut by the parent from `main` at `054d5a0` (the
`notifications-mocks-about` squash merge, PR #284) — the git-executor ranking was exhausted earlier
today (rung 1 free usage limit, rung 2 shell-permission-denied, rung 3 openrouter auth) and the owner
picked parent-runs for the merge chain (2026-12-07); the branch cut continues under that decision.
Worker/protector seats per `documents/agents/seats.json`; the mock-builder ranking stands as-is
(owner, 2026-12-07 — "keep as-is" on the model question); the class is probed at its first dispatch.

`git-seat-budget: 1 branch (spent, parent) + 3 commits + 1 push + 1 pr + 1 merge — the arithmetic is documents/rounds/README.md's; the close chain (commit → push → PR → wait → squash → pull) runs on the owner's close verbs`

Verbs this round needs: `commit`, `push`, `pr`, `merge` (at close).

## Grill 3 — the owner's review batch (2026-12-07)

The owner reviewed the signed mocks ("review mockups for the final round") and issued nine items,
plus "follow repo instruction for cutting new mocks, making use of the archive folder". The
`grill-flash` seat (outside window, Mon 06:20 UTC) mapped the frontier against the drawings, the
spec and the catalogue and put fourteen questions; the owner answered: **Q9 modified, all others as
recommended.**

| Q   | Decision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | `merge` the completed round first; the final round branches from the merged commit. **Executed:** PR #284 squash-merged as `054d5a0`.                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| 2   | **(c)** a numbered channel pager inside the Content step — one channel per page, state markers, the pane's `Next channel`; the three-step rail and the dialog foot stay authoritative. FR-83's panel sentence and the Q5 parenthetical are rewritten (the 2026-12-05 "no sub-steppers" reversal is recorded); `NTF-COMPOSER-CHANNELS`/`-PANEL` reworded.                                                                                                                                                                                                                                       |
| 3   | Previews **both**: on the reason editor's live steps (Reason shows SMS + Inbox, Email its card, WhatsApp its bubble, Review all four) and in the composer the actual render for the date — stacked beneath the fields, with a fixed labelled sample for the reason editor ("Sunday Service · Sun 29 Nov 2026 · 09:00–11:00 · Auditorium", a sample sentence, "Sample recipient"), writes nothing, no real member data. One AC-105 sentence pins it.                                                                                                                                            |
| 4   | **(a)** a sixth Notifications sub-nav item **Plans** (after Deliveries); the plan page stays an Events route; state `61`, one image, the empty state reviewed in code; no "back to Plans" link on the plan page. Spec: `N-12`/`FR-49`/`AC-71` five → six, a new FR/AC for the landing, and a new read `GET /v1/notification-plans` in the endpoint table.                                                                                                                                                                                                                                      |
| 5   | The landing's rows: one row per active event, left-joined to its plan ("Not revised" is real). Chips **All / In force / Not revised / Cancelled** holding "Search event"; columns **Event** (name + cycle/next occurrence), **Plan** (state chip + in-force/cancelled date), **Template** (frozen name · revision; "—" when not revised), **Next send** (date + kind; "—"), **Audience**; trailing kebab **Open plan / Open event**; no **New plan** verb (Revise makes it); panel meta "N of N in view · N sending"; counts add up.                                                           |
| 6   | A **Variables** tab inside the `Schedule & content` panel (the same tab strip as `28`'s Instances/Deliveries/Change notices); the rail loses Variables; Revisions and In force stay on the rail as disclosures, **collapsed by default**, headers carrying the counts ("Revisions · 4 · r8 draft", "In force · 4 plans · 3 at r7"); Matching events stays open.                                                                                                                                                                                                                                |
| 7   | **(a)** tab only — the tab is a reference, not a control; bodies keep typed `{{atoms}}` and validation refuses unknown names. No "Insert variable" control.                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 8   | **(i)** the slot wizard is three steps — Message (inherit/own) → Content (the channel tabs stay inside) → Preview (the slot's sample render); one wizard vocabulary with the composer and reason dialogs; the clicked channel is still where the dialog lands.                                                                                                                                                                                                                                                                                                                                 |
| 9   | `38` follows the landing pattern — chips **All 8 / Draft 2 / Ready 5 / Archived 1** + search in the panel head row; page head keeps only **New template**; kebab with **one menu drawn open on row 1** carrying **Edit + Archive** (an archived row: Edit only — no restore endpoint). **Owner modification:** the reference for landing-page grids is **`mockups/v2-shell/01-shell-expanded-light`** — menu items carry icons and the open menu shows underneath, as that drawing does; the icon-in-menu pattern is priced into `38` and, where their menus are touched, `50`/`24`/`43`/`61`. |
| 10  | `43`: **All 16 / Mutes 12 / Blocks 4** + "Search member no." into the panel head row as `50` does; the trailing inline **Unmute/Unblock** stays (one verb per row; no status column, no kebab).                                                                                                                                                                                                                                                                                                                                                                                                |
| 11  | `49`: a three-row textarea for the optional note, hint "Optional · up to 280 characters" (the API cap), no live counter; FR-90 gains 280 as a clarifying line (changelog only).                                                                                                                                                                                                                                                                                                                                                                                                                |
| 12  | `50`: the State column's chips take the set's tones — **Live green** (the `ok`/`current` tone), **Retired grey**; the rest of the page stays neutral. One signed void, re-sign.                                                                                                                                                                                                                                                                                                                                                                                                                |
| 13  | One spec pass covering items 2, 3, 4 (plus the 280 line) → one higher-model review → one owner approval → **one cut wave**.                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 14  | The stale `01-events-list` pin (live v12 vs signed v15, the signed image absent) is **logged** — backlog row + round-doc note; the final round uses `50` and the v2-shell reference as the patterns.                                                                                                                                                                                                                                                                                                                                                                                           |

Facts the seat established that bind the wave:

- The wave re-cuts every Notifications mock (21 states) for the sixth sub-nav item, so **all fourteen
  owner signatures void** — `28`, `31`, `32`, `50`–`54`, `55`–`60` — plus the per-state voids below;
  the signature pass re-offers all fourteen. `38`, `39`, `40`, `43`, `49` are `target` and need
  sign-off.
- The editor is the backdrop of `29`, `40`, `42`, `46`–`48`: Q6 re-cuts eight target states; Q4(a)'s sixth sub-nav item re-cuts **all 21 Notifications mocks** (including `27`, `33`, `34`, `35`, `36`, which nothing else touches).
- There is no plans read: only `/v1/events/{eventId}/notification-plan` exists, and a plan row is created on the first revision write, so "Not revised" rows must come from events (Q5's left join).
- The suppression note is capped at 280 in code; FR-90 says only "optional short note" (Q11).
- `build-notifications.mjs` generates `27`–`49`; `50`–`60` are hand-authored HTML; every re-cut goes through `recordMock` (archive + `history.json`); the new state is v1.

Note (plan review, 2026-12-07): the seat's Q9 pricing named `24` among the menus picking up the icon pattern; `24` is `24-event-create-period-four-days`, an events-set mock this notifications wave does not touch. The icon-in-menu pattern applies to this round's landing grids — `38`, `43`, `61` — and `50`'s touched row menu. The correction is recorded here, not by rewriting the seat's round.

## Grill 4 — the filter bar (2026-12-07)

The owner asked whether the reference's filter bar had been adopted; the parent's verification found it
was not (batch 1 kept the chip row inside the panel, and no search box in the set carries an icon), and
the owner defined the pattern — **the filter bar is how the search textbox and the other filters on top
of a landing page's grid are arranged and used; the search textbox carries an icon** — and sent it to
the grill. The `grill-flash` seat verified: the reference is a family (`01`, `08`, `22`, `24` — four
landings in two sets put filters above the panel); the plan's criterion 3 already binds search
placement to the reference, so this is an unmet criterion, not a new preference; the icon alone forces
a second cut of `38`/`43`/`61`, so page-level placement costs no extra captures; `50`'s capture is
already pending with its signature already void; a global `.input` icon rule would redraw 109 files
across six sets, so the icon is scoped to the Notifications states; and `27`'s head range chips must
stay put or `NTF-DEL-DIGEST`'s protected claim breaks.

**The owner answered "all yes" — every recommendation accepted:**

| Q   | Decision                                                                                                                                                                                                                                                                                                         |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **(a)** a page-level filter bar between the page head and the panel; the panel head keeps only its title and meta.                                                                                                                                                                                               |
| 2   | The bar carries **search first** (with the magnifier icon inside the field, the reference's drawing), **then the chips the spec already names** — nothing else; no dropdowns or switches (none is spec'd for these landings).                                                                                    |
| 3   | **(i)** the magnifier is **set-wide** — all 13 search-bearing states (`27`, `33`–`36`, `38`, `43`, `50`–`54`, `61`) — via CSS scoped to the Notifications states, never `mock.css`.                                                                                                                              |
| 4   | **`50` re-cuts in the same batch** (its capture is pending, its signature already void): the bar, the icon, and the row-1 menu's icon-bearing **Edit/Retire** (the Q9 touch it never drew) ride free; the backlog row is rewritten to name the bar, so the events round's `01-events-list` inherits the pattern. |
| 5   | **`61`'s row-1 kebab is drawn open** with icon-bearing **Open plan / Open event**, as `38`'s is.                                                                                                                                                                                                                 |
| 6   | **No spec change** — FR-97's "MUST hold" and AC-106's "beside" pin adjacency, not placement; the hybrid alone would have needed a second spec pass.                                                                                                                                                              |
| 7   | **`27` Deliveries** moves its channel chips, status select, date range and search into the page bar; the range chips, _Message search_ and _Send failure report_ stay in the head (preserving `NTF-DEL-DIGEST`).                                                                                                 |

Held for the round-2 grill (they hang off Q1): the durable home of the filter-bar definition (a
UI-pattern line in the spec versus a catalogue claim), and — now that `27` adopts — what `27`'s bar
search scopes to on a page carrying channel cards beside the grid.

## Grill 5 — the definition's home and `27` (2026-12-07)

**Round 2 (owner: "all yes" to Q2–Q7):** the rule is **conditional** ("a landing that carries a filter
bar draws it this way" — the five Notifications landings are the instances, `01-events-list` a named
target); the bar carries **the filters the landing's own spec names** — chips and, where the spec
names them, a select and a date range (Grill 4 Q2's "nothing else" governed invented filters; FR-32's
select and range that Q7 moved are lawful); **`27`'s bar sits below the four digest tiles,
immediately above the panels** (never between the title and the tiles); the bar search keeps
**"Search event or member no."** — it is an input filtering the grid, while _Message search_ is the
head's verb opening FR-34's search across every inbox message (different shape, different corpus);
**no visible labels** on the select and range (each shows its value; the build carries `aria-label`s),
and the order stays **search → channel chips → status select → date range**; the drawn invariants all
hold (the tiles sum, the cards sum with their four stats, `Retry all failed (12)` stays, the status
list is drawn **open** to prove FR-32's derived `Retryable failures (12)`, accepting that it drops
over the panel head and first rows), with the optional `NTF-DEL-FILTERS` reword ("the page's filter
bar filters the grid") riding the owed catalogue pass.

**Round 3 (owner: "all yes"), the definition's home — the owner had challenged "why not in the
mockbuilder doc, when this applies to the mock":** the seat's table priced every candidate and found
**(f)**: the definition is **P-2 in `documents/specs/ui-patterns.md`** — the file whose header names
both audiences ("Read this before drawing or building a repeated shape"), deliberately outside §10a,
admitted on its own tests — **plus a one-line pointer in the mock-build skill's reuse section**,
because the cutter's read path (round doc → skill → design image) never reaches `ui-patterns.md`, and
(e) alone would repeat the failure that produced batch 1. The skill keeps the **drawn values** (chip
size and fill, icon weight — as its drift checklist already does) and yields the **grammar** to P-2;
the pointer copies an id, not a rule, so its drift is bounded, and its wording disambiguates the
existing "Filter chips" drift row. **P-2 is a specialisation that cites FR-9a** (which already rules
filter placement in the UI spec): its one genuinely new clause is the **tile exception** — below the
summary tiles, immediately above the panel, never between the title and the tiles; FR-9a itself is
untouched. **Both land in this round's close wave in one commit** (P-2, the skill pointer, the §10a
record re-pin, the backlog row 166 becoming a P-2 citation); if `0813` is unavailable the skill leg
parks while the pattern may still land, and the events round is told to read P-2.

**Addendum — Grill 5 criteria:**

24. `documents/specs/ui-patterns.md` gains **P-2 — Landing filter bar** (citing FR-9a; conditional;
    the tiles clause; contents and order; variants; anti-patterns; the instance table naming `27`,
    `38`, `43`, `50`, `61` drawn and `01-events-list` pending; provenance) — worker pen → `0813`
    review → owner approval.
25. The mock-build skill's reuse section gains the one-line pointer (drawn values stay in the skill;
    the grammar points at P-2) and the "Filter chips" drift row is disambiguated — `protected-writer`
    → §10a review → record re-pin, committed with 26.
26. The backlog row cites P-2 instead of carrying the pattern's prose; `27`'s re-cut follows the
    round-2 answers (bar below the tiles, the kept placeholder, no visible labels, the search → chips
    → select → range order).

## Grill 6 — the plans landing's purpose, revisions and lifetime (2026-12-07)

The owner read `61` as thin on _why plans exist_: what a plan is for, when it was revised, why an
officer would come back, why a plan does not outlast its event, and whether a plan is the vehicle for
a short "flier" run inside a longer period. The `grill-flash` seat (`grill-me` invoked) mapped the
tree and posed thirteen questions with recommendations and costs. **Owner: Q11 agreed, all other
questions as recommended.**

| Q   | Decision                                                                                                                                                                                                                                                                                                                                                          |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **(a)+(c)** — the subtitle becomes the purpose caption; one footnote under the panel carries the lifetime rule; counts stay in the meta and the chips.                                                                                                                                                                                                            |
| 2   | The caption: a plan is what an event tells its audience, and when; one plan per event, a change is a **revision** that sends from then on; no plan tells no one.                                                                                                                                                                                                  |
| 3   | Keep **Not revised** — the words are pinned by FR-97 and AC-106; the caption supplies the meaning; no re-approval.                                                                                                                                                                                                                                                |
| 4   | Name the revision's owner — **template r8**, not a bare `r8`; FR-97 already says "the frozen template's name and revision".                                                                                                                                                                                                                                       |
| 5   | The Plan cell's date becomes **revised <date>** / **cancelled <date>** — same data, honest label.                                                                                                                                                                                                                                                                 |
| 6   | **No** revision count or author on the landing — that is History's job, one click away; adding either is a wire change and parks a round.                                                                                                                                                                                                                         |
| 7   | Next send reads relatively (**13 Dec · in 6 days**); "did it send" stays Deliveries' job; no attention banner.                                                                                                                                                                                                                                                    |
| 8   | **No** sort or recently-revised group — both are new `sort`/`state` values (wire); P-2 permits only the filters the landing's spec names.                                                                                                                                                                                                                         |
| 9   | One footnote: a plan sends from its last revision until its event ends; cancelling stops it sooner; an archived event's plan leaves the list, its history stays.                                                                                                                                                                                                  |
| 10  | The owner's "flier" is read as the **burst**, not the image (the flier image is one per revision, no model change).                                                                                                                                                                                                                                               |
| 11  | **No window-scoped plan.** A short run is a **period event** of its own length; a plan never outlives its event and cannot be clipped to a window inside one. The effective-date windows stay retired (N-7). If bursts inside long periods turn out real, that is the next grill — window-scoping is a migration + wire + N-2/N-3 rewrite, not a silent accident. |
| 12  | **Re-cut `61` in this round** for the drawing-only answers; every wire answer holds for a named follow-up.                                                                                                                                                                                                                                                        |
| 13  | The caption is a **mock-only claim** (precedent `ML-ROW-MENU`); FR-97 names columns, chips and meta, not a subtitle, and the words may still move.                                                                                                                                                                                                                |

**Facts the seat established (verified by the parent):** AC-92 owns the plan page's history disclosure;
N-2 owns the horizon (last revision → event end, 90-day cap, extended daily); a plan's scope is the
event's occurrences, one revision in force at a time (N-1/N-3); an archived event's plan leaves the
landing and its history stays on the event (FR-97/AC-106); `61` is `target`, unsigned and uncommitted,
so a re-cut voids nothing but re-pins the protected catalogue (one more §10a review).

## Grill 7 — older deliveries after a revision (2026-12-07)

The owner asked, after Grill 6: _"how does one view older deliveries off a plan revised to a new
one?"_ The `grill-flash` seat (`grill-me` invoked) established the honest answer — rows are never
deleted and the instance keeps its revision, but **nothing names which revision a delivery came
from**, and timestamp inference is provably wrong (a revision bump does not create a second instance
for the same moment: `src/db/migrations.ts:2440`). **Owner: Q5 agreed, all other questions as
recommended, and the work lands in a follow-up round.**

| Q   | Decision                                                                                                                                                                     |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | The plan page's Instances and Deliveries tabs are **plan-wide**, said out loud (a revision chip row + one meta line); AC-92 gains the sentence.                              |
| 2   | A **Revision** column on both tabs, derived client-side from the instances the page already holds (`instanceId` → `revision`); `r3` on the plan page, `plan r3` cross-event. |
| 3   | One rail line when true — **"2 pending instances still send r3"** — because a revise leaves already-materialised future instances on the old revision.                       |
| 4   | **In-place**: each History entry selects its revision on the tabs; no new route, no URL parameter.                                                                           |
| 5   | Each History entry carries its own counts, summed client-side (sent/skipped/failed).                                                                                         |
| 6   | A cancelled revision gets the same door and counts, plus AC-92's reason line; never merged with the cancelled-_date_ line.                                                   |
| 7   | **No** revision column or filter on the Deliveries landing (`27`) — a frozen-contract wire change; Grill 6 Q6 is the precedent.                                              |
| 8   | **No** revision label in the member drawer — the frozen body is the evidence.                                                                                                |
| 9   | FR-45 gains a clarifying clause: a retry renders from the instance's revision, never the template's newest.                                                                  |
| 10  | FR-52 gains two sentences: a replay re-sends the stored message as-is (frozen, never re-rendered), and a superseded revision is not itself a refusal.                        |

**Process (owner): the behavioural sentences and `28`'s re-cut land in a follow-up round**, not this
one — `28` is signed and byte-identical restored, and this round closes on `61`'s re-cut. The
follow-up row is in `documents/backlog.md`. Grill 7's Q9 is a clarifying edit (changelog line + note),
the rest are behavioural and take the §2 path in that round.

## Grill 8 — a revision's reason text (2026-12-07)

The owner asked, after Grill 7 Q5, whether a revision carries reason text. The `grill-flash` seat
(`grill-me` invoked) established the fact — **no**: `notification_plan_revisions` carries no
note/reason column, only the cancel stamp's later `cancel_reason` and the typed `acknowledgement`
(`src/db/migrations.ts:2244–2260, 2751–2753`); the revision write is unbuilt; the plan read is a
frozen closed `revisions[]`. **Owner: all yes.**

| Q   | Decision                                                                                                                                                                                                                                |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Yes, optional** one-line note at Revise, shown in History. A revise is the one act that changes what hundreds of members receive with no why recorded; the template revision carries no reason either.                                |
| 2   | **Free text, one line, capped at 200** (`422 reason_too_long`). Not the change-reason catalogue (member-facing content with a `{{reason}}` body); not jsonb.                                                                            |
| 3   | **History only** — not the plan line, not the landing; it explains a past act, not the live state.                                                                                                                                      |
| 4   | **A second, smaller line** under the counts, with actor and instant — the counts row stays scannable.                                                                                                                                   |
| 5   | **Two fields, two sentences, never merged**: the note says why it was sent, the cancel reason says why it stopped.                                                                                                                      |
| 6   | **The officer at Revise, optionally at Re-freeze; never automatic**; an empty note honestly means "not recorded"; no backfill.                                                                                                          |
| 7   | **Fold into the template-first reshape round** — it already alters this table (`0037`/`0038`) and builds the unbuilt revision route, so the column rides a migration already owed and the read field lands before the contract freezes. |

**Gates the follow-up names:** the column is a **migration**, the write body and the `revisions[]`
field are **wire changes**, the AC/FR text is a **spec amendment**; the drawings are `44`'s Revise
dialog (`target`) and `28`'s History (signed — the follow-up already owes that re-cut).

**Drift the seat surfaced:** the built cancel route (`src/routes/notification-publish.ts:34–40`)
parses **no body**, so the required cancel reason FR-18/AC-92 describe is not wired — logged in
`documents/backlog.md`.

## Grill 9 — the amended Template cell text (2026-12-07)

The owner asked for a **little description of the template** under the Template cell (the
officer-entered field), sent the amended text to a grill ("grill-me on amended text") and answered
**"all yes"** except Q3, which went to Grill 10. (`grill-me`'s file is a one-line wrapper with
`disable-model-invocation: true`; the seat invoked `grilling`, which is what the wrapper dispatches —
recorded here, not as a deviation from the seat's own round.)

| Q   | Decision                                                                                                                                                                                                                                             |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Keep the live reading**, reworded so "frozen" attaches to the revision only: "the frozen template revision, named and described by the template record's current name and description"; the pair is the frozen fact, the record's labels are live. |
| 2   | **Archived templates: show the line, add no mark** — EC-20/EC-36 keep it rendering and re-freezable; the plan chip already says Cancelled.                                                                                                           |
| 3   | A write cap, but **much shorter and sized for two lines** → Grill 10.                                                                                                                                                                                |
| 4   | The em dash is said **of the cell** (not the description) and the empty case is made impossible — a trimmed, required description.                                                                                                                   |
| 5   | AC-106's bare declarative becomes **a Then inside the first When** — the reading is asserted, not just stated.                                                                                                                                       |
| 6   | The endpoint field is **flat**: `templateDescription` beside `templateName`/`templateRevision`, left-joined so an archived template resolves.                                                                                                        |
| 7   | **Rename "frozen name"** — FR-72 puts name and description on the record; the adjective stayed in normative text where the model has no freeze.                                                                                                      |
| 8   | **One closing pass**: sign `61` at v5, re-pin both quotes, add the description to the claim, one §10a review, one commit.                                                                                                                            |
| 9   | **No link to the template** from the cell — status surface; recorded in the changelog so a later round does not add it.                                                                                                                              |
| 10  | **Clip-vs-wrap stays local** (`38` wraps, `61` clips) — named in the changelog; the plan page carries no description.                                                                                                                                |

## Grill 10 — the description's cap (2026-12-07)

Owner: _"cap to a much shorter text to fix at most 2 lines … all yes."_ The seat measured the
Templates landing: its Description cell declares 18% but the table is not `.dense`, so
`table-layout: fixed` never applies and the cell renders **103.66 px** at 1440 — **~17.6 characters a
line, ~33 for two**, and half the drawn rows already run three lines. The shell is fluid (72.6 px at
1280, 373.6 at 2560), so **no character number promises two lines at every width — only a clamp
does**.

| Q   | Decision                                                                                                                                                                                                                      |
| --- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **60 characters** — 4.7× shorter than 280, ~nine words, and the largest number that voids no existing drawing. (32 would void `38`, `39`, `45` and `61`.)                                                                     |
| 2   | Two lines are counted **on the Templates landing at the 1440×900 design frame**; the clamp carries the other widths.                                                                                                          |
| 3   | **1–60, trimmed, required, refused on save** on create and update — the same unit as the name's 1–120.                                                                                                                        |
| 4   | `61`'s one-line clip **stays** — 60 exceeds its ~46-character line, so the ellipsis remains load-bearing; `61` keeps v5 and its signature.                                                                                    |
| 5   | **(a) a two-line clamp on the Description cell**, no column surgery — the full text stays in the editor, no tooltip (`61` sets both precedents). Consequence: at 1440 the landing shows ~33 characters and an ellipsis.       |
| 6   | **`422 template_description_too_long`**, **`422 template_description_empty`**, and **`422 template_name_too_long`** beside the name's codeless 1–120.                                                                         |
| 7   | **No counter, no hint** — matching FR-90's 280-with-no-counter; an officer may hit the refusal blind.                                                                                                                         |
| 8   | **`38` re-cuts in this round** with the clamp and each record's own description — it drew _"…every channel"_ for records `39`/`45` write at 59 and 40 characters. Its signature `65755919…` drops to `target` for re-signing. |

**Signature ledger:** `38` re-cut (Q5a) and re-signed at the pass; `39`, `45` and `61` stand at
`84bc2a78…`, `80167d23…`, `02bcb35b…`.

**Clarifying edit (parent, §2):** Grill 9's Q10 changelog clause said "The Templates landing **wraps**
its description"; Grill 10's Q5(a) clamp made that false, so it now reads "**clips its description to
two lines**". One clause inside the same 2026-12-07 entry, no behaviour change, noted here.

**Two owner corrections after §2 review (2026-12-07):** the endpoint row no longer groups
`templateRevision` with the record's live labels — it reads "the flat `templateName` and
`templateDescription` (the template record's live values, left-joined …) and `templateRevision` (the
frozen revision from the plan's own pointer)"; and **the template name is not trimmed** — FR-64's
added "name trimmed of surrounding whitespace" clause was removed at the owner's word, leaving the
name unique across the library (raw) and only the description trimmed. Both re-reviewed by `0813`.

**Owner correction on `38` (2026-12-07):** the clamped Description column showed only ~30 of 59
characters and broke mid-word, so the owner ruled **name and description in one column**. FR-77's
clamp now reads "the name and its description sit in one cell, the description beneath the name, and
that description line MUST clip to at most two lines…"; the changelog's "Description cell" became
"description line", and its pixel evidence is marked "before the merge". `0813` confirmed (one P3,
fixed). `38` re-cuts to v10 with the merged **Template** column.

## Plan

The round is done when:

1. One spec amendment covers: FR-83's channel-pager rewrite (recording the Q5 reversal), the plans
   landing (six-item sub-nav in `N-12`/`FR-49`/`AC-71`, a new FR/AC for the landing, the
   `GET /v1/notification-plans` endpoint row), the AC-105 preview sentence (fixed labelled sample,
   writes nothing), and FR-90's 280-character clarifying line — changelog 2026-12-07 — written by the
   worker seat `deepseek-v4.1-flash:1017` (the owner's pen for the spec; the spec is not in the §10a
   protected set, so no hash-tripwire re-pin attaches to it).
2. The amendment passes the §2 higher-model review (`0813`) **and the owner explicitly approves it**
   before any
   capture of an affected state is the signed target.
3. `mockups/v2-shell/01-shell-expanded-light` governs the landing-grid pattern (search placement,
   row menu with icons, the open menu showing underneath) for `38`, `43`, `61` and the priced menu
   touch on `50`'s row menu.
4. `38` re-cut: chips + search in the panel head; kebab with the menu open on row 1 (Edit + Archive;
   archived row Edit only); state chips keep their tones.
5. `39` + `45`: Variables as a panel tab — the tab is a reference, **not a control** (Q7a: no
   "Insert variable" control anywhere); rail Revisions/In force collapsed by default with counts in
   the headers; the editor's backdrop states (`29`, `40`, `42`, `46`–`48`) re-cut consistently.
6. `40`, `46`–`48`: the three-step slot wizard (Message → Content → Preview) in the dialog-wizard
   pattern (left rail, vertical steps); `NTF-SLOT-CHOICE` stays true.
7. `43` re-cut: chips + search in the panel head; inline Unmute/Unblock stays.
8. `49` re-cut: three-row textarea with the 280 hint.
9. `50` re-cut: Live green / Retired grey status chips; signature voided, re-signed.
10. `51`–`54` re-cut: per-step preview samples beneath the fields, the fixed labelled reason sample;
    four signatures voided, re-signed.
11. `56`/`58` re-cut: the numbered channel pager with per-channel actual-render preview; two
    signatures voided, re-signed.
12. `61` new: the plans landing per Q4/Q5; its claims and story entered in the catalogue through
    `protected-writer`.
13. The sixth sub-nav item lands in every Notifications mock (21 states), each through the archive.
14. Every re-cut archives the superseded PNG to `mockups/_archive/notifications/` and appends
    `{version, at, sha256, change}` to `history.json`; one live image per state.
15. `shell-check` passes for the set; the `mock-claims` guard passes; each catalogue pass goes
    through `protected-writer` + the `0813` §10a round.
16. `verify:fast` is 4/4 at close, and one signature pass re-offers every voided signature — all
    fourteen signed notification states — to the owner.
17. The stale `01-events-list` pin (Q14) is logged: a `documents/backlog.md` row and this round-doc
    note exist.

**Addendum — Grill 4, the filter bar (2026-12-07, owner: "all yes"):**

18. The page-level filter bar — search first with the magnifier icon inside the field, then the
    landing's own chip filters, nothing else — is drawn on `38` v8, `43` v5, `61` v2 and `50`'s
    re-cut; each panel head keeps only its title and meta.
19. The magnifier icon is scoped to the Notifications states (never `mock.css`) and present on all 13
    search-bearing states: `27`, `33`–`36`, `38`, `43`, `50`–`54`, `61`.
20. `50`'s re-cut carries the bar, the icon, row 1's open icon-bearing **Edit/Retire** menu (the Q9
    touch it never drew) and the **Live green / Retired grey** status chips (Grill 3 Q12); re-signed
    at the pass.
21. `61`'s row-1 kebab is drawn open with icon-bearing **Open plan / Open event**.
22. `27` moves its channel chips, status select, date range and search into the page bar; the range
    chips, _Message search_ and _Send failure report_ stay in the head (`NTF-DEL-DIGEST` intact).
23. The backlog row names the bar pattern for the events round's `01-events-list` re-cut.
24. `61` re-cut (Grill 6): the purpose caption replaces the head subtitle; one footnote carries the
    lifetime rule (Q1 a+c, Q2, Q9); the counts stay in the chips and the panel meta.
25. The Plan cell reads **revised <date>** / **cancelled <date>**, the Template cell names
    **template rN**, the Next send reads relatively (Q4, Q5, Q7); no revision count, author, sort or
    group on the landing (Q6, Q8 — wire, not taken).
26. The caption and footnote ship as a **mock-only claim** — FR-97 is not re-opened (Q13).
27. The limited run is a **period event**; no window-scoped plan and no new plan state (Q11); the
    effective-date retirement (N-7) stands.
28. `61` v5 carries **the template's own description** beneath the name and revision (the officer's
    field), signed at `02bcb35b…`; the caption and footnote are unchanged.
29. The spec's cap and clamp: FR-64's description **1–60, trimmed, required** with the **name
    untrimmed**, and FR-77's **two-line clamp** with the **name and description in one cell** —
    `0813` ACCEPT and owner-approved 2026-12-07.
30. `38` v10 merges the name and description into one **Template** cell, draws each record's real
    description (aligned with `39`/`45`), and clips nothing; signed at `9d90c7f4…`.
31. The catalogue: both states signed, the three quotes re-pinned (`NTF-PLANS-LIST`,
    `NTF-PLANS-LANDING`, `NTF-CREATE-FIELDS`), `NTF-TPL-ROWS` reworded for the merged cell; guard
    77/77; §10a ACCEPT.

## Verification

gate-run 2026-12-07T07:21:04.491Z profile=fast steps=4/4 lines=4 bytes=702

At open: a clean-tree gate on the round-doc commit only — 4/4.

**Spec amendment** (worker `deepseek-v4.1-flash:1017`): applied as 13 hunks / 79+ 14− — the FR-83
channel pager with the recorded Q5 reversal, the six-item sub-nav + FR-97 + AC-106 + the
`GET /v1/notification-plans?state&q` endpoint row, AC-105's preview sentence with the fixed labelled
sample, FR-90's 280 line, the 2026-12-07 changelog entry. Two judgement calls accepted by the parent:
FR-49's landing sentence pointing at FR-97 (the other four items each have one), and the
sibling-spec hand-off gaining "· Plans". §2 review (`0813`): **ACCEPT**, `Seat: consistent`, findings
none, the 280 cap verified against `src/schemas/notifications.ts:809`. **Owner approved 2026-12-07.**
The `mock-claims` guard reads red on exactly five quotes (`NTF-DEL-SHELL`, `NTF-MUT-SHELL`,
`NTF-TPL-SHELL`, `NTF-SUP-NOTE`, `NTF-COMPOSER-CHANNELS`) — the tripwire working; the catalogue pass
re-pins them after the wave.

**Cut wave, batch 1** (mock-builder, cline-pass rung — answered; the dispatch was the class probe):
the shared shell gained the sixth **Plans** item after Deliveries (`iconNotificationsPlans`,
calendar+check in the set's idiom) and the generator's drifted four-item nav now carries all six —
`27`–`49` and `61` regenerate with them. States: `38` v7 (chips All 8/Draft 2/Ready 5/Archived 1 +
search in the panel head row; kebab with row 1's menu open, icon-bearing Edit/Archive; archived row
Edit only), `43` v4 (chips All 16/Mutes 12/Blocks 4 + search; all sixteen records drawn; inline
Unmute/Unblock kept), `61` v1 new (the plans landing: 7 rows — 4 in force, 2 not revised, 1
cancelled; frozen templates cross-match `38`'s revisions; meta "7 of 7 in view · 4 sending").
Parent verification: `shell-check` 32/32; all three PNG sha256 match the report; archives hold `38`
v1–v6 and `43` v1–v3; `history.json` entries present; the parent read all three PNGs 1:1 and the
numbers add up. One touch-up owed: `61`'s row-1 menu drawn open (batch 2).

**Grill 4 executed — batch 2** (mock-builder, cline-pass rung): the page-level filter bar entered the
generator (`.filter-bar` + scoped magnifier CSS at `build-notifications.mjs:120–133`; `mock.css`
untouched), and twelve states re-cut: `38` v8, `43` v5, `61` v2 (row 1's menu now drawn open with
icon-bearing **Open plan / Open event**), `50` v6 (bar + **Live green / Retired grey** chips per Q12 +
row 1's open icon-bearing **Edit/Retire** — the Q9 touch it never drew), and the magnifier joined
`33`–`36` and `51`–`54` (their drawers/dialogs legitimately cover the field in those crops). `27` was
regenerated with the icon but **not captured** — its bar waits on the round-2 grill. Parent
verification: `shell-check` 32/32; all twelve PNG sha256 match the report; archives complete
(`50` v1–v5, `38` v7, `43` v4, `61` v1, `51`–`54` prior); the parent read `38`, `61` and `50` 1:1 and
the numbers add up. Honest boundaries recorded: `51`–`54` keep their old backdrops (in-panel filter
row, text-only menus, grey chips) until their preview re-cut aligns them; the icon set-wide counts
13/13 in markup.

**Cut wave, batch 3** (mock-builder, cline-pass rung): eight states re-cut — `39` v19 and `45` v13
(the **Slots/Variables** tab strip on the Schedule & content panel — 4 slots/14 variables, 5/14 on
create; the rail's Variables gone, **Revisions** and **In force** collapsed disclosures with counts in
their headers, Matching events open, no Insert-variable control), `40` v18 + `46`–`48` (the
three-step slot wizard in the dialog-rail vocabulary — Message ✓ → Content → Preview, the four
channel tabs inside Content, each state landing on its clicked channel, Previous disabled on step 1),
`29` v15 and `42` v15 (backdrops on the new editor). Parent verification: `shell-check` 32/32; all
eight PNG sha256 match; the parent read `39` and `40` 1:1. Generator drift found and recorded: `28`'s
signed PNG draws an Instances/Deliveries/Change notices tab strip the generator never contained —
**batch 4 must author that strip into `28`'s template** or its regenerated HTML diverges from its
signed image. The Variables tab is drawn inactive (Slots selected) with its pane authored `hidden`;
the Message and Preview panes are authored but not captured — all four wizard states land on Content,
so the drawn claims scope to the wizard + Content; whether a Preview-step state is added is put to
the owner at the sign-off. Claims owed re-wording at the catalogue pass: `NTF-EDT-PALETTE`,
`NTF-SLOT-CHOICE`, `NTF-SLOT-DIALOG`, `NTF-INBOX-SOURCE`, `NTF-EDT-REVISION`, `NTF-EDT-IN-FORCE`.

**Cut wave, batch 5 — complete** (mock-builder, cline-pass rung): the **restore reached byte-identical**
— `28` still hashes `7620e6b6…` (v41) and `31` `38678ddf…` (v24), no archive, no history entry, no
signature void; the page body and `.plan-tabs` lifted verbatim from the signed `55`/`59` HTML, the
cancelled-date disclosure rebuilt from the signed PNG (0-pixel diffs). Six re-cuts: `51` v8 (the fixed
labelled sample with the SMS bubble + inbox screen beneath the fields; the segment note corrected to
122 chars · 1 segment · 2 screens; backdrop aligned to `50` v6), `52` v6 / `53` v5 / `54` v7 (the
email card, the WhatsApp bubble, all four renders at Review), `56` v9 (the numbered pager, page 1 of 4
· SMS · off · suppressed, the actual 13 Dec render, **Next channel: Inbox**), `58` v7 (page 4 of 4 ·
WhatsApp · ready, **Next: Review and send**). Parent verification: `shell-check` 32/32; all eight PNG
sha256 match (`28`/`31` equal to their signed hashes — the restore proof); the parent read `51`, `56`
and `58` 1:1. **The mock wave is complete: 20 states cut or verified unchanged across five batches.**

**Catalogue pass** (protected-writer, `deepseek-v4.1-flash:1017`): 23 state pins updated to their
latest history hashes (each verified = the PNG's actual sha256) + **`61` new** (v2 — the writer
caught the brief's v1 typo; the live image is the row-1-menu-open cut); `50`–`54`, `56`, `58` voided
to `target` with no `signed` key; `28`, `31`, `32`, `44`, `55`, `57`, `59`, `60` byte-identical to
HEAD. The five stale quotes re-pinned to the amended spec (AC-71's six items; FR-90's 280;
FR-83's pager paragraph through the recorded reversal); claims reworded — `NTF-EDT-PALETTE` (pinned
to N-7's palette sentence; no spec text names the tab itself), the three mock-only wizard claims,
the two collapsed disclosures, `NTF-DEL-FILTERS` (the page bar; the AC-50 quote kept for the reverse
inventory); **`NTF-PLANS-LIST`** (FR-97) and **`NTF-PLANS-LANDING`** (AC-106) added on `61`; the
inventory carries both. Guard: **77/77**, `validateCatalogue` 0 failures; state count target 27 /
signed 27 (54 states); reviewed digest `8be84d89…` in §10a review.

**§10a reviews, both ACCEPT / `Seat: consistent`:**

- **`SKILL.md` (the pointer)**: findings none — the pointer is a pointer (names P-2, assigns the
  skill drawn values, "not its grammar"), the compressed placement is P-2's own headline rather than
  a contradiction, the drift row's check stays asserted, the addition sits inside the charter
  disclaimer, and the diff is exactly the two hunks. Record digest `e2cbcfa7…`.
- **`v2-events.json` (the wave catalogue)**: no P1/P2; two P3s judged within honest bounds
  (`NTF-EDT-PALETTE`'s quote is N-7's palette sentence — FR-88 suggested as a second anchor;
  `NTF-DEL-FILTERS`' claim leads with bar layout the AC-50 quote does not pin — drawing fact per
  Grill 4/5). Eight quotes verified verbatim including the FR-83 pager through the recorded reversal;
  exactly seven states lost their `signed` blocks (the reviewer's correction: the seven keeping them
  are `28`, `31`, `32`, `55`, `57`, `59`, `60` — `44` is target); the hash/history/PNG triple
  spot-checked on seven states; the one-entry rule and inventory rows confirmed. Record digest
  `8be84d89…`. Out-of-scope note recorded: state `61`'s route-to-surface mapping stays implicit until
  the build round declares the surface (`documents/rounds/ui-mock-parity.md`'s plan).
- **P-2's status flips to `current`** in the same record pass (owner-approved; the `0813` review
  returned ACCEPT, no P1/P2, two P3s judged sound — the reference paths in provenance and the
  `proposed` status wording itself).

**Grill 6 re-cut — `61` v3** (mock-builder, cline-pass rung): `dfd60e6d…`, v2 archived,
`history.json` v3 entry naming the five changes, shell-check 32/32, parent read 1:1; the caption and
footnote hold one line each at 1440. **Catalogue pass** (protected-writer): the state pin moves to
`dfd60e6d…`; `NTF-PLANS-LIST`'s claim reworded; **`NTF-PLANS-CAPTION`** added as a **mock-only** entry
(the `AD-IMPORT-DROP` shape). **§10a, two rounds:** round 1 (digest `780673e2…`) **ACCEPT** with one
**P2** — the spec-required claim embedded the caption, the footnote and the relative day count, which
FR-97 does not pin, duplicating the mock-only entry — plus two P3s (the "revised" label against the
quote's "in-force"; provenance in the caption claim). The writer split the claims: `NTF-PLANS-LIST`
back to the quote-faithful FR-97 wording, the caption claim reduced to the caption and footnote, the
provenance and drawing labels moved to the state note. Round 2 (digest `b06c9b80…`) **ACCEPT,
findings none**: the boundary is clean, nothing else moved, guard 77/77.

**Cut wave, batch 4** (mock-builder, cline-pass rung) — and a correction the batch proved:

- **`27` v20 re-cut ✔** — the bar below the four digest tiles (search with magnifier → channel chips →
  status select drawn open on `Retryable failures (12)` → date range, no visible labels), the head
  keeping the preset chips, _Message search_ and _Send failure report_; every drawn number verified to
  still sum (tiles 2,134; cards 459/1,335/340 with their four stats; panel meta over 8 rows). PNG
  hash parent-verified; v19 archived.
- **Six states proven unchanged ✔** — `32`, `44`, `55`, `57`, `59`, `60` are **Events routes** (Events
  sidebar, no Notifications sub-nav), so the sixth item never appears on them; each re-render was
  **byte-identical** — no version, no archive, **no signature void**.
- **`28` and `31` stopped ⛔** — the generator's `planInForce()` renders the retired 2026-12-03 AC-92
  variant, and the batch-1 rebuild overwrote both states' HTML from it: their live HTML no longer
  matches their signed PNGs (the drift reads as "the missing tab strip" but the whole page variant
  differs). The worker refused to capture an older design over signed drawings and put the choice to
  the owner: (a) restore the change-authoring plan page in the generator from the signed `55`/`57`
  HTML (with a variant so `31` keeps its strip-less base), after which `28`/`31` re-render
  byte-identical to their signed images — no version, no void; or (b) deliberately supersede and
  re-cut `28`/`31`/`49` to the AC-92 page.

**Correction (beside the record, not rewriting it):** the grill's fact that "a sixth sub-nav item
re-cuts all 21 Notifications states, so all fourteen signatures void" is **wrong for the eight
Events-route states** (`28`, `31`, `32`, `44`, `55`, `57`, `59`, `60` draw the Events sidebar) —
batch 4 proved six of them byte-identical. The signature-void accounting returns to what actually
changes: **`50`–`54` voided (batch 2), `56`/`58` void at batch 5, `28`/`31` void only if re-cut** —
seven, as Grill 3 originally priced, pending the `28`/`31` decision. Criteria 13 and 16 read with
this correction. **Decisions (owner, 2026-12-07): the signed page is restored** — (a), so `28`/`31`
re-render byte-identical and nothing voids — and **P-2 is approved as written**.

| Gate      | Command                                                  | Result                                                                                                                                                                                 |
| --------- | -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| shell     | `node scripts/mock/shell-check.mjs notifications`        | pass 32/32 (the set grew to include `61`)                                                                                                                                              |
| claims    | `npx vitest run tests/meta/mock-claims.test.ts`          | pass 77/77 after the wave catalogue; 5 stale quotes re-pinned                                                                                                                          |
| protected | `npx vitest run tests/meta/protected-doc-review.test.ts` | pass 7/7 after the record re-pin (`SKILL.md` `e2cbcfa7…`, `v2-events` `8be84d89…`)                                                                                                     |
| spec      | §2 review, `0813`                                        | ACCEPT, findings none; owner-approved                                                                                                                                                  |
| plans     | P-2 review, `0813`                                       | ACCEPT (two P3s judged sound); owner-approved; status `current`                                                                                                                        |
| skill     | §10a review, `0813`                                      | ACCEPT, findings none                                                                                                                                                                  |
| gate      | `npm run verify:fast`                                    | pass 4/4 — `gate-run 2026-12-07T11:30:34.481Z` (three runs: a transient `accept ENOBUFS`, a 15 s load timeout that passed 3/3 isolated, then a clean pass after the closing catalogue) |

gate-run 2026-12-07T11:30:34.481Z profile=fast steps=4/4 lines=4 bytes=702

## Git writes

`git-seat-budget: 1 branch + 3 commits + 1 push + 1 pr + 1 merge` (declared above — the README's arithmetic; the open commit is one of the three).

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                   |
| ----- | -------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------ |
| 1     | `parent` | branch | open    | cut `feat/notifications-mocks-final` from `054d5a0`; git-executor ranking exhausted 2026-12-07, owner picked parent-runs |

## Acceptance

| Criterion                                                              | Verdict         | Evidence                                                                                                                                                   |
| ---------------------------------------------------------------------- | --------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1. One spec amendment (worker pen)                                     | met             | 13 hunks / 79+ 14− — FR-83 pager + reversal, six-item sub-nav, FR-97 + AC-106, `GET /v1/notification-plans`, AC-105 previews, FR-90 280                    |
| 2. §2 review + owner approval before any capture                       | met             | `0813` ACCEPT (none) 2026-12-07; owner "approved"; the wave started after                                                                                  |
| 3. `01-shell-expanded-light` governs the landing-grid pattern          | met             | Q9 + Grill 4/5: page-level bar, icon row menus, open menu underneath (see 18–22)                                                                           |
| 4. `38` re-cut                                                         | met             | v8: bar + kebab + open icon-bearing Edit/Archive; archived row Edit only                                                                                   |
| 5. `39`/`45` Variables tab; rail collapsed; no Insert-variable control | met             | v19/v13: Slots/Variables strip, counted disclosures, Q7a negation in the claim                                                                             |
| 6. `40`, `46`–`48` three-step wizard                                   | met             | v18/v8/v6/v6: Message → Content → Preview, clicked channel landed, one vocabulary                                                                          |
| 7. `43` re-cut                                                         | met             | v5: chips + search in the bar; inline Unmute/Unblock kept; sixteen rows drawn                                                                              |
| 8. `49` textarea + 280 hint                                            | met             | three-row textarea, "Optional · up to 280 characters"                                                                                                      |
| 9. `50` colour                                                         | met             | v6: Live green / Retired grey chips                                                                                                                        |
| 10. `51`–`54` previews                                                 | met             | v8/v6/v5/v7: per-step previews on the fixed labelled sample; backdrops aligned to `50` v6                                                                  |
| 11. `56`/`58` pager + previews                                         | met             | v9/v7: numbered pages, state markers, actual 13 Dec render, `Next channel` / `Next: Review and send`                                                       |
| 12. `61` new + catalogue entries                                       | met             | v2 + `NTF-PLANS-LIST` (FR-97) / `NTF-PLANS-LANDING` (AC-106)                                                                                               |
| 13. Sixth nav item across the Notifications mocks                      | met — corrected | the eight Events-route states (`28`, `31`, `32`, `44`, `55`, `57`, `59`, `60`) never carry it; six proven byte-identical                                   |
| 14. Archive + `history.json` on every re-cut                           | met             | every superseded PNG in `mockups/_archive/notifications/`; one live image per state                                                                        |
| 15. shell-check + guard + catalogue through `protected-writer` + §10a  | met             | shell 32/32; guard 77/77; the catalogue §10a round ACCEPT (`8be84d89…` re-pinned)                                                                          |
| 16. `verify:fast` 4/4; the signature pass offered                      | met             | gate-run 2026-12-07T11:30:34.481Z (three runs: `accept ENOBUFS`, a load timeout that passed 3/3 isolated, then a clean pass); both remaining states signed |

**Signature (owner, 2026-12-07).** The 22 re-cuts and first-time targets are signed in the catalogue
(49 signed / 5 target before `61`); **`61` is signed at v5, `02bcb35b0f316169ad7b3912c71e49a6dbd0934675cac6e28963ccc0aa555fc6`**
(the template description lines), recorded by the closing catalogue pass with its §10a review. The
spec amendment's five hunks are approved only after Grill 9; the `NTF-PLANS-LIST` quote and claim are
re-pinned to the amended FR-97 text in that same closing pass.
| 17. Q14 logged | met | `documents/backlog.md` row + this doc's Grill 3 record |
| 18–22. Grill 4: the page-level bar, set-wide magnifier, `50`'s bar/colour/menu, `61`'s open menu | met | batches 2 and 5 as recorded in `## Verification` |
| 23–26. Grill 5: `27`'s bar below the tiles; P-2; the skill pointer; the backlog citation | met | `27` v20; P-2 `current`; `SKILL.md` pointer ACCEPT (`e2cbcfa7…`); the backlog row cites P-2 |
| 27. Grill 6 — the purpose caption, the revised/cancelled dates, **template rN**, the relative next send, the footnote | met | `61` v3, read 1:1 |
| 28. `61` v5 — the template's own description beneath the name and revision | met | `02bcb35b…`, **signed** by the owner 2026-12-07 |
| 29. Grill 9 — the live reading, the cell's em dash, AC-106's Then, the flat `templateDescription` | met | `0813` ACCEPT; owner approved |
| 30. Grill 10 — the description **1–60 trimmed**, the **name untrimmed**, the two-line clamp, the **merged** name/description cell | met | FR-64/FR-77/AC-79; `0813` ACCEPT (two P3s fixed); owner approved |
| 31. `38` v10 + the closing catalogue pass | met | `9d90c7f4…` **signed**; three quotes re-pinned; guard **77/77**; §10a ACCEPT (`c8a6fe12…`) |

## Review

Plan review, round 1 (2026-12-07, `0813`): **REWORK**, `Seat: consistent`. One P1 — Q14's backlog row
was absent from the criteria (silent descope); fixed by writing the `documents/backlog.md` row now and
adding criterion 17. Three P2s — the spec leg was mislabelled `protected-writer`/§10a when the spec is
not in the protected set (it is the §2 higher-model flow; criteria 1–2 corrected to the worker pen +
§2 review); the signature-void accounting under-counted (the sixth sub-nav re-cuts all 21 states, so
**fourteen** signatures void, not seven — facts and criterion 16 corrected); the git-seat-budget line
collapsed the close chain into "1 merge" against the README's arithmetic (now `1 branch + 3 commits +
1 push + 1 pr + 1 merge`). Two P3s — criterion 5 now carries Q7a's "no Insert-variable control"
negation; the seat's stray `24` reference is corrected in the note beside the Grill record.

Plan review, round 2 — confirmation (2026-12-07, `0813`): **ACCEPT**, `Seat: consistent` — all six
findings verified closed against the diff text with line-level evidence.

Seat: consistent

## Deviations

None yet.
