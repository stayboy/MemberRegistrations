# Round - sms-max-segments (the SMS segment cap, finally enforced)

|                        |                                                                                                                                                                |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | ACCEPTED — Tier 2 ACCEPT on the ollama 1214 rung (free rung exhausted on dispatch); awaiting the owner's push/pr/merge words                                   |
| Tier                   | 2 — Q1 settled: migration + wire field + independent review (migration also carries the §17 gate)                                                              |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                                                                                                |
| Base                   | `92289f1`                                                                                                                                                      |
| Review rounds          | 0                                                                                                                                                              |
| Gate runs in parent    | 1                                                                                                                                                              |
| Spec                   | `documents/specs/member-registrations-event-notifications.md` (FR-57, AC-64, budgets clause)                                                                   |
| Workers                | `single`                                                                                                                                                       |
| Implementer            | `worker ollama-cloud/deepseek-v4.1-flash:1017 (implementation, transplanted by parent); parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)` |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                                                                              |

## Context

Settled by `next-round-grill` Q6 (owner all-yes): `sms_max_segments` plus the template save cap is
the next notifications item. The gap, verified on `92289f1`:

- **FR-57** (spec ~2064): a configurable `sms_max_segments` (default 3) on the defaults, enforced
  **at save and at publish**, is the backlogged goal; the save-time refusal this clause used to carry
  was **withdrawn** 2026-12-09 (AC-64/N-7). `notificationDefaultsSchema` carries no such field and no
  template-save path measures segments to refuse — the backlog row says so plainly.
- **The only enforced cap today** is a hardcoded `SMS_MAX_SEGMENTS = 3` in the change-notice path
  (`src/repos/notification-change-notices.ts:42`, refused at `:772`) — one rule in code, invisible
  to officers.
- **AC-64** has no segment clause at all (only the empty WhatsApp parameter and four USSD screens).
- **The budgets clause** (spec ~891): the U1b-1 editor's segment and screen counters are
  **limit-free** — measured count with no cap — and `sms_confirm_threshold` stays the spend guard,
  not a length guard.
- **Seam with service plans** (SP-FR-8, approved 2026-12-18): the plan's per-channel SMS cap is a
  spend rule at fan-out; this cap is a content rule at template save/publish. Both must read the
  renderer's segment measurement through **one helper** so a message is never measured twice by two
  definitions.
- **Data decision owed:** an over-cap template already in a fixture (or in a live register) needs an
  explicit policy — refuse on next save, warn, or migrate — because enforcement turns existing
  content into a rule violation.

Design questions the grill must settle: tier and scope; the defaults field (column → **migration
gate, §17**), its default value and bounds; enforcement points (save, publish, both — and whether
preview/read refuse or only flag); replacing the change-notice hardcode with the field; the AC-64
amendment; editor/preview cap display (limit-free counters become capped); the over-cap fixture/data
policy; the shared measurement helper and where it lives; the interaction with the plan's per-channel
SMS cap; and what evidence closes it.

## Seats

| Seat        | Picked (local) | Window | Class         | Candidate probed                                            | Basis                                                                                                                                   |
| ----------- | -------------- | ------ | ------------- | ----------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| grill-flash | 2026-12-18     | peak   | `grill-flash` | `cline-pass/cline-pass/deepseek-v4.1-flash-1017` — answered | Free opencode rung exhausted for the day (publish dispatch 08:47); clock past 12:00, so peak order puts cline-pass first among the paid |

## Grill

