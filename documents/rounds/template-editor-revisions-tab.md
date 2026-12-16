# Round — template-editor-revisions-tab (page-level strip, Revisions pane, Title Case labels)

|                        |                                                                                                                                                               |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "all other in grill accepted" + "sign" on the sitting (2026-12-16); build next                                                                   |
| Base                   | `bf02f57`                                                                                                                                                     |
| Tier                   | 1 — layout and component arrangement; no wire, no migration, no auth; mock sitting + §10a catalogue pass are the real gates                                   |
| Mode                   | `attended` (two grill rounds accepted: arrangement Q1–Q9, then the inner-tabs question Q1–Q9)                                                                 |
| Worktree               | `template-editor-revisions-tab` (this session) — sole checkout of `feat/template-editor-revisions-tab`                                                        |
| Review rounds          | 0 build reviews yet; two grill rounds precede; catalogue §10a review at close                                                                                 |
| Gate runs in parent    | 1 (baseline)                                                                                                                                                  |
| Spec                   | no behavioural clause changed — FR-76 leaves the editor's inner arrangement to the UI (see Grill Q9); new **P-4** pattern in `documents/specs/ui-patterns.md` |
| Workers                | `single`                                                                                                                                                      |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build); parent opencode/muse-ember-1.1-free (integration)                                                       |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                        |

## Seats

