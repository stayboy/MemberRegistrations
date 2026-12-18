# Round - app-plan-tiers-grill (three-tier subscription model for the app)

|                        |                                                                                                     |
| ---------------------- | --------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner proposed a three-plan subscription model (2026-12-18); grill seat writing the frontier |
| Tier                   | 1 — pending grill (Q1 settles the tier and the scope)                                               |
| Mode                   | `attended` (owner opened the round; answers wait for the owner)                                     |
| Base                   | `d234a4c`                                                                                           |
| Review rounds          | 0                                                                                                   |
| Gate runs in parent    | 1                                                                                                   |
| Spec                   | new — this round designs it; the chosen shape lands in a subspec before any code                    |
| Workers                | `single`                                                                                            |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, integration)`                             |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                   |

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

Pending the grill seat's round.

## Plan

Pending the grill answers.

## Verification

Round open: the base passes the fast gate in this worktree before the grill is written. The first run
lost `announce-once-migration` to its 15 s timeout under load; the single re-run passed 4/4
(§8: one automatic re-run spent, recorded here).

gate-run 2026-12-18T09:45:58.676Z profile=fast steps=4/4 lines=4 bytes=913

## Acceptance

Pending.

## Review

Seat: pending — no reviewer has run yet.

## Deviations

- The round opens on the owner's proposal (2026-12-18). No code is written until the frontier is empty
  and the owner approves the resulting spec.
