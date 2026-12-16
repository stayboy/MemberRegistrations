# Round — template-revision-description (publish summary + required reason)

|                        |                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "begin" (2026-12-16) after the spec amendment merged (#350); mock sitting first, then migration + wire + UI   |
| Base                   | `aaa85c1` (merge of main `8c24fc9` at open)                                                                                |
| Tier                   | 2 — additive migration, publish wire change, new dialog + rail display; reviewer gate independent                          |
| Mode                   | `attended` (14-question grill accepted in full, owner "all yes" 2026-12-15; spec re-approved at `1d164c56…`)               |
| Worktree               | `template-revision-description` (this session) — sole checkout of `feat/template-revision-description` at open             |
| Review rounds          | 0 build reviews yet; description grill (14 questions, accepted) + spec reviews (REWORK then ACCEPT, 0813) precede          |
| Gate runs in parent    | 1 (baseline)                                                                                                               |
| Spec                   | Template-revision description amendment APPROVED at `1d164c56…`, landed `94e301b` (#350): FR-87/FR-88, publish + read rows |
| Workers                | `single`                                                                                                                   |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build); parent opencode/muse-ember-1.1-free (integration)                    |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate words                                                    |

## Seats

| Seat         | Picked (local) | Period          | Class          | Candidate probed                        | Basis                                                                                                            |
| ------------ | -------------- | --------------- | -------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| worker       | `2026-12-16`   | off-peak        | `worker-flash` | `ollama-cloud/deepseek-v4.1-flash:1017` | Ranked off-peak lead; probed at build dispatch                                                                   |
| reviewer     | pending        | peak + off-peak | `reviewer-pro` | `opencode/deepseek-v4.1-flash-free`     | Tier 2 code-review rule (free 1214 leads both periods, probed PROBE_OK 2026-12-15); worker ran a different model |
| mock-builder | pending        | off-peak        | `mock-builder` | `ollama-cloud/deepseek-v4.1-flash:1017` | Off-peak provider by the window rule (class ranking still names clinepass; deviation recorded, as in U4a)        |

## Why

Publishing a template revision today records only who/when. The officer who published must type **why**,
and the system compiles **what changed**, both frozen on the revision and read back on the template's
Revisions rail — the PR-description pattern for template history (grill Q1–Q14, owner-accepted).

## Plan

1. **Mock sitting before the first code commit** (§14): publish dialog state (grouped compiled list,
   **Why this revision?** required field, consequence line, refusal-keeping-reason state) and the
   amended rail-expanded state (`39c` re-cut: published row shows clamped reason + full summary/reason
   expanded). Catalogue §10a pass for the new/amended states + claims (`NTF-EDT-REVISION` extended,
   publish-dialog pair) with writer + 0813 review; a CLEF decision-model parity screen (advisory,
   closed claims, `DM:` recorded) runs over the built captures at close — never a gate.
2. **Migration `0045` (named hard gate)** — additive nullable `publish_summary` / `publish_reason` on
   `notification_template_revisions` with the spec'd checks, Drizzle mirror + drift check, no backfill.
3. **Publish wire (named hard gate)**: body `{ publishReason }` required trimmed 1–500
   (`422 reason_required`), `If-Match` on publish (`409 template_revision_stale` / `422 if_match_required`),
   repeat publish idempotent-200 ignoring reason+token, refusal writes nothing. Summary compiled in the
   publish transaction on **resolved** per-slot content vs the ready revision being superseded
   (Applies to / Schedule / Messages; Variables and record fields excluded; derived `bodyText` never
   summarised). Revision reads expose both fields (null until published). Tests: insert-first-slot
   effective-change case, override-added, retimed, scope add/remove, empty-diff, first publish,
   refusal atomicity, stale token, repeat-publish ignores.
4. **UI**: Publish opens the confirmation dialog (saved head only; page Publish stays disabled while
   dirty; refusal keeps the dialog + typed reason, stale token re-reads the draft); Revisions rail rows
   show the clamped reason and expand to summary + reason. No menu/landing/plan-page surface.
5. **Gates**: parent `verify:fast` + `verify`, captures for the new states, CLEF screen recorded,
   Tier 2 review on free flash:1214; commit + PR on the owner's words.

## Deviations

- **Named hard gates (owner, 2026-12-15)**: the owner accepted the grill in full, naming this round's
  migration (`0045`) and publish wire change at spec approval (`94e301b`); recorded here per §17.
- **Record name/description history gap not closed**: the template record's name/description have no
  history (grill Q3 cost) — out of scope here; the summary covers revision content only.
- **Mock-builder off-ranking (window rule)**: the sitting dispatches on the off-peak Ollama serving
  while `mock-builder`'s ranking still names ClinePass first in both periods — deviation recorded,
  as in U4a; the seats ranking itself is not changed by this round.

## Review

Pending build. Reviewer at close: `reviewer-pro` on free flash:1214 per the Tier 2 rule (worker ran
flash:1017, a different model).

Seat: consistent — pending the close review; the reviewer seat (free flash:1214) stays independent of the worker.

## Verification

- Baseline on merged base `aaa85c1`: `verify:fast` 3/4 — single load flake in `event-parent-migration` (isolated **9/9 pass**); a pre-merge run on the round-open tree was 4/4. CI `verify` is the witness.
- Deps installed via the guard stamp in this worktree before the baseline.

gate-run 2026-12-16T04:19:50.182Z profile=fast steps=3/4 lines=25 bytes=1989

## Acceptance

Pending.
