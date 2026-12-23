# USSD headcount — read-first + dialog mock (local review artifact)

Tracked in the repository with the rest of `mockups/` (no longer git-ignored, 2026-12-23). The durable record is
`documents/specs/member-registrations-ui.md` §2.5 and the built page
`ui/src/pages/ussd/UssdHeadcountPage.tsx`; never cite this folder as the source of truth.

This mock draws the **target operator pattern**, following the built Offerings page
(`UssdOfferingsPage.tsx` + `OfferingDialogs.tsx`): the page is read-first, **Record headcount** is a
header action that opens a Fluent Dialog, and **Correct** — on the current card and on the current
history row — opens a Fluent Dialog. No write form is ever rendered in the page body.

## Shell

Reuses the compact shell of `mockups/v2-settings/02-date-time-sidebar.png` through the same
`../mvp-offerings/mock.css` token/panel sheet that `../mvp-hardening/hardening.css` uses: 56 px top
bar, 260 px contextual sidebar with the Section header and the pinned date/time + appearance footer,
dense content grid. `headcount.css` adds only the section-scoped dark token block, the headcount
cards, mode radios, picker dropdowns, number fields and the section-anchored modal backdrop. No new
chrome.

All nine states live in one page, each in its own `<section data-state data-capture>`; the chrome is
cloned into each section so every state is a complete, independent screen at 1440 px. Each section is
its **natural content height** — no viewport/page-height stretch — and the sidebar footer pins to the
bottom of that content.

## Screens

| PNG                     | State                                                                                     |
| ----------------------- | ----------------------------------------------------------------------------------------- |
| `01-read-first.png`     | Read-first: current 142 (Correct), Roster 160, history newest first with a current row (Correct). Header **Record headcount** + **Refresh** |
| `02-record-adult.png`   | Record dialog over the page: **Record a headcount**, Adult service selected, `As of`, Adult men / Adult women / Children (unspecified), Cancel / Record headcount |
| `03-record-presbyters.png` | Record dialog: **Presbyters** lane selected, Elders / Deaconess / Deacons, Total 12 (HC-13) |
| `04-correct-dialog.png` | **Correct the current observation**: badge `Keeping asOf 8 November 2026, 10:42`, no `As of` input, mode + numbers editable, Cancel / Save correction |
| `05-history.png`        | History: current row + two superseded rows; each superseded action reads `Valid for <that row's asOf>` |
| `06-empty.png`          | No observations: current card empty copy, history empty state, Record action still available |
| `07-loading.png`        | `Loading headcounts…` spinner; Refresh disabled                                          |
| `08-error.png`          | `Headcounts could not be loaded` MessageBar; the retry is the header **Refresh**, no Retry in the bar |
| `09-dark.png`           | Read-first page plus the Record dialog in the dark scheme                                |
| `10-capture-state.png`  | Live capture state with one **End of session** action                                    |
| `11-children-service.png` | Children service: Boys / Girls / Adults, in that order                                 |
| `12-mixed-service.png`  | Mixed service retired: the existing observation sits in **history**, labelled `Mixed (retired)`, with no action |
| `13-headcount-ended.png` | Ended: actions visibly disabled                                                         |
| `14-headcount-not-live.png` | Not live: **End of session** is not offered; Record stays available                  |

## Fixtures

- Event `EVT-2026-001 · Sunday Service` (4 January 2026), session `8 November 2026 · 09:00`.
- Signed-in officer `demo.officer` (avatar `DO`) — obviously fake; no real member, contact, token or
  session value appears anywhere.
- Counts, roster figures and recorded times are fictional.

## Page vs spec / build

1. **Read-first is now built.** The earlier note (“the built page is not read-first”) is closed:
   `UssdHeadcountPage.tsx` renders the header **Record headcount** action and the dialogs, matching
   these mocks. Superseded rows still print `Valid for <session date>` in the build; the mock's
   `asOf` wording remains the spec target.
2. **Superseded action text.** The built Action cell prints `Valid for <session date>`
   (`8 November 2026`). The mock prints `Valid for <that row's asOf>` (for example
   `Valid for 8 November 2026, 10:42`). §2.5 says a superseded observation stays valid for its
   `asOf`, so the mock follows the spec.
3. **Correct is a dialog, not a panel.** Title `Correct the current observation`; the warning badge
   and sentence state that the `asOf` is kept; the `As of` input is absent; mode and numbers stay
   editable; footer is Cancel / Save correction. The built page offers `Cancel correction` inside
   the inline panel.
4. **The four live lanes are the four choices.** The Record and Correct dialogs offer Adult service,
   Children service, Visitors and Presbyters; `mixed` is retired (HC-9), so no dialog offers it and the
   picker never falls back to it. `headcountFields('presbyters')` returns Elders, Deaconess, Deacons;
   Adults mode shows Adult men / Adult women / Children (unspecified), children mode shows
   Adults (unspecified) / Boys / Girls, visitors mode shows Visitor men / Visitor women / Visitor
   children.
5. **Roster wording.** The register-derived figure is labelled **Roster**, caption
   `Register-derived attendance. Never merged with the headcount.` The built caption says
   `Register-derived expected attendance…`; "expected" is dropped per the review rule. Neither
   "expected" nor "gift/gifts" appears in the rendered states.
6. **No Retry inside the error MessageBar.** The built bar has none either; the retry is the header
   **Refresh** button, shown enabled in `08-error.png` while the bar carries only the message.
7. **Production USSD notice omitted.** In a production build `PageFrame` also renders the
   "USSD is not live" notice; it is covered by `../mvp-hardening/02-simulator-hidden.png` and would
   otherwise repeat in all nine states.

## Regenerate

```powershell
node mockups/headcount/capture.mjs
```

The script loads `01-headcount.html`, waits for all nine sections, checks each screen is 1440 px wide,
captures each `[data-capture]` element to the matching PNG, sets the dark colour scheme for
`09-dark`, and exits non-zero on any page or console error. Native date and time controls render in
the machine's locale (as in the real app); the mock's own text uses the shell's day/month/year and
24-hour shape.
