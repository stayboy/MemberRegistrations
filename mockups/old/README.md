# Old mockups — do not compare against these

A mock belongs here when it **contradicts a settled decision** or shows a screen, control or column
that no longer exists. Cosmetic drift (a renamed label) is not enough — that is recorded as an
intentional difference in the round doc.

| File | Why it is stale |
| --- | --- |
| `02-attendance-import.png` | Shows the retired per-row `eventno` column. Ticket 15a scoped the attendance import to one preselected session with rows of `memberNo` + optional `datetime` (Q127–Q134). |
| `03-import-preview-errors.png` | Its errors are "unknown eventno" and "non-session date". Both were retired with the per-row event number; the current errors are a `datetime` on another date, a duplicate member number and the API's own row reasons. |
| `04-imports-placeholder.png` | Superseded by `v2-imports/`; its own README said so when it was captured. |

Also removed earlier when the date/time design settled: `02-display-menu-on-members.*` (the rejected
header Display menu, Q177). The current design is `v2-settings/02-date-time-sidebar.png` and
`02b-display-menu.png`.

`v2-imports/index.html` still contains the section markup that produced the two stale imports captures;
the file is the local generator, not a screenshot, so it stays where it is.

**Not stale, kept:** `v2-events/05-offerings-landing.png` and `07-offering-terms.png` describe the V3
offerings phase (tickets 20–24) — unbuilt, not contradicted.

**Not stale, kept with a note:** the shell captures whose only drift is the `Attendance` → `Events`
navigation label. They remain the layout reference; the comparison records the label as intentional.
