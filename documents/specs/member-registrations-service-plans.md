# Spec - Service plans (app tiers, limits and metering)

**Status:** **PENDING reviewer seat and owner approval.** Designed 2026-12-18 from the
`app-plan-tiers-grill` round (owner: all yes Q1-Q18, Q4 amended to add a Free tier). No code is
authorised by this text until the owner approves it; the migration, the read route, the AI wiring and
any payment integration each park behind their own gate (see Delivery rounds).

**Naming (glossary, normative).** Three different things must never share an unqualified name in copy
or code:

- **service plan** — this spec: the app tier a deployment runs under. The UI says "Plan" ("Your
  Plan"); code and spec say `service_plan`. Never shortened to "subscription".
- **subscription** — member welfare cover (`subscription_products`, `subscription_payments`,
  `subscription_claims`), unchanged by this spec.
- **notification plan** — a plan revision in force (`notification_plans`, `plan_not_in_force`),
  unchanged by this spec. `tier` alone belongs to the assistant's confirmation levels and is not
  used here. `package` is rejected (it reads as npm under AGENTS §16).

## Problem

A single-church deployment today has no notion of allowance: members are unbounded, outbound sends are
unbounded (the preview segment counter is limit-free, FR-57), and the assistant — when its flag is
ever on — has per-officer daily budgets in its own spec but no deployment ceiling. The owner wants a
three-plan model, amended to four tiers with a Free tier, in the enforcement shape of
`sms_max_segments`: a stored limit, refused at the gate. That shape aligns; the machinery does not
exist and differs per limit kind (below).

## The matrix (SP-FR-1)

The active plan is one seeded row. Limits are data (`jsonb`), validated by Zod at boot; an invalid
seeded row fails boot rather than shipping as a live limit.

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
- `service_plan_events` — append-only: `id`, `plan_id`, `changed_at`, `changed_by`, `note`.
  One row per change (AGENTS §5).
- `service_usage` — append-only reservations: `id`, `plan_id`, `kind`
  (`channel_out` | `channel_in` | `ai_requests`), `period_start` date (UTC month first day),
  `instance_ref` (the fan-out instance, delivery batch or assistant day), `quantity` integer,
  `status` (`reserved` | `final`), `created_at`, `finalized_at`.

The only writer of the selection is the operator CLI (`npm run plan:set -- --plan <id>`), mirroring
the officer-seeding CLI: it validates the plan id, writes the settings row under lock, appends the
event, and prints the resulting meters. A downgrade below the current active-member count is
**allowed** (freeze semantics, SP-FR-6) but the CLI prints the overage. No route writes the selection;
no env var carries it; payment, when it exists, becomes a second writer of the same row.

Both drivers (PGlite in tests, `pg` in production — AGENTS §12) must pass the same repository tests
against this schema.

## Limit kinds and units (SP-FR-3)

Three kinds, three enforcement shapes — they are not interchangeable:

1. **Active members** — live cardinality: count of members where `archived_at is null and
purged_at is null`. Not metered; there is nothing to sum.
2. **Channel messages** — metered per UTC calendar month. One outbound unit = one
   `notification_deliveries` row reaching `sent` (pending/sending/failed/skipped do not count). One
   inbound unit = one completed USSD session. Assistant requests are never counted here. Segments are
   not the unit (no segment count is stored; see SP-FR-8).
3. **AI requests** — metered per UTC calendar month as a sum over the assistant spec's
   `assistant_usage` table (officer, level, day → requests, tokens) once that table exists. Until
   then the AI column is designed-not-built (SP-FR-7).

The month key is stamped on the usage row at insert (`period_start` = first day of the UTC month);
"this month" is a sum over that key. Nothing resets — there is no reset job.

## Enforcement (SP-FR-4)

One `Entitlements` port is the only reader: current plan, limits for a kind, usage for a period.
No route does its own arithmetic. Enforcement points, exhaustively:

- **Members:** `POST /v1/members`, the import commit, and member unarchive/restore — refused inside
  the write transaction when the creation would exceed the cap, with copy naming the cap and the two
  ways out (archive a member, or ask for a higher plan).
- **Channel:** fan-out creation (plan publish, change notice, reminder materialisation) — **not** the
  per-delivery worker. A fan-out whose estimated units exceed the remaining allowance is refused
  before admission, stating the shortfall ("needs 2,400 units; 1,100 remain"). An admitted instance
  always runs to completion.
- **AI:** `/v1/assistant/chat` before the model call — refused into the assistant spec's existing
  degrade (`200 { mode: 'palette', notice: 'quota_exhausted' }`).
- **USSD:** not gated while `USSD_ENABLED` is false in production.

**Overage policy is hard refusal at the gate** for every kind, with one warning step: usage at or
above 80% of a metered cap is shown on the plan page (SP-FR-5) and on the sending surface. No silent
overage, no automatic top-up, no throttle-and-continue.

**Races.** The member cap is enforced under the `service_plan_settings` row lock (`select ... for
update`, count, insert in one transaction; import reuses the same path per batch). Metered kinds
admit by inserting the reservation row first, then comparing the period sum — the second caller sees
the first's row. A bounded overshoot inside one concurrently-committing pair of admissions is
documented behaviour, never claimed exact.

**Reservations.** Fan-out inserts one `service_usage` row with the batch's recipient count as
`quantity`; on instance completion one update rewrites `quantity` to the actual `sent` count and
marks it `final`. A crashed or cancelled instance leaves a `reserved` row until reconciliation:
finalisation reconciles terminal instances, and any read facing a non-terminal instance older than
its completion horizon treats its reservation as provisional (the reconciliation sweep is a build
detail; the rule — terminal instances always reconcile, never silently expire — is normative).

## Visibility (SP-FR-5)

One read-only Admin page, `#/admin/plan`: plan name, the three meters ("X of Y used this month"),
the reset date (first day of next UTC month), and an "Ask for a higher plan" line stating there is
no self-service. The tier is not editable there (SP-FR-2: the operator CLI is the only writer). The
page is not folded into the notification defaults editor, which is about messages, not the plan.
A new read route carries this page (wire gate, Delivery rounds).

## Downgrade (SP-FR-6)

Freeze, never delete. Members already above a lowered cap keep every read, edit and send; creation,
import and unarchive are refused until the count is under the cap or the plan rises. Scheduled
instances already admitted run to completion; new fan-outs are refused. An AI level above the plan
behaves as unconfigured-but-plan-blocked (SP-FR-7). No member, transcript, usage or audit row is
deleted or rewritten by a plan change.

## Assistant interplay (SP-FR-7) — designed, not built

Order of gates: `VITE_ASSISTANT` / `ASSISTANT_ENABLED` off → no assistant surface exists and the plan
is never read. Flag on, plan allows no level → no launcher, sidebar block or chat entry (hidden, not
padlocked). Flag on, plan allows some levels → the level menu lists only the plan's levels; a saved
`mr.assistant.level.v1` above the plan shows as plan-blocked, never silently downgraded.

AI units are counted from provider-reported usage: the monthly limit counts **requests** (the sum
over `assistant_usage`), and the per-request token figures are a **clamp** — oversize input refused
before the call, oversize output truncated at the plan's cap — measured from the provider's usage
fields, never from a local tokenizer (a tokenizer dependency would be a §16 introduction). This
column is enforced only when the assistant's R4 tables exist; until then the matrix values stand as
design.

## `sms_max_segments` seam (SP-FR-8)

The plan does **not** subsume `sms_max_segments`. They are different policies over the same send: the
segment cap is a content rule (template save/publish), the plan cap a spend rule (fan-out). The plan
counts messages, not segments. The one shared seam is measurement: both read the renderer's segment
measurement through the same helper when the segment cap lands, so a message is never measured twice
by two definitions. The `sms_max_segments` backlog row remains its own round.

## Deployment scope (SP-FR-9)

One plan per deployment: a single settings row keyed `id = 'church'`, no tenant column, no
per-officer allowance (matching V2's no-per-officer-authorization model). Every authenticated officer
sees the same plan and meters. Multi-church hosting, when it exists, is a new key — a later spec,
not a constraint today.

## Acceptance criteria

- **SP-AC-1 (seed):** Given a fresh database, When it migrates, Then four plan rows exist, the active
  plan is Standard, and an invalid seeded limits blob fails boot validation.
- **SP-AC-2 (member cap):** Given the cap reached, When a member is created, imported or unarchived,
  Then the write is refused naming the cap; concurrent creates cannot both pass (row lock).
- **SP-AC-3 (channel meter):** Given a month's usage, When a fan-out is admitted, Then one reservation
  row exists; on completion its quantity equals the `sent` count; at 100% a new fan-out is refused
  with the shortfall; at 80% the warning shows.
- **SP-AC-4 (period):** Given usage in two UTC months, Then each month sums only its own rows and no
  reset job exists.
- **SP-AC-5 (downgrade):** Given members above a lowered cap, When reads/edits/sends continue and a
  create is attempted, Then the reads succeed and the create is refused; nothing is auto-archived.
- **SP-AC-6 (plan page):** Given any plan, Then `#/admin/plan` shows the plan and the three meters
  and offers no edit control.
- **SP-AC-7 (AI, parked until R4):** Given flag on and a plan allowing Quick only, When Deep is
  selected, Then the surface shows plan-blocked copy and no model call is made; token clamps read
  provider usage only.
- **SP-AC-8 (CLI):** Given an operator, When `plan:set` names an unknown plan, Then it refuses and
  writes nothing; a valid change appends exactly one event row.

## Delivery rounds and parks

Build order, each round separately gated:

1. **Members + plan page** — the `service_*` migration (**migration gate, §17**), the member-cap
   enforcement under lock, the CLI, and the read route + page (**wire-contract gate**: new route and
   its OpenAPI snapshot).
2. **Channel metering** — `service_usage` reservations at fan-out, reconciliation, shortfall refusals.
3. **AI wiring** — waits for the assistant R4 `assistant_usage` table; monthly sum + clamps.

Parked behind their own gates, never folded in silently: the migration itself, the new read route,
the AI wiring, and any payment integration (a payment writer of the same settings row, named
"plan billing", never "subscription").