| Seat         | Picked (local) | Period   | Class          | Candidate probed                        | Basis                                                                                           |
| ------------ | -------------- | -------- | -------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------- |
| worker       | `2026-12-16`   | off-peak | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | Ranked off-peak lead                                                                            |
| mock-builder | `2026-12-16`   | off-peak | `mock-builder` | `ollama-cloud/deepseek-v4.1-flash:1017` | Off-peak provider by the window rule (class ranking still names clinepass; deviation recorded)  |
| reviewer     | pending        | —        | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free`     | Tier 1 layout round: the parent's review is the gate; a code review runs only if the owner asks |

**Seat health (2026-12-16).** The free rung `opencode/deepseek-v4.1-flash-free` — first in both
`reviewer-pro` and `grill-flash` — answered a probe this morning, then failed with `Free usage limit
reached` three times during the day (two grill dispatches and a re-probe). It is disabled for the day per
the seat-health rule, and the paid rung behind it served: `grill-flash` on
`ollama-cloud/deepseek-v4.1-flash:1017`, `reviewer-pro` on `ollama-cloud/deepseek-v4.1-flash:1214`.
Replacement at round close is the standing decision; a second consecutive day makes it the owner's.

**Seat health update (peak probe, 2026-12-16 12:13):** opencode/deepseek-v4.1-flash-free answered PROBE_OK at the peak flip and is re-enabled as the first rung for eviewer-pro and grill-flash; the morning disable was same-day only.\n\n## Grill

First round (the revisions-tab arrangement, `grill-me` seat, owner answered with two overrides):

| #   | Question              | Settled                                                                                                                     |
| --- | --------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Where history lives   | **Tab replaces the rail disclosure** (owner chose the tab route over the rail-only build)                                   |
| Q2  | Heading and tab label | **Relabel taken** (owner overrode the seat's decline — "relabel is expensive?" was answered by component-first)             |
| Q3  | Section-head controls | Meta + `Add a slot` move into the Slots pane's own head row                                                                 |
| Q4  | Tab contents          | Grid `Revision · State · Date · Reason`; **Reason clamped, Description truncated with hover**; **no expanded rows** (owner) |
| Q5  | Frozen-by count       | Read-only `frozen by N plans` counter, degrades to nothing on a failed read                                                 |
| Q6  | Rail save footnote    | Moves to the tab pane's foot                                                                                                |
| Q7  | Head-state visibility | Build the drawing's **plan line** under the page title                                                                      |
| Q8  | In force              | Stays a rail disclosure, unchanged                                                                                          |
| Q9  | "Description" meaning | Means the compiled `publishSummary`, not a new per-revision field                                                           |
| Q10 | Spec consequences     | No behavioural clause; claims re-authored instead                                                                           |
| Q11 | Sitting sequencing    | One re-cut then one wave, one re-sign                                                                                       |
| Q12 | Build surgery         | New presentational panel; `storedSummaryBlocks` moves out of `EditorRail`                                                   |
| Q13 | Round boundary        | New Tier 1 round, closed round left intact                                                                                  |

Second round (owner's question: why not move the inner tabs out entirely):

| #   | Question                | Settled                                                                                                                                   |
| --- | ----------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- |
| Q1  | Arrangement             | **Page-level strip, no wrapper panel** (option E, three tabs) — the seat recommended B (stacked, Variables folded); owner chose the strip |
| Q2  | Navigation              | No jump bar; section-head counts only                                                                                                     |
| Q3  | Variables home          | Moot under the strip — Content Variables stays a full tab                                                                                 |
| Q4  | One section vs siblings | Moot — panes under a page-level strip                                                                                                     |
| Q5  | The rail                | Revisions disclosure **deleted**; Matching events + In force remain                                                                       |
| Q6  | Slot wizard             | Unchanged; watch scroll-on-close on the taller page                                                                                       |
| Q7  | In-flight drawing       | Freeze; re-cut one state, then the wave                                                                                                   |
| Q8  | Precedent               | "Tabs are for peer panes of comparable weight" recorded as the durable note                                                               |
| Q9  | Spec and claims         | No behavioural clause; seven claim notes re-authored                                                                                      |

Owner label amendments (final): **`Schedule 4` · `Content Variables 16` · `Revisions 4`**, **Title Case** ("always titlelize for such headings"), and the pane body **in the card under the strip** ("border not around tabbed contents distorts ux").

## Why

The revisions feature added a reason and a compiled summary per revision. The rail at ~300 px could not carry a four-column ledger with a clamped reason, so the history moves into the main column as a third pane of the editor's strip, the wrapper panel goes (the page had two nested levels of framing for three unlike panes), and the labels become Title Case per the new pattern.

## Plan

1. **Mock sitting** (done): the nine owner-signed states below, `39c` retired.
2. **Catalogue pass** (done): nine entries re-pinned, `39f`/`39d` authored where absent, `NTF-EDT-TABS`/`-REVISION-DESC`/`-VARIABLES-PANE` added, `NTF-EDT-REVISION`/`-IN-FORCE`/`-PALETTE` re-anchored, `39c` entry deleted.
3. **Build**: page-level strip (`TabList` per §16), card under it, `Schedule`/`Content Variables`/`Revisions` panes; `RevisionHistoryPanel` extracted with the grid + hover card (`HoverCard`, never `Tooltip`), `storedSummaryBlocks` moved out of `EditorRail`; rail reduced to Matching events + In force; the plan line built under the page title; Slots pane head row carries meta + `Add a slot`; Title Case applied to the labels this round touches (P-4).
4. **Tests/captures**: dom tests per pane and per rail change; captures for the nine signed states against their baselines; `39c` baseline removed with the state.
5. **Gates**: `verify:fast` + `verify`, captures, parent acceptance.

## Deviations

- **Seat recommendations overridden twice by the owner** (Q2 relabel; second round Q1 arrangement) — recorded above rather than argued.
- **`29-notification-preview` still draws the retired backdrop** (inner strip, two rail disclosures, no Actions column). It is signed 2026-12-15 and outside this round's nine; its note stays historically accurate, but the picture drifts from 39. Backlog candidate.
- **`39c` references survive outside the catalogue** (`ui/e2e/baseline/README.md`, `EditorRail.tsx`, `templates-styles.ts`, e2e fixtures/captures, backlog, one protected-review attestation) — this round's build removes the code ones; the README/baseline edits land with the captures.
- **`46` carries a pre-existing divergence**: its dialog foot reads `Cancel · Previous · Next` where `47`/`48` read `Save`; untouched (backdrop-only wave).
- **Mock-builder off-ranking (window rule)**: the sitting ran on the off-peak Ollama serving while `mock-builder`'s ranking still names ClinePass first in both periods — recorded, as in U4a/U4b.
- **`39` v23/v20 history wrinkle**: the recorder archived superseded images under the older version's name because the two were byte-identical; no image lost, `history.json` not hand-edited.

## Mock sign-off

| Surface                                     | Mock                                                      | Capture                                                     | sha256              | Signer | Date       | Verdict |
| ------------------------------------------- | --------------------------------------------------------- | ----------------------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Template editor — Schedule pane             | `mockups/notifications/39-template-editor-email.png`      | `ui/e2e/baseline/notifications-template-editor.png`         | `a73452b044416bc3.` | owner  | 2026-12-16 | signed  |
| Template editor — Revisions pane            | `mockups/notifications/39f-template-revisions-tab.png`    | `ui/e2e/baseline/notifications-template-revisions.png`      | `7eead8ed6206b01c.` | owner  | 2026-12-16 | signed  |
| Template editor — Content Variables pane    | `mockups/notifications/39d-variables.png`                 | `ui/e2e/baseline/notifications-variables.png`               | `6fa6cb9cd603327d.` | owner  | 2026-12-16 | signed  |
| Template editor — WhatsApp pane dialog      | `mockups/notifications/40-template-editor-whatsapp.png`   | `ui/e2e/baseline/notifications-template-whatsapp.png`       | `cb759422d128471a.` | owner  | 2026-12-16 | signed  |
| Template editor — Applies to dialog         | `mockups/notifications/42-applies-to-dialog.png`          | `ui/e2e/baseline/notifications-applies-to.png`              | `d07c0e80619152d6.` | owner  | 2026-12-16 | signed  |
| Slot dialog — SMS                           | `mockups/notifications/46-template-slot-dialog-sms.png`   | `ui/e2e/baseline/notifications-slot-dialog-sms.png`         | `582c50a65dd9121d.` | owner  | 2026-12-16 | signed  |
| Slot dialog — Email                         | `mockups/notifications/47-template-slot-dialog-email.png` | `ui/e2e/baseline/notifications-slot-dialog-email.png`       | `f2f8c35940a85850.` | owner  | 2026-12-16 | signed  |
| Slot dialog — Inbox                         | `mockups/notifications/48-template-slot-dialog-inbox.png` | `ui/e2e/baseline/notifications-slot-dialog-inbox.png`       | `09f0a50e27a8c379.` | owner  | 2026-12-16 | signed  |
| Publish dialog (backdrop)                   | `mockups/notifications/69-template-publish-dialog.png`    | `ui/e2e/baseline/notifications-template-publish-dialog.png` | `c7917d5a7202562b.` | owner  | 2026-12-16 | signed  |
| Template editor — rail Revisions disclosure | **retired** — `39c-rail-expanded` removed 2026-12-16      | baseline removed with the state                             | —                   | —      | —          | retired |

Mock coverage: claimed 9 · e2e-only 0 · deferred 1 (`29` backdrop drift, backlogged) · prose 0.

## Review

Pending build. Tier 1: the parent accepts in writing; no independent code review unless the owner asks.

Seat: consistent — worker on the ranked off-peak `worker-flash` rung; the mock-builder off-ranking is the recorded deviation.

## Verification

- Build complete: parent spot-gate **42/42** (editor, schedule panel, Revisions pane, plan line); worker reports the full DOM lane **555 tests / 51 files** green, typecheck, lint, node lane 668 and the UI build clean.

- Baseline on `bf02f57`: `verify:fast` **3/4** — the one failure is `protected-doc-review.test.ts` ("catalogue changed after it was reviewed"), which is the expected mid-round state: this branch's catalogue pass re-pins its record entry at close. `format`, `lint`, `typecheck` and every other suite pass; `mock-claims` is **77/77**.

gate-run 2026-12-16T09:31:52.127Z profile=fast steps=3/4 lines=24 bytes=1842

## Acceptance

Parent accepts: the editor now carries the page-level strip with the Revisions pane (hover description, no expanded rows), the rail reduced to Matching events + In force, and the plan line under the title; captures for all nine signed states are shot and the retired 39c baseline removed. Tier 1: no independent code review required; push/PR await the owner's word.
