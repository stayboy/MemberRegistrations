# Preventing one event's happenings from affecting templates used on other events

**Status: research only.** No spec change, no code change. Findings are against
primary sources in this repo: the approved notifications spec and the code that
implements it, cited as `path:start-end` for every load-bearing claim.

**Question.** How do we prevent one event's happenings on one event from
affecting a template used on other events, given templates and notification
plans? The flier is the worked example: fliers change frequently per event,
different events need different designs, and that must not force a template
revision (which every other plan on the template can then re-freeze into).
Generalise beyond the flier to per-event content/schedule happenings where the
same isolation question arises.

**Headline answer.** Today a plan in force is already isolated from a template
edit — it freezes `(template_id, template_revision)` and resolves its flier
through that pair. The contamination is in the _adoption_ path and in the
_only available remedy_: there is no per-event flier at all, so changing a
poster for one event forces a template-revision publish, after which every
other plan on that template may re-freeze the new poster in (bundled with
every other content change in that revision), and every future
materialisation picks it up automatically. The recommended fix is to move the
isolation point one step later than the template revision and one step earlier
than the send: an **event-level flier asset**, **bound onto the plan revision
at materialise/re-freeze time and copied onto each instance at instance
creation**, with an explicit per-event "update flier" act that re-points only
that event's `scheduled` instances. The template flier remains the default
when an event has none of its own.

---

## 1. Current flier/content flow, end to end

### 1.1 Where a flier lives today: the template revision, not the event

- The spec's Solution says revising a plan "materialises the frozen template
  revision's slots, **the event's own audience** and the flier"
  (`documents/specs/member-registrations-event-notifications.md:233-235`) —
  note the asymmetry this research turns on: audience is the _event's own_,
  the flier is the _template revision's_.
- N-9: "One active flier per **template revision**"
  (`documents/specs/member-registrations-event-notifications.md:861-862`);
  FR-22 restates it as a MUST
  (`documents/specs/member-registrations-event-notifications.md:1559-1562`).
- The `event_fliers` table still carries the historical name, but is keyed to
  the template revision: `template_id` + `template_revision` NOT NULL, a
  composite FK to `notification_template_revisions`, token unique, and a
  _partial unique index on `(template_id, template_revision)`_ — one flier
  per template revision, enforced in DDL
  (`src/db/schema.ts:1066-1110`, key lines 1080-1095). The spec records this
  re-key explicitly: "`event_fliers` **re-keyed in place** to
  `(template_id, template_revision)`"
  (`documents/specs/member-registrations-event-notifications.md:1369-1373`),
  decision Q7: "The flier moves to the template revision"
  (`documents/specs/member-registrations-event-notifications.md:1400`).
- The three event-scoped flier verbs are retired in the spec's route table
  (`documents/specs/member-registrations-event-notifications.md:1280-1282`),
  and the plan routes file repeats it in code: "The retired authoring `PUT`,
  its preview and the event-scoped flier verbs are not registered at all:
  authoring lives on the template" (`src/routes/notification-plans.ts:12-19`).

### 1.2 Storage and public serving (already owner-independent)

- Bytes live behind the `FlierStore` port (`save`/`load`/`discard`), addressed
  by a 32-random-byte token, storage key `fliers/<token>`; the row records
  store, key, content type, size and sha256
  (`documents/specs/member-registrations-event-notifications.md:869-875`;
  `src/storage/flier-store.ts:29-41`). Adapters: `db` (bytes in the row) and
  `s3` (object key); both must serve identical bytes (AC-19,
  `documents/specs/member-registrations-event-notifications.md:2223`).
- Serving is public and token-only: `GET /fliers/{token}` validates a
  64-hex token, loads the row **by token alone**, and streams the bytes with
  immutable caching (`src/routes/notification-fliers.ts:16-38`;
  `src/repos/notification-plans.ts:169-183`). **Nothing in the serving path
  knows which template, revision, plan or event a flier belongs to.** This
  matters for every option in §3: a new owner/keying for flier rows needs no
  change to the public surface, provided tokens stay 32 random bytes.
- The token is the credential and must stay unguessable: FR-35 ("the flier URL
  MUST be unguessable",
  `documents/specs/member-registrations-event-notifications.md:1610-1611`).

### 1.3 Writing a flier today: template editor verbs, copy-on-write drafts

Routes (all bearer, under the template): `PUT/GET/DELETE
/v1/notification-templates/{id}/flier`
(`src/routes/notification-templates.ts:138-161`), raw image body capped at
2 MiB (`src/routes/notification-templates.ts:16-30`).

What `writeFlier` actually does (`src/repos/notification-templates.ts:1556-1598`):

1. Sniffs magic bytes, mints a new random token, hashes sha256.
2. Resolves the _writable_ revision: the head draft if the head is a draft,
   otherwise a **new draft cloned from the ready head**
   (`src/repos/notification-templates.ts:1537-1547`). The clone "deliberately
   carries **no flier**" — it copies scope/schedule/content only
   (`src/repos/notification-templates.ts:1442-1471`).
3. Saves the new object, **discards the previous object on that same draft
   revision**, deletes that revision's flier row, inserts the new row
   (`src/repos/notification-templates.ts:1571-1596`).

Consequences, all load-bearing for §2:

- Uploading a flier when the head is `ready` **creates a whole new draft
  template revision** (full copy of scope/schedule/content) as a side effect.
- Uploading when the head is already a draft **replaces that draft's object in
  place** and discards the old draft object — the ready revision serving
  plans in force is untouched.
- `deleteFlier` mirrors this: on a draft it discards that draft's own object
  (guarded by an "is this object shared?" check,
  `src/repos/notification-templates.ts:1600-1613`) and row; on a ready head it
  clones a flier-less draft instead of touching the ready flier
  (`src/repos/notification-templates.ts:1615-1641`).

