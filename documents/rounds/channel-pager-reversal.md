# Round — channel-pager-reversal

|                        |                                                                                                                                                                                                            |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — verified and committed locally; push/pr/merge on the owner's word                                                                                                                                   |
| Tier                   | 1 — Plan (spec + mock reversal; no built UI carries the pattern yet)                                                                                                                                       |
| Mode                   | `attended` (owner-directed, 2026-12-11)                                                                                                                                                                    |
| Base                   | `40c045d`                                                                                                                                                                                                  |
| Review rounds          | 1                                                                                                                                                                                                          |
| Gate runs in parent    | 1                                                                                                                                                                                                          |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-83)                                                                                                                                      |
| Workers                | `single`                                                                                                                                                                                                   |
| Implementer            | parent opencode/muse-ember-1.1-free (round doc, integration); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (spec amendment); worker cline-pass/cline-pass/deepseek-v4.1-flash-1017 (mock re-cuts) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                                                                                                    |

## Seats

| Seat         | Picked (local) | Window | Class          | Candidate probed                                 | Basis                                                             |
| ------------ | -------------- | ------ | -------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| worker       | `2026-12-11`   | out    | `worker-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | outside-window first candidate under the 2026-12-11 seats ranking |
| mock-builder | `2026-12-11`   | out    | `mock-builder` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | the class's first rung (anyWindow)                                |
| reviewer-pro | `2026-12-11`   | in     | `reviewer-pro` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` | inside 12:00-18:00 local Friday: section 10a's window pin (15:56) |

## Grill

Grill seat: none - parent-written frontier (see Deviations)

The owner directed the reversal directly on 2026-12-11 after asking when the numbering landed and
why: the numbered channel pager (`56` v9, signed 2026-12-07) "is not helpful to a ui, to map these
pagers to channel names. reverse that." The frontier the direction settles: pages are named by
channel (SMS, Inbox, Email, WhatsApp in the existing channel order) instead of numbered; the
pager itself, its state markers, the per-date render and the Next-channel walk all stay. The
parent's footprint check found the pattern in exactly two places: FR-83's text (body + the
2026-12-07 changelog entry) and mocks `56` (page 1 of 4) / `58` (page 4 of 4). No built UI carries
it (the composer is U4 work); list pagination elsewhere ("Page 1 of 2 · 10 per page") is a
different pattern and untouched.

## Plan

1. Amend FR-83 in the spec: named channel pager (pages named by channel), reversal recorded in the
   parenthetical history and a new dated changelog entry (2026-12-11). Historical changelog entries
   are not rewritten.
   | - | - | `56-notification-change-notice-content` | matches | - | read (section 10a reviewer, 2026-12-11) | compared — named pager buttons, markers/render/walk unchanged; the reviewer read v9/v10 and confirmed only the button row moved |
   numbered pager buttons become named channel buttons (selected state and markers as built in the
   drawings), no "page N of 4" text anywhere. Owner re-signs both.
2. Record the new hashes in the catalogue (protected-writer + section 10a review, same commit).

Acceptance criteria:

1. FR-83 no longer numbers pages; it names them by channel, with the reversal dated and reasoned.
2. Both mocks draw named channel pages (no numerals as page identity) and nothing else in them moves.
3. The catalogue records both new hashes under the owner's fresh signature; `verify:fast` passes.

## Verification

| Gate                              | Command                                                                           | Result                                                                          |
| --------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| Spec amendment                    | `git diff` on the spec (worker)                                                   | pass — FR-83 body + 2026-12-11 changelog entry, historical entries untouched    |
| Mock re-cuts                      | selector/untouched proof + image read-back (mock-builder)                         | pass — 56 v10 `c97f455c…`, 58 v8 `861283f3…`; only 56/58 PNG+HTML+history moved |
| Protected catalogue (section 10a) | `reviewer-pro` on the exact diff                                                  | ACCEPT at `eaa558b9…` (window seat; P2 round-doc rows + P3 wording carried)     |
| Fast gate                         | `npm run verify:fast`                                                             | pass 4/4 (parent re-run at close; gate-run line below)                          |
| Round doc shape                   | `node scripts/check-round.mjs --files documents/rounds/channel-pager-reversal.md` | pass (parent, at close)                                                         |

