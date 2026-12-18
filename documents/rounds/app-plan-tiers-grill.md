# Round - app-plan-tiers-grill (three-tier subscription model for the app)

|                        |                                                                                                              |
| ---------------------- | ------------------------------------------------------------------------------------------------------------ |
| Status                 | CLOSED — subspec APPROVED by the owner (2026-12-18, seven-pass review); build rounds open separately per Q18 |
| Tier                   | 1 — pending grill (Q1 settles the tier and the scope)                                                        |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                                              |
| Base                   | `d234a4c`                                                                                                    |
| Review rounds          | 0                                                                                                            |
| Gate runs in parent    | 1                                                                                                            |
| Spec                   | new — this round designs it; the chosen shape lands in a subspec before any code                             |
| Workers                | `single`                                                                                                     |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                                      |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                            |

## Context

The owner proposed (2026-12-18) a **three-plan subscription model for the app**, using the
`sms_max_segments` idea (a defaults-held numeric limit enforced at gates) as the pattern:

- **Channel requests** — request + response counts limited per plan (outbound sends and inbound
  replies? API requests? — the grill settles what is counted).
- **Active members** — a cap on members the church can manage.
- **AI assistant** — agents allowed per plan: disabled, levels allowed (the assistant spec's stored
  levels are Quick / Thoughtful / Deep, `mr.assistant.level.v1` {1|2|3}), input/output limits.

Two collisions the design must handle:

1. **Naming.** "Subscription" already means member welfare cover in this product
   (`subscription_products`, `subscription_payments`, `subscription_claims` — migration 0015, the
   subscription read). A SaaS tier named "subscription" will confuse members, officers and code.
   Candidates: _plan_, _tier_, _package_, _quota profile_.
2. **Assistant flags already exist.** `VITE_ASSISTANT` and `ASSISTANT_ENABLED` (both off by default)
   gate every assistant surface; the level enum is a per-browser preference. A tier gate would sit
   above the feature flag, not replace it.

**Does it align with `sms_max_segments`?** (parent analysis for the grill) — same _enforcement
shape_ (a stored limit, refused at the gate), different _kind_:

| Limit         | `sms_max_segments`           | Tier limit                                                    |
| ------------- | ---------------------------- | ------------------------------------------------------------- |
| Value known   | at save/publish, per message | metered over time (counts), or live cardinality (members)     |
| State needed  | none (stateless check)       | usage counters/ledger, period window, reset semantics         |
| Refusal point | template save/publish        | member create/reactivate, send dispatch, assistant invocation |
| Failure race  | none                         | concurrent sends can overshoot between check and increment    |

So the pattern aligns; the machinery (metering, periods, overage policy, tier administration) is new.

Open design space the grill must settle: what a "plan" is (per-deployment config vs a billable
account — this is a single-church deployment today); who sets/changes the tier (admin only? payment?
manual for MVP?); the 3×limits matrix values; hard refuse vs warn vs overage; period definition and
reset; what counts as a channel request/response (SMS segments? messages? API calls? USSD sessions?);
AI in/out units (tokens? requests?); downgrade behaviour (existing members/AI history when lowered);
where limits live (defaults row vs plan-tiers table vs env); visibility (officer UI usage display);
and how this interacts with the release-readiness round's provider/secrets gates.

## Seats

| Seat        | Picked (local) | Window   | Class         | Candidate probed                                                                              | Basis                                                        |
| ----------- | -------------- | -------- | ------------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------ |
| grill-flash | 2026-12-18     | off-peak | `grill-flash` | free rung exhausted today (publish rung 1 FALLBACK) → `ollama-cloud/deepseek-v4.1-flash:1017` | Off-peak paid lead; free rung evidenced exhausted 2026-12-18 |

## Grill

Seat: `grill-flash` (`ollama-cloud/deepseek-v4.1-flash:1017`), skill `grilling` loaded via `grill-me`.
Owner answers; **yes** accepts the recommendation, a **no** needs the replacement it names. Nothing
below is settled.

### Facts checked before the round (my job, not the owner's)