Seat: `grill-flash`, `cline-pass/deepseek-v4.1-flash-1017`, peak, 2026-12-18, base `92289f1`. Every
claim below was checked in this worktree before it was written, including the ones the Context made;
three came back different and are flagged where they land (Q2's second gate, Q5's second constant,
Q10's existing helper). Nothing here is settled: a "yes" accepts the recommendation beside it.

❓ **1.** - **Tier, and the exact edge of the round.** The verified surface is: one column on
`notification_defaults` plus its Drizzle mirror (`src/db/schema.ts:1136-1159`) and a migration;
the defaults read/write schemas (`src/schemas/notifications.ts:291-329`) and the committed
`openapi.json`; a save refusal in `NotificationTemplateRepo` beside `assertDraft`
(`src/repos/notification-templates.ts:546`) and `assertContentVariables` (`:588`); a publish refusal
in `assertPublishable` (`:595-607`); the change-notice path reading the field instead of
`SMS_MAX_SEGMENTS` (`src/repos/notification-change-notices.ts:42`, used at `:771-777`); two UI
counters (`ui/src/pages/notifications/SlotContentPanes.tsx:44`,
`ui/src/format/notification-compose.ts:339`); and the four spec sites in Q7. That is multi-file
behaviour plus a migration plus a wire field, which is the repo's own definition of Tier 2.
I recommend **Tier 2**, with the scope fixed as: field and enforcement only, and the defaults
**editor screen** explicitly out (Q8). The round does not touch fan-out, plan counting or
`sms_confirm_threshold`.

➡️ Yes. Tier 2, enforcement scope only, editor screen out.

Cost: an independent code review round and one more gate cycle than Tier 1 would take. Tier 1 would
save that review, but §3 puts a migration and a wire contract in Tier 2, and this diff is exactly
that; calling it Tier 1 would be a tier the policy does not name.

---

❓ **2.** - **The field, its migration, and the two hard gates this round carries.** The column is
`sms_max_segments integer not null default 3` with a named check, appended as migration `0046` in
`src/db/migrations.ts` (the last entry today is `0045_template_revision_publish_summary`), mirrored in
`src/db/schema.ts` or `tests/db/schema-drift.test.ts` fails, and read through
`notificationDefaultsSchema` as `smsMaxSegments` with the same shape `smsConfirmThreshold` uses
(`notification-plans.ts:2021`, `:2080`). The Context named one §17 gate; there are **two** - the
migration, and the **wire-contract change**: the defaults GET/PUT payload gains a field, and
`openapi.json` is regenerated, which is §17's "a wire-contract change" and parks by default. I
recommend both gates be named in the owner's go ("unattended or attended, with the `notification_defaults`
migration and the defaults wire-contract change approved"), the migration be additive with no
backfill (a legacy row takes the column default), and the defaults read keep a `3` fallback for the
same reason `smsConfirmThreshold` has a `250` fallback.

➡️ Yes. One additive migration, one defaults wire field, both gates named in the go.

Cost: the go has to name two gates rather than one, and if it names only the migration the round
parks at the first `openapi.json` write. Every e2e route stub and defaults fixture that builds a full
payload (`ui/e2e/fixtures.ts:6120` and the `.dom.test.tsx` defaults mocks) must carry the field once
the output schema requires it, or a mock regression test fails for a reason that has nothing to do
with segments.

---

❓ **3.** - **The default value and its bounds.** FR-57 says default `3`, and the hardcode it replaces
is `3`, so the default is settled by the clause - but a bound is not. Zero or negative would refuse
every SMS body, and no ceiling exists in the spec. I recommend **default 3, bounds 1-10**, enforced
by a named check constraint and by the write schema, with an out-of-bounds write as a 422 naming the
range. 10 is generous for a church notice (about 1,500 GSM characters) and still small enough that a
typo cannot authorise a 40-segment send.

➡️ Yes. Default 3, bounded 1-10, refused outside the range.

Cost: a church that genuinely wants 12 segments has to be told no, and the ceiling is a policy number,
not an adapter fact - nothing in the repo proves the Nalo path stops at 10. A tighter 1-6 is the
defensible alternative if the owner reads the cap as "keep it a notice, not a letter".

---

❓ **4.** - **Where enforcement bites: save and publish refuse, preview and read flag, send never
measures.** FR-57's backlog goal is save and publish, and both surfaces exist to hang it on (Q1).
A history read or preview must not refuse - it would make a saved revision unreadable - and the fan-out
must not measure, because re-measuring at send would fail content that was already approved and turn
a content rule into a delivery outage. I recommend: **save** refuses with a new `422 sms_too_long`
naming the slot and the measured count against the cap; **publish** refuses with the same code across
the whole revision; **preview** and **read** never refuse and carry the cap plus the measured max so
the client can flag (Q8); **send** is unchanged.

➡️ Yes. Refuse at save and publish, flag at preview/read, never measure at send.

Cost: a template legal under a cap of 6 and later lowered to 3 becomes unpublishable and unsavable
until trimmed - that is the rule working, but the officer meets it at the next edit, not when the cap
moved. And a new code needs a UI message and a test on each side; reusing the change-notice's
`reason_too_long` would avoid that but reads wrong for a template body, and renaming that code would
be a third wire change for the notice composer.

---

❓ **5.** - **Retire the hardcoded cap, in both places.** Server: delete `SMS_MAX_SEGMENTS`
(`notification-change-notices.ts:42`) and select `sms_max_segments` in the defaults read that already
exists (`:532-537`), passing the cap into `assertBudgets` (`:761`) - the same defaults read, one more
column, no new query. Client: the Context says "one hardcode in the server", but there are **two**
today - `ui/src/format/notification-compose.ts:339` holds `SMS_SEGMENT_CAP = 3` and prints "the cap is
3" from it (`smsCounterText`, `:345-347`, asserted at `notification-compose.test.ts:290-291`). I
recommend both go: the notice composer reads the cap from the defaults read it already holds
(`ComposeNoticeDialog` has `defaultsQuery`, `:375-377`), and the server's default of 3 keeps today's
behaviour byte-identical for an untouched register.

➡️ Yes. One cap, read from the defaults, on both the server and the composer.

Cost: the notice composer's counter text changes shape from a constant to a live value, so its tests
change and a defaults read in flight means the composer has no cap to print for a moment - the
threshold guard already handles that exact case (`EventPlanPage.dom.test.tsx:302-304`), so it is a
pattern to copy, not invent.

---

❓ **6.** - **Which body the cap measures.** Three bases already exist in code: the editor's counter
measures the sample body (`SlotContentPanes.tsx:44`; the notice composer states its counts are sample
counts, `notification-compose.ts:336-337`); the change-notice refuses on the audience's longest first
name (`notification-change-notices.ts:766-772`); and the preview reports a min-max range over the
audience's shortest and longest names (`src/repos/notification-preview.ts:374-399`, drawn at
`TemplatePreviewBlocks.tsx:254`). Template save and publish have **no audience** - the audience is a
plan's, not a template's. I recommend the cap measure the **sample recipient**, so the number the
editor shows is the number the refusal names, and the change-notice keep its widest-known-recipient
basis because it does have an audience in hand; the preview's range stays informational and flags
`max > cap`.

