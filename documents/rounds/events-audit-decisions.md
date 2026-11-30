# Round — events-audit-decisions

|                        |                                                                                                    |
| ---------------------- | -------------------------------------------------------------------------------------------------- |
| Status                 | CLOSED                                                                                             |
| Tier                   | 2 - Reviewed (raised for the branch floor, see Deviations)                                         |
| Mode                   | `attended` (owner: "all as recommended", 2026-11-30)                                               |
| Base                   | `f9cf896` (stacked on `chore/claims-reconcile`)                                                    |
| Review rounds          | 1                                                                                                  |
| Gate runs in parent    | 0                                                                                                  |
| Spec                   | `member-registrations-ui.md` (FR-39, AC-3, AC-56, AC-63a), `member-registrations-event-periods.md` |
| Workers                | `single`                                                                                           |
| Implementer            | `parent ollama-cloud/deepseek-v4.1-flash:1017 (round doc, decisions)`                              |
| Verbs this round needs | `branch, commit, push, pr, merge`                                                                  |

## Seats

| Seat     | Picked (local) | Window | Class          | Candidate probed                                   | Basis                                                         |
| -------- | -------------- | ------ | -------------- | -------------------------------------------------- | ------------------------------------------------------------- |
| grill    | `2026-11-30`   | in     | `grill-flash`  | `ollama-cloud/deepseek-v4.1-flash:1017` — answered | in-window ranking; the seat wrote a frontier (see Deviations) |
| reviewer | `2026-11-30`   | in     | `reviewer-pro` | `ollama-cloud/deepseek-v4-pro:0813` — answered     | the catalogue's signature record and the two spec amendments  |

## Grill

**This was not a seat-run grill.** The `grill-flash` seat wrote a nine-question frontier over the two events audits.
The parent verified its five load-bearing facts, found three false, and rewrote the frontier into the eight questions
the owner answered "all as recommended". Under the owner's 2026-11-24 ruling that is the owner answering the parent
directly — legal, but not a grill — so the round records it in `## Deviations` and does not label it one. The seat's
own two real findings are kept: `EVP-DETAIL-NO-PREVIEW` fails against its own image, and the raw rule is printed by
the create line only.

## Plan

The two audits (2026-11-30) compared every events drawing's source against the shipped component. They found drift in
both directions and three code defects. This round records the decisions; the work lands in the rounds named here.

| #   | Decision                                                                                                                                                                                                                          | Lands in                                             |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| 1   | `16-event-edit-cycle` is signed at `326882e0…` as it stands; the member count is not restored (AC-63a requires the numbers to come from the preview, not a particular set of them)                                                | this round: the catalogue                            |
| 2   | `22-event-detail-period` is **not signed**; it is re-cut to the shipped detail's table and verbs                                                                                                                                  | the refresh round                                    |
| 3   | **FR-39/AC-3 are amended to the count**: the read-only seven-column offerings panel the build dropped is removed from the spec, matching the owner's 2026-11-26 ruling and the shipped `2 (Sunday offering · Building fund)` line | this round: the ui spec, with its own review         |
| 4   | A **locked** event keeps `Preview dates` — the preview is a read, not a control the write refuses; the build gains it and `17` is re-cut to show it                                                                               | the code round and the refresh                       |
| 5   | The **standalone** edit is read-only: AC-56/FR-42b win over `event-periods:183`, which is amended; `18` and `19` are re-cut to the build                                                                                          | this round: the spec line; the refresh: the drawings |
| 6   | The create family takes **the build's one field order**; three states are re-cut and four re-captured; FR-42's citation of the retired `11-series-create.png` is corrected                                                        | the refresh, plus one citation fix here              |
| 7   | **Order**: sign → build the repair → one refresh round (12 re-cuts, 4 captures) → the copy and badge round                                                                                                                        | the programme                                        |
| 8   | Every signed state gains **claims for the deltas the audit found**, and the inventory gains the detail and edit surfaces                                                                                                          | the refresh                                          |
| 9   | Three code defects — the create's raw rule, the dialog's `Expected` against the rows' `Roster`, the list badging a period event `Standalone` — are fixed in **one Tier 1 round after the repair**                                 | the code round                                       |

**Acceptance criteria**

1. The signature is recorded against the live pin, not the archived v1.
2. FR-39 and AC-3 no longer require a panel the build does not render, and their changelog says why.
3. `event-periods:183` no longer contradicts AC-56 about a standalone edit.
4. FR-42 no longer cites a retired drawing.
5. The eight decisions are written where they bind, not only here.
6. No code, drawing or capture changes in this round.

## Review

Seat: consistent — `reviewer-pro` (`ollama-cloud/deepseek-v4-pro` `0813`): `98fd0e8` carries only document work and nothing is credited to a seat that never ran; `0813` differs from the recorded author.

`0813` reviewed the two behavioural amendments and returned **REWORK**: one P1, two P2s, two nits - all real.

- **P1** - retiring the offerings panel left FR-4 and the Solution bullet still requiring "the read-only offerings
  panel per occurrence". Both amended to the count with names.
- **P2** - AC-12 and EC-6 still said a skipped offering is "visible on the event detail"; both now say the set is
  carried per occurrence in the aggregate and the detail draws only the count.
- **P2** - FR-39 claimed the names "link to the giving surfaces" while the build renders destination-less links; it
  now says the link is presentational and claims nothing.
- **Nits** - the empty case (`None`) and FR-9's "what was collected" (the recorded total, not a per-occurrence list)
  are stated; the changelog now enumerates the four ripple clauses.

The confirmation pass returned `Standards: clean`, `Spec: met`, no P1 or P2.

