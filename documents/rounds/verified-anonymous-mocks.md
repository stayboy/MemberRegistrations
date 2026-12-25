# Round - verified-anonymous-mocks (portal and USSD mock cuts for verified anonymous access)

|                        |                                                                                                                                                                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN - mock cuts in progress; owner signature, protected-writer catalogue update and §10a review pending                                                               |
| Tier                   | 2 - mock/build artifact round feeding Round B (portal UI + USSD), protected catalogue updates                                                                          |
| Mode                   | `attended`                                                                                                                                                             |
| Base                   | `b46f08f` (approved verified-anonymous-access spec package; PR #396)                                                                                                   |
| Review rounds          | 0                                                                                                                                                                      |
| Gate runs in parent    | 0                                                                                                                                                                      |
| Spec                   | `documents/specs/member-registrations-verified-anonymous-access.md` (APPROVED 2026-12-25) + occurrence-media/USSD amendments                                           |
| Workers                | `single`                                                                                                                                                               |
| Implementer            | worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (mock-builder: mock cuts, pending dispatch); parent cline-pass/cline-pass/deepseek-v4.1-flash-1214 (integration) |
| Verbs this round needs | `branch, commit` (round open; owner said "Or mock round"); push/PR/merge await owner words                                                                             |

Worktree `wt-verify-mocks`, branch `chore/verified-anonymous-mocks`, base `b46f08f8` (approved spec commit). No other worktree has this branch checked out. Round B will consume these signed drawings.

## Context

The approved spec adds officer controls in the portal event detail Media tab and a new anonymous USSD flow. This mock round cuts/re-cuts the affected states in the tracked mock store (`mockups/`) so the owner can sign them before Round B dispatches (owner-named Round B gate: `auth/security/visibility`; no implementation is part of this mock round).

Affected surfaces:

- **Portal `mockups/v2-events/`**: re-cut `47-occurrence-media` (per-item `Allow verified anonymous access` flag/badge, warning copy that allowed links/PDFs remain shareable and must not contain member personal data, and occurrence `Event access code` issue/list/void panel); re-cut `48-media-add`, `49-media-post`, `50-media-post-no-notice` as copy dictates; add states for flag-on/allowed badge, code-issued show-once dialog (six-digit placeholder code + copy affordance, never listed again), and code-list/voided with void action. Follow the mock-build skill: complete shell, 1440x900, Fluent UI patterns, 1:1 compare against archived previous versions, history/archive update.
- **USSD `mockups/ussd/`**: re-cut `01-anonymous-main` (Register, Offerings, Activities, Attendance, **5 Event access**, **6 Exit**); add `access.code` prompt (Event access / Enter event code), `access.event` verified occurrence hub (event/date-time/venue + `1 Activities`/`2 Media` or honest empty), `access.activities` scheduled sub-activity list (name + start/optional end time, no cancelled), `access.media` list mirroring `activities.media` (title, type PDF/Link, shortened first-party link `bit.ly/9c1e4a7b2d` placeholder, no scheme, never `Link sent by SMS`; truthful `Ask the office for the link` fallback if needed), and an empty state. Render 182 and Nalo-120 cuts where the screen pages differently, basic GSM 03.38, and update the USSD mock history/README/simulator as the mock-build skill requires. No real codes/tokens/phone numbers or member PII in any image.

Protected `documents/mock-claims/v2-events.json` and `ussd.json` are NOT edited by the mock-builder; after owner signature the `protected-writer` seat updates them and the `reviewer-pro` §10a review accepts the catalogues. The owner signature request must name the absolute folders holding the images.

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                           | Basis                                                      |
| ------------ | -------------- | ------ | -------------- | ---------------------------------------------------------- | ---------------------------------------------------------- |
| mock-builder | `2026-12-25`   | peak   | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` (pending) | peak mock-builder lead; mock cuts for portal and USSD      |
| reviewer-pro | `2026-12-25`   | peak   | `reviewer-pro` | `ollama-cloud/mimo-v2.6-pro` (after owner signature)       | peak reviewer-pro lead for §10a protected-catalogue review |

## Plan

Goal: cut/re-cut the portal and USSD mock states for the approved verified-anonymous-access flow, record history/archives, present hashes and absolute folders to the owner for signature, then hand the signed catalogue updates to protected-writer/§10a.

Expected artifacts:

- `mockups/v2-events/` re-cuts and new states + history/README updates.
- `mockups/ussd/` re-cut and new states + history/README/simulator updates.
- This round doc records the mock sign-off table and hashes after the owner signs; no protected files are touched by the mock-builder.

Acceptance criteria:

1. Portal states cover the per-item flag/badge/warning and occurrence code panel/show-once/list/void, with complete shell and 1440x900 capture, 1:1 compare to archived prior states; history/README updated.
2. USSD states cover the new anonymous main menu, code prompt, verified hub, sub-activity list and media list (182 and Nalo 120 where applicable), empty/fallback copy, basic GSM 03.38 and budgets; history/README/simulator updated.
3. Every new/re-cut image is catalogued in the round doc with path, sha256 and what changed; signature request names the absolute folder(s) for owner signing.
4. No protected catalogue, spec, source, UI/test file or package changed by the mock-builder; after owner signature protected-writer updates catalogues and §10a review is recorded.

## Verification

| Gate        | Command                        | Result |
| ----------- | ------------------------------ | ------ |
| skill       | `node scripts/verify.mjs docs` | PASS   |
| check-round | `node scripts/verify.mjs docs` | PASS   |
| format      | `node scripts/verify.mjs docs` | PASS   |
| meta        | `node scripts/verify.mjs docs` | PASS   |

gate-run 2026-12-25T19:36:24.205Z profile=docs steps=4/4 lines=4 bytes=735

## Git writes

| Brief | Actor    | Verb   | Variant                             | Reason                                                                             |
| ----- | -------- | ------ | ----------------------------------- | ---------------------------------------------------------------------------------- |
| 1     | `parent` | branch | fallback after git-executor refusal | owner said "Or mock round" without a literal branch verb; mock round worktree cut  |
| 2     | `parent` | commit | fallback after git-executor refusal | round doc must be committed before mock-builder writes; owner said "Or mock round" |

## Mock sign-off

Pending - owner signature request after cuts; folders: `C:\Users\skwar\AppData\Local\Temp\opencode\wt-verify-mocks\mockups\v2-events\` and `C:\Users\skwar\AppData\Local\Temp\opencode\wt-verify-mocks\mockups\ussd\`.

## Mock parity

Pending - 1:1 comparisons recorded by the mock round after cuts.

## Review

Seat: consistent - Implementer row records the mock-builder dispatch (`cline-pass/cline-pass/deepseek-v4.1-flash-1017`, pending) and parent integration; no worker slice, code change or catalogue claim is made in this round. The §10a reviewer follows owner signature and protected-writer catalogue updates.

## Deviations

- Mock round worktree `wt-verify-mocks` is cut from the approved spec commit `b46f08f8` while Round A runs in `wt-verify-anon` on `feat/verified-anonymous-access-r1`; the two worktrees are file-disjoint (Round A: `src/`, `tests/`; mock round: `mockups/`, round docs).
- Owner instructed "Or mock round"; this slice is dispatched alongside Round A so the signed drawings can be ready before Round B.
