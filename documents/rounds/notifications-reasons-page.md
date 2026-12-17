# Round — notifications-reasons-page (build the Reasons catalogue page and editor)

|                        |                                                                                                                                                                                                                                                                                             |
| ---------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Status                 | OPEN — owner "point to reasons page" (2026-12-17); grill round first, then spec/mock as the grill settles                                                                                                                                                                                   |
| Base                   | `3a38db6`                                                                                                                                                                                                                                                                                   |
| Tier                   | 2 — provisional until the grill settles the usage-count wire question (Tier 1 if the round proves UI-only against the existing API)                                                                                                                                                         |
| Mode                   | `attended` (owner pointed the round; grill frontier presented before any spec/code)                                                                                                                                                                                                         |
| Worktree               | `notifications-reasons-page` (this session) — sole checkout of `feat/notifications-reasons-page` at open                                                                                                                                                                                    |
| Review rounds          | 0 build reviews yet; grill pending                                                                                                                                                                                                                                                          |
| Gate runs in parent    | 1 (baseline)                                                                                                                                                                                                                                                                                |
| Spec                   | Notifications spec FR-83 + AC-105 already settle the behaviour (list names label/About/channels/notices-used/state + Edit/Retire; stepped editor with review last; fixed labelled sample previews, no member data). Whether a UI-spec clause or any amendment is needed is a grill question |
| Workers                | `single`                                                                                                                                                                                                                                                                                    |
| Implementer            | worker ollama-cloud/deepseek-v4.1-flash:1017 (build, pending the grill); parent opencode/muse-ember-1.1-free (integration)                                                                                                                                                                  |
| Verbs this round needs | `branch`, `commit`; `push`, `pr`, `merge` on the owner's separate word                                                                                                                                                                                                                      |

## Seats

| Seat         | Picked (local) | Period   | Class          | Candidate probed | Basis                                                                  |
| ------------ | -------------- | -------- | -------------- | ---------------- | ---------------------------------------------------------------------- |
| grill        | pending        | off-peak | `grill-flash`  | pending dispatch | §2: the grill-flash seat runs the round; off-peak order per seats.json |
| worker       | pending        | —        | `worker-flash` | —                | Settled at build dispatch                                              |
| reviewer     | pending        | —        | `reviewer-pro` | —                | Tier 2 code-review rule if Tier 2; Tier 1 parent acceptance otherwise  |
| mock-builder | pending        | —        | `mock-builder` | —                | Only if the grill orders re-cuts/new states beyond signed drawing 50   |

## Why

The composer (U4b, #356) reads the reason catalogue live, but the route that manages it — `/notifications/reasons` — is still the shell's placeholder. Officers cannot create, edit or retire the reasons the composer offers them without direct API calls, even though the backend is complete (`GET/POST/PUT /v1/notifications/change-reasons`, `POST /:id/retire`; FR-83/AC-105) and drawing 50 was signed on 2026-12-07. This round builds the page and its editor.

Known tensions the grill must settle (from the parent's pre-read, not settled):

- AC-105/drawing 50 name "the notices that used it" per reason; the reason read carries **no usage count** (`id, label, about, content, retiredAt, createdBy/At, updatedBy/At`). A count needs a wire change or a recorded omission.
- The editor AC-105 describes is stepped (review last; live previews stacked under fields; fixed labelled sample, no event, no member data) — a substantial surface next to the list page itself.
- Client API today has only `listChangeReasons`; create/update/retire client functions do not exist yet.

## Plan

1. **Grill round** (grill-flash seat): whole frontier in one numbered round, recommendation + cost per question (§2). No code before the frontier is empty and the owner approves any spec amendment.
2. **Spec/mock as settled**: notifications/UI spec amendment if the grill orders one (0813 review + owner hash approval), mock sitting if drawings beyond 50 are needed (owner sign-off naming folder/state/hash).
3. **Build**: Reasons page (filter bar, chips, list, row menus, states) + reason editor (create/edit, retire) against the settled contract; client API functions; per-code refusal copy where AC-105 names codes.
4. **Tests/captures**: DOM + e2e per AC-105 (filter/chips derivation, create/edit/retire flows, placeholder refusal, stepped previews with the fixed sample, retired-not-offered in composer); captures for every signed state drawn/used.
5. **Gates/review**: parent `verify:fast` (+ `verify` at close), Tier 1 parent acceptance or Tier 2 independent review per the settled tier; commit/PR on the owner's words.

## Grill

Pending the grill-flash round.

## Deviations

None yet.

## Review

Pending build.

Seat: consistent — pending the grill and close review; reviewer (if Tier 2) stays independent of the worker.

## Verification

- Baseline on `3a38db6` in this worktree: parent `verify:fast` **4/4 PASS**. Deps installed via the guard stamp in this worktree before the baseline.

gate-run 2026-12-17T05:24:07.046Z profile=fast steps=4/4 lines=4 bytes=960

## Acceptance

Pending.
