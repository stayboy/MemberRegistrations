# Spec - Service plans (app plans, limits and metering)

**Status:** **APPROVED 2026-12-18 by the owner** ("Approve (Recommended)") after a seven-pass spec review on
the ollama 1214 seat, the owner's matrix amendments (limited AI in Free, AI from Starter, per-channel
limits for SMS/email/WhatsApp/USSD) and two delta review passes. No approval authorises a commit
(AGENTS §9); the migration, the read route, the AI wiring and any payment integration each park
behind their own gate. Designed 2026-12-18 from the
`app-plan-tiers-grill` round (owner: all yes Q1-Q18, Q4 amended to add a Free plan). No code is
authorised by this text until the owner approves it; the migration, the read route, the AI wiring and
any payment integration each park behind their own gate (see Delivery rounds).

**Naming (glossary, normative).** Every collision is named in full, never shortened:

- **service plan** — this spec: the app plan a deployment runs under. The UI says "Plan" ("Your
  Plan"); code and spec say `service_plan`.
- **subscription** / **subscription_coverage** — member welfare cover (`subscription_products`,
  `subscription_payments`, `subscription_claims`), unchanged by this spec.
- **notification plan**, **notification plan revision**, **notification slot instance** — the
  notifications aggregates (`notification_plans`, `plan_not_in_force`), unchanged by this spec.
- **tier** alone belongs to the assistant's confirmation levels and is not used here. `package` is
  rejected (it reads as npm under AGENTS §16).

## Problem

A single-church deployment today has no notion of allowance: members are unbounded, outbound sends are
unbounded (the preview segment counter is limit-free, FR-57), and the assistant — when its flag is
ever on — has per-officer daily budgets in its own spec but no deployment ceiling. The owner wants a
four-plan model in the enforcement shape of `sms_max_segments`: a stored limit, refused at the gate.
That shape aligns; the machinery does not exist and differs per limit kind (below). Note
`sms_max_segments` itself is today only a hardcoded `SMS_MAX_SEGMENTS = 3` in the change-notice path
plus a backlog goal — no defaults field, no save-time enforcement (SP-FR-8).

## The matrix (SP-FR-1)

The active plan is one seeded row. Limits are data (`jsonb`), validated by Zod at boot
(`src/domain/service-plans.ts`, shared by boot and the CLI); an invalid seeded row fails boot
rather than shipping as a live limit.

| Limit                          | Free  | Starter           | Standard          | Growth                  |
| ------------------------------ | ----- | ----------------- | ----------------- | ----------------------- |
| Active members                 | 100   | 500               | 2,500             | 10,000                  |
| SMS sends / month              | 500   | 2,000             | 12,000            | 50,000                  |
| Email sends / month            | 2,000 | 10,000            | 50,000            | 250,000                 |
| WhatsApp sends / month         | 100   | 500               | 2,500             | 10,000                  |
| USSD sessions / month          | 100   | 500               | 2,500             | 10,000                  |
| AI levels allowed              | Quick | Quick, Thoughtful | Quick, Thoughtful | Quick, Thoughtful, Deep |
| AI requests / month            | 100   | 500               | 1,500             | 6,000                   |
| AI max output tokens / request | 500   | 1,500             | 1,500             | 4,000                   |

Values are starting numbers (owner-tunable at approval); Standard is sized so today's church
("a few thousand members") sits on it with headroom. A fresh database and every PGlite test database
are seeded to **Standard** by migration — never by environment variable.

## Data model (SP-FR-2)

- `service_plans` — `id` text primary key (`free`, `starter`, `standard`, `growth`), `label`,
  `limits` jsonb. Seeded by the migration; rows are never edited by hand (a retune is a migration).
- `service_plan_settings` — single row `id = 'church'`, `plan_id` references `service_plans`,
  `changed_at`, `changed_by`. The one active selection.
- `service_plan_events` — append-only: `id`, `from_plan_id` (nullable), `to_plan_id`,
  `changed_at`, `changed_by`, `note`. One row per change (AGENTS §5). The seed change writes one
  event (`from_plan_id` null, note `seed`).
- `service_usage` — a reservation ledger: `id`, `plan_id`, `kind`
  (`channel_out` | `channel_in` | `ai_requests`), `channel` (`sms` | `email` | `whatsapp` |
  `ussd`; required on channel rows, null on `ai_requests` rows), `period_start` date (UTC month
  first day),
  `instance_ref` text (the fan-out instance id, the assistant request id, or — for `channel_in` —
  `<session id>#<generation>`, per kind), `quantity` integer,
  `status` (`reserved` | `final`), `adjustment` boolean, `created_at`, `finalized_at`.
  Rows are insert-only except for **one finalisation update** (`quantity`/`status`/`finalized_at`);
  final rows are immutable. Later corrections (retry/replay arrivals, SP-FR-4) are new `final`
  adjustment rows. `plan_id` records the plan **at admission** on reservation rows, and
  the plan active at adjustment on adjustment rows; period sums (SP-FR-3) include
  every row for the kind and period regardless of `plan_id`, so a mid-month plan change never
  grants fresh quota. A partial unique index guarantees at most one non-adjustment reservation per
  (`kind`, `channel`, `instance_ref`).

The only writer of the selection is the operator CLI (`npm run plan:set -- --plan <id> [--by
<name>] [--note <text>]`), mirroring the officer-seeding CLI and importing the same validator from
`src/domain/service-plans.ts`: it refuses an unknown plan id (writing nothing), writes the settings
row under lock, appends the event (`changed_by` from `--by`, defaulting to the OS user), and prints
the resulting meters. A downgrade below the current active-member count is **allowed** (freeze
semantics, SP-FR-6 — Q11 supersedes any CLI refusal reading) but the CLI prints the overage; the
only refusal is an unknown plan. No route writes the selection; no env var carries it; payment,
when it exists, becomes a second writer of the same row.

Both drivers (PGlite in tests, `pg` in production — AGENTS §12) must pass the same repository tests
against this schema.

## Limit kinds and units (SP-FR-3)

Three kinds, three enforcement shapes — they are not interchangeable:

1. **Active members** — live cardinality: count of members where `archived_at is null and
purged_at is null`. Not metered; there is nothing to sum.
2. **Channel messages, per channel** — metered per UTC calendar month **separately for SMS,
   email, WhatsApp and USSD**, because their charging differs (owner direction, 2026-12-18): SMS is
   billed per segment by carriers, WhatsApp per template message/conversation, USSD per session, and
   email is near-free at volume, so one pooled allowance would misprice every channel. One outbound
   unit = one `notification_deliveries` row reaching `sent` **on that channel**
   (pending/sending/failed/skipped do not count); a long SMS still costs one unit on its channel
   (segments are not metered — SP-FR-8). One inbound unit = one completed USSD session (admitted at start with a reserved row;
   finalised 0 if it expires without completion) on the
   `ussd` channel (designed-not-built alongside AI: the writer is defined here — session-start
   admission inserts one `reserved` `channel_in` row with `channel = 'ussd'`, `instance_ref` = `<session id>#<generation>`, quantity 1, finalised to 1 on completion or 0 on expiry without completion —
   but USSD is disabled in
   production today, so nothing writes it until USSD returns; the USSD monthly cap then gates
   session start per SP-FR-4, active only once this writer exists, never on the `USSD_ENABLED` flag
   alone). The writer build must persist completion on the session row (today `ussd_sessions`
   stores no completion state and `done` exists only as a render result): a session finalises 1
   when its persisted completion is recorded, and the worker-tick sweep finalises 0 for reserved
   rows whose session has expired uncompleted — the same hourly tick as fan-out reconciliation.
   `resetSession` reuse: an expired session id is never re-admitted under the same `instance_ref`;
   the writer stamps a fresh generation per admission (`<session id>#<generation>`):
   `ussd_sessions` carries a persisted `generation` integer starting at 1; admission uses the
   session's current generation; a reset/reopen atomically increments it **before** admitting, so
   a restart or concurrent reset cannot reuse a ref; retries of the same logical session reuse the
   same ref; only a reset/new logical session advances the generation; completion/expiry
   finalisation targets that generation's reserved row. The partial unique index therefore never
   collides with a final row. Assistant requests are never counted here.
3. **AI requests** — metered per UTC calendar month in `service_usage` (`ai_requests` rows, one per
   admitted model call, inserted at admission per SP-FR-4 and finalised on completion: quantity 1
   for a completed call, 0 for a provider failure). The assistant spec's `assistant_usage`
   (officer, level, day → requests, tokens) remains the per-officer detail record and arrives with
   the assistant's R4; the plan meter sums `service_usage`, never `assistant_usage`, so there is one
   counter per kind. Splitting that `tokens` figure into input/output columns is an explicit
   follow-up migration carried by the assistant R5 round (recorded in the assistant spec then), not
   assumed here.

The month key is stamped on the usage row at insert (`period_start` = first day of the UTC month);
"this month" is a sum over that key across all `plan_id` values. Nothing resets — there is no reset
job.

## Enforcement (SP-FR-4)

One `Entitlements` port is the only reader: current plan, limits for a kind, usage for a period.
No route does its own arithmetic. Enforcement points, exhaustively:

- **Members:** `POST /v1/members`, the import commit, and member unarchive/restore — refused inside
  the write transaction when the creation would exceed the cap, with copy naming the cap and the two
  ways out (archive a member, or ask for a higher plan).
- **Channel, per channel:** admission inside fan-out (`fanOutInstance`), in this order:
  suppression check, claim (`scheduled`/`fanning_out` → `fanning_out`; the claim is idempotent on
  retry), recipient resolution, then derive the slot payload / notice-WhatsApp flag the projection
  needs, then admission — insert one reservation **per projected channel** (the partial unique index
  makes a racing second claim reuse the same rows), compare each channel's period sum, and only then
  write inbox (`notification_messages`) and delivery rows. A refusal creates neither inbox messages
  nor delivery rows. Materialisation (`materialisePublished`, publish) creates `scheduled` instances
  without resolving recipients and is **not** a gate. "Admitted" means
  `reserved` `service_usage` rows exist for the instance — never merely `scheduled` — **or** the
  projection is zero (an inbox-only payload carrying no delivery channel): such a fan-out is
  admitted with no channel reservations and still writes its inbox rows. Each channel's reservation quantity is the
  projected delivery-row count **for that channel**: resolved recipients when fan-out will insert a
  non-skipped row on it — for slot kinds, the payload's channel keys intersected with
  `email|sms|whatsapp` (the inbox-only `ussd` key never counts); for change notices, email and
  SMS plus WhatsApp when a WhatsApp template is bound. If **any** channel's projection exceeds its
  remaining allowance the fan-out is refused in that same transaction: every just-inserted
  reservation row for this admission is **deleted** and the claim is **released back to
  `scheduled`**, atomically, leaving no `service_usage` rows behind (so the partial unique index
  never blocks a later retry from re-admitting cleanly), stating the shortfall per channel ("SMS
  needs 2,400 units; 1,100 remain"). An admitted instance always runs to completion. Slot-less **trigger instances** from the occurrence-media
  spec (2026-12-23) — kinds `occurrence_opened`, `activity_start`, `media_posted` — are admitted by this
  same fan-out admission: a refusal records `plan_allowance` on the trigger instance while the trigger
  source fact stands and writes no inbox or delivery rows; existing plan slots obey the same refusal.
- **AI:** `/v1/assistant/chat` before the model call (assistant R5, SP-FR-7) — refused into the
  assistant spec's existing degrade (`200 { mode: 'palette', notice: 'quota_exhausted' }`).
- **USSD:** when the `channel_in` writer exists (USSD returned), a new session is admitted by
  inserting its reserved row (`instance_ref` = `<session id>#<generation>`) only while the month's `ussd` sessions (reserved + final) are under
  the plan cap — refused at session start otherwise; concurrent in-flight sessions count through
  their reserved rows. Until the writer exists nothing is gated, whatever `USSD_ENABLED` says,
  and the meter stays `not_built` (SP-FR-5).

**Overage policy is hard refusal at the gate** for every kind, with one warning step: usage at or
above 80% of a metered cap is shown on the plan page (SP-FR-5) and on the sending surfaces (the
event page's notification-plan Send controls and the change-notice composer). No silent overage, no
automatic top-up, no throttle-and-continue.

**Races.** The member cap is enforced under the `service_plan_settings` row lock (`select ... for
update`, count, insert in one transaction; import reuses the same path per batch). Metered kinds
admit by inserting the reservation row first, then comparing the period sum — the second caller sees
the first's row. A bounded overshoot inside one concurrently-committing pair of admissions is
documented behaviour, never claimed exact.

**Reconciliation, per channel reservation.** Each channel reservation finalises on its own
channel's delivery rows. Eligibility needs **both** halves for that reservation, never instance
status alone (`fanOutInstance` sets instance `sent` when delivery rows are created, before any
send completes): fan-out creation has completed — instance status `sent`/`failed`/`cancelled`, or
`cancellation_code` set — **and** every delivery row **for that instance and that reservation's
channel** is terminal (`sent`/`failed`/`skipped`). Finalisation rewrites that row's `quantity` to
that channel's actual `sent` count. A `fanning_out` instance with zero delivery rows on a channel
(a crash between admission and the first write) is **not** eligible on that channel: its
reservation stays `reserved` at face value until a retry completes fan-out or the instance
cancels; the zero-row cancelled case (`cancellation_code` set, no deliveries on that channel)
finalises to 0, including a `fanning_out` instance left behind by `sweepOccurrenceCancelled`.
The delivery worker finalises on the last terminal transition for the channel; a worker-tick
sweep (hourly) finalises any reservation eligible-but-`reserved` for over one hour. Reservations
of non-terminal channels count at face value. Terminality is explicit: instance `sent` is **not**
terminal for this ledger.

**Retry and replay.** A retried delivery (`failed` → `pending`) or a replayed delivery (new row with
`replay_of`) that later reaches `sent` after its instance reservation finalised is charged by a new
`final` adjustment row (`quantity` 1, same `instance_ref`, `channel` = the delivery's channel,
`period_start` = the month the delivery
reaches `sent`, `plan_id` = the plan active at that moment), inserted at that transition — the
finalised reservation itself never changes. A replay that fails charges nothing.

## Visibility (SP-FR-5)

One read-only Admin page, `#/admin/plan` (a route-table row added to
`member-registrations-ui.md`): plan name, the meters, the reset date (first day of next UTC month),
and an "Ask for a higher plan" line stating there is no self-service. The plan is not editable
there (SP-FR-2: the operator CLI is the only writer). The page is not folded into the notification
defaults editor, which is about messages, not the plan.

The read route is `GET /v1/service-plan` (**wire gate**, Delivery rounds), answering:

```jsonc
{
  "plan": { "id": "standard", "label": "Standard" },
  "limits": {/* the seeded row's validated limits */},
  "meters": {
    "members": { "active": 0, "cap": 2500, "overCap": false },
    "channels": {
      "sms": { "used": 0, "cap": 12000, "periodStart": "2026-12-01", "warn": false },
      "email": { "used": 0, "cap": 50000, "periodStart": "2026-12-01", "warn": false },
      "whatsapp": { "used": 0, "cap": 2500, "periodStart": "2026-12-01", "warn": false },
      "ussd": {
        "used": 0,
        "cap": 2500,
        "periodStart": "2026-12-01",
        "warn": false,
        "state": "not_built",
      },
    },
    "ai": {
      "state": "not_built",
      "requestsUsed": 0,
      "requestsCap": 1500,
      "warn": false,
      "levelsAllowed": ["quick", "thoughtful"],
    },
  },
}
```

`warn` is `used >= 80% of cap` (every cap in the response is the active seeded row's value,
SP-AC-11; AI `warn` present from the first active build; `false` while
`not_built`); `overCap` is `active > cap` (the frozen state after a downgrade or an over-cap seed,
SP-FR-6); `ai.state` is `not_built` until the assistant chat path exists (R5, SP-FR-7), then
`active`. Loading and error states are page-local query states with no counts claimed on failure,
following the house pattern.

## Downgrade and seed edges (SP-FR-6)

Freeze, never delete. Members already above a lowered cap keep every read, edit and send; creation,
import and unarchive are refused until the count is under the cap or the plan rises. Scheduled
instances already admitted run to completion; new fan-outs are refused. An AI level above the plan
behaves as unconfigured-but-plan-blocked (SP-FR-7). No member, transcript, usage or audit row is
deleted or rewritten by a plan change.

The seed migration **never refuses**: on a database whose active members already exceed Standard's
2,500, it still seeds Standard and the deployment starts frozen/over-cap (SP-AC-9), exactly as a
downgrade leaves it.

## Assistant interplay (SP-FR-7) — designed, not built

Order of gates: `VITE_ASSISTANT` / `ASSISTANT_ENABLED` off → no assistant surface exists and the plan
is never read. Flag on, plan allows no level → no launcher, sidebar block or chat entry (hidden, not
padlocked). Flag on, plan allows some levels → the level menu lists only the plan's levels; a saved
`mr.assistant.level.v1` above the plan is shown with the existing `level_not_configured` notice
extended to name the plan (no new wire code), never silently downgraded.

AI units: the monthly limit counts **requests** in `service_usage` (SP-FR-3). The output clamp is a
**provider request parameter** (the plan's max-output-tokens value is sent as the provider's output
limit, e.g. `max_tokens`), enforced by the provider during generation — never by measuring usage
afterwards. There is no input-token plan limit and no pre-call refusal: input/output tokens are
recorded from provider-reported usage for audit. `assistant_usage` as specified by the assistant
spec (officer, level, day → requests, tokens) needs the input/output token split for that audit; the
split lands as an explicit follow-up migration in the assistant R5 round (which otherwise names
no migration), recorded in the assistant spec at that time and **not** made here. This column is enforced only when
the assistant chat path exists (R5 — R4 supplies the tables and explicitly builds no model call);
until then `ai.state` stays `not_built` and the matrix values stand as design.

## `sms_max_segments` seam (SP-FR-8)

The plan does **not** subsume `sms_max_segments`. They are different policies over the same send: the
segment cap is a content rule (template save/publish), the plan cap a spend rule (fan-out). The plan
counts messages, not segments. The segment cap is specified observe-first (2026-12-19: field default 3, bounds 1-10, counters
warn, no save/publish refusal; the notice hardcode is retired by that round) and lands with its
round; enforcement is deferred behind a named later round. The seam is `smsCapViolation` once it lands, so a message is never measured twice by two definitions. The
`sms_max_segments` backlog row tracks the deferred enforcement round.

## Deployment scope (SP-FR-9)

One plan per deployment: a single settings row keyed `id = 'church'`, no tenant column, no
per-officer allowance (matching V2's no-per-officer-authorization model). Every authenticated officer
sees the same plan and meters. Multi-church hosting, when it exists, is a new key — a later spec,
not a constraint today.

## Acceptance criteria

- **SP-AC-1 (seed):** Given a fresh database, When it migrates, Then four plan rows exist, the active
  plan is Standard, one seed event exists, and an invalid seeded limits blob fails boot validation
  in `src/domain/service-plans.ts`.
- **SP-AC-2 (member cap):** Given the cap reached, When a member is created, imported or unarchived,
  Then the write is refused naming the cap; concurrent creates cannot both pass (row lock).
- **SP-AC-3 (channel meter):** Given a fan-out about to create deliveries, When admission happens,
  Then one reservation exists per projected channel for that channel's projected delivery-row count;
  on completion each quantity equals that channel's `sent` count; at 100% on any channel a new
  fan-out is refused with that channel's shortfall, its reservations deleted and claim released
  back to `scheduled`, and no inbox or delivery row created; at 80% on a channel its warning shows.
- **SP-AC-4 (period):** Given usage in two UTC months and a mid-month plan change, Then each month
  sums only its own rows across all plan ids, the change grants no fresh quota, and no reset job
  exists.
- **SP-AC-5 (downgrade):** Given members above a lowered cap, When reads/edits/sends continue and a
  create is attempted, Then the reads succeed and the create is refused; nothing is auto-archived.
- **SP-AC-6 (plan page):** Given any plan, Then `#/admin/plan` shows the plan, the member count,
  the per-channel meters (SMS, email, WhatsApp; USSD `not_built` until USSD returns), the reset date and the
  over-cap state when frozen, and offers no edit control; a failed read claims no counts.
- **SP-AC-7 (AI, parked until R5):** Given flag on and a plan allowing Quick only, When Deep is
  selected, Then the surface shows the plan-blocked `level_not_configured` copy and no model call is
  made; the output clamp travels as the provider request parameter, and no pre-call input refusal
  exists.
- **SP-AC-8 (CLI):** Given an operator, When `plan:set` names an unknown plan, Then it refuses and
  writes nothing; a valid change (including a downgrade below the current count, which prints the
  overage) appends exactly one event row with from/to plans, actor and note.
- **SP-AC-9 (over-cap seed):** Given a database already above 2,500 active members, When the seed
  migration runs, Then it succeeds, Standard is active, creates are refused, and the plan page shows
  the frozen over-cap state.
- **SP-AC-10 (retry/replay):** Given a finalised reservation, When a retried or replayed delivery
  later reaches `sent`, Then exactly one final adjustment row (+1, on the delivery's channel) is appended for that transition
  and the original reservation is unchanged; a replay that fails appends nothing.
- **SP-AC-11 (caps equal the seed):** Given the seeded Standard row, When `GET /v1/service-plan`
  answers, Then every cap in the response equals the active seeded row's limits (a stale hard-coded
  cap in the wire snapshot fails this test).
- **SP-AC-12 (USSD lifecycle, when the writer lands):** Given a session admitted then expired
  uncompleted, When the sweep runs, Then its reserved row finalises to 0; a reset/reopened session
  admits under a fresh `<session id>#<generation>` ref (generation persisted on the session row,
  incremented atomically on reset/reopen) and never collides with the final row; a restart or
  concurrent reset cannot produce two admissions with the same ref, and a retried frame of the same
  logical session reuses its ref.

## Delivery rounds and parks

Build order, each round separately gated:

1. **Members + plan page** — the `service_*` migration (**migration gate, §17**), the member-cap
   enforcement under lock, the CLI, and the read route + page (**wire-contract gate**: new route and
   its OpenAPI snapshot; `member-registrations-ui.md` route-table amendment).
2. **Channel metering** — `service_usage` reservations at fan-out admission, terminal-transition
   reconciliation plus the sweep, shortfall refusals, retry/replay adjustments.
3. **AI wiring** — waits for the assistant R5 chat path (R4 supplies `assistant_usage` only);
   `ai_requests` reservations, provider-parameter clamp, and the assistant-spec token-column
   amendment.

Parked behind their own gates, never folded in silently: the migration itself, the new read route,
the AI wiring, the `channel_in` writer (until USSD returns), and any payment integration (a payment
writer of the same settings row, named "plan billing", never "subscription").