➡️ Yes. Sample basis at save and publish, widest-known at the notice, range flags in preview.

Cost: a published template can render at 4 segments for one member with a long name while the editor
said 3, so the cap does not bound the bill - the plan's spend cap and `sms_confirm_threshold` must,
which is exactly the split SP-FR-8 draws. The alternative, a fixed per-variable character budget
(refuse earlier, deterministic without an audience), makes the shown count disagree with the refusal
and would need the editor to show the same budgeted number.

---

❓ **7.** - **The amendment shape: four spec sites, one changelog line.** FR-57
(`member-registrations-event-notifications.md:2061-2070`) becomes a rule - a body above
`sms_max_segments` MUST be refused at save and at publish, default 3 - and its "backlogged",
"withdrawn 2026-12-09" and "no such field" sentences go; FR-31 (`:1891-1900`) drops "The defaults list
carries **no** segment cap"; the budgets clause (`:891-896`) states the cap and that the counters show
it; AC-64 (`:2766`) gains a segment clause (at cap passes, above cap refused at save, above cap
refused at publish) with its existing WhatsApp and USSD cases left intact; and the backlog row
(`documents/backlog.md:200`) closes. §2 makes the amended spec a separate, explicitly approved step
and gives it a reviewer before any worker builds. I recommend all five changes in one amendment, a
dated changelog line in the spec, and the reviewer's pass **before** the worker is dispatched.

➡️ Yes. One amendment, five sites, reviewed before code.

Cost: the amendment is the round's first deliverable and takes a reviewer turn, so no code lands
before it; leaving AC-64 alone would let the refusal ship with no acceptance case behind it, which is
the failure this round exists to correct.

---

❓ **8.** - **Capped counters, and no editor screen this round.** Verified: the limit-free wording
lives in the notifications spec (Q7 sites) and **`member-registrations-ui.md` carries no segment text
at all** - there is no UI-spec amendment owed. The template editor pane prints
`{chars} characters - {segments} segments` with no cap (`SlotContentPanes.tsx:44`, comment `:18-20`),
the notice composer prints a cap from a client constant (Q5), and the preview prints a range with no
cap (`TemplatePreviewDialog.tsx:392`). Separately, **no defaults editor screen exists** in `ui/src`:
`ui/src/api/notification-defaults.ts` exposes a GET only, and no page calls a PUT. I recommend this
round caps the **readout** and not the settings form: the editor counter reads the cap from the
defaults read the wizard already makes (`SchedulePanel:387-388`, `SlotWizardDialog`) and shows "the
cap is N", turning the count to an error above it; the composer and the preview do the same; the
defaults **editor control** (a field to change N) is backlogged, with the value seeded at 3 and
settable through `PUT /v1/notification-defaults`.

