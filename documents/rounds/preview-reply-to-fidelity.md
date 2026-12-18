# Round - preview-reply-to-fidelity (FR-78: preview and send read the same frozen reply-to)

|                        |                                                                                                                             |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — Tier 2 ACCEPT on `9d5165f` (free 1214 seat); awaiting the owner's push/pr/merge words                            |
| Tier                   | 2 — Q10 of next-round-grill: multi-file behaviour + independent review                                                      |
| Mode                   | `attended` (owner approved the spec 2026-12-18; verbs wait for separate words)                                              |
| Base                   | `a70dd1b`                                                                                                                   |
| Review rounds          | 1 (spec review, free 1214, three passes to ACCEPT at `e31b915`)                                                             |
| Gate runs in parent    | 1                                                                                                                           |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` FR-78 + AC-85 (amendment 2026-12-18)                          |
| Workers                | `single`                                                                                                                    |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (implementation); parent ollama-cloud/deepseek-v4.1-flash:1017 (integration)` |
| Verbs this round needs | `branch, commit, push, pr, merge` (branch cut; the rest on the owner's words)                                               |

## Context

Selected by `documents/rounds/next-round-grill.md` (owner all-yes Q1–Q13, 2026-12-18) and scoped by the
owner's direct choice: **fix reply-to fidelity only**, keeping the approved `html` shape (email carries
rendered html, null elsewhere).

Verified divergence (2026-12-18): both previews read live `notification_defaults` (`church_name`,
`email_reply_to`), while sends render from the frozen `default_snapshot` keys `churchName` /
`emailReplyTo`. The email sender is wired without its constructor reply-to, so no provider `reply_to`
header is ever set. One shared preview builder already exists (`buildPreviewBlocks`, leg R #340); this
round does not add a renderer.

## Plan

1. **Plan preview** reads church name and reply-to from the in-force plan revision's `default_snapshot`
   (keys `churchName`, `emailReplyTo`); empty/legacy snapshot yields null reply-to and the `'The Church'`
   fallback. The `409 plan_not_in_force` behaviour is unchanged.
2. **Template preview** reads the same keys from the sample event's plan revision in force; only when
   none is in force may it fall back to live defaults.
3. **Send path:** the frozen reply-to travels per message on `NotificationPayload` (`replyTo`), and
   `ResendNotificationSender` sets the provider `reply_to` from the payload value when present — never
   from constructor wiring or live defaults.
4. **Tests first (red):** preview email html's footer name/reply line equals the send render under the
   same snapshot even after live defaults change; sender sets `reply_to` from the payload. Then the fix.
5. Parent `verify:fast`, independent Tier 2 review (1214 first per the ranking; today the free rung is
   probed), then the owner's push/pr/merge words.

Out of scope: the approved `html` shape; the email signature gap (backlogged 2026-12-18); any UI change.

## Seats

| Seat     | Picked (local) | Window   | Class          | Candidate probed                                         | Basis                                                                                |
| -------- | -------------- | -------- | -------------- | -------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| reviewer | 2026-12-18     | off-peak | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free` — PROBE_OK `14eb311` | §1b spec review ACCEPT at `e31b915`; code review follows the slices on the same rung |
| worker   | 2026-12-18     | off-peak | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017`                  | Off-peak lead (07:46 local)                                                          |

## Verification

Round open: the branch passes the docs gate before the worker dispatches.

gate-run 2026-12-18T07:47:00.660Z profile=docs steps=4/4 lines=4 bytes=734

Slice (worker `ollama-cloud/deepseek-v4.1-flash:1017`, parent-integrated): tests were red first —
both previews rendered the live defaults row after it changed, the fan-out payload carried no
`replyTo`, and the sender ignored `payload.replyTo` (4 failures across the flier, fan-out and sender
suites). The fix adds `frozenPreviewDefaults` as the one snapshot reader for both previews, carries
the frozen reply-to per message on `NotificationPayload`, and sets the provider `reply_to` from it.
Parent `verify:fast` 4/4:

gate-run 2026-12-18T08:01:14.495Z profile=fast steps=4/4 lines=4 bytes=913

Tier 2 review returned REWORK: the sender still fell back to its constructor reply-to, which FR-78
forbids. Fix: the constructor parameter is deleted, `reply_to` comes from the payload only, the
constructor-fallback test is deleted, and an empty stored reply-to normalises to null. Parent
`verify:fast` 4/4 after the fix:

gate-run 2026-12-18T08:10:33.934Z profile=fast steps=4/4 lines=4 bytes=913

## Acceptance

**ACCEPTED** — Tier 2 ACCEPT without blocking findings. Implementation `a9c50ca` + fix `9d5165f`;
parent `verify:fast` 4/4 (08:01 and 08:10). Both previews and sends now read the church name and
reply-to from the frozen `default_snapshot`; the provider `reply_to` is set from the per-message
frozen payload value. This round is attended: push, PR and merge wait on the owner's separate word.

## Review

**Tier 2 — ACCEPT** (`a9c50ca` + fix `9d5165f`) by the independent free 1214 seat. First pass
REWORK: the sender still fell back to its constructor reply-to, contradicting FR-78's "never from
constructor wiring", and a test locked that in. Closed: the constructor parameter is deleted,
`reply_to` comes from the payload only, and an empty stored reply-to normalises to null. No
regression: plan preview `409` and the approved `html` shape untouched.

Seat: consistent — reviewer `opencode/deepseek-v4.1-flash-free` (probed PROBE_OK 2026-12-18) is
independent of the worker `ollama-cloud/deepseek-v4.1-flash:1017`.

## Deviations

- The grill's Q1 premise ("plan preview re-implements the template preview") was stale: one shared
  builder exists since leg R (#340). Recorded beside the grill round; the owner's scope choice followed
  the verification, not the stale premise.