A template _save_ that writes a new revision (head was ready) carries the
head's flier forward as a **new token with copied bytes**, so the old public
URL keeps resolving (`src/repos/notification-templates.ts:849-852`,
`src/repos/notification-templates.ts:893-896`,
`src/repos/notification-templates.ts:1486-1531`; FR-61,
`documents/specs/member-registrations-event-notifications.md:1789-1792`).
The copy is byte-for-byte through the store, never a shared pointer, because
"a delete on the new draft removes only the new row and never the image a
sent message still points at"
(`documents/specs/member-registrations-event-notifications.md:887-891`).
Evidence: `tests/api/notification-flier.test.ts:267-306` (carry as new token,
old token still serves), `tests/api/notification-flier.test.ts:308-338`
(delete of new draft removes only the new row/object), and a lost store
object fails the whole save with no revision written
(`tests/api/notification-flier.test.ts:387-411`).

Publish flips the head draft to `ready` and supersedes the previous ready
revision in one transaction (`src/repos/notification-templates.ts:909-936`;
FR-87, `documents/specs/member-registrations-event-notifications.md:2042-2052`).
Only a ready revision serves; materialisation and re-freeze take the newest
ready and ignore drafts
(`documents/specs/member-registrations-event-notifications.md:1331-1337`).

### 1.4 Materialisation: the plan freezes a pointer, copies slots, copies no flier

- `notification_plan_revisions` carries exactly one frozen
  `(template_id, template_revision)` pair (composite FK), a
  `default_snapshot` JSON, status, and cancel stamps — **no flier column**
  (`src/db/schema.ts:885-935`, pointer at 904-906, snapshot at 909-910).
  Spec: "The template is frozen, never copied… the plan's rows never hold a
  second copy of the text"
  (`documents/specs/member-registrations-event-notifications.md:540-543`).
- `revise()` picks the template via scope + newest ready
  (`src/repos/notification-plans.ts:369-427`, `newestReady` at 141-153),
  inserts the plan revision row with the frozen pair and a fresh
  `default_snapshot` (`src/repos/notification-plans.ts:631-646`), then
  `materialise()` copies the schedule into **plan-owned slot rows**
  (`src/repos/notification-plans.ts:470-526`, inserts at 489-511; slot rows
  are revision-keyed, `src/db/schema.ts:937-961`) and creates instances.
  **No flier row is created, copied or referenced by the plan revision.**
- The plan _read_ derives the flier fresh from the frozen pair:
  `flierRow(client, current.template_id, current.template_revision)`
  (`src/repos/notification-plans.ts:287-292`). The wire plan schema's
  `flier` is that derived metadata (`src/schemas/notifications.ts:141-155`),
  and the revise input has no flier field at all
  (`src/schemas/notifications.ts:157-169`).
- N-15's stated consequence: "No slot, template, flier or audience authoring"
  on the plan page (`documents/specs/member-registrations-event-notifications.md:1357-1359`).

### 1.5 Send time: fan-out and delivery resolve the flier joinably-from the frozen pair

- Each instance records the plan revision it was created from
  (`src/db/schema.ts:1238`; spec: "An instance already created keeps its
  revision; future instances use the latest revision in force",
  `documents/specs/member-registrations-event-notifications.md:551-552`).
- `bodyContext()` joins instance → plan revision → template revision
  (`src/repos/notification-deliveries.ts:222-247`) and then looks the flier
  up by `(template_id, template_revision)`
  (`src/repos/notification-deliveries.ts:290-311`). That one `flierRef`
  feeds every channel: email inline attachment
  (`src/repos/notification-deliveries.ts:947-958`; renderer at
  `src/domain/notifications/render.ts:256-281`), WhatsApp header media
  (`src/repos/notification-deliveries.ts:962-978`; renderer at
  `src/domain/notifications/render.ts:349`).
- Fan-out separately re-derives the flier row id by the same join and stamps
  it onto each inbox message (`flier_id`, FK at `src/db/schema.ts:1320`,
  `src/db/schema.ts:1340-1344`; insert at
  `src/repos/notification-deliveries.ts:517-524` and
  `src/repos/notification-deliveries.ts:538-561`). Today the two derivations
  cannot disagree because both key off the same immutable pair.
- Change notices are not exempt: a `change` instance's context carries the
  same frozen-pair flier (`src/repos/notification-deliveries.ts:315-334`),
  WhatsApp notice sends use it as media URL
  (`src/repos/notification-deliveries.ts:905-917`), and the composer's etag
  includes the flier token as a moved fact requiring re-approval
  (`src/repos/notification-change-notices.ts:436-450`,
  `src/repos/notification-change-notices.ts:472-489`).