The parent's alignment table is right in outline and wrong in one important way, so it is worth
correcting before the questions build on it.

- **`sms_max_segments` does not exist.** The defaults row has no such column
  (`src/db/migrations.ts:2343`), and no template-save path measures segments. The only enforced cap is
  a hardcoded `SMS_MAX_SEGMENTS = 3` in the change-notice path
  (`src/repos/notification-change-notices.ts:42`, refused at `:772`). So the "stored limit refused at
  gates" pattern the owner wants to copy is a **backlog intention** (`documents/backlog.md:200`), not
  built machinery: this round copies a design, not an implementation.
- **The table's "two kinds" are really three, and the member cap is not the metered kind.** Content
  caps are stateless per message; **a member cap is live cardinality** (`select count(*)` where
  `archived_at is null and purged_at is null`, `members` at `src/db/migrations.ts:34`); only channel and
  AI are metered over time. The three get different overage policies for that reason, not by taste.
- **The channel unit available today is a message, not a segment.** `notification_deliveries` is one row
  per `(instance_id, member_id, channel)`, status `pending|sending|sent|failed|skipped`, channels
  `email|sms|whatsapp` (`:2481`). No segment count is stored; the renderer measures it
  (`src/domain/notifications/render.ts`). Segment metering needs a new column.
- **There is no inbound channel except USSD, and USSD is disabled in production**
  (`src/config/env.ts:163`, `src/openapi.ts:1813`). An "inbound replies" count has nothing to count
  until USSD or free-text replies exist.
- **The assistant already has a metering shape, unbuilt.** The spec's R4 migration `0046_assistant` is
  specified as `assistant_usage` (officer, level, day → requests, tokens), with per-officer per-level
  rate limits and daily budgets, and a `200 { mode: 'palette', notice: 'quota_exhausted' }` degrade
  (`documents/specs/member-registrations-assistant.md` decisions 10 and 16). No assistant table exists
  in the tree yet. An AI tier cap is a **monthly sum over a table that is already designed**, not a
  fourth counter.
- **"Plan" is taken too.** Besides `subscriptions`/`subscription_*` (member welfare cover),
  `notification_plans` / `notification_plan_revisions` / `plan_not_in_force` already own the word; and
  `tier` already means a capability's confirmation level ("low-tier / high/typed tier",
  `member-registrations-assistant.md` AC-6). Both of the parent's first two candidates are contested.
- **The assistant is behind `VITE_ASSISTANT` + `ASSISTANT_ENABLED`, both off by default**
  (`src/config/env.ts`, spec §Feature flag). A tier gate sits above that flag; it cannot replace it.
- **A fresh database gets no tier row unless a migration seeds one**, and both drivers (PGlite in
  tests, `pg` on Neon) must see the same shape (AGENTS §12).

---

❓ **1.** - **Is the UI word "Plan" and the code noun `service_plan`?** Three candidates collide:
`subscription` is already member welfare cover (`subscriptions`, `subscription_products`,
`subscription_payments`, `subscription_claims`), `plan` is already a notification plan
(`notification_plans`, and the `409 plan_not_in_force` the composer raises), and `tier` already denotes
an action's confirmation level in the assistant. I recommend we keep the owner's word **in the UI**
("Plan", "Your Plan", "Upgrade Plan") and use **`service_plan`** as the code and spec noun, with a
glossary entry stating all three meanings side by side, and never shortening either collision in copy:
notification items stay "notification plan", welfare cover stays "subscription". `package` is rejected
(it reads as npm in this repo, where every round already discusses packages under §16).

➡️ Yes. UI "Plan", code `service_plan`, `subscription` untouched, `package` rejected.

Cost: two vocabularies for one concept (UI Plan, code service_plan) means a grep for "plan" still
returns notification plans, so every review must read the qualified name; and any later billing work
must be named "plan billing", never "subscription", which will read oddly to a church officer who
already sees subscriptions in the member record.

---

