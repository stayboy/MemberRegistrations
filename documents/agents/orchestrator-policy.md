# Orchestrator policy — MemberRegistrations

The procedure is the shared `orchestrator` skill (canonical:
`~/.agents/skills/orchestrator/SKILL.md`, version in its `CHANGELOG.md`). This file is the repo
delta: what this repository enables, the gates it runs, and what it deliberately does not adopt.
`AGENTS.md` owns the non-negotiables; this file records the local choices the skill defers to.

## Tiers in this repo

- **Tier 0 (Solo)** — docs, config, or a contained change the owner explicitly places at Tier 0. A
  worker implements where there is code to write, and the worker-model seat reviews the change at Tier 0
  too (owner, 2026-11-16); the parent answers its findings, integrates, self-reviews and self-accepts, and
  the commit body is the record.
- **Tier 1 (Plan)** - a behavioural change. Approved spec + **a worker implements** + the parent
  integrates and writes the acceptance.
- **Tier 2 (Reviewed)** — multi-file behaviour, migrations, auth, wire contracts or risk. Tier 1 plus
  an independent reviewer (`code-review` Standards + Spec; fallback: the read-only `reviewer` agent).
- **FreeMode** (owner, 2026-12-04; amended 2026-12-14) — a named tier for the work the owner places in it: ordinary
  behaviour, a migration, a wire change or auth. A worker still implements, on the unpinned
  `freemode-worker` class: a dispatch uses the OpenCode default model, and before the first dispatch
  of a round the parent presents the probed-and-free models — probed correct that day and
  free (zero catalogue cost, or the provider Free tier), grouped opencode, then ollama-cloud, then cline-pass — and the owner
  explicitly confirms the default or names a presented model; no confirmation, no dispatch. The
  **reviewer is the current session by default** — the parent, a different session from the worker
  and never the author of what it reviews — and the owner explicitly accepts the named
  current-session model at round open, after the same presentation; the reviewer then reviews
  **after every round** the worker does. That review is **spec-conformance
  only**: a contradiction with the approved spec, a failing gate or a behavioural change with no test
  blocks; style, robustness and polish are notes that do not block. **It never writes or reviews a
  spec, protected text or a grill round** (owner, 2026-12-04): those keep `reviewer-pro` for a spec and
  a protected document and `grill-flash` for a grill, and work on one is not a FreeMode round. It is a
  tier, not a gate waiver: section 10a and section 17 are unchanged.
- **Tier 3 and a dedicated UI tester are not adopted here.** The V2 UI gate is the minimal
  Playwright/axe/live-vs-mock check in ticket 19.

The skill catalogues the Tier 3 seats for repos that enable them; this policy disables the tier.

**Spec review (all tiers).** Every behavioural spec, new or amended, is reviewed by a **separate**
session of the `reviewer-pro` class - never the author - **before the implementer builds against it**
(the worker, at every tier). The class's first and window candidates are the ones `AGENTS.md` section 10a
pins by name, and a fallback states its basis. The procedure is the canonical skill's Procedure step 1b;
this paragraph records the repo's model choice and record.
The verdict and the reviewed revision go
in the spec's status line plus the round doc, or the commit body at Tier 0. A typo, formatting or
clarifying edit keeps only its changelog line. This is separate from the plan gate and the code review:
the spec is the contract the implementer reads, so it is reviewed before the work starts, not after it
lands.

## Seats

