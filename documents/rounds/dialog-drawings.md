# Round — dialog-drawings

|                        |                                                                                                   |
| ---------------------- | ------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED - merged as `92c1a05` (PR #276); both drawings were signed at the events sitting           |
| Tier                   | 1 - Plan (two drawings rebuilt over the live pages; the catalogue, the parity pack and this doc)  |
| Mode                   | `attended` — questions 4 and 6 of the 2026-12-01 frontier, answered "yes"                         |
| Base                   | `3ab941f`                                                                                         |
| Review rounds          | 1 (the catalogue's §10a pass)                                                                     |
| Gate runs in parent    | 1                                                                                                 |
| Spec                   | `documents/specs/member-registrations-ui.md` (FR-42c, AC-60, FR-42d, AC-64) - no spec change owed |
| Workers                | `single`                                                                                          |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (both pages, both captures, the records)`           |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                 |

## Seats

| Seat           | Picked (local) | Window | Class               | Candidate probed                               | Basis                                   |
| -------------- | -------------- | ------ | ------------------- | ---------------------------------------------- | --------------------------------------- |
| catalogue §10a | `2026-12-01`   | out    | `reviewer` (`0813`) | `ollama-cloud/deepseek-v4-pro:0813` — answered | after 18:00, so the outside-window seat |

The round writes no application code: it is drawings, their recorders and the records that name them, so
no worker seat and no implementer seat beyond the parent's own drawing.

## Grill

Answered in the 2026-12-01 frontier, before the copy round:

- **Q4** — copy round → dialog round → events sitting → settings → imports → shell, serial, with no
  sitting overlapping a round's branch. **Cost:** the first sit waits on two rounds.
- **Q6** — the dialog round is Tier 1, a mock round: drawings, catalogue and sheet only; a build change
  the round discovers splits into its own code round. **Cost:** two rounds if one were needed.

Two findings made this round larger than "re-cut `12`, rebuild `06`", and neither changes a tier:

1. **`12`'s page was retired.** Its dialog sits over the single-column create form the build replaced on
   2026-11-24 (an editable **Event number**, a **Sessions / occurrences** section, no Named period
   column, 1480 wide). Re-cutting the dialog alone would have kept a retired page in a live drawing, so
   it is rebuilt over `10-event-create.html` at the form pages' 1440 frame.
2. **`06`'s baseline was a crop.** It was 560x634 of the retired `03-activity-detail.html`, which showed
   lanes (visitors, presbyters) the dialog does not ask for: `HeadcountDialog` asks one mode at a time.
   It is rebuilt over `02-event-detail.html`, the page whose session row offers **Record headcount**.

## Plan

Goal: the two dialog states the events set still owes are drawings of the pages they actually open over,
and their bodies are the components' own order.

- `06-record-headcount-dialog` — built from the live event detail. The dialog is `HeadcountDialog`'s
  order: **Mode** radios on Adult service, **As of** with its hint ("Defaults to now and must fall within
  the session day in the event timezone"), the mode's three numbers (Adult men, Adult women, Children)
  empty, and the footer's `Total 0` beside Cancel and **Record headcount**. The session is 29 Nov 2026,
  the one whose row offers the action and whose state is "Not counted" - so 0 is the row's number, not a
  placeholder.
- `12-audience-dialog` — built from the live create form. The dialog keeps the 409 it was drawn with:
  the name field red with `name: an audience named "Choir team" already exists` under it (the API's own
  sentence, `src/repos/audiences.ts:131`), All of, a Ministry clause and a Presbyter clause, Add clause,
  the server-summary line, Cancel and **Create audience**. It gains the Name hint the component draws.

Recorders: a new `mockups/v2-events/capture-event-dialogs.mjs` records both as pages (body, fullPage) at
their own widths; `capture-activity-dialogs.mjs` keeps `07` and says why it no longer holds `06`.

Acceptance criteria:

1. Both PNGs are page captures at the surface's width - not crops - and the shell check passes.
2. Both bodies carry the component's fields, labels and footer in the component's order.
3. The catalogue pins the new images at `target`, names the new source for `06`, and its notes say what
   moved and that the sitting signs them.
4. The parity pack's rows 5 and 2a name hashes the catalogue agrees with.
5. No application code changes: a build change the round needed would be its own round.

## Verification

| Gate                                 | Command                                            | Result                            |
| ------------------------------------ | -------------------------------------------------- | --------------------------------- |
| root gates                           | `npm run verify:fast`                              | pass (4/4)                        |
| meta, catalogue schema and hash pins | `npx vitest run tests/meta`                        | pass (218) after the §10a record  |
| both captures                        | `node mockups/v2-events/capture-event-dialogs.mjs` | 2 recorded                        |
| the shell guard on both pages        | inside the recorder (`checkShell`)                 | pass                              |
| the 1:1 read                         | the parent, on both images                         | both bodies match their component |

gate-run 2026-12-01T20:39:21.344Z profile=fast steps=4/4 lines=4 bytes=720

## Mock sign-off

n/a - no `ui/src/**` change. The two drawings this round produces rest at `target`; the owner signs them
at the events sitting, which is where they become the parity record.

## Mock parity

not the copy exemption: this round changes no code at all, so R6 does not apply. The drawings are the
round's product.

## Git writes

| Brief | Actor    | Verb   | Variant             | Reason                                                                     |
| ----- | -------- | ------ | ------------------- | -------------------------------------------------------------------------- |
| 1     | `parent` | branch | `<class candidate>` | cut `feat/dialog-drawings` from `main` at `3ab941f`                        |
| 2     | `parent` | commit | -                   | one commit: the two pages, the recorder, the catalogue, the pack, this doc |
| 3     | `parent` | push   | -                   | -                                                                          |
| 4     | `parent` | pr     | -                   | -                                                                          |
| 5     | `parent` | merge  | -                   | squash, after `verify`, `ui` and `ui-e2e`                                  |

## Acceptance

Accepted by the parent, 2026-12-01. Both images were read: `06` shows the dialog over the live detail with
the uncounted 29 Nov row behind it, and `12` shows the dialog over the two-column form with the 409 against
the name. Both pages pass the shell check, and the catalogue's two entries were reviewed at
`ff1325b0...`.

The gate needed two runs: the first failed on `tests/db/event-audiences-migration.test.ts` timing out at
15 s under parallel PGlite ("refuses an event without an event number", nothing to do with this round).
Re-run alone it passed in 3.6 s; the second full run passed. One re-run used of the two the round has.