➡️ Yes. Cap the counters, backlog the editor screen.

Cost: the field becomes reachable only through the API until that screen exists, so "configurable" is
true of the wire and not of the product - a half-landed state that has to be written in the round doc
and the backlog. Including the screen instead grows the round into a new admin page, a mock and its
own grill, which is a round of its own.

---

❓ **9.** - **Over-cap content: no migration, refuse at the next edit.** Verified: no fixture is over
cap today - the longest `bodyText` in `ui/e2e/fixtures.ts` is 110 characters and in
`tests/api/notification-templates.test.ts` 66, one segment each - so the policy is about future
content and any live row. §5 makes history append-only. I recommend **no data migration and no bulk
refusal**: a revision already published keeps sending and stays readable, and the cap bites at that
template's next save and next publish, where the officer must trim; the round adds one deliberately
over-cap body **inside a test** to prove both refusals, and no seeded template exceeds the cap at 3.
If the live register holds an over-cap revision when the round lands, the round doc lists it and the
owner chooses trim-or-raise then.

➡️ Yes. No migration, refuse at the next save/publish, an in-test over-cap fixture.

Cost: a live over-cap revision keeps billing above the cap until someone edits it - the append-only
rule's price - and a lowered cap makes an untouched template fail its next save without warning
before it, which is the same surprise Q4 accepts.

---

❓ **10.** - **The helper already exists; share the comparison, not just the measurement.** The
Context calls for "a shared measurement helper, and its home"; **`smsSegments(body)` and
`renderSms(bodyText, values)` already are that helper**, in `src/domain/notifications/render.ts:445`
and `:456`, and the change-notice path already imports and calls it. What is unshared is the
**comparison and its message**, inline at `notification-change-notices.ts:771-777`. I recommend one
small domain function beside the measurement - `smsCapViolation(body, values, cap)` returning the
measured count and whether it exceeds - in `src/domain/notifications/render.ts` (or a sibling
`sms-budget.ts` if the file is crowded), called by the notice path, the template save and the
template publish, each mapping its own code; the preview keeps its own min-max loop and calls the
same `smsSegments`.

➡️ Yes. One measurement plus one comparison in `src/domain/notifications/`, three callers.

Cost: the notice path's inline check is refactored, so its existing refusal test must still pass
unchanged to prove the message and code did not move; the helper's shape becomes the SP-FR-8 seam, so
the plan round inherits whatever signature is chosen here.

---

❓ **11.** - **The service-plans seam: build the content half, prove the seam with one helper, and
leave plan counting alone.** SP-FR-8 (`member-registrations-service-plans.md:281-290`) is explicit:
the plan cap is a spend rule at fan-out counting **messages**, this cap is a content rule at
save/publish counting **segments**, and the shared seam is measurement. I recommend this round build
only the content half and hand the plan round the helper from Q10; nothing here touches plan counting,
`applySendPolicy`, `sms_confirm_threshold`, or the fan-out; and the tempting single "SMS cap" setting
is rejected, because one setting cannot be both a content rule and a spend rule without a plan change
altering what save accepts.

➡️ Yes. Content half only, one helper, plan counting untouched.

Cost: "both caps read one helper" stays a claim with one caller until the plan round lands, so a
reviewer cannot yet see the second use; if that round needs a different signature the helper moves a
second time - cheaper than designing for a caller that does not exist.

---

❓ **12.** - **What closes the round, and what parks.** Acceptance: (a) migration `0046` applied in
the PGlite smoke run and `tests/db/schema-drift.test.ts` green; (b) API tests - save refuses over cap
with `sms_too_long` naming the slot, publish refuses an over-cap revision, at-cap passes on both, the
notice refusal follows a **raised** cap (that one is the proof the hardcode is gone), and the defaults
read/write round-trips the field and refuses 0 and 11; (c) UI tests - the editor counter states the
cap and turns to an error over it, the composer's counter follows the defaults value rather than a
constant; (d) `npm run verify` and `npm run smoke`, the latter mandatory because this round carries a
migration and a wire contract (§7); (e) the amended spec reviewed and approved before the worker is
dispatched, its changelog line in the same commit as the code. Parks: the migration and the
wire-contract gates unless the owner's go names both (Q2); the spec review if no reviewer rung
answers; the round itself after two automatic re-runs of a red suite (§8), where a third failure is
evidence and not flake.