Model ranking is a repo instruction: use the first available candidate in each class's list, and record
the unavailable first choice and the chosen candidate in the round doc (the commit body at Tier 0) when
a fallback is used. The fallback is standing-approved for these seats (owner, 2026-11-08); it is not a
renegotiation of the gate. This supersedes the earlier "a fallback needs the owner's recorded approval":
the approval is now the ranking itself, scoped as below. The reviewer / plan-gate / spec-review /
acceptance class leads `ollama-cloud/mistral-large-4` in both periods (owner, 2026-12-25, after the
blind A/B): the window orders the rungs behind it as `AGENTS.md` section 10a pins (owner, 2026-11-09;
the seat itself re-pinned 2026-12-07 and re-ranked 2026-12-21 and 2026-12-25); outside 12:00-18:00
local on Monday to Friday and all weekend the off-peak ranking applies. The **grill-me** class leads with the free
opencode 1214 serving in both periods (owner, 2026-12-15), its paid rungs windowed behind it. From
2026-11-13 the **worker** class's paid rung follows the window too, on the same provider
rule (the free opencode 1214 serving leads in both windows since 2026-12-21), and no other class is clocked. An explicit owner override for a named round beats any ranking
here, and the round doc records it.

| Seat                                                                                                 | Class (ranked candidates live in `documents/agents/seats.json`)                                                                                                                                                                                                                                                                            |
| ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Worker (implements at every tier; reviews a Tier 0 change)                                           | `worker-flash` — the free opencode 1214 serving first in both periods (owner, 2026-12-21), then the windowed paid 1214 rung (peak: cline-pass first; off-peak: ollama-cloud first), then `ollama-cloud/minimax-m3.1-flash` fallback in both windows; three candidates, the metered rungs last                                              |
| Reviewer, plan gate, acceptance (every tier with an independent review) and spec review (all tiers)  | `reviewer-pro` — leads `ollama-cloud/mistral-large-4` in both periods (owner, 2026-12-25, after the blind A/B); **its first and window candidates are pinned by name in `AGENTS.md` section 10a**; the peak list adds the mimo chain behind the lead, the off-peak list the 1214 rungs                                                     |
| Grill-me (every round that opens one)                                                                | `grill-flash` — the free opencode 1214 serving first in both periods (owner, 2026-12-15), then windowed paid rungs (peak: cline-pass first; off-peak: ollama-cloud first), a failed rung disabled for the day; three candidates, the metered rungs last                                                                                    |
| Git executor (all git writes)                                                                        | `git-executor` — a free provider first, then the metered rungs; every metered brief draws on the round's brief cap                                                                                                                                                                                                                         |
| Publish executor (the post-merge local rebuild; not a git write)                                     | `publish-executor` - unclocked: a free provider first, then the metered rungs; draws nothing from `git-seat-budget:`                                                                                                                                                                                                                       |
| Protected-document writer (every write to a protected document)                                      | `protected-writer` - windowed like the worker class: at peak the cline-pass provider first, off-peak ollama-cloud first, the other provider second (one model, two servings); a provider that cannot answer falls to the other serving, and the change parks only when both fail (owner, 2026-12-04; window provider selection 2026-12-15) |
| FreeMode worker (any work the owner places in the tier; AGENTS.md section 3)                         | `freemode-worker` — unclocked and unpinned: the OpenCode default model, explicitly confirmed by the owner at round open from the probed-and-free presentation (opencode, ollama-cloud, cline-pass); no confirmation, no dispatch, and a round parks rather than inventing a pinned substitute                                              |
| FreeMode reviewer (after every round the worker does; never a spec, a protected document or a grill) | the current session by default — no class; the owner explicitly accepts the named current-session model at round open, after the same probed-and-free presentation; spec-conformance only                                                                                                                                                  |

**Capability classes (owner, 2026-11-17).** The table names classes; the class-to-model mapping lives in
`documents/agents/seats.json`, which is not review-gated, so refreshing a candidate that disappeared is
one mapping edit instead of a protected-document pass - **except** where a protected document pins a
model by name: `AGENTS.md` section 10a pins `reviewer-pro`'s first and window candidates, so changing
either candidate in `seats.json` is itself a review-gated step under section 10a. The mapping keeps three
candidates per class, the metered rungs last, and one `probedAt` date per class - except `protected-writer`, whose two rungs are one model on two providers - the owner's rule names the model, the window names the provider - so it still cannot substitute a different model.

