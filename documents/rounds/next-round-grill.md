# Round - next-round-grill

|                        |                                                                                                                                              |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED — next round selected (preview reply-to fidelity); FR-78 amendment APPROVED 2026-12-18; implementation in `preview-reply-to-fidelity` |
| Tier                   | 1 — pending grill (Q1 settles it)                                                                                                            |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                                                                              |
| Base                   | `a70dd1b`                                                                                                                                    |
| Review rounds          | 0                                                                                                                                            |
| Gate runs in parent    | 1                                                                                                                                            |
| Spec                   | whatever the chosen next round amends; this doc only selects it                                                                              |
| Workers                | `single`                                                                                                                                     |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                                                                      |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                            |

## Context

The owner asked to grill on the **next round of work** (2026-12-17), after confirming U4 is done.

U4 status: **done.** U4a (#349, the plan page made whole), U4b (#356, the composer and its doors), and the
chained follow-ons — template-revisions pane (#354), publish summary + required reason (#352),
publish-opening UI (#357), Reasons catalogue page + editor (#358) — are merged. What U4 left behind is
deferred P3 notes and a few owed backlog rows.

Remaining candidates (from `documents/backlog.md` unless named otherwise):

- **Deferred P3 batches:** `U4b composer deferred P3s`, `Publish door deferred P3s` (round 1),
  `Reasons-page deferred P3s`, `CI gating P3s` (the last: `AGENTS.md` §7 prose to name the
  mock-claims trigger).
- **CI saving (round ci-path-aware-gating Q13):** the no-op UI lanes still run `npm ci` unconditionally
  and `ui-e2e` rebuilds the bundle `ui` already built — measured ~2–3 min per docs-only PR left on the
  table.
- **Publish path:** no Docker Hub credential (override in force, S3 flier path unproven), and the publish
  seat returned `shell-permission-denied` on both rungs (the parent route was a recorded Q8 departure).
- **Notifications programme:** parity ledger; plan-scoped preview door on the Poster designs panel;
  AC-84 per-event isolation unwitnessed; plans landing coverage reason; plan preview fidelity (share the
  renderer, give every block its html); `sms_max_segments` field and template save cap; click-to-insert
  palette rollout beyond the reason editor; adaptive `@` insertion at cursor (grill refinement).
- **Capture drift:** three pre-existing screens (`notifications-plans`,
  `notification-plan-not-revised`, `notification-plan-cancel`) need a re-shoot/recalibration.
- **Owed backlog rows from publish-opening:** series unarchive AC-110 UI, pre-act reach read, plan-page
  `counts.sms` vs `smsReach` guard mismatch.
- **Release/ops:** production cutover, secrets, release tag, provider configuration, acceptance-page
  hosting, backup/restore drill, alerting, smoke/rollback runbook.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                                    | Basis                                                                                                                                       |
| ----------- | -------------- | -------- | ------------- | --------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | 2026-12-17     | off-peak | `grill-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` — answering | Free opencode rung disabled for the day (usage limit); the clock is past 18:00, so off-peak order puts the ollama rung first among the paid |

## Grill

Seat: `grill-flash` (`ollama-cloud/deepseek-v4.1-flash:1017`, off-peak), 2026-12-17. One round, whole
frontier, owner answers. "Yes" accepts the recommendation; a "no" needs the replacement it names.

❓ **1.** - **Is plan preview fidelity the next round?** The backlog records three ways the preview
disagrees with what actually goes out: the plan preview (0043) re-implements the template preview's
render/counts/SMS-range block instead of sharing it; non-email blocks carry `html: null` while the route
row promises each block carries its html; the template preview carries no `html` at all; and preview
reply-to reads live defaults while sends use the frozen snapshot. That is the one defect that breaks the
product's core promise — the officer sees a preview and the member receives something else — and it is
already spec-backed (U1b-2 leg C), multi-file and bounded to a single renderer seam. I recommend the next
round is **one renderer, shared by preview and send, every block carrying its html**.

➡️ Yes. The next round is the preview-fidelity round.

Cost: it adds no screen the owner can look at, so the round's visible product change is nil; it touches
the wire (`html` on preview blocks → OpenAPI snapshot and the UI's typed client), so the round carries a
wire-contract step; and it does not move the register any closer to going live.

---

❓ **2.** - **Is release readiness the round _after_, with a named gate list?** Cutover is the only
candidate with existential value, but it is not one round: it needs the flier path settled (today the
override is in force and no S3 request has been signed against a verifying server), secrets per
`.env.example`, provider configuration (Resend live, magic links delivering), a backup/restore drill, an
alerting decision, a smoke/rollback runbook and the acceptance-page hosting. I recommend it is the round
after preview fidelity, and that its gates are exactly those seven, each either done or explicitly
recorded as an accepted risk.

➡️ Yes. Preview fidelity first, cutover readiness second, closed against those seven gates.

Cost: the register stays non-production for at least two more rounds; cutover will stall mid-flight on
credentials, domains and accounts only the owner can create, so that round's elapsed time is not the
parent's to control.

---

❓ **3.** - **Do the four deferred P3 batches get one cleanup round, or stay parked?** The batches are
`U4b composer`, `Publish door` (round 1), `Reasons page` and `CI gating` — roughly two dozen notes, most
cosmetic, a few latent (PublishDialog's stale confirm token, the e2e fixture's unconditional second
reminder). Each row already names its own "next touch" trigger. I recommend **no standalone cleanup
round**: each batch closes with the next round that touches its surface, under a stated rule that a touch
of a surface closes or re-dates its notes, and one milestone sweep at cutover.

➡️ Yes. No cleanup round; close-on-touch, plus a sweep folded into the cutover milestone.

Cost: notes on surfaces that are never touched again (the Revise dialog, the rail drawing) keep ageing and
may go stale without anyone noticing; the two latent bugs stay latent until a flow exercises them, where
they will read as flake.

---

❓ **4.** - **Is the CI saving (Q13) worth a round now?** The saving is real but small: the no-op UI lanes
still run `npm ci` unconditionally, and `ui-e2e` rebuilds the bundle `ui` already built — measured ~2–3
min per docs-only PR, and a round doc is a docs-only PR. I recommend it is **not** a round of its own; it
rides the next round that touches the classifier or the workflow wiring, together with the CI gating P3
prose so one pass covers both.

➡️ Yes. Park it; attach it to the next CI-touching round.

Cost: every round doc PR keeps paying ~2–3 min of runner time while it waits, and the fix's own cost is a
classifier/workflow edit plus its tests, so if it is never attached it is never paid off.

---

❓ **5.** - **What is done about the publish gaps — Docker Hub login, the standing override, or the seat
shell?** Three gaps are being treated as one. The root cause is the seat: `publish-executor` returned
`shell-permission-denied` on both rungs, so today every publish is the parent running the parent route as
a recorded Q8 departure. Without the seat, the other two gaps are argued in the wrong place. I recommend,
in this order: **(a)** diagnose and fix the seat's shell permission so the seat can run `docker compose`
and one publish goes through it; **(b)** the owner places a Docker Hub credential so the Q4b override can
retire; **(c)** the S3 flier path stays parked until the first deployment that sets `FLIER_STORE=s3`, and
until then the local store is the recorded configuration.

➡️ Yes. Seat shell first, credential second, flier path parked.

Cost: (a) is a harness and permission edit, not product code, so it earns no spec line and may need an
OpenCode config change plus a probe; (b) needs a credential the owner must mint; (c) leaves the override
in force, so publishes keep depending on that file staying correct after every base image bump.

---

❓ **6.** - **Which notifications-programme item comes next after preview fidelity?** The queue is: parity
ledger, plan-scoped preview door, AC-84 per-event isolation evidence, plans landing coverage reason,
`sms_max_segments` field and save cap, click-to-insert palette rollout, adaptive `@` insertion. The
sharpest one is `sms_max_segments`: FR-57 and AC-64 name the field and its default of 3, no defaults field
exists, and the only enforced cap is a hardcoded constant in the change-notice path — so the spec promises
a refusal nothing performs. I recommend **`sms_max_segments` plus the template save cap** is next, then the
parity ledger when a notifications mock round opens, then the plan-scoped preview door, with AC-84
evidence attached to whichever round next draws a plan-state mock.

➡️ Yes. `sms_max_segments` and the save cap is the next notifications item.

Cost: the field is a defaults-wire change plus an editor control plus a save-path refusal, and an
over-cap template already in a fixture needs a decision (refuse on save, warn, or migrate), so the round
must carry its own short grill; the parity ledger, which answers "is every signed notification drawing
built and tested", keeps waiting.

---

❓ **7.** - **Do the three drifted capture screens get a re-shoot now?** The three states
(`notifications-plans`, `notification-plan-not-revised`, `notification-plan-cancel`) have drifted from
what the build renders. I recommend they are **re-shot inside the next round whose diff touches those
states**, not as a round of their own — a re-shoot-only round changes no behaviour and proves nothing
about the product.

➡️ Yes. Fold the re-shoot into the next touch of those states.

Cost: three catalogue entries stay stale until then, so a claim check run today reports drift that is
known and unowned.

---

❓ **8.** - **Are the release/ops items in scope for the next round?** Production cutover, secrets, tag,
provider configuration, acceptance-page hosting, backup/restore, alerting and the runbook are all
outstanding, and none of them belongs in a renderer round. I recommend they stay out of scope, with the
readiness checklist written as the first step of the cutover round named in Q2, not now.

➡️ Yes. Out of scope; the checklist is the first step of the cutover round.

Cost: nothing about going live moves this round, and if the owner's real goal is officers using the
register, two rounds of delay is the price of doing the renderer first.

---

❓ **9.** - **Should the outstanding protected-document edits go through one bundled §10a pass?** Two
protected texts are wrong or incomplete today: `AGENTS.md` §7 does not name `documents/mock-claims/**` as
a UI-lane trigger though the classifier sets `ui:true` for it, and the UI spec's FR-42b/AC-56 still say
"saved but not activated" after the Publish rename. Each needs the reviewer seat, a re-pin and a record
entry. I recommend **one bundled pass at 1214, falling to 0813**, landing each file with its own record
entry, run inside the chosen behavioural round if that round amends the UI spec, otherwise as its own
small round.

➡️ Yes. One bundled protected pass; 1214 first, 0813 second.

Cost: one dispatch carries two unrelated documents, so a rejection on one holds the pair; 0813 is the
better reviewer on protected prose but is not budget friendly, so an attended over-budget round must ask
the owner which of the two runs before dispatch.

---

❓ **10.** - **What tier and which seats run the chosen round?** A shared renderer that changes the
preview wire is multi-file behaviour on a wire contract. I recommend **Tier 2**: `worker-flash` implements
(1017, off-peak on ollama-cloud), an independent reviewer at 1214 falling to 0813 reviews against the
approved spec.

➡️ Yes. Tier 2, worker-flash, reviewer 1214 → 0813.

Cost: a review dispatch and its waiting time, and the reviewer is a different model from the worker, so
its findings are answered in writing before acceptance.

---

❓ **11.** - **Attended or unattended, one worker or parallel?** The renderer share couples preview and
send through one seam, so it does not partition into file-disjoint tracks. I recommend **attended, a
single worker, verbs `commit, push, pr, merge`**, and no `publish` in the brief.

➡️ Yes. Attended, single worker, those four verbs.

Cost: the owner is in the loop at each verb, which is the point, and no round of this shape runs while
the owner is away.

---

❓ **12.** - **What evidence closes the chosen round?** I recommend: a test that fails before and passes
after showing one renderer for the same inputs on every channel, with preview and send producing
identical html including the reply-to snapshot case; a guard that no second preview renderer exists; the
OpenAPI snapshot regenerated and the UI client typechecking against it; every affected signed state
re-shot or listed as drift with a bullet per change; the full `npm run verify` plus `smoke` (the wire
changed) and the UI jobs if a screen moved; and the reviewer's ACCEPT.

➡️ Yes. Those six, in that order, are the acceptance.

Cost: byte-identical html assertions go red on any embedded timestamp or id, so the round must normalise
or freeze its inputs or the test becomes noise; the drift bullets make a mock session part of the round.

---

❓ **13.** - **Is this the deferral list?** Explicitly deferred after this round: the four P3 batches
(close-on-touch per Q3); the CI saving and its prose (Q4); the publish seat shell, the Docker Hub
credential and the S3 flier path (Q5, minus whatever the owner schedules); capture drift (Q7); the
release/ops set (Q8); the parity ledger, the plan-scoped preview door, AC-84 evidence, the plans landing
coverage reason, click-to-insert rollout and the adaptive `@` refinements (Q6, beyond the one item
chosen); and the three owed rows from publish-opening — series unarchive AC-110 UI, pre-act reach read,
and the plan-page `counts.sms`/`smsReach` guard mismatch — each of which wants its own spec amendment
and therefore its own round.

➡️ Yes. That is the deferral list, and each item keeps the trigger its backlog row names.

Cost: the owed rows and the parity ledger are the two places where "we are done" could later prove
untrue, and deferring them by name is what makes that a recorded decision rather than an oversight.

### Owner answers (2026-12-18)

The owner answered **all yes for Q1-Q13** and directed a probe of the free opencode 1214 rung for use.
Settled decisions, in the round's order:

1. **The next round is plan preview fidelity** — one renderer shared by preview and send, every block
   carrying its html, reply-to from the frozen snapshot.
2. **Release readiness is the round after it**, closed against seven named gates (flier path, secrets,
   provider configuration, backup/restore drill, alerting, smoke/rollback runbook, acceptance-page
   hosting), each done or recorded as accepted risk.
3. **No standalone P3 cleanup round** — the four batches close on touch, plus one milestone sweep at
   cutover.
4. **The CI saving (Q13) is parked** and rides the next round that touches the classifier or workflow
   wiring, with the CI gating P3 prose.
5. **Publish gaps in order:** (a) fix the publish seat's shell permission and publish through the seat;
   (b) the owner places a Docker Hub credential and the Q4b override retires; (c) the S3 flier path
   stays parked until a deployment sets `FLIER_STORE=s3`.
6. **Next notifications item after preview fidelity:** `sms_max_segments` plus the template save cap;
   then the parity ledger when a notifications mock round opens, then the plan-scoped preview door;
   AC-84 evidence with the next plan-state mock.
7. **Capture drift re-shoots fold into the next round touching those states.**
8. **Release/ops stay out of scope**; the checklist is the cutover round's first step.
9. **One bundled §10a pass** for the two wrong protected texts (AGENTS §7 mock-claims trigger; UI spec
   FR-42b/AC-56), inside the chosen round if it amends the UI spec, otherwise its own small round.
10. **Tier 2** for the chosen round: `worker-flash` (1017), independent reviewer 1214 falling to 0813.
11. **Attended, single worker, verbs `commit, push, pr, merge`, no publish.**
12. **Acceptance (six items):** one-renderer test failing before/passing after with identical preview/send
    html including the reply-to snapshot case; a guard that no second preview renderer exists; the OpenAPI
    snapshot regenerated and the UI client typechecking against it; every affected signed state re-shot
    or listed as drift; full `npm run verify` plus `smoke` and the UI jobs if a screen moved; reviewer
    ACCEPT.
13. **The deferral list stands**, each item keeping the trigger its backlog row names.

**Reviewer probe (2026-12-18).** The owner directed a probe of the free rung: `opencode/deepseek-v4.1-flash-free`
answered `PROBE_OK 14eb311` today, so the 1214-first ranking runs on the free serving; the paid 1214 serving
for the window and then 0813 follow per `seats.json`.

### Parent verification (2026-12-18) — beside the round, not a rewrite of it

The grill's Q1 premise is partly stale against the code on `main`:

- **One preview builder already exists.** `buildPreviewBlocks` in `src/repos/notification-preview.ts`
  is shared by the template preview (`notification-templates.ts`) and the plan preview
  (`notification-plans.ts`) — the renderer leg R (merged, #340) already landed. The backlog row
  "Plan preview fidelity" predates it.
- **`html: null` off-email is settled, approved spec** — the preview-fidelity round's Q1 (Leg U spec
  approved at `28ac0631…`): email carries rendered html, null elsewhere. The grill's "every block
  carrying its html" would reverse that settlement.
- **The reply-to divergence is real.** Both previews read live defaults
  (`notification-templates.ts` and `notification-plans.ts` pass `email_reply_to` from
  `notification_defaults`), while sends render with the frozen `context.emailReplyTo`. The email
  sender is also wired without its `replyTo`, so no `reply_to` header is ever set — the reply line
  reaches members only inside the html shell.

So the fidelity defect that remains is the reply-to source (and the unwired sender header), not a
second renderer. Whether the round also reverses the settled `html` shape is the owner's call below.

### Owner scope decision (2026-12-18)

Asked to choose between fixing reply-to only, reversing the approved `html` shape (every block), or
building the approved Leg U UI leg instead, the owner chose **fix reply-to only**: keep the approved
`html` shape (email html, null elsewhere), make previews and sends agree on the frozen reply-to, and
wire the sender `reply_to` header. The FR-78 amendment above carries it, pending reviewer and owner
re-approval.

### Spec review (2026-12-18)

The FR-78 amendment went through three passes on the probed free 1214 seat
(`opencode/deepseek-v4.1-flash-free`, independent of the parent-author): **REWORK** (signature clause
unsatisfiable — the renderer draws no signature, gap backlogged; per-message payload unstated),
**REWORK** (banner lagging the body; AC-85 splice malformed and its answers-200 tail dropped in v2),
then **ACCEPT** on `e31b915`. The church name is in scope beside the reply-to because one live defaults
read feeds both; the banner names both for the owner's re-approval. Pending that approval, no worker
dispatches. **Owner re-approved the amendment 2026-12-18** (both church name and reply-to,
option "Approve (Recommended)"); the implementation round is `preview-reply-to-fidelity`.

## Plan

Open or continue the preview-fidelity round (its renderer leg R is merged at #340; the round doc
`documents/rounds/notifications-preview-fidelity.md` is OPEN with the UI leg next) against the settled
answers above: verify the current preview divergence in code, amend the notifications spec where the
one-renderer/every-block-html settlement differs from the approved text, review that amendment on the
probed free 1214 rung, and take the owner's explicit approval before any worker dispatch. Tier 2,
attended, single worker (1017), four verbs, no publish.

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written.

gate-run 2026-12-17T19:58:19.799Z profile=fast steps=4/4 lines=4 bytes=712

## Acceptance

Pending.

## Review

Seat: pending — no reviewer has run yet.

## Deviations

- The round opens on the owner's word "grill on next round of work" (2026-12-17). No code changes; this
  doc only selects the next round through the owner's answers.