- Template preview (the officer's "what will this send" surface) renders the
  **head revision's** flier (`src/repos/notification-templates.ts:1155-1159`).

### 1.6 The editor UI today

The UI template client exposes list/detail/create/save/publish/archive/
events/preview — no flier path or function
(`ui/src/api/notification-templates.ts:213-243`,
`ui/src/api/notification-templates.ts:373-388`). The WhatsApp pane states
"The flier is the template's header image and belongs to the server; the
pane does not offer it (U1b-2)" (`ui/src/pages/notifications/SlotContentPanes.tsx:64-65`).
So in the shipped UI an officer cannot upload a flier at all yet; via the API
the only door is the template-level verb above.

### 1.7 Walkthrough: "change the flier for event A" today

1. Officer wants a new poster for event A only. There is no event door
   (§1.1). She uploads to the shared template → new draft revision cloned
   from ready (content/schedule/scope copied, no flier) + her image
   (§1.3).
2. She publishes → that draft becomes the newest `ready`; the old ready is
   superseded (§1.3). **Every** plan still in force keeps its old frozen
   pair and old flier — sends from already-created instances are unchanged.
3. To make event A's _next_ sends use the poster she re-freezes A's plan
   (if the schedule is identical) — adopting the whole new revision. To make
   any _already-created_ instance change, nothing short of
   Cancel-then-Revise (new instances) works, because instances keep their
   creating revision (§1.5) — and re-freeze "moves no instance"
   (`documents/specs/member-registrations-event-notifications.md:554-556`;
   test `tests/api/notification-plan-materialisation.test.ts:225-226`).
4. Meanwhile event B's officer sees `newerReadyRevision` on B's plan read
   (`src/repos/notification-plans.ts:281-284`) and may re-freeze B onto A's
   poster at any time; and event C, first revised tomorrow, materialises
   with A's poster automatically (§1.4).

---

## 2. Contamination paths today

Isolation that _does_ hold: a template edit, draft or publish never rewrites
an in-force plan, an existing instance, a sent message, or its public token.
That is the frozen-pair design working as spec'd
(`documents/specs/member-registrations-event-notifications.md:285-288`).
The paths below are where one event's poster change reaches other events —
all of them run through **publish + adoption**, because publish is the only
way to affect sends and adoption is all-or-nothing per revision.

**P1 — New materialisations inherit the newest ready flier.**
`pickTemplate` always takes `newestReady`
(`src/repos/notification-plans.ts:396-403`, `src/repos/notification-plans.ts:425-426`).
Any event first-revised, or cancelled-and-revised, after A's poster is
published sends with A's poster — no officer decision about _that_ event
involved. This is by design for wording; for a poster it is the leak.

**P2 — Re-freeze adopts the flier bundled with everything else.**
Re-freeze writes plan `revision + 1` with identical slots and the pointer
moved to the newest ready revision (`src/repos/notification-plans.ts:665-722`;
FR-63/FR-82,
`documents/specs/member-registrations-event-notifications.md:1777-1781`,
`documents/specs/member-registrations-event-notifications.md:1959-1964`).
There is no flier-only (or content-only) adoption: re-freezing into A's
poster also adopts every wording/scope/schedule-adjacent change in that
revision. The plan read actively advertises this (`newerReadyRevision`,
§1.7 step 4). Backlog already notes the chore shape: adoption is one plan at
a time, no bulk verb (`documents/backlog.md:177` — search "Bulk re-freeze").

**P3 — Schedule coupling blocks the remedy entirely.**
If the newer revision's schedule differs slot-for-slot, re-freeze is refused
`409 template_schedule_changed` (`src/repos/notification-plans.ts:691-698`;
test `tests/api/notification-plan-materialisation.test.ts:236-269`). A poster
change bundled (P4) with any schedule tweak therefore cannot be adopted
without Cancel-then-Revise — which rematerialises slots and instances for
that event, a far larger blast than a poster swap.

**P4 — A flier upload clones and can bundle unrelated draft content.**
Upload on a ready head clones the _entire_ ready revision as the new draft
(`src/repos/notification-templates.ts:1448-1471`). Anything then edited into
that draft rides along when it is published to ship the poster. Conversely a
pure wording save copies the flier object forward (§1.3), so every content
revision churns a duplicate object and can fail outright if the store lost
the bytes (§1.3, lost-object test). Flier frequency is thus coupled to
revision frequency in both directions — exactly the forced-revision problem
in the question.

**P5 — Draft flier is what every preview shows.**
Preview renders the head revision's flier regardless of ready state
(`src/repos/notification-templates.ts:1155-1159`). While A's poster sits in
an unpublished draft, previews for _other_ sample events matching the same
template show A's poster as the header thumbnail.

**P6 — Change notices inherit the frozen template poster per date.**
A per-date correction cannot carry its own poster: notice sends resolve the
flier through the plan's frozen pair (§1.5), and the composer treats that
token as a fact that must be re-approved if it moves
(`src/repos/notification-change-notices.ts:472-489`). Publishing + re-freezing
changes the poster attached to a cancellation correction — the one message
whose whole job is describing _this_ date accurately.

**P7 — What is _not_ contaminated (the boundary to preserve).**
Already-created instances resolve content and flier via their creating plan
revision (§1.5), so a retry/replay of an old instance re-renders with the
old poster; inbox rows keep their stamped `flier_id` (§1.5); sent mail keeps
its token URL resolving forever (§1.3). Any fix must keep P7's properties —
in particular "one binding per instance, read identically at fan-out and at
send" — or it trades cross-event contamination for within-event divergence.

---

## 3. Options for per-event flier isolation

Four options as briefed. For each: mechanism, what changes, blast radius,
re-freeze semantics, migration/gate implications, fit with N-15/FR-61.

### Option A — Status quo: flier stays on the template revision

- **Mechanism.** As today (§1). Change a poster = draft + publish template
  revision; adopt per plan via re-freeze or Cancel+Revise.
- **What changes.** Nothing.
- **Blast radius.** Zero for in-force plans and existing instances until an
  officer adopts; unbounded _after_ publish — every future materialisation
  (P1) and every re-freeze (P2) on the template. Churn coupling P3/P4
  grows with poster frequency: frequent per-event poster swaps mean frequent
  template revisions, each a re-freeze opportunity for every other event.
- **Re-freeze semantics.** Unchanged: whole-revision adoption, identical
  slots required, no instance moves. A flier-only change is indistinguishable
  from a wording/scope change.
- **Migration/gates.** None. Public token surface unchanged (§1.2).
- **Fit.** Perfect N-15 (flier on template revision is Q7's decision,
  `documents/specs/member-registrations-event-notifications.md:1400`) and
  FR-61 copy-forward (§1.3). Fails the stated requirement directly: per-event
  designers must force template revisions, and different events cannot hold
  different posters except by freezing different revisions wilfully.

### Option B — Plan-revision flier binding, copied at materialise/revise

- **Mechanism.** `notification_plan_revisions` gains a `flier_id` (FK to a
  flier row). At `revise()` and at `reFreeze()` the binding is _copied_ from
  the source that revise/re-freeze would otherwise resolve live: either a
  pointer copy (same row id as the template revision's flier) or a byte copy
  (new token+object, FR-61 style). Fan-out/send then resolve the flier from
  the **plan revision's binding**, not by re-joining the template revision.
- **What changes.**
  - _Schema:_ one nullable FK column on plan revisions
    (`src/db/schema.ts:885-935` gains a field beside the pair at 904-906);
    unique indexes on `event_fliers` unchanged for the pointer variant.
  - _Serving:_ none — token route is owner-blind (§1.2).
  - _Materialise/re-freeze:_ `revise` inserts the binding beside the pair
    (`src/repos/notification-plans.ts:631-646`); `reFreeze` copies the new
    revision's binding (`src/repos/notification-plans.ts:708-722`). Note
    reFreeze today copies _slots_ but not instances
    (`src/repos/notification-plans.ts:723-741`) — same shape for the binding.
  - _Fan-out:_ `bodyContext` and the fan-out flier-id query read the plan
    revision's `flier_id` instead of joining `event_fliers` on the template
    pair (`src/repos/notification-deliveries.ts:296-311` and
    `src/repos/notification-deliveries.ts:517-524`); change-notice
    `flierToken` likewise (`src/repos/notification-change-notices.ts:436-450`).
  - _UX:_ none by itself. **B alone does not give per-event posters** — it
    only changes _where the pointer is read from_. A new poster still arrives
    via a template publish and is adopted via re-freeze (P1/P2 unchanged in
    shape, one join shorter). B only pays off combined with a per-plan edit
    door (Option C's upload, or a plan-page flier replace) — then the binding
    is what makes that door safe: replacing it writes a new plan revision
    with a new binding and touches no other plan.
- **Blast radius.** Pointer variant: zero new objects; a delete on the
  template draft can never remove an object a plan revision points at
  _provided_ the delete honours the existing shared-object guard
  (`src/repos/notification-templates.ts:1605-1613`) — but today that guard
  only checks other `event_fliers` rows naming the same storage key, so the
  guard must grow to check plan-revision bindings too. Byte-copy variant:
  storage cost per plan revision per adoption (same cost class as FR-61
  copy-forward), delete safety by construction.
- **Re-freeze semantics.** Re-freeze re-copies the binding from the newest
  ready revision — adopting a new template poster now _overwrites_ a plan's
  own poster if one had been set per-plan. Unless the spec says otherwise,
  that silently reintroduces P2 for any plan that customised its poster.
  The binding needs a stated precedence (e.g. re-freeze copies only when
  the plan binding was itself copied from the template).
- **Migration/gates.** Additive nullable column = migration gate (FR-48
  requires naming it,
  `documents/specs/member-registrations-event-notifications.md:1805-1807`).
  No new public surface; token format unchanged.
- **Fit.** N-3 says "The template is frozen, never copied… the plan's rows
  never hold a second copy of the text"
  (`documents/specs/member-registrations-event-notifications.md:540-543`) —
  a binding column is a pointer, not text, but the spec sentence will need a
  flier carve-out. FR-61 unaffected. Slots are the precedent: copied at
  materialise into plan rows (`src/repos/notification-plans.ts:489-511`)
  precisely so later template edits cannot move a plan — B extends that
  house pattern from schedule to poster.

### Option C — Event-level flier, referenced at materialise time

- **Mechanism.** A flier asset owned by the _event_: new rows keyed by
  `event_id` (new table, or `event_fliers` gaining `event_id` with the
  template columns made nullable and partial uniques split per owner).
  Upload mints a new token/object each time (append-only; "current" =
  latest live row, suppression-style revoke/supersede). At `revise()` /
  `reFreeze()` the plan **references** the event's current asset — or, in
  the strong form recommended in §5, copies that reference onto each
  instance at creation. Precedence: event asset if present, else the frozen
  template revision's flier (shared-template default kept).
- **What changes.**
  - _Schema:_ new keying on `event_fliers` or a sibling table; the current
    composite FK + `template_id/template_revision NOT NULL`
    (`src/db/schema.ts:1080-1091`) must be relaxed per owner. A sibling
    table (`notification_event_fliers`) avoids destabilising the
    template-revision rows that sent messages still resolve through, at the
    cost of two flier tables behind one store port.
  - _Serving:_ none. `loadFlier` is by token only (§1.2); the route, headers
    and immutability are reusable verbatim.
  - _Editor/plan UX:_ a resurrected event door — `PUT/GET/DELETE
/v1/events/{eventId}/flier`, the exact routes retired at
    `documents/specs/member-registrations-event-notifications.md:1280-1282`.
    Placement is constrained by FR-39: an `active` event is locked from edit
    (record/schedule/audience/venue answer `409 event_locked`; tags are the
    one stated exception,
    `documents/specs/member-registrations-event-notifications.md:1618-1624`).
    A flier upload is not a record edit, but putting it on the event form
    collides with the lock's UI. The plan page is the natural home: it is an
    Events route that already hosts Revise/Re-freeze/Cancel
    (`src/routes/notification-plans.ts:30-43`) and, by spec, live Send
    controls (FR-90,
    `documents/specs/member-registrations-event-notifications.md:2082-2098`).
    That requires amending N-15's "no flier authoring" on the plan page
    (`documents/specs/member-registrations-event-notifications.md:1357-1359`)
    — a deliberate, recorded reversal of half of Q7 (template flier stays as
    default; event flier becomes an _override asset_, not template words).
  - _Plan read/preview:_ plan `flier` becomes event-asset-or-template
    derivation (`src/repos/notification-plans.ts:287-292`); template preview
    with `sampleEventId` should show that event's poster, not the head
    revision's (`src/repos/notification-templates.ts:1155-1159`).
- **Blast radius.** Upload alone: zero other events affected — this is the
  option that actually answers the question. Within the event, semantics
  depend on the binding point, which is the crux:
  - _Live reference_ (fan-out looks up the event's current asset at send
    time): next send of every scheduled instance uses the new poster with no
    further act. Simple, immediate — but it makes the poster **live state**
    like a suppression, breaking the frozen-fact pattern the composer etag
    encodes (§2 P6) and risking fan-out/send divergence (§2 P7): fan-out
    stamps `flier_id` on the inbox row, the send job re-derives the flier
    later; a poster swap between them attaches a different image to email/
    WhatsApp than the inbox row names. Replay of an old delivery would also
    silently carry the new poster.
  - _Snapshot at materialise_ (binding copied to plan revision — Option B —
    or to instance): an in-force plan keeps sending the poster it froze
    until an explicit per-event act adopts the new asset. That act needs
    defining: Cancel+Revise is disproportionate (rematerialises instances,
    P3); a flier-only act on the plan (revision+1, same template pointer,
    identical slots, new binding — reFreeze's shape,
    `src/repos/notification-plans.ts:665-749`) is proportionate but, per
    §1.7 step 3, already-created instances still resolve via their creating
    revision, so for a one-off event inside the 90-day horizon the new
    poster would not reach the next reminder. §5 resolves this with a
    scheduled-instances-only re-point, mirroring FR-92's boundary.
- **Re-freeze semantics.** Must be stated: re-freeze adopts the newest ready
  _template_ flier only as fallback — it must not clobber an event asset
  binding (Option B's hazard). With precedence "event asset wins", re-freeze
  becomes poster-neutral for events that have their own asset, which is the
  desired isolation.
- **Migration/gates.** Migration (new keying/columns) **and** wire contract
  (resurrected event flier verbs + changed `flier` semantics on plan read
  and preview). Public token surface: routes/handlers unchanged, but FR-48
  still requires the surface be _declared_ when the round names its gates
  (`documents/specs/member-registrations-event-notifications.md:1805-1807`)
  because new unguessable public URLs become mintable through a new door.
- **Fit.** Against literal N-15/FR-22 (flier per template revision,
  `documents/specs/member-registrations-event-notifications.md:1559-1562`) —
  needs a spec amendment reversing Q7 _in part_. For it: FR-86 already moved
  audience to the event ("recipients are the event's own audience",
  `documents/specs/member-registrations-event-notifications.md:2038-2041`),
  and the plan page already hosts per-event live controls (suppressions,
  FR-90) — the objection is to _template-words_ authoring on the plan page,
  and a poster asset is not template words.

### Option D — Per-occurrence notice attachment

- **Mechanism.** Attach a flier to one date: `flier_id` on the change-notice
  row (and/or on instances of one `occurrence_date`), chosen in the FR-83
  composer or a date-scoped picker. Resolution precedence:
  occurrence/notice binding > plan binding > template flier. This extends
  the existing per-date isolation machine: a change notice is "one
  append-only notice row per **date**… with the document each channel sent"
  (`documents/specs/member-registrations-event-notifications.md:66-76`
  header; FR-19 at
  `documents/specs/member-registrations-event-notifications.md:1548-1552`),
  stored document at `src/db/schema.ts:1183-1228`.
- **What changes.**
  - _Schema:_ `flier_id` on `notification_change_notices` (no such column
    today, `src/db/schema.ts:1186-1207`) and, if ordinary slot sends for a
    date must carry it too, on `notification_slot_instances`
    (`src/db/schema.ts:1230-1259`). Occurrence keying must follow FR-96's
    lesson: key by `occurrence_date`, not `occurrence_id`, because dates are
    the stable identity (`documents/specs/member-registrations-event-notifications.md:2131-2133`).
  - _Serving:_ unchanged (token route, §1.2).
  - _UX:_ poster picking inside/near the change composer (FR-83,
    `documents/specs/member-registrations-event-notifications.md:1965-2029`)
    and possibly a per-date list on the plan page — the heaviest UX of the
    four options, repeated for every occurrence of a recurring event whose
    poster simply changed once.
  - _Fan-out:_ instance/notice binding read before plan/template fallback
    (`src/repos/notification-deliveries.ts:296-311` gains a precedence step).
- **Blast radius.** Smallest possible: one date's sends. But that is also its
  misfit — the worked example is _per-event_ poster churn (a recurring
  service getting a new design), not per-date corrections. Option D forces
  52 uploads a year for a weekly service and leaves `announce`/`reminder`
  instances (which exist before any notice) still resolving the template
  poster unless instances also carry the binding — at which point D has
  grown into C with a date key.
- **Re-freeze semantics.** Neutral-to-good: date bindings survive re-freeze
  untouched (they are not template facts). Re-freeze cannot clobber them.
- **Migration/gates.** Migration (new FK columns) + wire (composer flier
  field, etag facts gain the binding,
  `src/repos/notification-change-notices.ts:472-489`). Public surface
  unchanged in shape.
- **Fit.** Excellent with FR-19/FR-83 (per-date authored material is the
  sanctioned escape hatch, §4). Poor as the _general_ flier mechanism: N-15's
  materialisation list ("slots, audience, inbox bodies, deliveries and the
  flier pointer",
  `documents/specs/member-registrations-event-notifications.md:1343-1346`)
  is per-plan, not per-date. Best used as a follow-on for genuinely per-date
  posters (corrected poster for one occurrence), layered over C.

### Summary table

|                                            | A status quo             | B plan-revision binding          | C event asset @ materialise                             | D per-occurrence attachment |
| ------------------------------------------ | ------------------------ | -------------------------------- | ------------------------------------------------------- | --------------------------- |
| Per-event poster without template revision | No                       | No (alone)                       | **Yes**                                                 | Yes, per date               |
| Other events affected by A's poster change | On publish+adopt (P1/P2) | No new path                      | **No**                                                  | No                          |
| Already-created instances                  | Frozen (P7)              | Frozen                           | Frozen unless scheduled re-point (§5)                   | Per binding point           |
| Re-freeze clobbers custom poster           | n/a                      | **Yes unless precedence stated** | No (event wins)                                         | No                          |
| Schema delta                               | —                        | 1 FK column                      | New keying/table + binding                              | FK on notice/instance       |
| Wire delta                                 | —                        | none/minimal                     | Resurrected event verbs, plan/preview `flier` semantics | Composer field              |
| Public token surface                       | unchanged                | unchanged                        | unchanged route, new minting door (declare)             | unchanged                   |
| N-15 fit                                   | exact                    | carve-out needed                 | amendment (partial Q7 reversal)                         | fits FR-19, not general     |
| FR-61 fit                                  | exact                    | byte-copy variant reuses it      | new rows are new tokens (same rule)                     | same rule                   |

---

## 4. Generalisation: which other per-event happenings share the pattern

The flier is one instance of a general shape: **a fact that varies per event
(or per date) but is currently authored only on the shared template**, so
changing it for one event means a template revision every other plan can
adopt. The codebase already contains four different isolation mechanisms;
which one fits depends on whether the fact is _words_, _schedule_, _asset_,
or _kill-switch_.

### 4.1 Reminder wording — isolated for in-force plans, not editable per event

- Wording today: template `content` by kind/channel, plus per-slot overrides
  keyed by template `slotId` (FR-54/FR-70,
  `documents/specs/member-registrations-event-notifications.md:1742-1746`,
  `documents/specs/member-registrations-event-notifications.md:1861-1896`).
  A plan freezes the pair and never copies text (§1.4), so a wording publish
  cannot move an in-force plan — P1/P2 apply to wording exactly as to the
  flier, including bundled adoption on re-freeze.
- Per-event _values_ inside wording already isolate correctly: variables
  (`eventName`, `venue`, dates, `daysToGo`, …) resolve from the instance's
  own event at render (`src/repos/notification-deliveries.ts:417-443`;
  closed set at
  `documents/specs/member-registrations-event-notifications.md:691-693`).
  The spec's extension seam names this explicitly — `scope:
global | plan | event | member`, "User-defined per-event variables are the
  deferred feature this seam exists for"
  (`documents/specs/member-registrations-event-notifications.md:728-731`).
  _Event facts_ vary per event without template revisions; _sentences_ do not.
- Existing per-event wording escape hatches: the **change notice** (per-date
  authored document, FR-19/FR-83 — §4.3) and **suppression** (stop a kind/
  slot/channel for this event, FR-90/91 — §4.4). There is no per-event
  wording override table, and adding one would fight N-15's core ("template
  is the single authoring point",
  `documents/specs/member-registrations-event-notifications.md:641-644`)
  far harder than the flier does, because wording _is_ the template's
  purpose. **Verdict: keep wording frozen-on-template; per-event needs are
  already answered by variables (facts), change notices (one-off words) and
  suppressions (silence).**

### 4.2 Slot timing — already copied to the plan; the door, not the store, is missing

- Schedule is the one template fact that _is_ copied at materialise: slots
  become plan rows keyed by plan revision
  (`src/repos/notification-plans.ts:489-511`; `src/db/schema.ts:937-961`),
  and N-15 heads this "Schedule is the plan"
  (`documents/specs/member-registrations-event-notifications.md:1338-1342`).
  A later template schedule edit therefore cannot move an in-force plan, and
  re-freeze _refuses_ a changed schedule rather than adopting it
  (`src/repos/notification-plans.ts:691-698`, §2 P3). Timing isolation for
  in-force plans is **already stronger than flier isolation** — there is no
  pointer back to the template at send time for slots.
- What is missing is symmetric to the flier's missing door: no plan-page act
  edits one event's slots (N-15: no slot authoring on the plan page,
  `documents/specs/member-registrations-event-notifications.md:1357-1359`;
  the authoring `PUT` retired,
  `documents/specs/member-registrations-event-notifications.md:1261`).
  A per-event timing change today = template revision + Cancel+Revise.
- **Verdict:** if a future round wants per-event slot timing, the _store_
  already supports it (write plan revision+1 with edited slot rows, same
  template pointer/content) — it is a UX/spec door, not a schema project.
  This is the precedent that makes the §5 flier recommendation cheap:
  plan-owned copied facts with a per-plan act are an established shape.

### 4.3 Change notices — the per-date isolation machine (already general)

FR-19: one append-only row per date, required `occurrence_date`, reason +
`reason_sent`, title, actor/instant, and "the document each channel sent",
obeying channel suppression only, never cadence
(`documents/specs/member-registrations-event-notifications.md:1548-1552`;
row shape `src/db/schema.ts:1186-1207`). Non-member facts are resolved and
frozen into the stored document at send so "a later edit never rewrites what
was sent" (`documents/specs/member-registrations-event-notifications.md:2015-2018`).
This is the template a per-date flier (Option D) should copy — and its limit
is instructive: it isolates _one-off corrections_, at composer ceremony per
date. It was deliberately restored _instead of_ a template-carried `change`
kind (FR-95 withdrawn,
`documents/specs/member-registrations-event-notifications.md:2150-2156`) —
the same design instinct as §5: per-event/per-date material belongs on its
own row, not in the shared revision.

### 4.4 Suppressions — the live per-event overlay (already general)

FR-90: per-event, per kind/slot/channel, **live** — "read at fan-out and at
delivery time, is never copied into a frozen plan revision", revoked not
deleted (`documents/specs/member-registrations-event-notifications.md:2082-2098`;
table `src/db/schema.ts:1481-1540`). Crucially FR-92 fixes the in-flight
boundary: `scheduled` instances are cancelled, `fanning_out`/`sent`/`failed`
never move (`documents/specs/member-registrations-event-notifications.md:2105-2111`).
And FR-59 gives the companion precedent for a _bounded audited pass_ over
scheduled instances when a live setting changes (send-mode re-enqueue,
`documents/specs/member-registrations-event-notifications.md:1770-1772`).
Suppression proves the plan page can host per-event acts that are not
template authoring — the N-15 objection to a plan-page flier door is about
_words_, and this is the standing counter-example in the same spec.

### 4.5 Defaults chrome — snapshot for content, live for policy (the split to copy)

Making a revision in force freezes content-bearing defaults
(`default_snapshot`: church name, signature, reply-to, WhatsApp map) while
send mode/hours/thresholds stay live policy
(`documents/specs/member-registrations-event-notifications.md:547-550`;
snapshot code `src/repos/notification-plans.ts:429-457`). The flier question
is exactly "which side of this split is a poster on?" — §5 argues it is
content-like for _sent_ history (immutable token, stamped on the message)
but policy-like for _scheduled_ instances (an officer's explicit act may
re-point them, FR-92/FR-59 style). Naming that split in the spec amendment
is the design decision, not an implementation detail.

### 4.6 Precedents elsewhere in the codebase

- **No per-event image asset exists today.** The only binary media beside
  fliers is the member photo: `bytea` columns on the member row, replaced in
  place, served authenticated with a short private cache
  (`src/db/schema.ts:117-122`). It is the opposite shape (mutable, private,
  per-member) — a contrast, not a precedent, for a public immutable poster.
  Events carry no image/photo column (the schema grep for image/photo/flier
  hits only members, fliers and plan tables).
- **Snapshot-at-write is house style:** period definition prose is snapshotted
  onto the event at save "never a live lookup, so a renamed definition never
  rewrites an event" (`src/schemas/events.ts:196-200`); mute scope names are
  snapshotted at creation (`src/repos/notification-preferences.ts:436` area;
  FR-27). Copy-at-materialise (B/C) is the same move.
- **Copy-on-write objects:** FR-61 byte-copy (§1.3) plus the shared-object
  delete guard (`src/repos/notification-templates.ts:1600-1613`) are the two
  halves of safe asset replacement already in production code.
- **Backlog already frames the pressure:** "a shared template asks for its
  own image" is the trigger recorded for a media library
  (`documents/backlog.md:153`). §5 is narrower than a media library (one
  event poster, no picker, no ordering rule) and should say so.

---

## 5. Recommendation

**Adopt Option C in its snapshot form, using Option B's binding point and
Option D's composer as a later layer: an event-level flier asset, bound onto
each instance at creation, with a per-event update act that re-points only
scheduled instances.**

In one paragraph: keep the template revision's flier as the default poster
for every event its scope selects. Add an event-owned flier asset (append-only
rows, new token per upload, same `FlierStore`, same `/fliers/{token}` route).
When instances are created — at `revise()` materialisation and at the daily
horizon pass — copy the effective binding (`event asset ?? frozen template
flier`) onto the instance as `flier_id`. Fan-out and send read the instance
binding only. An officer updating event A's poster uploads a new event asset
(plan page act, §5.2) and that act re-points A's `scheduled` instances to the
new asset in one bounded pass; `fanning_out`/`sent`/`failed` instances, inbox
rows already written, and every other event are untouched. A template publish
and a re-freeze then have **no poster effect** on any event that has its own
asset, and events without one behave exactly as today.

### 5.1 Evidence for this shape

1. **The store/serving layer is already owner-blind** (§1.2): `loadFlier` by
   token (`src/repos/notification-plans.ts:169-183`), route immutable
   (`src/routes/notification-fliers.ts:16-38`). An event asset needs zero
   public-surface change beyond declaring the gate (FR-48).
2. **Instance is the only binding point that satisfies P7.** Fan-out stamps
   `flier_id` on the message (§1.5) while the send job re-derives the flier
   separately; today they agree because the source is immutable. A live
   event lookup (C-live) breaks that agreement the moment a poster changes
   between fan-out and send. An instance-stamped binding makes fan-out,
   send, retry and replay all read one fact.
3. **Copy-at-creation is the house pattern for facts that must not drift:**
   slots copied to plan rows (§4.2), defaults snapshot (§4.5), period
   definition snapshot (§4.6), FR-61 byte copies (§1.3). The instance is
   where the 90-day horizon already materialises per-occurrence truth
   (`src/repos/notification-instances.ts:398-440`).
4. **The scheduled-only re-point has two standing precedents** for "explicit
   per-event act moves scheduled instances, never in-flight ones":
   suppressions (FR-92, §4.4) and the send-policy re-enqueue pass (FR-59,
   §4.4). Without it, a snapshot-only design (pure B) fails the officer's
   actual intent for one-off events inside the horizon (§1.7 step 3,
   Option C blast radius).
5. **Event-owned facts already won for audience** (FR-86, §3C) and the plan
   page already hosts live per-event controls (FR-90, §4.4) — the amendment
   is narrower than it looks: posters are assets, not template words (§4.5).

### 5.2 Smallest spec/code delta implied

Spec (`documents/specs/member-registrations-event-notifications.md`),
as an amendment needing review + owner re-approval per AGENTS §2:

- N-9/FR-22: a template revision's flier becomes the **default**; an **event
  flier asset** may override it for that event. Precedence stated once:
  `instance binding > event asset (at binding time) > frozen template flier`.
- N-15 + FR-49 plan-page clause: the plan page gains one asset act ("Update
  flier") — explicitly _not_ template/slot/wording authoring — reversing Q7
  only for the override. Event flier upload is authorable with or without a
  revision in force (suppression precedent, FR-90).
- FR-63/FR-82 re-freeze: re-freeze never overwrites an event-asset binding;
  it re-binds only instances created afterwards that have no event asset.
- FR-78 preview: with `sampleEventId`, the header thumbnail is that event's
  effective poster.
- New FRs for: asset append-only lifecycle (replace = new row/token;
  object deleted only when unreferenced — extending
  `src/repos/notification-templates.ts:1600-1613` guard to instance/message
  references), scheduled-only re-point boundary (FR-92 mirror), and the
  act's audit (asset row `uploaded_by/at` + sweep count, FR-37 family).

Code (delta, not design):

- _Schema (migration gate):_ `event_id` keying for event assets — sibling
  table preferred (keeps template-revision rows serving sent history);
  `notification_slot_instances.flier_id` nullable FK (nullable = pre-
  migration instances fall back to today's template-pair join). Mirrors
  `notification_messages.flier_id` FK shape (`src/db/schema.ts:1340-1344`).
- _Repositories:_ both instance-creation paths must stamp the binding —
  `revise` materialisation (`src/repos/notification-plans.ts:528-571`
  inserts) **and** the horizon pass
  (`src/repos/notification-instances.ts:287-329` inserts) — missing the
  second path is the obvious partial-implementation trap.
  `bodyContext`/fan-out read instance binding first
  (`src/repos/notification-deliveries.ts:296-311`, `:517-524`), falling
  back to the current join; change-notice creation stamps the binding the
  same way (`src/repos/notification-change-notices.ts:436-450` site).
- _Routes (wire gate):_ resurrect `PUT/GET/DELETE /v1/events/{id}/flier` on
  the plan surface (same raw-body parser/validation as
  `src/routes/notification-templates.ts:16-30`, `138-161`); plan read's
  `flier` derivation becomes effective-poster
  (`src/repos/notification-plans.ts:287-292`). Template flier verbs
  unchanged.
- _UI:_ plan-page flier section (upload/replace/read effective poster);
  template preview header thumbnail per sample event. No template-editor
  change.

### 5.3 Risks and open questions (for the grill, not settled here)

1. **Is a poster "words"?** The whole amendment hinges on the owner
   accepting that a poster is a campaign asset, not template content (§4.5).
   If it is words, Option A is correct and per-event posters mean per-event
   templates — say so in the spec rather than by drift.
2. **Scheduled re-point vs purity:** FR-92 gives the boundary, but a poster
   re-point changes what a _previewed_ plan will send without a plan
   revision. Is an audit row + the asset's `uploaded_at` enough, or must
   the act write a plan revision (history, `src/db/schema.ts:885-935`) —
   with the oddity that existing instances keep the old revision number
   while carrying the new binding?
3. **Two creation paths, one binding rule:** horizon instances
   (`src/repos/notification-instances.ts:398-440`) vs revise-time instances
   must not diverge; and pre-migration instances need the fallback join
   kept forever or backfilled — which, and who owns the backfill?
4. **Delete/replace safety:** an event asset object must never be discarded
   while an instance or message references it. The existing guard checks
   only sibling flier rows (`src/repos/notification-templates.ts:1605-1613`);
   extending it (or relying on FK restrict) is a stated part of the delta,
   not an afterthought.
5. **Preview honesty:** template preview is per-template+sampleEvent
   (§1.5). Showing sample-event posters helps, but a no-sample preview then
   shows a default other events may not send. Caption or branch?
6. **Per-date posters (Option D) deferred explicitly:** recurring events
   with a different poster each occurrence are _not_ solved by §5; the
   change-notice `flier_id` follow-on should be backlogged with its trigger
   (cf. `documents/backlog.md:153`), not silently descoped.
7. **Content-addressing:** storing objects by sha256 (already recorded,
   `src/db/schema.ts:1077`) would dedupe identical posters across events,
   but the _token_ must stay random (FR-35) — storage key ≠ public token.
   Worth one grill question; not required for the delta.

---

## Sources

- Spec: `documents/specs/member-registrations-event-notifications.md`
  (N-3, N-7, N-9, N-15; FR-19, FR-22, FR-39, FR-48, FR-49, FR-54, FR-59,
  FR-61, FR-63, FR-70, FR-78, FR-79–FR-97; Q7).
- Code: `src/db/schema.ts`, `src/storage/flier-store.ts`,
  `src/routes/notification-{fliers,templates,plans}.ts`,
  `src/repos/notification-{templates,plans,deliveries,instances,change-notices}.ts`,
  `src/domain/notifications/render.ts`, `src/schemas/notifications.ts`,
  `ui/src/api/notification-templates.ts`,
  `ui/src/pages/notifications/SlotContentPanes.tsx`.
- Tests as evidence of intended behaviour:
  `tests/api/notification-flier.test.ts`,
  `tests/api/notification-plan-materialisation.test.ts`.
- Backlog context: `documents/backlog.md` (media library, bulk re-freeze).

No external sources were needed: every pattern invoked (snapshot-at-write,
copy-on-write objects, live overlay with a scheduled-instance boundary,
per-date authored rows) already exists in this repo and is cited above.