**Seat health is probed once per round (owner, 2026-11-17).** At round open the parent probes each
class's first candidate once - a one-line dispatch - and records the outcome in the round doc's Seats
table; that result holds for the local day, so a candidate that answered `model not found`, or a free
provider that answered "Free usage limit reached", is not retried all day, and a recovered one is used
again tomorrow. The probe is the day's first observation. The publish executor is the one exception:
it cannot run before a merge, so its class is probed at the first post-merge dispatch and recorded
in that round's Seats table. A FreeMode acceptance presentation is stricter: only a model probed
correct that day — a one-line dispatch to it answered — **and** free (zero catalogue input/output cost, or the provider Free tier) is presented, grouped opencode, then ollama-cloud, then cline-pass; a catalogue entry that was
not probed, and a probed model that is not free, are never presented as free choices,
and a provider with no such model presents none. A candidate whose **real dispatch** then fails
in the same day - two observations in all - is replaced in `documents/agents/seats.json` at the round's
end, with the substitution recorded in the round doc; two consecutive days of the same failure make the
replacement the owner's decision rather than the round's. A probe is not a write: the parent probes `protected-writer` like any other class, and a rung that fails a write is never replaced by the round - only the owner changes it.

**A worker at every tier (owner, 2026-11-16).** The worker seat implements at Tier 0-1 as well as
Tier 2, on the ranking above; the parent integrates, runs the gates, writes the round doc (the commit body
at Tier 0) and accepts, and at Tier 2 the reviewer stays independent of the worker. The same seat also
**reviews a Tier 0 change**: a solo round has no independent reviewer, so the worker-model pass is where a
wrong reading of the brief surfaces. The review is a separate session from the one that wrote the change,
on the same seat - the point is a second reading of the brief, not an independent gate - and the parent's
self-accept stands only after each finding is answered (answered, not necessarily fixed), with the commit
body naming each finding and its answer. Tier 1 keeps its written acceptance and
Tier 2 its independent reviewer; the worker-model review is a Tier 0 addition, not a replacement for
either. FreeMode keeps a worker on the `freemode-worker` class and moves the implementation review to
the current session (AGENTS.md section 3), so the worker's own session never reviews it. A docs-only file inside a round the parent is integrating is still the parent's to write; the
implementation of a change is the worker's. The point is not ceremony - a second author reads the brief,
and the parent's own context is the one that already knows what it meant.

The git executor runs only the verb quoted in the parent's brief — branch create, commit (with the file list), push a named branch, PR create, squash merge, tag, and the post-merge pull — and the parent verifies every result.
One brief authorises one verb; the seat never infers consent.
Consent is `AGENTS.md` section 9's and section 17's, never the budget's: a round's git spend is capped at **12 briefs by default**, the round doc states the arithmetic at open (`1 branch + 1 merge`), and a `git-seat-budget:` line may only lower that default or raise it, with `0` parking every verb.
Auto-accept never sets a number: **the parent writes the default into the round doc's `git-seat-budget:` line at open**, a metered brief that carries no amount is refused, and nothing else infers the amount (owner, 2026-11-17).
The round doc declares `Verbs this round needs:` at open and the owner's go names them, so the brief quotes an approval that contains the verb by construction.
`branch` MAY be cut when every modified or untracked path is this round's own `documents/rounds/<slug>.md`, and that file MUST appear in the round's first commit; any other dirty path refuses.
Every write names its actor in the round doc's per-write table — `git-executor rung 1`, `git-executor rung 2` or `parent`, a parent row carrying its reason — with a `fallbackReason` on every switch, and each seat commit carries a `Model-Seat` trailer.
A `shell-permission-denied` result is retried **once, never after a refusal**, and the retry is recorded in the `RESULT` line.
Unavailability is a provider auth or model-not-found, HTTP 4xx/5xx, HTTP 429, a timed-out tool call, a prose-only response, a context/output cap too small for the brief, or an empty/refusal response.
The seat is off when `.opencode/agents/git-executor.md` is absent; the fallback file alone is not a live seat, and git returns to the parent.

**One owner per seat rule (owner, 2026-11-17).** A rule stated twice drifts, and the drift is found at first use - a refused brief, a chain that stops.
Each rule therefore has exactly one home, and every other file points at it.

