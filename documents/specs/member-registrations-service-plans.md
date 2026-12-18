# Spec - Service plans (app tiers, limits and metering)

**Status:** **PENDING reviewer seat and owner approval.** Designed 2026-12-18 from the
`app-plan-tiers-grill` round (owner: all yes Q1-Q18, Q4 amended to add a Free tier). No code is
authorised by this text until the owner approves it; the migration, the read route, the AI wiring and
any payment integration each park behind their own gate (see Delivery rounds).

**Naming (glossary, normative).** Every collision is named in full, never shortened:

- **service plan** — this spec: the app tier a deployment runs under. The UI says "Plan" ("Your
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
three-plan model, amended to four tiers with a Free tier, in the enforcement shape of
`sms_max_segments`: a stored limit, refused at the gate. That shape aligns; the machinery does not
exist and differs per limit kind (below). Note `sms_max_segments` itself is today only a hardcoded
`SMS_MAX_SEGMENTS = 3` in the change-notice path plus a backlog goal — no defaults field, no
save-time enforcement (SP-FR-8).

## The matrix (SP-FR-1)

The active plan is one seeded row. Limits are data (`jsonb`), validated by Zod at boot
(`src/domain/service-plans.ts`, shared by boot and the CLI); an invalid seeded row fails boot
rather than shipping as a live limit.

| Limit                               | Free      | Starter     | Standard          | Growth                  |
| ----------------------------------- | --------- | ----------- | ----------------- | ----------------------- |
| Active members                      | 100       | 500         | 2,500             | 10,000                  |
| Channel messages / month (out · in) | 500 · 100 | 2,000 · 300 | 12,000 · 1,500    | 50,000 · 6,000          |
| AI levels allowed                   | none      | none        | Quick, Thoughtful | Quick, Thoughtful, Deep |
| AI requests / month                 | 0         | 0           | 1,500             | 6,000                   |
| AI max output tokens / request      | —         | —           | 1,500             | 4,000                   |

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
- `service_usage` — append-only reservations: `id`, `plan_id`, `kind`
  (`channel_out` | `channel_in` | `ai_requests`), `period_start` date (UTC month first day),
  `instance_ref` (the fan-out instance or assistant request), `quantity` integer,
  `status` (`reserved` | `final`), `created_at`, `finalized_at`. `plan_id` records the plan **at
  admission only**; period sums (SP-FR-3) include every row for the kind and period regardless of
  `plan_id`, so a mid-month plan change never grants fresh quota.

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
2. **Channel messages** — metered per UTC calendar month. One outbound unit = one
   `notification_deliveries` row reaching `sent` (pending/sending/failed/skipped do not count). One
   inbound unit = one completed USSD session (designed-not-built alongside AI: the writer is defined
   here — a completed USSD session inserts one `channel_in` row — but USSD is disabled in
   production today, so nothing writes it until USSD returns). Assistant requests are never counted
   here. Segments are not the unit (no segment count is stored; see SP-FR-8).
3. **AI requests** — metered per UTC calendar month in `service_usage` (`ai_requests` rows, one per
   admitted model call, inserted at admission per SP-FR-4). The assistant spec's `assistant_usage`
   (officer, level, day → requests, tokens) remains the per-officer detail record; the plan meter
   sums `service_usage`, never `assistant_usage`, so there is one counter per kind.

The month key is stamped on the usage row at insert (`period_start` = first day of the UTC month);
"this month" is a sum over that key across all `plan_id` values. Nothing resets — there is no reset
job.

## Enforcement (SP-FR-4)

One `Entitlements` port is the only reader: current plan, limits for a kind, usage for a period.
No route does its own arithmetic. Enforcement points, exhaustively:

- **Members:** `POST /v1/members`, the import commit, and member unarchive/restore — refused inside
  the write transaction when the creation would exceed the cap, with copy naming the cap and the two
  ways out (archive a member, or ask for a higher plan).
- **Channel:** admission inside fan-out, immediately after recipients resolve and **before any
  delivery row is created** (`fanOutInstance`, after the suppression check and the claim, before the
  inbox/delivery writes). Materialisation (`materialisePublished`, publish) creates `scheduled`
  instances without resolving recipients and is **not** a gate. "Admitted" means a `reserved`
  `service_usage` row exists — never merely `scheduled`. The reservation quantity is the projected
  delivery-row count: resolved recipients × the channels the slot payload carries (a member can
  generate up to three delivery rows). A fan-out whose projection exceeds the remaining allowance is
  refused before admission, stating the shortfall ("needs 2,400 units; 1,100 remain"); the instance
  is not claimed for delivery creation. An admitted instance always runs to completion.
- **AI:** `/v1/assistant/chat` before the model call — refused into the assistant spec's existing
  degrade (`200 { mode: 'palette', notice: 'quota_exhausted' }`).
- **USSD:** not gated while `USSD_ENABLED` is false in production.

**Overage policy is hard refusal at the gate** for every kind, with one warning step: usage at or
above 80% of a metered cap is shown on the plan page (SP-FR-5) and on the sending surfaces (the plan
page's Send controls and the change-notice composer show the channel warning). No silent overage, no
automatic top-up, no throttle-and-continue.

**Races.** The member cap is enforced under the `service_plan_settings` row lock (`select ... for
update`, count, insert in one transaction; import reuses the same path per batch). Metered kinds
admit by inserting the reservation row first, then comparing the period sum — the second caller sees
the first's row. A bounded overshoot inside one concurrently-committing pair of admissions is
documented behaviour, never claimed exact.

**Reconciliation.** A reservation finalises when every delivery row of its instance is terminal
(`sent`/`failed`/`skipped`): the delivery worker observes the last terminal transition and rewrites
`quantity` to the actual `sent` count, marking the row `final`. An instance cancelled before
admission creates no row; an instance cancelled after admission finalises to the `sent` count of
whatever deliveries exist (0 if none were created). A worker-tick sweep finalises any reservation
whose instance is terminal but still `reserved` for over one hour; reserved rows of non-terminal
instances are provisional and count at face value. Terminal instances always reconcile — a
reservation never silently expires.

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
    "channelOut": { "used": 0, "cap": 12000, "periodStart": "2026-12-01", "warn": false },
    "channelIn": {
      "used": 0,
      "cap": 1500,
      "periodStart": "2026-12-01",
      "warn": false,
      "state": "not_built",
    },
    "ai": {
      "state": "not_built",
      "requestsUsed": 0,
      "requestsCap": 1500,
      "levelsAllowed": ["quick", "thoughtful"],
    },
  },
}
```

`warn` is `used >= 80% of cap`; `overCap` is `active > cap` (the frozen state after a downgrade or
an over-cap seed, SP-FR-6); `ai.state` is `not_built` until the assistant R4 tables exist, then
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
afterwards. There is no input-token plan limit and no pre-call refusal: input tokens are recorded
from provider-reported usage for audit (in `assistant_usage`), and the request-count meter is the
plan enforcement. This column is enforced only when the assistant's R4 tables exist; until then the
matrix values stand as design.

## `sms_max_segments` seam (SP-FR-8)

The plan does **not** subsume `sms_max_segments`. They are different policies over the same send: the
segment cap is a content rule (template save/publish), the plan cap a spend rule (fan-out). The plan
counts messages, not segments. Today the segment cap exists only as the hardcoded
`SMS_MAX_SEGMENTS = 3` in the change-notice path plus the backlog goal
(`sms_max_segments` has no defaults field and no save-time enforcement). The one shared seam is
measurement: both read the renderer's segment measurement through the same helper when the segment
cap lands, so a message is never measured twice by two definitions. The `sms_max_segments` backlog
row remains its own round.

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
  Then one reservation exists for the projected delivery-row count (recipients × payload channels);
  on completion its quantity equals the `sent` delivery count; at 100% a new fan-out is refused with
  the shortfall before any delivery row exists; at 80% the warning shows.
- **SP-AC-4 (period):** Given usage in two UTC months and a mid-month plan change, Then each month
  sums only its own rows across all plan ids, the change grants no fresh quota, and no reset job
  exists.
- **SP-AC-5 (downgrade):** Given members above a lowered cap, When reads/edits/sends continue and a
  create is attempted, Then the reads succeed and the create is refused; nothing is auto-archived.
- **SP-AC-6 (plan page):** Given any plan, Then `#/admin/plan` shows the plan, the member count,
  outbound and inbound meters (inbound `not_built` until USSD returns), the reset date and the
  over-cap state when frozen, and offers no edit control; a failed read claims no counts.