➡️ Yes. Five acceptance groups, smoke included, both gates named.

Cost: the smoke run and the reviewer turn make this a full-profile round; it cannot be trimmed to
"the tests that touch segments" without dropping the migration and wire evidence, which are the two
things the gates exist to see.

### Owner answers (2026-12-19)

The owner answered the grill with a directed amendment on **Q4 — "take 3"** (observe first), all other
questions accepted as recommended:

1. **Tier 2**, enforcement scope only, defaults editor screen out.
2. **Migration `0046` + defaults wire field, both §17 gates named** in the approval go; additive, no
   backfill; read keeps the `3` fallback.
3. **Default 3, bounds 1–10**, named check + write schema, out-of-range defaults write refused.
4. **AMENDED — observe first, no refusal this round.** The field lands with capped/warning counters
   only: editor, composer and preview show the measured count against the cap and warn over it;
   **template save and publish do not refuse**; send never measures. The change-notice path keeps its
   existing refusal but reads the field instead of the hardcode (Q5), so today's behaviour at the
   default is byte-identical. Enforcement (save/publish `422 sms_too_long`) is deferred behind a
   named trigger: one cycle of real usage, then the owner names an enforcement round. This reverses
   Q4's recommendation at the owner's direction, recorded here rather than silently.
5. **Both hardcodes retired** (server `SMS_MAX_SEGMENTS`, composer client constant); counters read
   the cap from the defaults read.
6. **Measurement basis:** sample recipient for the template counters/warnings; widest-known recipient
   stays for the change-notice refusal; preview range stays informational and flags `max > cap`.
7. **Amendment shape follows the amended Q4:** FR-57 states the field, the bounds and the
   observe-first decision with its trigger (the withdrawn-refusal history stays honest); FR-31 drops
   "carries **no** segment cap"; the budgets clause states counters warn against the cap; AC-64 gains
   a warning clause (at/over cap behaviour) instead of a refusal clause. One changelog line; reviewer
   pass before any worker dispatch.
8. **Capped counters, no editor screen** (backlogged as in the grill).
9. **No data migration, no bulk refusal.** Over-cap content saves/publishes as today; the in-test
   over-cap fixture proves the warning paths instead of refusals.
10. **One measurement + comparison helper** (`smsCapViolation` beside `smsSegments`/`renderSms`),
    called by the notice refusal, the counters and the preview flag.
11. **Content half only** — plan counting, `applySendPolicy`, `sms_confirm_threshold` and fan-out
    untouched; the helper is the SP-FR-8 seam.
12. **Acceptance, amended for observe-first:** migration `0046` + schema-drift green; defaults
    round-trip and the 0/11 write refusals; over-cap warning tests (editor, composer, preview flag);
    the notice refusal follows a **raised** cap (hardcode-gone proof); `npm run verify` + `npm run
smoke`; spec reviewed before dispatch. Parks: both gates unless named, reviewer unavailability,
    §8 re-runs; enforcement itself parks behind its trigger above.

**Reviewer probe (2026-12-19).** Free opencode models probed: `opencode/deepseek-v4.1-flash-free` answered
`PROBE_OK 07fddac` (first rung live again). Free catalogue today also lists `muse-ember-1.1-free`,
`mimo-v2.6-flash-free`, `subq-savant-1.4-free`, `flint-v1.1-free`, `hy4-flash-free`, `iceman-free`,
`nemotron-3.5-super-vl-free`, `nemotron-3.5-lightning-free`, `big-pickle` (10 free models).

### Spec review (2026-12-19)

The amendment went through five passes on the probed free 1214 seat (independent of the parent author): REWORK (FR-31 control, wire naming, send-never-measures, helper, surfaces), REWORK (SP-FR-8 voice, enumeration, fallback, AC-64 alignment), REWORK (AC-105 live contradiction), then **ACCEPT** on db9e7a1; the reviewer P3 (restoring the reason editor screen-count statement) is applied in the approval commit. Pending the owner approval naming both gates.

### Owner approval (2026-12-19)

The owner approved the amendment naming **both §17 gates**: the `notification_defaults` migration
0046 and the defaults wire-contract change (`smsMaxSegments` read/write + regenerated
`openapi.json`). Observe-first stands: counters warn, template save/publish do not refuse, the
notice refusal reads the field. The worker dispatches on this approval; push/pr/merge wait on
separate words.