| Rule                                                                                                                        | Owner                                   | Must not restate it                                                                                                 |
| --------------------------------------------------------------------------------------------------------------------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| What a verb authorises, and the `merge` chain                                                                               | `.github/merge-policy.md`               | this file, `AGENTS.md`, the seat files                                                                              |
| A brief's shape (verb, `branch`, `files`, `message`, `tree`, `checks`)                                                      | the seat files                          | `.github/merge-policy.md`, which points at them                                                                     |
| A round's budget amount                                                                                                     | the round doc's `git-seat-budget:` line | this file states only the default; `AGENTS.md` points here; the seat files refuse without the line                  |
| The default (12 briefs), the `0`-parks rule, the single retry, the `Actor` column, the probe and the replacement thresholds | this file                               | `.github/merge-policy.md` and `AGENTS.md` point here; the seat files carry only the refusal and the retry mechanics |
| The model ids and their candidates                                                                                          | `documents/agents/seats.json`           | every protected document                                                                                            |

**A drift is asymmetric (owner, 2026-11-17).** A **widening** drift - a file permitting a verb, a spend or a read that another file forbids - blocks the next git verb until the text is fixed and, where it is protected, re-reviewed.
A **narrowing** drift - a stale example, a thinner sentence - is a note fixed the next time that file is touched.
The hash tripwire proves the reviewed text landed; it never proves two files agree, so a round that changes any seat rule adds a Verification row saying the seat files and `.github/merge-policy.md` were re-read against the new paragraph, and `tests/meta/seat-rule-agreement.test.ts` asserts the split itself: this file carries the default, the `0`-parks rule and the retry; the seat files carry the refusal literal and no default; `.github/merge-policy.md` carries the pointer and no arithmetic.

The reviewer is the `reviewer-pro` class — its first candidate is the one `AGENTS.md` section 10a pins
by name (both periods lead `mistral-large-4`, owner, 2026-12-25; the window orders the rungs behind
it) — wherever a tier has an independent review. The gate
must not be the author, so the flash worker implements and the pro session reviews; a pro
session does not both implement and review. A Tier 0 change gets the worker-model pass described above
instead, because a solo round has no independent gate to fill - except a protected document, which keeps
its pro-seat review under `AGENTS.md` section 10a and therefore gets both. FreeMode is the one named
exception: its reviewer is the current session rather than this class, and its pass is spec-conformance
only (AGENTS.md section 3). A spec review and a protected document keep this class; a grill round
keeps `grill-flash`. A seat is unavailable only when
no provider answers its first model/build (credit exhaustion, HTTP 429 and timeouts count; a catalogue
listing does not); the
next model in the ranking is then admissible with the reason recorded. When the whole ranking is
unavailable, the round **parks**; never self-review or invent a third model.

`mistral-large-4` (ollama-cloud) replaced `deepseek-v4-pro` build `0813` as the ollama reviewer rung
on 2026-12-22 (owner); build `0813` is retired for the ollama provider and dispatches only as a recorded
historical seat.

## Gates

- `npm run verify:fast` = `format:check` + `lint` + `typecheck` + `test`.
- `npm run verify` = `verify:skill` + `verify:fast` + `build`; it is the full form of the required `verify` check, and a docs-only pull request satisfies that check through the `docs` profile (`AGENTS.md` §7).
- `npm run smoke` = build + compiled-server PGlite exercise; run it for migrations, auth,
  wire-contract or cross-cutting changes.
- `npm run verify:skill` checks the installed canonical skill (files, hashes, seat model ids) and the
  repo pointer below. In CI the canonical is absent, so CI checks only the repo-side pointer and the
  script reports the canonical check as skipped.
- The Tier 2 review and the parent's gate start **together** on the same frozen tree — no worker edit for the
  duration of both. A fix that lands after either result voids that result: the parent re-runs the gate, and the
  review re-reads the changed diff and its interactions with the rest of the change, before the commit.