❓ **2.** - **Is a plan a seeded data row with one active selection, set only by the operator, with no
env var and no payment?** This is a single-church deployment (`notification_defaults` is a single row
keyed `id = 'church'`). I recommend: a `service_plans` table seeded by the migration with the three
rows and their limits as validated `jsonb`; a single-row `service_plan_settings` (`id = 'church'`,
`plan_id`, `changed_at`, `changed_by`) naming the active plan; a `service_plan_events` append-only row
per change (AGENTS §5); and **an operator CLI** (`npm run plan:set -- --plan standard`) as the only
writer, mirroring the officer-seeding CLI. A fresh database and every PGlite test get Standard from the
seed, not from an environment variable; payment, when it exists, becomes a second writer of the same
row and changes nothing downstream.

➡️ Yes. Seeded table + single-row selection + audited events, operator CLI only, no env var.

Cost: no self-service upgrade — an officer who wants more must ask the owner, and the CLI is a second
write path that needs its own test and its own refusal rules (an unknown plan id, a downgrade below the
current member count); a `jsonb` limits blob also means the matrix is data the type system cannot
check, so a boot-time Zod parse of every seeded row is mandatory or a typo ships as a live limit.

---

❓ **3.** - **Is this a Tier 1 design-only round, scoped to two limit kinds, with the AI column
designed but not built?** The build that follows carries a migration, a new read route and money-shaped
behaviour, so those rounds are Tier 2; this one writes a spec and nothing else. I recommend the design
round covers **active members and channel messages only**, and records the AI column as a matrix
column plus an enforcement rule that will not be exercised until `ASSISTANT_ENABLED` is on and
`assistant_usage` exists — otherwise the design waits on a table that is itself a parked round.

➡️ Yes. Tier 1 design round; members + channel in scope; AI column designed, not built.

Cost: the AI column is the part the owner is most likely to want to see working, so the round's
deliverable looks incomplete against the original three-plan framing; and when the assistant tables
land, a second spec amendment will be needed to wire the cap, which is a re-approval (§2).

---

❓ **4.** - **Is this the 3×limits matrix — these shapes and these example values?** Concrete proposal,
tunable in the spec before approval:

| Limit                        | Starter            | Standard              | Growth                  |
| ---------------------------- | ------------------ | --------------------- | ----------------------- |
| Active members               | 500                | 2,500                 | 10,000                  |
| Channel messages / month     | 2,000 out · 300 in | 12,000 out · 1,500 in | 50,000 out · 6,000 in   |
| AI levels                    | none               | Quick, Thoughtful     | Quick, Thoughtful, Deep |
| AI requests / month          | 0                  | 1,500                 | 6,000                   |
| AI max output tokens/request | —                  | 1,500                 | 4,000                   |

The member numbers bracket "a few thousand members" (`member-registrations-api.md:2249`) so today's
church sits on Standard with room; the channel numbers are sized from the product's own arithmetic
(2,500 members × four sends a month ≈ 10,000), which is the check that makes them meaningful rather
than round.

➡️ Yes. This matrix, with the values as the spec's starting numbers.

Cost: the numbers are guesses until one real month of usage exists, and an under-set Standard refuses a
Sunday announcement the first time it happens — so the first month will need either a generous headroom
or a manual grant, and every later retune is a migration plus a spec line.

---

❓ **5.** - **Does one outbound channel unit equal one delivered message, and one inbound unit one USSD
session?** Concretely: outbound counts when a `notification_deliveries` row reaches `sent` (skipped,
failed and pending do not count); inbound counts one completed USSD session, not one screen; assistant
requests are counted in the AI column and **never** in the channel column, so a request is never
double-charged. Segments are not the unit, because no segment count is stored and the renderer computes
it per body — metering segments would need a new column and a re-render at send time. The cost of
counting messages is that a long SMS costs one unit whether it is one segment or three.

➡️ Yes. One delivered message = one outbound unit; one USSD session = one inbound unit; assistant
requests stay in the AI column.

Cost: a church that writes long SMS gets more value per unit than one that writes short ones, so the
price does not track the actual carrier bill; and the moment the owner wants segment-accurate metering,
the delivery row needs a `segments` column and existing rows need a backfill story.

---

