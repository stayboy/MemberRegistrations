# Round — email-pane-null-editor (fix: the email content pane crashed on open)

|                        |                                                                                                         |
| ---------------------- | ------------------------------------------------------------------------------------------------------- |
| Status                 | DONE — fixed and gated; push/PR await the owner's word                                                  |
| Base                   | `bf02f57`                                                                                               |
| Tier                   | 1 — one file plus its first regression test; no wire, no migration                                      |
| Mode                   | `attended` (found by the revisions-tab capture pass; owner not yet asked for the verbs)                 |
| Worktree               | `email-pane-null-editor` — sole checkout of `fix/email-pane-null-editor`                                |
| Review rounds          | 0 — the parent's gate is the review; the test is the regression guard                                   |
| Gate runs in parent    | 1                                                                                                       |
| Spec                   | none changed — the pane renders the FR-78/AC-105 email body, unchanged                                  |
| Workers                | `single`                                                                                                |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build); parent opencode/muse-ember-1.1-free (integration) |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                  |

## Seats

| Seat   | Picked (local) | Period   | Class          | Candidate probed                        | Basis                |
| ------ | -------------- | -------- | -------------- | --------------------------------------- | -------------------- |
| worker | `2026-12-16`   | off-peak | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | ranked off-peak lead |

## Why

Opening the slot wizard's **Email** tab — or any slot carrying an email body — threw `TypeError: Cannot read properties of null (reading 'commands')` at `EmailContentPane`, and the route error boundary replaced the page with “Unexpected Application Error!”. Deterministic in the production build; every officer with an email body hit it. The pane was extracted in #318 and had no test and no capture that opened it, so the defect survived.

## Plan

1. Make the pane's `useEditorState` selector null-safe and guard the two effects that touch the editor (`setContent`, `setEditable`) against a destroyed instance.
2. Sweep the repo for other `useEditorState` sites.
3. Add the pane's first DOM suite (mount, body swap, render with no editor, unmount→remount with a clean console).

## Deviations

- **The defect predates this round** (since #318); it is recorded here rather than in the round that found it because it needed its own branch and test.
- **The jsdom lane cannot reproduce the destroy-timer race** (`@tiptap/react` arms a 1 ms destroy timer during render; under `act` the effects always win). The suite pins the `null`-editor form and the unmount/remount cycle; the destroyed-instance branch is covered by the guard, not by a repro. Named for a later test seam.
- **Mounting still emits one `onChange`** (`setEditable` emits `update`), so opening the Email tab hands the wizard the body it already had — a redundant draft write. Not fixed here (`setEditable(value, false)` would suppress it) because it changes pane behaviour beyond the crash.

## Review

Tier 1: the parent accepts; the new suite is the regression guard (reverting the selector alone fails it with `TypeError: … reading 'isActive'`).

Seat: consistent — worker on the ranked off-peak rung; no independent reviewer at Tier 1.

## Mock sign-off

| Surface          | Mock | Capture                                               | sha256 | Signer | Date | Verdict |
| ---------------- | ---- | ----------------------------------------------------- | ------ | ------ | ---- | ------- |
| (no drawn state) | —    | `ui/e2e/baseline/notifications-slot-dialog-email.png` | —      | —      | —    | pending |

Mock coverage: claimed 0 · e2e-only 1 · deferred 0 · prose 0.

The pane's email dialog is drawn as `mockups/notifications/47-template-slot-dialog-email.png` (signed 2026-12-16) but **could not be captured while it crashed**; its baseline is produced by the revisions-tab capture pass once this fix is on main. No mock changes with this round — the crash is behind the drawing, not in it.

## Verification

- New suite `EmailContentPane.dom.test.tsx` **4/4**; reverting the selector alone makes it fail with the same `TypeError`, so it is a real regression test.
- Notifications DOM suites **18 files / 204 tests**; whole DOM lane **50 files / 550 tests**; parent `verify:fast` **4/4 PASS**.

gate-run 2026-12-16T10:25:32.804Z profile=fast steps=4/4 lines=4 bytes=956

## Acceptance

Accepted: the crash is gone, the pane has its first test, and the repo has exactly one `useEditorState` site — now guarded. Push/PR await the owner's word.