- A PR body is authored by the parent in `.gates/pr-body.md` (git-ignored) and delivered with `--body-file`; the
  seat never re-types prose through the shell. The parent verifies the rendered body, title, base and head once
  with `gh pr view`.

## Mock parity

- A round that changes a user-visible UI or USSD surface must have a comparison mock and an owner
  sign-off **before its first code commit**. The spec may land first. Tier 0 and Tier 1 bug/copy-only
  rounds are exempt; API, migration and security-only rounds are exempt unless they alter the UI.
- A mock is a PNG per state (empty, loading, error, success), usually captured from a static HTML
  prototype with the existing Playwright pattern. A PNG is a mock (owner, 2026-11-11); a clickable
  prototype is required only for a multi-step USSD flow. A surface with a catalogue also carries its
  **atoms as data** in `documents/mock-claims/<set>.json`: every entry cites `file`, a resolving `anchor`
  and a verbatim `quote`, and every spec-required atom is either an AC or a prose anchor marked
  `anchorKind: "prose"`.
- A mock lives in the surface's existing set under `mockups/<set>/` (for example `mockups/v2-events/`):
  refresh that set's PNGs and add a state file only when the state does not already exist. **One exception**: a
  specialised surface that owns its own route and operations home - Notifications is the first - may keep its own set,
  named for the surface and never for the round, when the owner rules that it is a feature rather than a round's
  variant (owner, 2026-11-27). Otherwise never open a new folder per feature or round, and never duplicate a state
  (owner, 2026-11-11).
- Mocks reuse one compact shell — the 56 px top bar, 260 px contextual sidebar with the Section header
  and pinned date/time + appearance footer, and the dense content grid captured in
  `mockups/v2-settings/02-date-time-sidebar.png`. Do not invent new chrome per surface and do not
  stretch a page to fill height; the durable record is the spec and the round doc.
- Sign-off is recorded in `documents/rounds/<slug>.md` under `## Mock sign-off` — surface, mock path,
  sha256, signer, date and verdict. For a catalogued surface the row must name a set+state the catalogue
  marks `coverage: "signed"` and the round must carry a `Mock coverage: claimed … · e2e-only … ·
deferred … · prose …` line. Since 2026-12-23 `mockups/` is tracked in the repository (no longer
  git-ignored), so the mock image and its signed catalogue entry are both committed; the sha pin
  remains a tripwire over the recorded hash, not signature verification, and the guard still reads
  the catalogue rather than hashing images. Only the owner signs a product surface as `signed`; the
  orchestrator records it.
- **The screen stays advisory; the guard blocks.** The coverage guard is deterministic: the denominator
  is the spec's AC headings matched by the surface's recorded `acsMatch`, the subject is the tracked
  catalogue plus its per-surface inventory, and every matched AC is `claimed | e2e-only | deferred` —
  never absent. A prose-anchored `spec-required` atom reports in its own counter, so a prose requirement
  can never leave the denominator silently. `check-round` R6 fails a round that changes `ui/src/**`
  without a resolving sign-off row, in CI and in `--staged` mode. The guard proves naming and declared
  atoms — not intent, styling, or states the prototype does not draw; the calibration bar below governs
  only the screen, which scores.
- The mock's own claim assertions run against the built page at acceptance; the mock-side run against the
  mock's source, the verifiable pins and the tracked ledger land with the tracking round, and until then
  the round doc records the mock side as attested.
- A mock that contradicts the spec updates the spec first.
- No historical backfill: a surface built before this rule gets a mock when it is next changed.
- Applies at Tiers 1-3 and FreeMode when a round changes a surface with a mock under the tracked
  `mockups/**`; otherwise record "no mock". Tier 0 owes no catalogue but is not exempt from keeping a
  declared one true: an AC heading it moves needs a disposition or a recorded re-derivation, and at Tier 0
  that record is the commit body.
- The screen flags atoms; the reviewer confirms each with `path:line`, and only confirmed misses on
  **spec-required** atoms force `REWORK`; mock-only atoms are mock corrections.