❓ **6.** - **Is the period a UTC calendar month, with no reset job?** The counter key is the month's
first day, stamped on the usage row at insert, so "this month's usage" is a `where period_start = …`
sum and nothing ever resets. UTC, because AGENTS §4 makes UTC the backend's calendar and allows no
per-series override here. A Lagos officer therefore sees the counter roll over at 01:00 local.

➡️ Yes. UTC calendar month, period key on the row, no reset job.

Cost: the roll-over happens an hour into the new month for the church, so a send in that hour counts
against the new month while it feels like the old one; and if the owner ever wants a church-timezone or
rolling window, every existing row needs a re-key.

---

❓ **7.** - **Is usage an append-only reservation that is reconciled on completion, not a mutable
counter?** A `service_usage` row per admitted unit-batch: `(plan_id, kind, period_start, instance_id,
quantity, status, created_at)`. At fan-out the row is inserted with the batch's recipient count; when
the instance finishes, one `update` rewrites `quantity` to the actual `sent` count. Refusals read
`sum(quantity)`. This is one row per send rather than one row per message, exact for batches, and it
gives the ledger AGENTS §5 wants, which a `usage_counters` table with `+=` does not.

➡️ Yes. Reservation row per batch, reconciled to actuals on completion, sums on read.

Cost: a crashed or cancelled instance leaves an inflated reservation until something reconciles it, so
the design needs a sweep (or a repair on read) or the church silently loses quota it never used; and two
tables that disagree (reservation vs `notification_deliveries` count) invite a reconciliation test that
must exist from day one.

---