## Verification

| Gate                          | Command                                                  | Result                                                   |
| ----------------------------- | -------------------------------------------------------- | -------------------------------------------------------- |
| format, lint, typecheck, test | `npm run verify:fast`                                    | pass 4/4 (1396 passed, 46 skipped, in 111 files)         |
| protected catalogue           | `npx vitest run tests/meta/protected-doc-review.test.ts` | 7 passed, the signature record attested                  |
| claim catalogue               | `npx vitest run tests/meta/mock-claims.test.ts`          | 77 passed                                                |
| spec review                   | `reviewer` seat, `deepseek-v4-pro` `0813`                | REWORK (1 P1, 2 P2, 2 nits), fixed, then `clean` / `met` |

gate-run 2026-11-30T09:16:46.440Z profile=fast steps=4/4 lines=4 bytes=921

## Git writes

| Brief | Actor    | Verb   | Variant | Reason                                                                                                                                                                                                 |
| ----- | -------- | ------ | ------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 1     | `parent` | commit | -       | the rung-2 seat refused the verb: its permission set denies the `git rev-parse` and `git status` verification its own brief requires, so it could not validate the brief; rung 1 was already exhausted |

## Mock sign-off

| Surface                            | Mock                                        | Capture                    | sha256     | Signer | Date       | Verdict    |
| ---------------------------------- | ------------------------------------------- | -------------------------- | ---------- | ------ | ---------- | ---------- |
| event edit, one-cycle period event | `mockups/v2-events/16-event-edit-cycle.png` | none until the build round | `326882e0` | owner  | 2026-11-30 | **signed** |

Mock coverage: claimed 6 · e2e-only 2 · deferred 0 · prose 0 (the branch's surface state, scored in `event-period-repair`).

The pin is the v1 the owner signed in the design round; the build round re-cut it to v3 at `141572c2` and holds
the current signature row.

## Mock parity

n/a — no comparison ran in this round.

## Parity

| State                    | mock.sha256 | Capture (baseline path)                   | Capture hash | Mechanism | Verdict                                         |
| ------------------------ | ----------- | ----------------------------------------- | ------------ | --------- | ----------------------------------------------- |
| `16-event-edit-cycle`    | `326882e0…` | none                                      | —            | -         | never compared — the build does not draw it yet |
| `22-event-detail-period` | `3b81db68…` | `ui/e2e/baseline/event-detail-period.png` | —            | read      | drifts — 22 findings, re-cut owed               |

## Acceptance

| Criterion                                                           | Met | Evidence                                                                                                         | Verdict  |
| ------------------------------------------------------------------- | --- | ---------------------------------------------------------------------------------------------------------------- | -------- |
| The signature is recorded against the live pin, not the archived v1 | yes | `v2-events.json` `signed` at `326882e0…`, attested at `c09d023d…`; `history.json` keeps v1 archived              | ACCEPTED |
| FR-39 and AC-3 no longer require a panel the build does not render  | yes | the amended FR-39/AC-3, and FR-4, FR-9, AC-12, EC-6 following them; `0813` confirmed no clause still requires it | ACCEPTED |
| `event-periods:183` no longer contradicts AC-56                     | yes | the sentence now cites AC-56/FR-42b (2026-11-25) as the later ruling                                             | ACCEPTED |
| FR-42 no longer cites a retired drawing                             | yes | `ui.md` and `event-audience.md` both name `10-event-create.html`                                                 | ACCEPTED |
| The decisions are written where they bind                           | yes | this doc's table names the round for each; the specs carry 1-5 and the backlog carries the rest                  | ACCEPTED |
| No code, drawing or capture changes                                 | yes | `git status` shows documents and one catalogue only                                                              | ACCEPTED |

## Deviations

- **The `AGENTS.md` §2 bullet lands in this commit.** The owner's 2026-11-30 ruling that any grill vocabulary is an
  instruction to run the `grill-flash` seat and present its round, with a wrong seat fact corrected beside the round
  rather than by rewriting it. It is a process change, not part of this round's decisions, and its record is in
  `protected-doc-reviews.json` at `a65bc3d9…`.
- **P1 ripples, not one amendment.** Retiring the offerings panel meant FR-4, FR-9, AC-12 and EC-6 also had to move;
  the first pass left them, `0813` caught them, and the changelog now lists all four.

- **The frontier was parent-relayed.** The seat wrote nine questions; the parent corrected three false facts and
  rewrote them as eight. The round is therefore _not_ a seat-run grill (owner, 2026-11-24). The seat's three false
  alarms, for the record: the catalogue pin was current (updated at 09:01, after its read), `history.json` does carry
  both cuts (under `states`, not the top level), and the PNG is newer than its HTML (08:58:45 against 08:57:19).
- **The parent overstated one finding to the owner** before checking it: the raw rule is printed by the create line
  (`EventFormPage.tsx:1321`), not by the edit, which renders the human label unless the rule is outside the
  vocabulary. Corrected in the decision table.
- **`22-event-detail-period` was withdrawn from the design round mid-sitting**, after the audit found 22 drifts in it;
  the design round's Plan and its acceptance line for that state were corrected to say so.
- Tier 2 parent-authored: the round produced decisions and documents and no code, so no worker was dispatched; the
  reviewer's seat verdict is in `## Review`.
- **The Tier was raised to 2 on 2026-11-30, and not during the round.** The branch that carries this record changes
  `src/schemas/events.ts` and `ui/src/`, so the round-doc gate (`scripts/check-round.mjs`, R4) holds every round doc in
  the change set to that floor; the tier states the level the change set is reviewed at.