## Plan

Amend the notifications spec per amended Q7/Q4, review it on the next `reviewer-pro` rung (free
serving probed `PROBE_OK` 2026-12-19), and take the owner's explicit approval — naming **both §17 gates** (the
`notification_defaults` migration and the defaults wire-contract change) — before the worker
dispatches. Tier 2, attended, single worker.

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written.

gate-run 2026-12-18T13:01:25.385Z profile=fast steps=4/4 lines=4 bytes=916

Implementation slice (worker `ollama-cloud/deepseek-v4.1-flash:1017`, transplanted by the parent from
the publish tree where the dispatch had landed, then re-verified here): migration 0046 + Drizzle
mirror, `smsMaxSegments` wire field with absent-row fallback 3, `smsCapViolation` helper, both
hardcodes retired (notice refusal now reads the field), warning counters on editor/composer/reason
sample/preview with in-flight silence, fixtures updated. Red first (9 failures across root/UI lanes);
one pre-existing stale `scripts/smoke.mjs` publish call was fixed in-slice (0045 contract) so the
mandatory smoke gate could run. Parent `verify:fast` 4/4 after isolating two load timeouts
(`announce-once-migration`, `pgboss-schema`; both pass alone) and one re-run, and `npm run smoke`
PASS with 0046 applied:

gate-run 2026-12-19T13:26:41.682Z profile=fast steps=4/4 lines=4 bytes=881

## Acceptance

**ACCEPTED** — Tier 2 ACCEPT without blocking findings on `ceab135`. Parent `verify:fast` 4/4 and
`npm run smoke` PASS (0046 applied). Observe-first stands: the field and the warnings landed, the
save/publish refusal did not. This round is attended: push, PR and merge wait on the owner's separate
word. Six P3 notes are deferred to the backlog row `sms_max_segments P3s (Tier 2 review)`.

## Review

**Tier 2 — ACCEPT** on `ceab135` by the ollama 1214 rung. The free opencode rung probed PROBE_OK at
08:00 but refused the review dispatch (usage limit), so the paid serving ran it — the ranking's next
rung, recorded here. Spec axis: every criterion met with line evidence (migration, wire, counters,
hardcode retirement with the raised-cap proof, helper, mock sign-off). Six P3 notes, none blocking
(comment accuracy on the helper and two stale "never bounded" comments; the client defaults parser
should bound 1-10 rather than accept any finite number; two partial test mocks lack the field; the
preview rail line shows no cap though the block caption does). Backlogged.

Seat: consistent — reviewer `ollama-cloud/deepseek-v4.1-flash:1214` is independent of the worker
`ollama-cloud/deepseek-v4.1-flash:1017`.

## Mock sign-off

Folder: `C:\Users\skwar\source\repos\memberregistrations\mockups\notifications\`. No drawing was
re-cut this round: the counter cap/warning is a value-state inside the already-signed surfaces
below (layout, steps and previews unchanged); the over-cap warning styling itself is deferred
(coverage line). Signed states are the catalogue's recorded owner signatures.

| State                                                   | Version | Signed | sha256 (full)                                                      | Changed                                              |
| ------------------------------------------------------- | ------- | ------ | ------------------------------------------------------------------ | ---------------------------------------------------- |
| `mockups/notifications/39b-slot-wizard.png`             | —       | signed | `34a1fe986db662e55261626d755f8c0277effdcdaa318ffbc41e2a1b9d163df7` | slot counter states the cap and warns over it        |
| `mockups/notifications/46-template-slot-dialog-sms.png` | —       | signed | `582c50a65dd9121daa249876bb5ff1fd76d67807ed285a46302820270e51a752` | SMS pane counter against the cap                     |
| `mockups/notifications/51-change-reason-editor.png`     | v9      | signed | `026725de99384ec1a7d132b6e8215d683322e31a345527227c984b5c5bf8c5cb` | reason sample SMS count warns over the cap           |
| `mockups/notifications/29-notification-preview.png`     | —       | signed | `c3ae31d46cca2fd2ce592cd9cf36d62f326d2ce68f465b52bdf6092257b6e9ae` | preview flags when the range maximum exceeds the cap |

Mock coverage: claimed 4 · e2e-only 0 · deferred 1 · prose 0.

## Deviations

- The round opens on the owner's word "go on to sms_max_segments" (2026-12-18), selected by Q6 of the
  next-round-grill round.