❓ **8.** - **Is the overage policy hard refusal per kind, with one warning step?** Members: **refuse**
a create, import line, or unarchive that would exceed the cap, inside the write transaction, with copy
naming the cap and the two ways out (archive a member, or ask for a higher plan). Channel: warn at 80 %
in the UI, **refuse a new fan-out** at 100 % with the shortfall stated ("needs 2,400 units; 1,100
remain"), and never stop an already-admitted instance midway. AI: refuse the next model call and fall
to the palette with `quota_exhausted` (the degrade the assistant spec already defines). No silent
overage, no automatic top-up, no throttle-and-continue.

➡️ Yes. Hard refusal at the gate, one 80 % warning, admitted work always finishes.

Cost: a refusal at the exact moment an officer needs to announce a funeral is the worst possible
moment, and with no overage and no self-service upgrade the only remedy is a message to the owner —
which is honest but puts the parent's phone in the critical path of a church's communication.

---

❓ **9.** - **Are these the enforcement points, and this the only one that reads the plan?** Members:
`POST /v1/members`, the import commit, and unarchive/restore. Channel: the fan-out that creates
`notification_slot_instances` (plan publish, change notice, reminder materialisation) — **not** the
per-delivery worker. AI: `/v1/assistant/chat` before the model call. USSD: **not gated** while
`USSD_ENABLED` is false in production. All of them read one `Entitlements` port (current plan + usage
for a kind), so no route does its own arithmetic.

➡️ Yes. Those five points, one port, delivery worker and USSD excluded.

Cost: a single port in front of money-shaped behaviour will grow a cache and a lock before it is a
month old, and skipping the delivery worker means a batch admitted at 99 % is allowed to overshoot by
its own size, which a sharp officer will notice on the usage card.

---

❓ **10.** - **Is the member cap enforced under the settings-row lock, and the channel cap by
reservation — with no per-row check?** Members is a live count, so two concurrent creates can both pass
a plain read: the create transaction selects the `service_plan_settings` row `for update`, counts, and
inserts, and the import reuses the same path per batch. Channel and AI are metered, so the gate is
"insert the reservation, then compare the sum", which makes the race invisible to the officer (the
second caller sees the first's row) and can only overshoot when both callers are inside the same
millisecond before either commits.

➡️ Yes. Row lock for cardinality, insert-then-sum for metered kinds, no per-message check.

Cost: every member write now serialises on one row, so a large import holds the lock for its own
duration and a concurrent create queues behind it — acceptable at one church, wrong at ten; and the
metered race still has a window, so the spec must state a bounded, documented overshoot rather than
claim an exact cap.

---

❓ **11.** - **Does a downgrade freeze rather than delete, and honour in-flight work?** Members already
above the new cap keep every read, edit and send; creation and import are refused until the count is
under the cap (or the plan goes back up), and nobody is auto-archived. Scheduled instances already
admitted run to completion; new fan-outs are refused. An AI level above the plan becomes the level the
assistant treats as unconfigured — the existing `level_not_configured` copy, extended to say the plan
does not include it — so no transcript, no usage and no audit row is touched.

➡️ Yes. Freeze, never delete; admitted work finishes; plan-blocked level reuses
`level_not_configured`.

Cost: reusing `level_not_configured` makes an admin misconfiguration and a plan restriction
indistinguishable in the wire string, so the UI must fetch the plan to say the right sentence; and a
frozen register above its cap means a church can be stuck unable to add a member for a whole month
without understanding why, unless the copy is very good.

---

❓ **12.** - **Is there a read-only `#/admin/plan` screen showing plan and the three meters, with the
tier not editable there?** Not a card folded into the notification defaults editor (`/admin/defaults`
is about messages, not about the church's plan), and not a new navigation group: one Admin-section
page, plan name, three meters with "X of Y used this month", the reset date, and an "Ask for a higher
plan" line that states there is no self-service. It is read-only because Q2 makes the operator the only
writer.

➡️ Yes. One read-only `#/admin/plan` page, no editing, Admin section.

Cost: a new screen means a mock with signed states (AGENTS §14, mock-build) before the first commit,
and the screen exists to show numbers that, for a Starter church, are all well under their caps — a
page that says "nothing to do" every month.

---

❓ **13.** - **Does the plan gate sit above the assistant feature flag, and hide rather than disable?**
Order: `VITE_ASSISTANT`/`ASSISTANT_ENABLED` off → no assistant at all, no tier read. Flag on, plan
level set empty → no launcher, sidebar block, or chat entry, with no explanation of plans in the
assistant surface. Flag on, plan includes some levels → the level menu lists only the plan's levels,
and a saved `mr.assistant.level.v1` above the plan is shown as plan-blocked, not silently downgraded.

➡️ Yes. Flag first, plan second, hide the surface rather than show a padlock.

Cost: a Starter church never sees the assistant exists, so the upsell lives only on the plan page; and
a church that downgrades while an officer has Deep selected needs that stored preference to survive the
downgrade quietly, which is one more branch in a client the spec already calls closed.

---

❓ **14.** - **Are AI units counted from provider-reported usage, with no tokenizer dependency?** The
matrix's monthly AI limit counts **requests**, summed from `assistant_usage` over the month; the
per-request input/output token figures are a **clamp on the request and the response** measured from the
provider's own usage fields, not from a local tokenizer — a local one is a new dependency and a §16
gate, and a token estimate that disagrees with the bill is worse than no number. Oversize input is
refused before the call; oversize output is truncated at the cap.

➡️ Yes. Requests per month as the plan limit; tokens measured from the provider and clamped.

Cost: provider usage fields differ per vendor and one of them will omit a field, so the clamp degrades
to a character estimate on that path; and counting requests rather than tokens means a Deep month and a
Quick month cost the plan the same, which under-charges exactly the usage that costs the most.

---

❓ **15.** - **Does the plan add no environment variable, no secret, and no new release-readiness
gate?** The three cutover-relevant questions a tier could raise — is it configured, is it paid for, is
it enabled — are answered by a seeded row, so `.env.example`, the env schema's production checks and
`loadEnv` stay untouched, and the release-readiness round keeps its seven gates. A fresh database, a
PGlite test database and a restored backup all get Standard from the seed, and the plan row is included
in whatever the backup drill restores.

➡️ Yes. No env var, no secret, no new cutover gate; the seed carries the default.

Cost: without an env var an operator cannot set the plan before the app boots or vary it per
environment, so staging and production are both Standard until someone runs the CLI; and the backup
drill must be extended to prove the plan row restores, which is a line the release-readiness round did
not have.

---

❓ **16.** - **Does the plan _not_ subsume `sms_max_segments`, and does it count messages rather than
segments?** They are different policies over the same send: the segment cap is a content rule ("do not
write a three-part SMS") applied at template save, the plan cap is a spend rule ("do not send more this
month") applied at fan-out. Making the plan carry segments would put a spend limit into the editor's
save path and rebuild a check that does not exist yet; leaving them apart keeps the backlog row
(`backlog.md:200`) its own small round. What the plan round should do is **name the seam**: one helper
that both would call, so the eventual segment cap does not become a second measurement of the same
message.

➡️ Yes. Plan caps count messages; `sms_max_segments` stays a separate content cap and its backlog row
stays open.

Cost: an SMS-heavy month on Standard can cost the operator well over what a 12,000-message allowance
suggests, and the two rules will be explained to officers in two different places, so "why was my
template refused" and "why was my send refused" have different answers.

---

❓ **17.** - **Is the plan per deployment, with no tenant column and no per-officer allowance?** One row,
one church, no `church_id`; every authenticated officer sees the same plan and the same meters, which
matches V2's no-per-officer-authorization model. Multi-church SaaS, when it exists, is a new column and
a new key, not a design constraint today.

➡️ Yes. One plan per deployment; no tenant column; no per-officer allowance.

Cost: the first hosted second church touches the same tables the plan reads, so the retrofit is a
key change across usage, settings and events rather than an addition; and until then a per-officer AI
daily budget (which the assistant spec already has) is the only thing stopping one officer from burning
the church's whole month.

---

❓ **18.** - **Does the design round close on a reviewed subspec, parking every build?** Evidence that
closes it: `documents/specs/member-registrations-service-plans.md` (name follows Q1) carrying the
matrix, the three limit kinds with their policies, the port and its five gates, the reservation and
lock rules, the downgrade rules, the plan page's states, and FR/AC ids; the `reviewer-pro` seat reading
the exact text (1214 first, `0813` second); the owner's explicit approval; and a `## Plan` naming the
build order — **members and the plan page first, channel metering second, AI last**. Parks, each
named: the `service_*` migration (§17 hard gate), the new read route and its OpenAPI snapshot
(wire-contract change), the `assistant_usage` wiring (waits for the assistant's R4), and any payment
integration.

➡️ Yes. Spec + reviewer + owner approval closes it; the migration, the read route, the AI wiring and
payments each park behind their own gate.

Cost: the first build round cannot then be a single round — it is at least three, each with its own
migration or wire step and its own owner gate — so the plan ships in pieces and the matrix is visible
to officers before the channel meter that most needs it exists; and if the AI column is approved but
built last, a church on Standard sees a plan page promising an assistant it cannot yet have.

---

### Owner answers (2026-12-18)

The owner answered **all yes for Q1-Q18 except Q4, which is amended: add a Free tier** (four tiers:
Free, Starter, Standard, Growth). Settled, in the round's order:

1. **Naming:** UI "Plan", code/spec noun `service_plan`; `subscription` stays member welfare cover;
   `package` rejected; a glossary entry states all three meanings.
2. **What a plan is:** seeded `service_plans` rows (validated `jsonb` limits) + single-row
   `service_plan_settings` (`id='church'`) + append-only `service_plan_events`; operator CLI
   (`plan:set`) is the only writer; no env var, no payment.
3. **This round is Tier 1 design-only:** members + channel in scope; the AI column is designed, not
   built (wiring waits for `ASSISTANT_ENABLED` and `assistant_usage`).
4. **Matrix, amended to four tiers.** Free row added by the owner; its values are the parent's proposal
   inside that direction, tunable at spec approval: Free 100 members / 500 out · 100 in / no AI;
   Starter 500 / 2,000 · 300 / no AI; Standard 2,500 / 12,000 · 1,500 / Quick+Thoughtful, 1,500
   requests, 1,500-token clamp; Growth 10,000 / 50,000 · 6,000 / all levels, 6,000 requests,
   4,000-token clamp.
5. **Units:** one delivered message = 1 outbound; one completed USSD session = 1 inbound; assistant
   requests count only in the AI column, never double-charged.
6. **Period:** UTC calendar month, period stamped on the row, no reset job.
7. **Ledger:** append-only reservation per batch, reconciled to actuals on completion, sums on read.
8. **Overage:** hard refusal at the gate per kind, one 80% warning, admitted work always finishes.
9. **Enforcement:** member create/import/unarchive; fan-out (not the delivery worker); assistant chat
   before the model call; USSD ungated while disabled. One `Entitlements` port.
10. **Races:** member cap under the settings-row lock; metered kinds by insert-reservation-then-sum;
    bounded documented overshoot stated in the spec.
11. **Downgrade:** freeze, never delete; admitted work finishes; plan-blocked AI level reuses
    `level_not_configured` copy.
12. **Visibility:** read-only `#/admin/plan` page with the three meters; tier not editable there.
13. **Assistant order:** feature flag first, plan second; surface hidden (no padlock) when the plan
    allows no level; saved level above plan shown as plan-blocked, never silently downgraded.
14. **AI units:** monthly requests summed from `assistant_usage`; tokens are a per-request clamp from
    provider-reported usage, no local tokenizer.
15. **No env var, no secret, no new cutover gate;** the seed carries Standard; the plan row rides the
    backup drill.
16. **`sms_max_segments` stays separate** — a content cap at template save; the plan counts messages
    at fan-out; one shared measurement seam is named so the segment cap is not a second measurement.
17. **Per deployment:** one row, one church, no tenant column, no per-officer allowance.
18. **Closure on a reviewed subspec** (`member-registrations-service-plans.md`) + reviewer + owner
    approval; build order members+page, channel meter, AI; migration, wire route, AI wiring and
    payments each park behind their own gate.

### Spec review (2026-12-18)

`member-registrations-service-plans.md` went through five passes on the ollama 1214 seat (free serving
exhausted today; independent of the parent author): REWORK (reservation/reconciliation lifecycle,
materialisation-vs-fan-out conflation, AI clamp, mid-month plan changes), REWORK (banner lag, AC
splice), REWORK (refusal left its reservation behind; admission before inbox writes; token columns;
row semantics), REWORK (zero-row vacuous eligibility after a crash; instance_ref and plan_id
wording), then **ACCEPT** on `279b6b7`. Pending the owner's explicit approval; no build round opens
before it.

**Delta passes (owner amendments 2026-12-18):** limited AI in Free + AI from Starter, then per-channel
monthly limits (SMS/email/WhatsApp/USSD separately). Two further REWORK rounds on the same seat
(per-channel reconciliation and adjustments, USSD session-start admission, zero-projection fan-out,
caps-equal-seed AC, USSD generation lifecycle), then **ACCEPT** on `74add30`. The matrix below is the
amended one awaiting the owner's approval.

## Plan

Write `documents/specs/member-registrations-service-plans.md` from the settled answers, review it on
the next `reviewer-pro` rung (free serving exhausted today; off-peak paid 1214 on ollama-cloud), and
take the owner's explicit approval before any build round opens. This selection round then closes; the
build rounds (members+page, channel meter, AI) open separately under their own gates (Q18).

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written. The first run
lost `announce-once-migration` to its 15 s timeout under load; the single re-run passed 4/4
(§8: one automatic re-run spent, recorded here).

gate-run 2026-12-18T09:45:58.676Z profile=fast steps=4/4 lines=4 bytes=913

## Acceptance

**ACCEPTED / CLOSED.** The grill answered all Q1-Q18 (Q4 amended: Free plan added; later the owner
added limited AI in Free + AI from Starter and per-channel monthly limits). The subspec
`member-registrations-service-plans.md` passed a seven-pass review on the ollama 1214 seat
(free serving exhausted that day) and the owner approved the amended matrix on 2026-12-18. This
design round writes no code; the build rounds open separately under their own gates (migration,
wire route, AI wiring, payments), each with the owner's verbs.

## Review

Seat: consistent — the §1b spec review ran on the ollama 1214 serving, independent of the parent author of the subspec.

## Deviations

- The round opens on the owner's proposal (2026-12-18). No code is written until the frontier is empty
  and the owner approves the resulting spec.
