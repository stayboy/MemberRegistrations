# Round — template-revision-description (publish summary + required reason)

|                        |                                                                                                                            |
| ---------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "begin" (2026-12-16) after the spec amendment merged (#350); mock sitting first, then migration + wire + UI   |
| Base                   | `aaa85c1` (merge of main `8c24fc9` at open)                                                                                |
| Tier                   | 2 — additive migration, publish wire change, new dialog + rail display; reviewer gate independent                          |
| Mode                   | `unattended (auto-accept recommendations)` — owner "go unattended" 2026-12-16 for this round; gates unchanged              |
| Worktree               | `template-revision-description` (this session) — sole checkout of `feat/template-revision-description` at open             |
| Review rounds          | 0 build reviews yet; description grill (14 questions, accepted) + spec reviews (REWORK then ACCEPT, 0813) precede          |
| Gate runs in parent    | 1 (baseline)                                                                                                               |
| Spec                   | Template-revision description amendment APPROVED at `1d164c56…`, landed `94e301b` (#350): FR-87/FR-88, publish + read rows |
| Workers                | `single`                                                                                                                   |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build); parent opencode/muse-ember-1.1-free (integration)                    |
| Verbs this round needs | `branch`, `commit`, `push`, `pr`, `merge` (pre-authorised by unattended, 2026-12-16)                                       |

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

## Grill

Grill-flash seats, `grill-me` loaded first; owner "all yes" 2026-12-15; fixture-conflict grill same day, owner "all yes" 2026-12-16.

1. **Baseline for the compiled diff.** Recommendation: the ready revision being superseded (named in the summary, e.g. "since r7"), not `revision − 1`. Cost: baseline unaddressable by number in the payload; a test must pin the overwritten-in-place case.
2. **Diff unit.** Recommendation: resolved per-slot/per-channel content (FR-70 inheritance), structural moves named separately — never stored JSONB. Cost: a resolver domain function with real test surface (insert-first-slot case).
3. **Sections.** Recommendation: Applies to · Schedule · Messages only; Variables (derived) and record name/description excluded. Cost: the section enum becomes contract; record name/description history gap remains open (noted, out of scope).
4. **Line wording.** Recommendation: slots named by kind + anchor in officer words, field-level payload lines, derived `bodyText` suppressed, no word-diff. Cost: a second vocabulary to hold in step with the editor; wording frozen at publish.
5. **Pre-publish surface.** Recommendation: Publish opens a confirmation dialog (grouped compiled list + reason + consequence line) publishing the saved head only; page Publish stays disabled while dirty. Cost: one extra click, one new mock state, focus-trap tests.
6. **Reason requirement.** Recommendation: required, trimmed 1–500, `422 reason_required` when blank (Cancel-reason precedent). Cost: friction on trivial fixes.
7. **Degenerate cases.** Recommendation: first publish lists what the template sets; empty-diff publish succeeds and is named as no-change, reason still required. Cost: history can contain no-op revisions; audit rests on the reason.
8. **Storage.** Recommendation: server compiles and stores the summary frozen in the publish transaction, read-only; the officer reason is a separate column. Cost: frozen wording cannot be improved retroactively.
9. **Consequence line.** Recommendation: the dialog states in-force plans keep their frozen revision (counted snapshot from the in-force read). Cost: one more read that can lag or fail, captioned as a snapshot.
10. **Refusal and repeat.** Recommendation: a refused publish stores nothing and keeps the typed reason in the open dialog (client-side); a repeat publish ignores carried reason and token. Cost: long reasons retyped after close; the API must accept-and-ignore explicitly.
11. **Publish token.** Recommendation: Publish gains `If-Match` (`409 template_revision_stale` / `422 if_match_required`), repeat exempt. Cost: a second wire change; stale handling must re-read the draft in the dialog.
12. **Wire and migration.** Recommendation: body `{ publishReason }`; nullable `publishSummary`/`publishReason`; additive migration `0045`, no backfill. Cost: two hard gates (migration + wire) the round must name.
13. **Naming.** Recommendation: `publishSummary`/`publishReason`, UI label "Why this revision?"; never bare `reason` (change-notice entity, cancel stamp) or `description` (record field). Cost: clunky column names; copy review against three existing uses.
14. **Presentation and tier.** Recommendation: Revisions rail only (clamped reason line, expanded summary + reason); Tier 2. Cost: the reason sits one click deep; the full review pass applies.
15. **Fixture conflict — which r8 (F-Q1).** Recommendation: (a) four slots — r8 adds the 2-day Reminder, the plan page offers Revise; the added slot is not the Start (F1) and hiding the Schedule section alone (b) is incoherent because the addition is itself schedule (F2). Cost: 29 drawing files, 6 live signatures voided and 11 stale pulled forward, an owner re-sign sitting.
16. **69 compiled lines (F-Q2).** Recommendation: Schedule — "Reminder, 2 days before each occurrence — added" plus the ownership-move line; Messages — only "Reminder, 1 day before each occurrence — message changed through the first Reminder". Cost: none beyond the 69 re-cut.
17. **28 replacement line and 68 (F-Q3).** Recommendation: Revise wording (writes plan revision r5, rematerialises future instances, sent history untouched); 68 unchanged for coherence (drawn pre-adoption; an adoption drawing is a larger optional change). Cost: one sentence across 8 plan-page files; 6 signatures if the adoption drawing were taken.
18. **FR-87 consequence sentence (F-Q4).** Recommendation: clarifying branch — "until re-frozen — or, when the newer ready revision's schedule differs, until revised (AC-92's schedule test decides which)". Cost: a §2 review + re-approval cycle for one sentence.
19. **Unchanged-section omission (F-Q5).** Recommendation: lapses under (a) — the fixture demonstrates all three sections, so no omission sentence is needed. Cost: zero under (a); a spec sentence plus re-approval if (b′) were ever revived.
20. **Schedule-section evidence (F-Q6).** Recommendation: (a) provides the drawing free; unit coverage in the build tests carries the behaviour. Cost: none beyond (a); under (b′) a backlog row admitting no visual evidence.
21. **Sequencing and re-sign (F-Q7).** Recommendation: one pass — spec line, drawings, catalogue signed→target moves — then one owner re-sign sitting; §10a review over the claim edits. Cost: the round cannot close on the mock gate until that sitting; the review cycle runs over the claim edits.
22. **39c rail note (F-Q8).** Recommendation: two-verb wording in the same re-cut ("Revise is what adopts r8 — its schedule differs, so Re-freeze does not apply"). Cost: one sentence in a state already being redrawn.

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
- **Unattended close-out (owner, 2026-12-16)**: sitting re-signed by the owner after the Revise-line re-cut (16 states re-recorded; 6 live signatures voided and re-signed, 11 stale pulled forward); unattended mode auto-accepts remaining grill recommendations, with commit/push/PR/merge pre-authorised for this round. Builder note: seven older plan states (32, 55–60) have no generator in `build-notifications.mjs` — their HTML was string-patched for the line change and recorded; a future full rebuild will not reproduce them.
- **Baseline README rows penned by the build worker (Slice C)**: the capture rows/drift paragraph were written during Slice C rather than through the protected-writer seat; the text goes through §10a review + re-pin before landing (recorded here as the provenance deviation).
- **Mock-builder off-ranking (window rule)**: the sitting dispatches on the off-peak Ollama serving
  while `mock-builder`'s ranking still names ClinePass first in both periods — deviation recorded,
  as in U4a; the seats ranking itself is not changed by this round.

## Review

Pending build. Reviewer at close: `reviewer-pro` on free flash:1214 per the Tier 2 rule (worker ran
flash:1017, a different model).

Seat: consistent — ran as opencode/deepseek-v4.1-flash-free (Tier 2 free 1214 lead); worker ran a different model, so the split holds.

Verdict: **ACCEPT** (re-review after fix batch `fdbcef7` + spec `709af1a`): both P1s closed (publishedAt rail predicate; preview row + codes spec'd and owner-approved), P2s closed (shared schedule test; fixture branch aligned, captures re-shot), P3 batch done except four cosmetic/latent items recorded to backlog.

## Mock sign-off

| Surface                                   | Mock                                                   | Capture                                                     | sha256              | Signer | Date       | Verdict |
| ----------------------------------------- | ------------------------------------------------------ | ----------------------------------------------------------- | ------------------- | ------ | ---------- | ------- |
| Template editor - publish confirmation    | `mockups/notifications/69-template-publish-dialog.png` | `ui/e2e/baseline/notifications-template-publish-dialog.png` | `d6dbc102e2ce6536.` | owner  | 2026-12-16 | signed  |
| Template editor - revisions rail expanded | `mockups/notifications/39c-rail-expanded.png`          | `ui/e2e/baseline/notifications-template-rail-expanded.png`  | `fa6c1df98fbfe431.` | owner  | 2026-12-16 | signed  |

Mock coverage: claimed 2 · e2e-only 0 · deferred 0 · prose 0.

Captures are produced in Slice C against the built editor (39's existing capture re-shot with them).

## Verification

- Baseline on merged base `aaa85c1`: `verify:fast` 3/4 — single load flake in `event-parent-migration` (isolated **9/9 pass**); a pre-merge run on the round-open tree was 4/4. CI `verify` is the witness.
- Slice A (migration 0045 + publish summary/reason/If-Match + publish-preview) parent spot-gate: compiler/templates/preview/migration/snapshot/divergence **72 passed, 3 skipped** (pooled legs).
- Slice B (publish dialog + Revisions rail) parent gate: PublishDialog + TemplateEditorPage dom **26/26 passed**.
- Slice C (captures 69/39c + table/clamp fixes): capture run 3/3 (editor byte-identical, dialog + rail-expanded new); parent `verify:fast` **4/4 PASS** at close (gate-run 2026-12-16T05:39:39.724Z).
- Tier 2 fix batch (rail `publishedAt` predicate, shared schedule test incl. slotId, fixture branch alignment + re-shoots): parent gate api/compiler **70 passed** + dom **64 passed**. `DM: clef:27b-cloud` via `scripts/round/decision-probe.mjs` (advisory): 69 PUBLISH PARTIAL 0.80, PUBLISH-LIST PARTIAL 0.52 (permuted PRESENT 0.57, unstable), PUBLISH-REASON PRESENT 0.92; 39c REVISION PRESENT 0.77 below-bar-but-correct-by-eye — structure confirmed, numeric drift is the fixture's, recorded in the baseline README.
- Fixture-conflict re-cut signed by the owner 2026-12-16 (Revise line across 17 plan states, rail note across 12 editor states, 69/39c corrections); FR-87 consequence clarification approved at `5a11f0a9…`.
- Deps installed via the guard stamp in this worktree before the baseline.

gate-run 2026-12-16T04:19:50.182Z profile=fast steps=3/4 lines=25 bytes=1989

## Acceptance

Parent accepts: publish now compiles a frozen change summary beside a required officer reason (migration `0045`, publish wire with `If-Match`, preview read spec'd at `ba356484…`), shown in the confirmation dialog and read back on the Revisions rail; Tier 2 review ACCEPT after the fix batch (4 P3s to backlog). Unattended close-out: commit → push → PR → CI → squash merge under the owner's 2026-12-16 unattended authorisation.