- `clef:27b` is optional; `scripts/round/decision-probe.mjs` is the harness. It is not wired into
  `verify`/CI — a model endpoint is not a repo precondition.
- A hard gate on the **screen** needs the labeled calibration set (≥100 rows, false-pass 0, false-rework
  ≤10%, ≥3 rounds) and a protected-doc round.

## Parallel workers

- Opt-in per round, recorded as `Workers: parallel (tracks: …)` or `(slices: …)`.
- Tracks must be similar-sized and genuinely disjoint; an uneven pair runs serially, because the
  slowest track plus setup and integration dominates the wall-clock.
- Persistent worktree slots are mandatory; a fresh slot pays a full install.
- The parent owns every shared file and all git; migrations serialize. Two building workers by default;
  workers run unit/API tests on PGlite only (never a browser/headless harness — e2e belongs to the
  parent/CI post-merge); the parent's merged `verify` is the gate. The 2-worker cap is a memory guard:
  record the peak RSS.
- Each round verifies only its own track; the cross-track integration is a post-merge pass on `main`.
- Full rules: `~/.agents/skills/orchestrator/references/parallel-workers.md`.
- Incident evidence (once the owner accepts it): `documents/lessons.md`.
- A UI-and-API round's contract seam, its generated mocks and its conformance gate are
  `documents/agents/parallel-ui-api.md`'s, not this section's; this section owns only the track eligibility, the
  worker cap and the parent's integration, and that document's eligibility rule (a **frozen** contract) governs
  those rounds.

## Pre-flight for unattended rounds

