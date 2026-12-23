# V2 imports mockup — local review artifact

**Status:** draft, 2026-11-04. **Tracked in the repository (`mockups/` is no longer git-ignored, 2026-12-23).** This folder is a review
artifact, not source; the durable record is `documents/specs/member-registrations-ui.md` §5.4.

The mock covers the two V2 imports — the **member database** and the **attendance registry** — and the
template/format behaviour Q107–Q110 added. There is no event-list import.

## What it demonstrates

- **Two import screens**, reached from the Imports sidebar: Member database and Attendance registry.
- **Expected columns inline** for each kind, so the format is visible even if the template cannot be
  downloaded.
- **Download Excel template** (`.xlsx`): the header row, one example row and a Notes sheet come from the
  same `GET /v1/imports/formats` contract.
- **Drop zone** accepting CSV or the downloaded template; limits stated (10,000 rows / 1 MB serialised).
- **Preview** with the first rows, valid/rejected counts and row-level reasons.
- **All-or-nothing:** the commit button is disabled while any row is invalid; errors name the row and
  the reason, never a partial commit.
- **Attendance rules in context:** an unknown `eventno` or a date outside the event's sessions is
  rejected; manual rows survive a later import and a deleted import row is suppressed.
- **Member rules in context:** rows match on `memberNo`; a blank optional cell leaves the stored value
  unchanged; duplicate/archived/purged rows fail the batch.

## Screenshots

| File                          | State                                                                    |
| ----------------------------- | ------------------------------------------------------------------------ |
| `01-members-import.png`       | Member database: 12 columns, template card, drop zone, valid preview     |
| `02-attendance-import.png`    | Attendance registry: 3 columns, template card, valid preview              |
| `03-import-preview-errors.png`| Preview with an unknown `eventno` and a non-session date; commit disabled |

Captured at **1440 × 1150** (the member column contract and the preview must be visible together; the
members page scrolls at a 900 px viewport). The sample names and numbers are fictional.

## Regenerate

The source is `index.html`; screens are chosen with `?screen=members|attendance|errors`.

```powershell
npx playwright screenshot --channel chrome --viewport-size "1440,1150" `
  "file:///<repo>/mockups/v2-imports/index.html?screen=members" `
  mockups/v2-imports/01-members-import.png
```

## Decisions recorded

- V2 has exactly two imports: member database and attendance registry. The event-list import is
  retired; series events come from generation.
- Each screen shows the expected columns and a template download; the same list is the fallback when the
  template endpoint is unavailable.
- The import is all-or-nothing; a duplicate file is recognised by checksum in the UI (ticket 15).
- The attendance import never invents a session or an absent member.