gate-run 2026-12-11T16:05:02.632Z profile=fast steps=4/4 lines=4 bytes=752

## Review

Section 10a, `reviewer-pro` window seat (`cline-pass/cline-pass/deepseek-v4.1-flash-1017`, 15:56 Friday 2026-12-11): **ACCEPT** at `sha256 eaa558b9…` for the catalogue (two signatures + the re-quoted `NTF-COMPOSER-CHANNELS` entry). Its P2 round-doc rows are fixed below in this commit; P3 wording notes (quote slice start, "SMS selected, off suppressed" reading) carried non-blocking. The record entry carries the reviewer's reason, attestation and window `fallbackReason` verbatim.

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                        |
| ----- | -------- | ------ | ------- | ----------------------------------------------------------------------------- |
| 1     | `parent` | branch | `-`     | cut `chore/channel-pager-names` from `main` (`40c045d`) in its own worktree   |
| 2     | `parent` | commit | `-`     | this doc, the FR-83 amendment, catalogue record + record entry, in one commit |

`git-seat-budget` spend: 2 briefs by the parent (the git seat cannot act in a worktree; F4 backlogged).

## Mock sign-off

| Surface                                              | Mock                                                               | Capture | sha256              | Signer | Date       | Verdict |
| ---------------------------------------------------- | ------------------------------------------------------------------ | ------- | ------------------- | ------ | ---------- | ------- |
| Change-notice composer - Content step, SMS page      | `mockups/notifications/56-notification-change-notice-content.png`  | -       | `c97f455c8339be65…` | owner  | 2026-12-11 | signed  |
| Change-notice composer - Content step, WhatsApp page | `mockups/notifications/58-notification-change-notice-whatsapp.png` | -       | `861283f3510a24d3…` | owner  | 2026-12-11 | signed  |

Mock coverage: claimed 2 · e2e-only 0 · deferred 0 · prose 0.

Re-cut 2026-12-11 (named pages) and re-signed by the owner the same day; the catalogue records the new hashes in this commit. The superseded numbered cuts remain archived in `history.json` (56 v9, 58 v7).
catalogue moves (hashes above are replaced at that point).

## Mock parity

| Claim | Type | State                                    | Answer (max prob) | Threshold | Confirmed by                            | Disposition                                                                                                     |
| ----- | ---- | ---------------------------------------- | ----------------- | --------- | --------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| -     | -    | `56-notification-change-notice-content`  | -                 | -         | -                                       | never compared — the signed drawing numbers its pages; this round renames them and the re-cut is the comparison |
| -     | -    | `58-notification-change-notice-whatsapp` | matches           | -         | read (section 10a reviewer, 2026-12-11) | compared — named pager buttons, ready marker/render unchanged; the reviewer read v7/v8                          |

## Acceptance

| #   | Criterion                                                                             | Met | Evidence                                                                          | Verdict  |
| --- | ------------------------------------------------------------------------------------- | --- | --------------------------------------------------------------------------------- | -------- |
| 1   | FR-83 names pages by channel; reversal dated and reasoned in spec + changelog         | yes | spec diff (worker + parent read): body + 2026-12-11 entry, history entries intact | ACCEPTED |
| 2   | Both mocks draw named pages with no numeral page identity; nothing else in them moves | yes | mock-builder proof: only 56/58 PNG+HTML+history changed; parent read-back of 56   | ACCEPTED |
| 3   | Catalogue records both new hashes under fresh owner signatures (section 10a accepted) | yes | ACCEPT at `eaa558b9…`; record entry in this commit                                | ACCEPTED |

## Deviations

- **No grill seat ran.** The owner answered the design question directly (§2 legal case) after the
  parent presented the v8→v9 evidence: numbering landed 2026-12-07 (Grill 3 Q2, reversing the
  2026-12-05 no-sub-steppers decision) and the owner judged numerals unhelpful versus channel names.
- **Historical changelog entries stay.** The 2026-12-07 entry recording the numbered-pager decision
  is history and is not rewritten; the reversal is a new dated entry plus the amended FR-83 body.