Four conditions must hold before a worker starts a round that changes a surface (owner, 2026-11-15): the
spec is approved, the spec has been reviewed by the second seat, the surface's mocks are signed or
auto-signed, and no catalogue state's file hash differs from its recorded hash - `node
scripts/mock/sign-unattended.mjs --list <set>` reports zero would-be-signed and zero signed-but-stale, and
exits zero. Each of this repository's REWORK rounds was missing one of them.

When a round changes a surface with a signed mock, the reviewer's brief names that mock and asks it to
compare the built surface against it - the code review alone passed a header whose utility sat on the
wrong side. Auto-signed mocks are listed for that second look when the unattended work ends (AGENTS.md
section 17); `signed` stays owner-only, so an auto-signed state never claims the owner signed it.

## Protected documents

`AGENTS.md`, `documents/agents/orchestrator-policy.md`, `documents/agents/component-first.md`,
`documents/lessons.md`, `documents/rounds/README.md`, `.github/merge-policy.md`, every markdown file
under `.opencode/skills/`, every `documents/mock-claims/*.json` mock-claim catalogue (owner, 2026-11-22),
`documents/agents/parallel-ui-api.md` (owner, 2026-11-24), `ui/e2e/baseline/README.md` (owner,
2026-12-15), and the canonical orchestrator skill's markdown
are review-gated: a change lands only after the reviewer seat reviews the exact text (the seat is the one
`AGENTS.md` section 10a pins), with the basis stated in `fallbackReason`. A document joins this set when it
**owns a non-negotiable or a repo delta of the canonical skill** — not because it lives under
`documents/agents/`: a runbook or a research note under `documents/` is not governing either, and the seat
files under `.opencode/agents/` are operational, not governing (owner, 2026-11-13).
**Every editable skill file is protected** (owner, 2026-11-15): a repo skill owns a
procedure an agent follows, which is a delta of the canonical skill, so it joins the set as a whole
directory rather than file by file - a new skill is covered the day it lands. For a named file outside a covered directory, the parent proposes the member and the owner confirms it; a
directory in the list is covered as a whole, so its files need no separate proposal. The seat reviews the
text, not the membership decision. Adding one is a review-gated step, and the three lists that name the set — this section,
`AGENTS.md` §10a and the guard — move together in that step. The record is `documents/agents/protected-doc-reviews.json`; the
guard is `tests/meta/protected-doc-review.test.ts`. The amended document, its record entry and any
guard change land in one commit; the canonical checks skip in CI (the skill is not installed there),
while the repo checks always run.

**A protected review also hunts for what the document fails to say** (owner, 2026-11-13). The reviewer's brief
carries a grill pass over the amended document as well as a reading of its bytes: it names the rule, the case or
the claim the text leaves unstated, in the shape of a grill round — numbered findings, each with a recommendation
and the cost of taking it. **A gap finding is a proposal, never an auto-accepted edit**: it would add a rule the
owner has never owned, so "the owner's rules still park" would not fire on the case this paragraph creates, and
under auto-accept the reviewer would become the author of governance. It therefore parks for the owner; when
accepted, the text is re-reviewed once and the hash records the final bytes — the same bound as a rework, never a
loop. A finding that only reconciles the document with itself — a cross-reference, a stale name, a missing
citation of a rule that already exists elsewhere — may be applied by the `protected-writer` seat and re-reviewed, like any other edit to the set. Every finding's
disposition, accepted or rejected, is recorded where the round is recorded (the commit body at Tier 0, the round
doc at Tiers 1-3 and FreeMode) and restated in the record's `reason`. **A review is complete only when the hash-matched bytes
and the gap pass come from the same qualifying seat**; a partial review — the bytes without a competent gap pass,
or a gap pass from a seat that could not read the bytes — parks, naming the missing half where the round is
recorded and restating it in the record's `reason` (owner, 2026-11-13). The seat's obligation is to have read the
same bytes the record pins; the hash match is the parent's recomputation and the guard, which is the tripwire
`AGENTS.md` §10a describes — a seat whose shell cannot run the hash is not thereby a partial review.
Reviewing only the words on the page finds contradictions and misses absences, and an absence is what a protected
document is for.

**A protected document is written by one seat** (owner, 2026-12-04). An edit to a file in this set is made by a
dispatched writer on the `protected-writer` class, never by the parent, whatever the parent's own model;
`seats.json` holds that class's two servings of one model - the window names the provider (peak cline-pass,
off-peak ollama-cloud) - and it never falls back to another model.
The brief carries the exact text and the path; the writer returns the change, and the parent verifies it before the
review. This is the **exception to the docs-only rule above**: a protected document is the writer's file even when
the change is one line. The record entry and the hash re-pin are not protected documents, so they stay the parent's,
taken after the review from the reviewer's verdict and the recomputed hash. A write both servings cannot make parks
the change; it never falls back to the parent or to a substitute writer. A wrong write is re-dispatched to the same
rung, never to a different model.

## Unattended rounds

Adopted 2026-11-04 as a modifier on a round, never a tier. `AGENTS.md` §17 owns the rule. The local
choices:

- The go-forward `grill-me` round, once the owner accepts that the next round may begin, defaults to
  **auto-accept**; the owner can still run a round attended by saying so.
- A migration, a wire-contract change, security/auth, tenant isolation, or deleting a public route still
  parks for the owner unless they pre-authorised that specific round by name. "Go unattended" authorises
  the round's commit/push/PR/merge, not those gates.
- The round doc records `Mode: unattended (auto-accept recommendations)`, and every accepted decision is
  written into the owning **spec** as well as the round doc — a pin never lives only in a round doc.

## Deliberately not adopted

- **Full Tier 3 and a dedicated UI tester** - deferred; the V2 gate is the minimal Playwright/axe/
  live-vs-mock check in ticket 19. Revisit when the UI is stable.
- **GitHub issue/triage labels** - use `documents/backlog.md` until a tracker is adopted.

### Superseded: pinned model seats

The previous local skill carried this rule:

> **Pinned model seats** — inherit the session model. Prefer a different model for the reviewer when
> the environment offers one, but never make the workflow fail because a seat is unavailable.

**Superseded 2026-11-03** by the shared skill: the seats are named, the gate must differ from the
author's family, and an unavailable gate **parks** the round rather than silently degrading. The old
wording is kept here so the ruling that changed stays visible, not an absence.