- **SP-AC-7 (AI, parked until R4):** Given flag on and a plan allowing Quick only, When Deep is
  selected, Then the surface shows the plan-blocked `level_not_configured` copy and no model call is
  made; the output clamp travels as the provider request parameter, and no pre-call input refusal
  exists.
- **SP-AC-8 (CLI):** Given an operator, When `plan:set` names an unknown plan, Then it refuses and
  writes nothing; a valid change (including a downgrade below the current count, which prints the
  overage) appends exactly one event row with from/to plans, actor and note.
- **SP-AC-9 (over-cap seed):** Given a database already above 2,500 active members, When the seed
  migration runs, Then it succeeds, Standard is active, creates are refused, and the plan page shows
  the frozen over-cap state.

## Delivery rounds and parks

Build order, each round separately gated:

1. **Members + plan page** — the `service_*` migration (**migration gate, §17**), the member-cap
   enforcement under lock, the CLI, and the read route + page (**wire-contract gate**: new route and
   its OpenAPI snapshot; `member-registrations-ui.md` route-table amendment).
2. **Channel metering** — `service_usage` reservations at fan-out admission, terminal-transition
   reconciliation plus the sweep, shortfall refusals.
3. **AI wiring** — waits for the assistant R4 `assistant_usage` table; `ai_requests` reservations,
   provider-parameter clamp.

Parked behind their own gates, never folded in silently: the migration itself, the new read route,
the AI wiring, the `channel_in` writer (until USSD returns), and any payment integration (a payment
writer of the same settings row, named "plan billing", never "subscription").
