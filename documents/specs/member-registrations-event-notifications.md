> **APPROVED (owner, 2026-12-02).** The template-first reshape is folded in as N-15, FR-64-FR-85, AC-79-AC-92,
> EC-27-EC-36 and the disposition appendix, in the revised vocabulary (**events are published; notifications are
> revised**). The `0813` confirmation pass returned **ACCEPT** on the exact text at policy-normalised sha256
> `88d006f6c52cda6fbf82d85ee223ec57bcbeede40bd28567817364423360de91` (249,454 bytes), and the owner approved it. The
> record is `documents/rounds/notifications-templates-reshape.md`.
>
> **Amendment applied and APPROVED 2026-12-09 (2026-12-02, kinds, readiness and Applies to; reviewed ACCEPT and
> re-approved by the owner on 2026-12-09).** Nine settled decisions
> retire the template's member audience and both effective-date windows, add the `draft | ready | superseded` readiness
> states with a template **Publish**, split validation across save, publish and revise, and widen the scope targets.
> They are written in as FR-86-FR-89 and AC-93-AC-96, with AC-62, AC-86, EC-23, FR-73 and FR-74 marked superseded in
> place. The approval line above and its sha256 describe the **pre-amendment** text; this amendment was reviewed ACCEPT
> and re-approved on 2026-12-09, and no approval authorises a commit (AGENTS.md §9).

> **Second amendment applied and APPROVED (2026-12-02, the ten accepted recommendations).** The owner
> accepted all ten: the inbox body **inherits the slot's SMS** unless customised and is present wherever the slot
> carries SMS (FR-70, FR-7, FR-84, AC-90); the preview and the render are **per slot** per channel (FR-16, FR-78,
> AC-85); the Applies-to verbs sit together **in the section head row** (FR-89, AC-95); a revision-anchored slot
> reads "resolves at the revise instant" (FR-70, AC-96). `content` gains a **per-slot override** keyed by slot id
> (FR-54, N-14). The review ran three passes: `be399b34...` returned **REWORK** for seven clauses that still spoke
> the retired "kind has no `ussd` body" model and for the missing slot dimension, and the repaired text at
> `dbc26ab9...` (293,466 bytes) returned **ACCEPT** from `reviewer-pro`, and the owner **re-approved the amendment
> on 2026-12-02** against that text.
> **Third amendment applied and APPROVED (2026-12-02, send suppressions).** The owner asked for a per-event
> officer control that suppresses a whole kind, one slot of a kind, or selected channels to cut a blast's cost. It
> is written in as FR-90-FR-94, AC-97-AC-101 and EC-43-EC-45, with FR-9's precedence widened, FR-16, FR-52, FR-53,
> AC-3, AC-52 and AC-92 amended, and three routes and one table added. It is **live state**, never frozen into a
> revision; a kind or slot suppression removes the instance and its inbox, a channel suppression skips deliveries
> only. It is a **migration and a wire contract**. The owner named both on 2026-12-02 for the round
> `notifications-send-suppressions`: the migration gate is `event_notification_suppressions` with the suppression
> reason on deliveries and instances, and the wire-contract gate is the three
> `/v1/events/{eventId}/notification-suppressions` routes with `event_suppressed` and the cancelled instance. The
> authorisation covers that round only.

> **Fourth amendment applied and APPROVED (2026-12-02, the plan's home).** The owner found the plan confusing
> under the Notifications area now that templates own the authoring, and asked for it "from events or event
> occurrence detail page". FR-49, AC-52, AC-71 and AC-92 now make the plan page an **Events route**: Events active,
> the event as its breadcrumb, no Notifications sub-nav, a link to the frozen template, and one line saying the
> event owns the plan while the template owns the words. The event card keeps no authoring control and its link is
> its only control; with nothing in force it reads **Not notified yet**. No wire route changes; the reviewer accepted
> the amendment at `f0df220d...` and the owner re-approved it on 2026-12-02.

> **Fifth amendment applied and APPROVED (2026-12-03, the change kind, the plan page and retry by selection).** The owner asked why a
> plan page showed template-edit material, and whether a change notice could be a kind a template carries and an
> officer triggers, rather than four bodies typed for every notice. **`change` is now a slot-less content kind**
> (FR-95): a template revision carries it, the plan triggers it on demand with what changed and a reason, the reason
> prefills from the cancelled occurrence's mandatory note, and the notice row is append-only and linked to the
> frozen pair. The same amendment restates **retry in bulk**: the grid selects rows the client has received, its
> action states its reach in numbers, a **derived `Retryable failures` filter** carries its count in the summary, and a
> selection above the 100 cap runs in stated batches (FR-32, FR-53, AC-50, AC-57). FR-19 and FR-83 are superseded; FR-54, FR-68, FR-76, FR-88, FR-32 and FR-94 follow. The plan page
> keeps a **right rail** for its KPI counts and recipients, loses the Frozen-pair panel, turns history into a
> disclosure, and makes **Revise** a verb plus one confirmation (FR-17's dialog retires). This is a wire change and a migration. The **migration** adds the frozen
> `(template_id, template_revision)` link and `reason_sent` to `notification_change_notices`; the **wire change** is the
> `change` content kind, the trigger's values, the Deliveries kind filter, the `Retryable failures` query parameter and
> the `retryableFailed` count in the summary. The owner named both on 2026-12-03 for the round
> `notifications-change-kind`: the **migration** is the `notification_change_notices` change and the **wire contract** is
> the five fields above. The authorisation covers that round only.

> **Sixth amendment applied and APPROVED 2026-12-09 (2026-12-03, a cancelled occurrence stops that date).** Cancelling an
> occurrence now cancels that date's **pending** instances of every kind with `occurrence_cancelled` and no delivery
> (FR-96), copies the occurrence's mandatory note onto them as the reason, keeps written inbox rows, and stops any
> later revision materialising the date. The plan page keeps the rows and banners a cancelled date that no notice has
> named. EC-2 is replaced. The **migration** adds the instance cancellation reason and instant; the **wire change**
> exposes the occurrence and that reason on the instance read. Both are hard gates and must be named for the round.

> **Seventh amendment applied and APPROVED 2026-12-09 (2026-12-03, the notice is authored per date).** The owner reversed the
> `change` **content kind** and restored a **per-event authored notice**. `change` is no longer a content kind: **FR-19**
> is the requirement - one append-only notice row per **date** of the event, a revision in force, a required
> `occurrence_date`, the reason and `reason_sent`, the title, the actor and instant, and the document each channel sent,
> obeying a channel suppression only and never cadence - and **FR-83** is the composition surface (a reason-template
> dropdown, one reason sentence filling `{{reason}}`, one body inherited by SMS and the inbox, email's own subject and
> optional deviation, WhatsApp through an approved template, from a reason or from scratch, one channel at a time). FR-95
> is **withdrawn** in place, and the `change` content kind is swept from FR-10, FR-54, FR-67, FR-68, FR-70, FR-88, FR-94,
> N-2, N-7, N-14, N-15, the Vocabulary and the acceptance criteria. FR-94 and FR-96 are rewritten, AC-104 becomes one
> rail line, and the **migration** **supersedes** the pending `notifications-change-kind` migration. It is behavioural, a
> migration and a wire change, so it awaits the reviewer seat and the owner's re-approval, and no approval authorises a
> commit.

> **The USSD-surfaces amendment is applied 2026-12-09 and PENDING the reviewer seat and the owner's re-approval.**
> The USSD inbox is a **summary** item followed by its body; the order is FR-23's pending-first; a system message
> carries no event actions; the block flow is channel → the shared duration → confirmation; `notifications.open`
> replaces `open_event`; the head carries the pending count. It is behavioural and changes no wire route. The USSD
> spec's glossary, menu and Vocabulary are amended in the same round (`documents/rounds/ussd-notifications-spec.md`).
> No approval authorises a commit.
>
> **The Mutes & blocks dialog amendment is applied and APPROVED 2026-12-10 (reviewed ACCEPT and re-approved by the
> owner on 2026-12-10).** The How-it-was-set cell reads `Member` or `Officer` (the wire `source` values are unchanged),
> and the officer lift dialog offers `In person` and `By phone` only — a USSD-originated lift is the member's own
> handset action and leaves no live row. It is behavioural and changes no route, schema or migration. See
> `documents/rounds/notifications-mutes-blocks.md`. No approval authorises a commit.
>
> **The Mutes & blocks amendment is applied and APPROVED 2026-12-10 (reviewed ACCEPT and re-approved by the owner on
> 2026-12-10).** N-12 names the live list's five facts, the client filter, the absence of any cadence control, the row
> verbs and the lift's authorisation pair. It is behavioural and changes no route, schema or migration. See
> `documents/rounds/notifications-mutes-blocks.md`. No approval authorises a commit.
>
> **The Mutes & blocks pagination/identity/create/narrowing amendment is applied and APPROVED 2026-12-10 (reviewed
> ACCEPT and re-approved by the owner on 2026-12-10).** The grid paginates client-side at 10 rows a page over the
> filtered rows (Previous/Next; the wire stays one live read with no `nextCursor`/`totalCount`/offset parameter), the
> member cell uses the shared identity label (gender and age added to the preference row), the column is headed
> **Status**, and the page verb **New mute or block** opens one dialog (member picker, kind/event/channel with kinds
> narrowing inside the event branch only, duration, block-only reason, authorisation pair for
> officer creates). It is behavioural with one named migration (the kinds column) and additive wire fields.
> See `documents/rounds/notifications-mutes-blocks.md`. No approval authorises a commit.

> **The Mutes & blocks grouping amendment is applied and APPROVED 2026-12-10 (reviewed ACCEPT and re-approved by the
> owner on 2026-12-10).** The landing lists one row per member (identity label, Status badges with counts, Covers, Next to
> end; name order; 10 members a page) and each member's detail page (`#/notifications/mutes-blocks/:memberNo`) lists
> their preferences with the lift. It is behavioural and changes no API route, schema or migration. See
> `documents/rounds/notifications-mutes-blocks.md`. No approval authorises a commit.

> **The Deliveries + drawer amendment is applied and APPROVED 2026-12-11 (reviewed ACCEPT and re-approved by the
> owner on 2026-12-11).** The Deliveries grid (nine drawn columns incl. kind and attempts; the range scopes counts and
> grid alike; derived `queued`/`retryable` status options; a cursor-stack pager whose meta total is the summary's
> population; selection over retryable rows only; one visible row verb) and the member drawer on a shared
> `DrawerShell` base carrying `MemberNotificationDrawer` (two tabs, state-only overlay, preferences summary
> linking to the member's Mutes & blocks detail; the member record page opens the same drawer from its Actions
> menu and carries a mutes/blocks + notifications listing panel on its overview). One microsecond-exact cursor fix on both delivery reads. It is behavioural with an
> additive wire change (named below) and no migration. See `documents/rounds/notifications-deliveries-drawer.md`.
> No approval authorises a commit.

> **The publish-opening amendment is applied 2026-12-14 and PENDING the reviewer seat and the owner's re-approval.**
> Making a revision in force is no longer the only opener: **publishing** an event (draft -> active, and the series
> unarchive path) opens the plan inside the publish transaction when it has no plan row and exactly one **offerable**
> match exists, or the save carries a `templateId` pick naming one, and its announce-at-revision slot sends on the next
> tick. No offerable match now **refuses** the publish (`422 no_matching_template`, `422 template_not_ready`,
> `422 template_ambiguous`), an event with no future occurrence refuses `422 event_has_no_future_occurrence`, and a
> structural fault (a duplicate slot instant, a cadence too coarse for a `starts` slot) publishes **held** - the event
> active, no plan row, a reason named. Coverage is **derived** at read - **covered / held / waiting / uncovered** - with
> no stored row and no migration, and the plan page and the event card show it. The wire additions are named in the
> Gates section. Its clauses: N-1, N-2, N-3, N-15, FR-1, FR-42, FR-49, FR-70, FR-79, FR-80, FR-87, FR-97, FR-98,
> FR-99, AC-1, AC-52, AC-92, AC-108, AC-109 and EC-46-EC-49. See `documents/rounds/plan-opening.md`. No approval
> authorises a commit.

> **The Plans + plan page amendment is applied and APPROVED 2026-12-12 (reviewed ACCEPT after one REWORK round
> and re-approved by the owner on 2026-12-12).** The Plans landing (Event cell links the plan page; menu Open event only; search-scoped
> client-derived counts; no pager this round) and the event plan page as a status page (Not revised / In force /
> Cancelled-on-the-same-shell, Instances|Revisions tabs, Revise confirmation, Cancel with its
> required reason, silent-date line with no verb), plus the AC-52 event-detail card. Send controls, the
> Deliveries and Change-notices tabs and the composer are deferred to the named follow-on; AC-92 is not amended
> down. Behavioural with three named wire gates (Cancel reason naming queued notices; preview `revision` param;
> FR-46 acknowledgement) and no migration. The in-force Revise trigger (schedule-detected, same template) is recorded in Status as APPROVED 2026-12-12 (confirmation ACCEPT on the fallback seat). This entry is **approved history**: where its own sentences state who opens the plan (Revise as the opener), the 2026-12-14 publish-opening amendment above governs and the sentence is amended in place rather than deleted. See `documents/rounds/notifications-plans.md`. No approval authorises
> a commit.

> **The U4 amendment is applied 2026-12-15 and PENDING the reviewer seat and the owner's re-approval.**
> The plan page's remaining surface and the change-notice composer are built in two chained rounds - **U4a**
> makes the page whole (Send controls, the Deliveries and Change notices tabs, the Poster designs tab - the tab form supersedes the panel form in the layout amendment below) and
> **U4b** builds the composer and its doors - after the open `notifications-plans` round lands the page shell
> (its row in `documents/rounds/notifications-build-plan.md` is re-baselined in the same change). Behavioural
> with one named wire gate for U4a (owner-approved 2026-12-15): the plan-scoped deliveries read the table
> already names is implemented with rows carrying `instanceId`, and a plan-scoped change-notices read is added;
> no migration. The change-notice-draft row is corrected to the implemented draft result; the composer's
> counts, suppression state and next-send instant are read at compose time from the plan preview, the
> suppressions read and the plan read. AC-104's silent-date line is a disclosure list, not a hover list
> (clarifying). Its clauses: FR-22, FR-49, FR-53, FR-83, AC-92, AC-104 and the API table rows below. See
> `documents/rounds/notifications-build-plan.md` (U4a/U4b rows). No approval authorises a commit.

> **The U4a layout amendment is applied 2026-12-15 and PENDING the reviewer seat and the owner's re-approval.**
> Owner layout direction from the U4a mock sitting, settled by a follow-up grill (Instances arrangement, owner
> "all yes" 2026-12-15) and the sitting itself: the **Instances** tab groups rows one group per occurrence date
> (plus one undated `At revise` group), headers carrying date, count, status summary, next send and failed
> count, collapsing when terminal-and-clean; the tab strip is five tabs with **Poster designs** as a tab (not a
> main-column panel); **Send controls** is a panel at the top of the right rail whose channel cards carry
> **switches** - a switch opens a confirmation dialog (channel, live control it would end, note field) and the
> suppression or revocation is effected only on confirmation; the event details the rail carried become a
> full-width event strip between the plan line and the tabs. The design dialog's animated-refusal sentence no
> longer claims the client sniffs nothing. Its clauses: AC-92 (grouping clause new; five tabs with Poster designs as a tab; Send-controls rail-top panel with card switches and confirmation dialogs; event strip replacing the rail event panel; animated-refusal sentence shortened; cancelled-reason quote narrowed to once-per-date when codes agree; tab-count/next-send exclusion untouched) and AC-69's horizon line
> made concrete in the panel head. See `documents/rounds/notifications-u4a-plan-page.md`. No approval authorises
> a commit.

> **The template-revision description amendment is applied 2026-12-15 and PENDING the reviewer seat and the owner's re-approval.**
> Publishing a template revision compiles a **change summary** against the ready revision it supersedes
> (resolved per-slot content, three sections - Applies to, Schedule, Messages - never the stored JSONB
> directly) and stores it frozen on the revision beside the officer's required publish reason ("Why this
> revision?", trimmed 1-500); publish also gains `If-Match`, and a repeated publish ignores the carried
> reason. The publish confirmation shows the compiled list and the consequence that in-force plans keep
> their frozen revision until re-frozen. Behavioural with two named hard gates for its round (owner named
> them by accepting the grill in full, 2026-12-15; the publish-preview read and its `template_not_draft` /
> `reason_too_long` codes joined the wire gate by the Tier 2 review fix, 2026-12-16): migration `0045_template_revision_publish_summary`
> (additive, no backfill) and the publish wire change. Its clauses: FR-87 and FR-88 amended, the publish
> and template-read API rows. See the template-revision-description round (opens after this approval). Clarified 2026-12-16 (U4b grill): the reason dropdown carries a leading Write-it-from-scratch entry and switching modes over typed text asks first, and from scratch the inbox title is the event's name (no Title field this round). Clarified 2026-12-16: the consequence
> sentence carries the schedule-differs branch (until revised), per the fixture-conflict grill.
> No approval authorises a commit.

> **The AC-104 verb-placement clarification is applied 2026-12-16 and PENDING the reviewer seat and the owner's re-approval.**
> AC-104 said a cancelled date's rows "carry the same Send a change notice verb", which reads as a per-kind-row
> mandate against AC-92's "never on a kind instance" — the ambiguity produced a wrong per-row drawing in the U4b
> sitting before the owner ruled one verb per date. The clause now says the date's own row carries the one verb and
> no kind instance under a date carries one, and the date row's drawn text drops the instance-level phrase (those
> rows read `cancelled`, not `cancelled - occurrence cancelled`; the richer code stays the instance-row reading in
> AC-92 and its claims). Wording only: no behaviour changes, and AC-92 is untouched.
> No approval authorises a commit.

> **The Reasons-page amendment is applied 2026-12-17 and PENDING the reviewer seat and the owner's re-approval.**
> Round `notifications-reasons-page` builds the Reasons catalogue page and its editor (AC-105) against the
> existing catalogue API. Two clarifications land with it, both from the round's grill (owner, all yes
> 2026-12-17): the catalogue read gains usage counts — each reason carries `usedInCount`, the sent notices
> that used it, and the list carries `fromScratchCount`, the sent notices written from scratch (the API-table
> row for `GET /v1/notification-change-reasons`); and AC-105's stepped editor offers its Email and WhatsApp
> channels from the Reason step (**Also draft email**, **Bind a WhatsApp template**) — ticking one adds its
> step, unticking removes it and saves no content for it, and re-ticking starts that channel empty. Wire
> change (the read fields) and behavioural; no migration, no new route.
> No approval authorises a commit.

> **Amendment applied and APPROVED 2026-12-18 (preview reply-to fidelity; reviewed ACCEPT at
> `e31b915` and re-approved by the owner on 2026-12-18).** FR-78 already requires the preview to render "fully as the message will send"; this
> amendment names the frozen source both sides must use for the church name and the reply-to. The
> preview MUST take its church name and reply-to from the frozen `default_snapshot` of the revision
> in force a send of that content would use (the sample event's plan revision for the template
> preview; the plan's own revision in force for the plan preview), never from live
> `notification_defaults`; the template preview alone may fall back to live defaults when the sample
> event has no plan revision in force, and the plan preview keeps its `409 plan_not_in_force`. Sends
> MUST carry that frozen reply-to per message on the payload and set the provider `reply_to` from
> it. Scope settled by the owner 2026-12-18: reply-to fidelity, with the church name named because
> the same live read feeds the footer; the approved `html` shape (email carries rendered html, null
> elsewhere) is unchanged. Behavioural; no migration, no wire change. No approval authorises a commit.

> **Amendment applied and APPROVED 2026-12-19 (sms_max_segments observe-first; reviewed ACCEPT at
> `db9e7a1`, owner approved the same day naming both §17 gates: migration 0046 and the defaults
> wire-contract change).** `notification_defaults` gains `sms_max_segments` (integer, default 3, bounds 1-10):
> the editor, composer and preview counters show the measured segment count against the cap and
> warn over it; template save and publish do **not** refuse above the cap (owner decision
> 2026-12-19: observe first for one cycle of real usage, enforcement deferred behind a named
> enforcement round). The change-notice path keeps refusing above the field value (widest-known
> recipient basis) with no hardcoded constant. Behavioural + one defaults wire field (migration
> 0046, additive, no backfill). No approval authorises a commit.

# Spec - Event notifications, revisions and member alert preferences

**Status:** **APPROVED 2026-12-02** for inbox inheritance, per-slot content, the
per-slot preview, **send suppressions** and **the plan's home**; **APPROVED 2026-12-03** for the **plan page's rail**
and **retry by selection** (the change kind was reversed the same day, below); **APPROVED 2026-12-09** for the **kinds,
readiness and Applies to**
amendment (reviewed ACCEPT by `reviewer-pro` on `ollama-cloud/deepseek-v4-pro:0813` on the text at
`58cf8c70…`, and re-approved by the owner on 2026-12-09 against the server-assigned `slotId`, the
`422 slot_override_invalid`, `422 inbox_without_sms` and save-time `tag` refusals it adds);
**APPROVED 2026-12-09 for the two 2026-12-03 amendments** - a cancelled occurrence stops that date (FR-96, EC-2) and
the notice is authored per date, reversing the change kind (FR-19, FR-83; FR-95 withdrawn) - **landed as
`0035_change_notice_and_cancellation`** (with the suppressions' `0036_event_notification_suppressions`); reviewed
ACCEPT by the reviewer seat on 2026-12-09 and re-approved by the owner on 2026-12-09 ("agreed with all 2"). **The Mutes & blocks dialog amendment is applied and APPROVED 2026-12-10** (reviewed ACCEPT by `reviewer-pro` on
`cline-pass/cline-pass/deepseek-v4.1-flash-1017` on 2026-12-10 and re-approved by the owner the same day). **The Mutes & blocks pagination/identity/create/narrowing amendment is applied and APPROVED 2026-12-10** (reviewed
ACCEPT by `reviewer-pro` on `cline-pass/cline-pass/deepseek-v4.1-flash-1017` on 2026-12-10 and re-approved by the owner
the same day). **The Mutes & blocks grouping amendment is applied and APPROVED 2026-12-10** (reviewed ACCEPT by `reviewer-pro` on
`cline-pass/cline-pass/deepseek-v4.1-flash-1017` on 2026-12-10 and re-approved by the owner the same day). **The Deliveries + drawer amendment is applied and APPROVED 2026-12-11** (reviewed ACCEPT, twice, by `reviewer-pro` on
`ollama-cloud/deepseek-v4-pro:0813` on 2026-12-11 and re-approved by the owner the same day). **The Plans + plan page amendment is applied and APPROVED 2026-12-12** (reviewed ACCEPT after one REWORK round by `reviewer-pro` on `cline-pass/cline-pass/deepseek-v4.1-flash-1017`, the fallback window seat, and re-approved by the owner the same day). The in-force Revise trigger (schedule-detected, same template) was settled by the owner on 2026-12-12 and is APPROVED (confirmed ACCEPT by the fallback reviewer-pro seat the same day; owner all-yes). **The Mutes & blocks amendment is applied and APPROVED 2026-12-10** (reviewed ACCEPT by `reviewer-pro` on
`cline-pass/cline-pass/deepseek-v4.1-flash-1017` on 2026-12-10 and re-approved by the owner the same day). **The USSD-surfaces amendment is applied 2026-12-09 and PENDING the reviewer seat and the owner's re-approval.** **The
publish-opening amendment is applied 2026-12-14 and PENDING the reviewer seat and the owner's re-approval** (publishing
opens the plan; coverage is derived at read; the wire additions are named in the Gates section and it touches no
migration; where it and the Plans entry disagree on who opens the plan, this later amendment governs). **The second amendment** (the ten recommendations the owner
accepted on 2026-12-02) ran three
review passes: `be399b34...` returned **REWORK** on the seven clauses that still spoke the retired "kind carries no
`ussd` body" model and on the missing slot dimension in `content`; the repaired text at `dbc26ab9...` (293,466 bytes)
returned **ACCEPT** from `reviewer-pro` on `ollama-cloud/deepseek-v4-pro:0813`, and the **owner re-approved the
amendment on 2026-12-02**. The earlier amendment is
reviewed by `reviewer-pro` on `ollama-cloud/deepseek-v4-pro:0813` (the owner's named seat); the ACCEPT covers the
text at `d0d19d11…`, and the clauses settled since its ACCEPT - one draft with the template ETag's `409`
`template_revision_stale` (and `422 if_match_required` when absent), `422 unknown_target` at publish, and on
2026-12-09 the server-assigned `slotId`, `422 slot_override_invalid`, `422 inbox_without_sms` and the save-time `tag`
refusal - were confirmed by the 2026-12-09 pass and re-approved by the owner. The owner approved this spec on
2026-11-25, the first template amendment on 2026-11-30, the
seventh-grill amendment on 2026-11-30, the mock round's sub-nav reading on 2026-12-01, the findings amendment on
2026-12-02, and the kinds-and-readiness amendment on 2026-12-09. Any further behavioural change needs re-approval
(AGENTS.md §2), and no
approval authorises a commit (AGENTS.md §9). The kinds-and-readiness amendment is applied to this text and
was **reviewed ACCEPT and re-approved by the owner on 2026-12-09**; the approved status above describes it. The five grill rounds of the first
approval (37 questions), the five template rounds written in on 2026-11-29, and the sixth round of 2026-11-30 are in
this text; their record is `documents/rounds/event-notifications-templates-amendment.md`. The seventh round retired
the word "pin" in favour of **assignment** (itself retired by the 2026-12-02 vocabulary amendment), **frozen revision**
and **re-freeze**, added a body per slot kind on all
four channels, added the positional and date variables, and added the re-freeze action. Because the amendment is
behavioural and **reviewed twice by the required seat on 2026-11-30** (`deepseek-v4-pro` build `0813`): the first pass was
**ACCEPT** with five P2 findings, the fixes then drew a **REWORK** on one P1 they had left standing, and the targeted
confirmation was **ACCEPT** on the corrected bytes. The sixth round's waiver did not carry to it.

**The 2026-12-08 reason-`about` amendment** - the catalogue's `about` column and its named check, `about` required on
every write with `422 about_invalid`, the composer's ordering clause, and the migration renumber to
`0039`/`0040`/`0041` - is **reviewed ACCEPT** by `reviewer-pro` on `ollama-cloud/deepseek-v4-pro:0813`
(2026-12-08) and **pending the owner's re-approval**; its changelog entry is at the end of this file.

**Author:** Solomon Owoo (synthesised by the agent with the `to-spec` template, into this repository's spec format)

**Date:** 2026-11-25, amended 2026-11-29, 2026-11-30 and 2026-12-02

**Related:** `member-registrations-events-offerings.md` (events, occurrences, offerings),
`member-registrations-event-audience.md` (the audience predicate and visibility rule),
`member-registrations-event-periods.md` (named periods, `period_id`, `period_cycle`, the schedule write),
`member-registrations-ussd.md` (the member menu, its sessions and the display glossary),
`member-registrations-member-record.md` (contacts, reachability, guardians, verification, purge),
`member-registrations-api.md` (the route, error and audit conventions),
`member-registrations-ui.md` (the shell, page-action rule and Admin section).

**Provenance.** Synthesised on 2026-11-25 from the owner's brief ("publishing events, notifications for events, and
member subscription to receive events or mute"), the follow-up that a member may opt out of a recurring event's
notifications and still see it in the notifications area, and the owner's answers to the first grill round. The
scheduler and storage options were researched against the deployment this repository actually uses; the findings are
in **Further Notes**.

## Problem Statement

An event can be created, scheduled, activated and seen in the USSD Activities list, but **nothing tells a member it
exists**. The church announces by hand: a WhatsApp broadcast here, an SMS there, an email, a flier printed for the
door. The register knows the audience, the dates, the venues and every member's contacts, so the announcement is the
one part of the loop the system does not own.

That costs five things:

1. **No record.** Nobody can answer "was M-1042 told about the Convention, on which channel, and did it arrive?" The
   register holds the event and the member but not the message between them.
2. **No preference.** A member on roaming cannot stop SMS for a month; a member who knows the weekly service cannot
   say "only the start and the last call"; a member who has stopped attending a recurring event cannot stop its
   blasts without also losing the record that the church tried to reach them.
3. **No per-channel truth.** One text cannot serve email, WhatsApp, SMS and a 120-character USSD screen. SMS bills
   per 160-character segment, a WhatsApp business-initiated message needs a pre-approved template outside the
   24-hour service window, email carries HTML and a plain-text alternative, and USSD is a paginated plain screen.
   Today each is retyped.
4. **No flier discipline.** The flier and the write-up are the announcement; a flier attached to an email is not
   visible in USSD, and neither is tracked.
5. **No future client.** There is no member-facing read a mobile portal or app could use. USSD is the only member
   surface, and it renders the event list, not the messages.

## Solution

Make the **inbox** the system of record, and treat every channel as a delivery for a recipient of an instance,
whose inbox row is that record whenever one is written (FR-7).

- A **template library** holds the **single authoring point**. A **template** is a record with its revisions, and each
  revision carries its **scope**, its **schedule** and its **content by kind and content channel** - the email subject
  and rich body, the WhatsApp approved name and parameters, and the plain SMS and USSD texts for each kind. A revision
  is `draft`, `ready` or `superseded`: only a ready revision serves, and **Publish** is the act that makes one ready. A
  template never sends; a plan **materialises** from a frozen template revision and keeps
  `(template_id, template_revision)`, so a sent message can never change underneath.
- An officer **revises** a **notification plan** on the event: the revision materialises the frozen template
  revision's slots and **the event's own audience**, and carries **the plan's own design set** - the poster belongs to
  the event's plan, never to the template (N-9, FR-22). The officer chooses the matching template when more than
  one selects the event, and the revision is **in force** until the next one supersedes it or the plan is cancelled.
- **Scope selects; a ready revision serves.** A template names the periods, events and other targets it is for, and the
  ones it is not; the matching events are derived at read time, and the template is offered only once a revision is
  ready. Scope is never permission, never the audience and never the send window. **Timing is the slot's offset**
  (N-2), so a template carries no effective dates.
- **A notification is revised, and publishing the event opens the plan.** Making a revision in force - the officer's
  **Revise**, or the **publish** that activates the event when exactly one **offerable** match exists (N-1, FR-98) -
  writes a revision from the frozen template revision, and that revision is **in force**. A revision can be made in
  force only on a **published (active)** event. It freezes the `(template_id, template_revision)` pair and the
  content-bearing defaults, so a later edit cannot rewrite a message that was already sent. An activation that opens
  nothing sends nothing.
- **pg-boss** carries the queued work: one job per slot instance (fan-out) and one job per delivery. The vendor is
  behind a small port so the queue can move to a Vercel-native trigger later without touching the domain.
- A due slot becomes one **inbox message per targeted member**, then one **delivery per channel the member permits**.
  A mute, a channel block or a cadence filter changes the deliveries, never the inbox. The inbox row is written for
  every recipient with a contact, with **two stated exceptions**: a member reachable only through a guardian (N-4), and
  a slot with no SMS body, where no inbox row is written and the instance records `inbox_skipped` (FR-7, FR-84).
  When a channel has no body for the kind, its delivery is `skipped/no_template` (FR-9).
- **Preferences expire.** A mute and a channel block both carry a duration — 30 days, 90 days or a year — so a member
  who silences SMS while roaming is not silenced for ever.
- The member reads the inbox in **USSD**, manages mutes there, asks the office to block a channel, and
  the same inbox is a member-scoped API for a future app.
- **Fliers are poster images**, held in an S3-compatible store (MinIO locally, R2 or any S3 target later), drawn in
  the email body through a variable, **shown as the image itself in WhatsApp**, carried as a short link in SMS, and
  absent from USSD by nature.

## Vocabulary

- **Published** — the **event's** own state: activating an event publishes it (`status: active`). A revision can be
  made in force only on a published event. The word's other legitimate use is an **offering's terms** ("publish
  version n+1"); it never describes a notification. A **template** is published as well: **Publish** is the act that
  makes its revision `ready` (FR-87), and that is the template's own state, not a notification's.
- **Notification plan** — the officer's sending for one event: its slots, **the event's own audience at each instance's
  date**, its revisions, the change notice, instances, `notification_messages`, deliveries, counts, retry and replay. It
  is not the event's status, and it is not the content: it **materialises** a frozen template revision.
- **Template** — the **single authoring point**: its revision carries `scope`, `schedule`, `content` (kind -> content
  channel -> payload) and a `state`. It has **no send verb**: saving a template never sends, and **Publish** is the act
  that makes a revision `ready`. A plan materialises the newest ready revision. A template carries **no member
  audience** and **no effective dates** (2026-12-02).
- **Template revision** — an immutable version of a template, in one of three states: `draft` (authored, serving
  nothing), `ready` (serves materialisations and re-freezes) or `superseded` (replaced by a newer ready revision). An
  edit writes `revision + 1` as a **draft beside the ready revision**, so the ready one keeps serving until the draft is
  published; nothing is deleted. A plan **freezes** its `(template_id, template_revision)` when a revision is made in
  force, so a sent message cannot change underneath.
- **Eligible** — an event a template's **scope** selects and for which that template has a **ready** revision. Its plan
  page offers that template for a revision.
- **Offerable** — a **matching** template whose **head** revision is `ready`: its head scope selects the event and that
  head revision is ready, so it can be picked for a revision **or opened by a publish**. The pair is what FR-87 calls
  eligibility; the word is used wherever an act asks whether the template can be taken now. A matching template whose
  head is a `draft` is **matching but not offerable**, and reads `Matches «X» - not ready yet` (FR-80, FR-87). A Revise's
  automatic pick and the publish opening use offerable matches only.
- **Current** (**superseded 2026-12-02 by ready**; kept for the record) — a revision was current when at least one of
  the event's occurrence dates fell inside its `effective_from`/`effective_to` window. The windows, and the word
  **current**, retire: eligibility is now **scope + ready** (FR-87), and timing is the slot's offset (N-2, FR-70).
- **Ready** — a template revision's serving state. Only a ready revision is offered, frozen by a materialisation or
  adopted by a re-freeze (FR-87); `draft` and `superseded` serve nothing. **Publish** flips the head draft to ready.
- **In force** — the one plan revision that sends. A revision is made in force only on a published (`active`) event;
  the previous revision becomes `superseded`.
- **Coverage** — the derived, read-time answer to "will this event's notification send, and if not why": **covered** (a
  plan revision is in force), **held** (an opening was refused structurally - a duplicate slot instant, or a cadence
  too coarse for a `starts` slot - with the reason named), **waiting** (a match exists but no plan revision is in force:
  a head scope selects with no ready head, or an offerable head with no plan row) or **uncovered** (no head scope
  selects). It is computed from data the plan read already serves and is never stored
  (FR-99); a revision in force that was **cancelled** reads its plan state (`Cancelled`), because a cancel is the
  officer's own answer rather than an absence of coverage.
- **Frozen revision** — the version a plan revision **in force** keeps: the `(template_id, template_revision)` pair it
  materialised from. It is recorded when the revision is made in force, and an edit to the template never moves it.
- **Re-freeze** - deliberately adopting a newer revision of the frozen template on a plan in force. It writes
  `revision + 1` with the same slots, moves no instance and needs no `acknowledgement`.
- **Suppression** - an officer's **live**, per-event decision to stop something the frozen plan would otherwise send:
  a whole kind, one slot of a kind, or one content channel. It is read at fan-out and at delivery time, is never
  copied into a plan revision, carries no duration and is revoked rather than deleted (FR-90). The UI calls the
  section **Send controls**. It is not a member _mute_ and not a member _channel block_; those are the member's.
- **Scope** — a template revision's **include** and **exclude** targets. Six target types: `event`, `period`,
  `audience`, `venueType`, `weekday` and `tag` (FR-89). No include rows means **global**. Scope selects; an event
  outside it is not eligible. **The UI calls this scope "Applies to"**: it is the same object, and only the label
  differs (owner, 2026-12-02).
- **Archive** — retirement. An archived definition is hidden from new picks, still renders on every plan that has
  materialised it, and answers `422 template_archived` when a new revision names it.
- **Slot** — a rule copied into the plan from the frozen template revision's schedule: `announce`, `reminder`,
  `starts` or `last`, with an anchor and an offset. It is kept as the plan's own row.
- **Slot instance** - a slot resolved to one date and time (one per occurrence for occurrence-anchored slots). The
  unit the fan-out job turns into inbox messages. Its status is `scheduled | fanning_out | sent | cancelled |
failed`; a **delivery** carries the separate set `pending | sending | sent | failed | skipped`.
- **Trigger instance (occurrence-media spec, 2026-12-23)** — a slot-less instance of kind
  `occurrence_opened` | `activity_start` | `media_posted` created at the trigger instant from an
  append-only trigger source linked to the occurrence; it runs through the same fan-out, gates, inbox,
  deliveries, retry and SP-FR-4 admission as slots, and requires a plan in force and trigger content in
  the frozen revision (no content ⇒ no notice, the fact is recorded). Its content kinds sit beside
  `announce | reminder | starts | last` in the frozen revision with the closed variables
  `{{subActivityName}}`, `{{mediaTitle}}`, `{{mediaUrl}}` (mediaUrl refused in WhatsApp parameters).
- **Change notice** - a notice about one **date** of an event, authored by an officer under FR-19 and composed under
  FR-83, on its own append-only row with the required `occurrence_date`. It is an **instance** of kind `change` with
  **no slot**, and never a **content kind**: a template revision carries `announce | reminder | starts | last` only, so
  the content-kind enum and the instance-kind enum differ (FR-95). Its **reason** is a drafting aid, not a template.
- **A reason's about** - what the reason's sentence is about, one of six: `date` the date as a whole;
  `announce`, `reminder`, `starts` or `last` the **kind** the sentence speaks to (the start-time message, the last
  call), never a position in a run; `plan` the whole plan, and never an audience. The officer asserts it and the
  register only corroborates it through the date's stopped kinds (FR-83); it **orders** the composer's reasons and
  warns at Review, and never filters a list or decides an act.
- **Inbox message** — the member-facing record of one slot instance. It is written for every targeted member with a
  contact, before any delivery, and is what USSD and a future app read. It is **not** written for a member reachable
  only through a guardian (N-4) or when the slot carries no SMS body and so has no inbox body to inherit or
  own (FR-7, FR-70, FR-84).
- **Delivery** — one channel attempt for one recipient on one instance. It normally follows an inbox message, but
  exists without one for a guardian-routed recipient and for a channel with no body for the kind (`no_template`). A
  skipped delivery is a recorded outcome, not an absence. The **block confirmation notice is the one exception**: it
  is sent through the shared sender with no delivery row, because it is not tied to an instance, and the system
  inbox message is its record (N-10).
- **Mute** — a member's instruction to stop **deliveries** for one event or one named period, **for a stated
  duration**. The inbox message still exists.
- **Channel block** — an officer-recorded switch that stops one channel's deliveries for a member, **for a stated
  duration**, set at the member's request.
- **Cadence** - `all`, `essential` or `minimal`. The engine's vocabulary (N-6); **no V2 member surface sets it** — the
  handset carries no global alert setting, and the value stays `all` unless a direct API caller writes it.
- **Alert settings** - the member's mutes and channel blocks. Deliberately **not** called a "subscription": in this register
  `subscription` is a welfare product (USSD spec, "Subscriptions and claims").
- **Standard schedule** — the church's standard schedule, a **preset** in `notification_defaults.slots` that the
  template editor copies into a schedule at create. It is a value, not a record, has no revision, no name and no
  pointer, so nothing can detach it.
- **Church defaults** - the standard schedule **preset**, church name, signature, reply-to, SMS threshold, `sms_max_segments`, digest
  recipient, the WhatsApp allowlist and the send mode, hours and zone. They are **policy and chrome, not content**.
- **Flier store** — the `FlierStore` port; the `s3` adapter (MinIO, R2, any S3) or the `db` adapter (`bytea`).

## User Stories

1. As an events officer, I want to write one announcement for an event, so that I do not retype it into four
   applications.
2. As an events officer, I want to see the announcement exactly as each channel will render it, so that I catch a
   truncated SMS or a broken variable before it is sent.
3. As an events officer, I want to see how many members will receive each channel before I revise, so that I can
   judge the cost of an SMS blast.
4. As an events officer, I want a typed confirmation above a large SMS count, so that a mis-click cannot spend a
   month's messaging budget.
5. As an events officer, I want to schedule an announcement for a future time, so that I can prepare it on Friday for
   a Sunday service.
6. As an events officer, I want a daily run-up, a reminder three days out and a last call, so that a big event is not
   forgotten.
7. As an events officer, I want the same plan to repeat its start and last call for each occurrence, so that a weekly
   service does not need a weekly copy.
8. As an events officer, I want to cancel a plan before it sends, so that a wrong date does not go out.
9. As an events officer, I want to send a short "tonight is cancelled" or "venue changed" to everyone already told,
   so that nobody travels to a cancelled service.
10. As an events officer, I want a plan edit after a revision is in force to create a new revision, so that a sent
    message is never rewritten under the member's eyes.
11. As an events officer, I want to attach one flier image and a short write-up, so that the announcement carries the
    poster the church already made.
12. As an events officer, I want the poster in the email body through `{{flierImage}}`/`{{flierUrl}}` and sent as the
    WhatsApp image, and the write-up to
    carry SMS and USSD, so that the poorest channel is still a complete message.
13. As an events officer, I want the channel templates to share one closed variable set, so that "first name" cannot
    mean four different things.
14. As an events officer, I want a preview of the recipient count per channel, so that I know which channels a
    template is worth authoring for.
15. As an events officer, I want to see which deliveries failed, so that a provider outage does not silently lose the
    Convention announcement.
16. As an events officer, I want a failed-send digest emailed to the address in settings, so that I learn about a
    failure without opening the page.
17. As an events officer, I want the event detail to say "Not notified yet" when an active event has no revision in
    force, so that activation is not mistaken for notification.
18. As a church administrator, I want to set the standard schedule preset, signature, SMS confirmation threshold,
    digest recipient and WhatsApp template names, so that every officer starts from the same shape.
19. As a church administrator, I want a cross-event delivery log, so that I can answer "did the notices go out?"
    without opening every event.
20. As a church administrator, I want an advanced search over every message, so that a member's claim can be
    checked.
21. As a church administrator, I want to block a channel for a member for 30 days, 90 days or a year at their
    request, so that a roaming member is not charged, and I want the member to be able to do it themselves.
22. As a member, I want a Notifications area in USSD, so that I can read what the church sent me without a
    smartphone.
23. As a member, I want to open one notification and see the event, date, venue and write-up, so that I know what it
    is about.
24. As a member, I want to open a notification and have it marked read, so that a future app can show me what is new.
25. As a member, I want to mute one event for 30 days, 90 days or a year, so that a fundraiser I am not attending
    stops messaging me and then stops being muted.
26. As a member, I want to mute a named period such as Communion Week for a stated duration, so that a season stops
    messaging me without muting each event in it.
27. As a member, I want a muted event to still appear in my Notifications area, so that I can catch up when I choose
    to.
28. ~~As a member, I want to choose "essential only" when an officer schedules a daily run-up, so that a chatty plan
    does not blast me.~~ **Retired (2026-12-10)**: the global cadence has no member surface; the contextual mute
    (25, 26, 31) answers a chatty plan, the inbox keeps what it skips, and a per-event kind control is backlogged.
29. ~~As a member, I want to choose "start and last" or "essential" instead of everything, so that a weekly service
    does not message me five times.~~ **Retired (2026-12-10)** with 28; the same contextual mute and inbox answer it.
30. As a member, I want every notification in my inbox whatever I muted, so that I can catch up on the ones I
    skipped.
31. As a member, I want my mute on a recurring event to last the duration I chose, so that I do not have to mute it
    again next week.
32. As a member, I want to mark a notification read without opening it, so that my pending list stays the thing I work through.
33. As a member, I want to see the event's current details on the notification, so that a postponed service does not
    leave a stale date in my inbox.
34. As a member, I want the verification code the register sends me even when I have blocked every channel for
    announcements, so that I can still prove my number.
35. As a member, I want my choices to be auditable, so that a change I did not make can be found.
36. As a guardian, I want my child's event notifications to reach me when the child has no phone of their own, so
    that a youth event is not invisible to the household.
37. As a member with no email or WhatsApp, I want SMS or USSD to carry the whole announcement, so that I am not a
    second-class recipient.
38. As a future mobile-app user, I want the same notifications the USSD inbox shows, so that the app is not a second
    system.
39. As a future mobile-app user, I want unread state, so that the app can badge new messages.
40. As a reviewer, I want the inbox message to be written before any delivery, so that "the church tried to reach
    this member" is a fact even when every provider failed.
41. As a reviewer, I want one skip precedence, so that two surfaces cannot report different reasons for the same
    skipped delivery.
42. As a reviewer, I want a slot whose time has passed when a revision is made in force to be refused, so that a plan
    cannot back-date an announcement.
43. As a reviewer, I want the fan-out and the send to be idempotent under a retried job, so that a member does not
    receive the same announcement twice.
44. As a reviewer, I want a schedule rewrite to reconcile the instances it removes, so that a moved service does not
    send from a stale date.
45. As a reviewer, I want a flier served from a store this repository can swap, so that the local MVP and a hosted
    deployment run the same code.
46. As a reviewer, I want a member purge to erase alert settings, mutes, blocks and inbox messages, so that PII
    erasure stays complete.
47. As an events officer, I want to write a template once and reuse it for every event it fits, so that the
    Convention's wording is not retyped for each service.
48. As an events officer, I want to see which events a template matches **and** which have it in force, so that I can
    change it without guessing who depends on it and where it is already sending.
49. As an events officer, I want the church's standard schedule offered when I create a template, so that every
    Communion Week template starts from the same run-up.
50. As an events officer, I want to be told when a template has moved on, so that I can choose to take the new
    revision rather than discover the difference after revising.
51. As an events officer, I want to exclude an event by editing the template's scope, so that "everywhere except the
    Carol Service" is one decision - accepting that it writes a new revision and moves no plan already in force.
52. As a reviewer, I want an archived template to refuse a new materialisation, so that retirement cannot be undone by
    accident - while still accepting edits and re-freezes for the plans that already depend on it.
53. As a reviewer, I want one validation rule at save, preview and render, so that a body cannot be accepted by one
    surface and refused by another.

## Implementation Decisions

### N-1. The event is published; the notification is revised

- `events.status` remains `draft | active | archived`. Activating an event **publishes** it and, from 2026-12-14, **may
  open its plan** (FR-98); publishing notifies no one by itself.
- A **notification plan** is the only send trigger, and a plan revision in force is what sends. It owns its **revisions**: `notification_plans` carries the event
  and the next revision number, and `notification_plan_revisions` carries each revision's `status`
  (`in_force | superseded | cancelled`) with its in-force and cancel stamps. An event has at most one plan, so a second
  announcement is a new revision. Making revision N+1 in force supersedes N in the same transaction, so exactly one
  revision is in force at a time while an existing instance keeps the revision it froze.
- **The plan owns the sending and materialises the content.** Its revision carries its own slots and, when made in
  force, **freezes** the one `(template_id, template_revision)` it materialises from (N-3, N-15); it never copies a
  template's text into itself, so a later template edit cannot change a revision in force or a sent message.
- **Activation stays the existing transition**: `PATCH /v1/events/{id}` with `status: "active"`, which UI AC-56 already
  defines. The lock below begins at that write and does not change it; `return-to-draft` is the one new verb. Its body
  gains the optional `templateId` pick and the typed `acknowledgement` (N-3), its transaction also carries the plan
  opening below, and its response carries the opened-plan summary (FR-98).
- **Publishing opens the plan, once** (2026-12-14). Inside the activation's own transaction, **after** the status write,
  an event with **no plan row** opens plan **revision 1 in force** when exactly one **offerable** match exists or the
  save carries a `templateId` pick naming one, and materialises it with the same body **Revise** materialises - one
  shared helper, no second code path (N-15, FR-98). The `revision`-anchored `announce` therefore resolves at that
  instant and sends on the next tick. Publishing **never re-opens**: a plan already holding a revision in force is left
  alone, and a **cancelled** revision is never resurrected - officer **Revise** is the re-arm. Activation stays one-way
  (`active` is never returned to draft by this act), so the opening fires once per publish, and the series **unarchive**
  path takes the same route.
- **A revision can be made in force only on a `published` (`active`) event.** A `draft` or `archived` event's plan may
  be read and validated, but `POST .../notification-plan/revisions` answers `409 event_not_active`.
- The event detail shows **Not notified yet** when an active event has no revision in force, and **Notified <time>**
  with the time the revision was made in force when it has one. The card names the derived **coverage** state beside
  that line (FR-99), so an event held at publish, waiting with no plan revision in force, or uncovered says which it
  is.
- A revision in force can be **cancelled**: future instances stop, existing inbox messages and sent deliveries remain.
- **A published event is locked from edit** (owner, 2026-11-25: "published event is out of edit and ready for
  notification or view by member even when notification sent"). Publication is the **event's own `active` state**, not
  the plan's: activating takes it out of edit, makes it notification-ready and member-visible, and sending a
  notification changes none of that. The event record, schedule, audience and venue therefore answer
  `409 event_locked` once active; materialising the plan stays available because the plan is not the event, and cancelling a
  single occurrence stays available because that is the calendar telling the truth.
- **Two guards, in a stated precedence.** A schedule write checks the notifications lock first: on an `active` event
  it answers `409 event_locked`. On a `draft` event the periods guard applies unchanged, including its
  `409 recurrence_locked` once the event has history. `return-to-draft` therefore reopens the record, audience and venue
  at once, and reopens the schedule only as far as that guard allows — an event with attendance history keeps its
  generated occurrences, which is what the guard exists to protect.
- **The lock reverses the current model, deliberately.** Today an `active` event is editable; the owner asked for the
  reversal on 2026-11-25. UI FR-42e is the text that must follow, and it is named in the sibling section.
- **`Return to draft` is the release** (owner, 2026-11-25). An audited `POST /v1/events/{id}/return-to-draft` returns
  an active event to draft so it can be corrected; it answers `409 plan_in_force` while a revision is in force, so the
  officer cancels the plan first and nothing can be scheduled from an event being edited. `Save and publish`
  publishes the event again, and the next notification revision is a new one.

### N-2. Slots and resolution

| Kind       | Allowed anchors                                | Default offset | Repeats per occurrence?                  | Cadence tier |
| ---------- | ---------------------------------------------- | -------------- | ---------------------------------------- | ------------ |
| `announce` | `revision`, `event_start`                      | `0`            | no                                       | essential    |
| `reminder` | `event_start`, `occurrence_start`, `event_end` | `-1440`        | yes, when anchored to `occurrence_start` | frequent     |
| `starts`   | `occurrence_start`                             | `0`            | yes                                      | essential    |
| `last`     | `occurrence_end`, `event_end`                  | `-1440`        | yes, when anchored to `occurrence_end`   | essential    |

- `offsetMinutes` is an integer in `[-20160, 20160]` (a fortnight either way), and a plan may carry at most **20
  slots**, so N-6's "daily run-up for a fortnight" is expressible. The two numbers must agree: N-6 may not promise a
  run-up the offset range or the slot cap cannot hold.
- **The offset carries the timing, in words.** A slot is `{ slotId, kind, anchor, offsetMinutes }`, and the editor
  renders it as `<n> <unit> before|after <anchor>` - units minutes, hours, days and weeks, and anchors in words, so
  `event_start` reads "the event" and `occurrence_start` reads "each occurrence", visibly distinct because the first happens **once**
  and the second **every time** (owner, 2026-12-02). Under each row the editor shows the instant it resolves to against
  a real event, offers presets for the common cases, and disables its controls at the 20-slot cap and the ±14-day bound
  rather than letting the officer reach save and be refused. Each slot carries a server-assigned `slotId` - a short
  stable string - preserved when a draft revision is overwritten in place at the same revision number; the client never
  invents or reorders it. This is the only place a template's timing lives: the effective-date windows retire on
  2026-12-02 (N-7, FR-87).
- - A plan's slots are its **own rows**, written by materialisation from the template revision (N-15). A template
    revision carries 1-20 slots; the church's standard shape is a **preset** in `notification_defaults.slots`, not a
    record (FR-31), so a plan carries no provenance - there is no pattern to name.
- **One resolver, two moments.** The same resolver turns a template revision's slots into the plan's rows when a
  revision is made in force and a slot into instances at materialisation; it is the only place an instant is computed,
  so a preview and a fan-out cannot disagree.
- **Resolve, freeze, never propagate.** A later template revision does **not** move a plan in force. The plan renders
  the revision it froze and says so; adopting a newer one is the explicit **Re-freeze** (FR-63, FR-82), which writes a
  new plan revision with identical slots and moves no instance.
- A slot resolves to **one instance per occurrence** when its anchor is `occurrence_*`, and to one instance otherwise.
  Repetition is derived from the anchor and nothing else: there is no repeat flag to store, so a `reminder` anchored to
  `occurrence_start` repeats and one anchored to `event_start` does not. A cancelled occurrence produces no instance.
- Time is computed in `events.timezone` (the only override for "today", events FR-12) and stored as `timestamptz`; the
  queue is UTC.
- A slot that resolves into the past **when a revision is made in force** is refused with `422 slot_in_past`, naming
  the slot. The exception is `announce` at offset 0, which is "now" by construction. **At a publish opening the check
  differs** (FR-98): a slot's past instants are not materialised, the opening succeeds on the instants that remain, and
  a slot whose every instant is past does not refuse the publish on its own. The publish is refused
  `422 event_has_no_future_occurrence` only when the **event has no future occurrence** - the occurrence fact, not a
  count of resolved instants, because the `revision`-anchored announce at offset 0 always resolves "now". An opening
  whose slots each drop past instants but which retains future instants opens normally. A **change notice** is not a slot
  and not a content kind (FR-19, FR-95): it is authored for one **date** of the event, so this slot rule never applies
  to it, and the plan no longer offers a trigger for a body the revision carries.
- Two slots that resolve to the same instant for the same occurrence are `422 duplicate_slot_time` at a **Revise**; at a
  **publish opening** the same collision **holds** instead - the event publishes active with no plan row and coverage
  `held` naming the collision (FR-98).
- The plan's horizon is the event's occurrences from the instant the revision was made in force to the event's end,
  capped at **90 days**; the queue extends the horizon as time moves, through a daily `horizon` job: it calls the
  occurrence generation the events API uses (`POST /v1/events/generate`) **once for the whole register** - that call
  takes no event id and expands every active recurring event - then materialises instances for any occurrence that has
  none, per plan in force. Without that job a weekly series would fall silent after 90 days, which is why it is part of
  the queue rather than the revision. **An occurrence generated after the revision was made in force materialises**:
  the plan says "every occurrence", so a weekly series must not fall silent, and instances are capped at **366 per
  plan** with the horizon named on the plan detail. A **`revision`-anchored slot materialises exactly once per plan
  revision**, at the instant that revision was made in force: the daily horizon job never re-materialises it, and an
  instance already created keeps its revision (N-3, FR-70).

### N-3. Revisions and frozen revisions

- A plan has a monotonically increasing `revision`. The first revision made in force is revision 1.
- A revision in force is **frozen**: any edit writes `revision + 1` with its own slots and its frozen
  `(template_id, template_revision)`.
- **The draft ETag retires.** Making a revision in force is a materialisation act with no authored draft to preview and
  revise, so the `If-Match` content token and the draft-authoring contract retire with
  `PUT /v1/events/{id}/notification-plan` (N-15).
- **Slots are revision-keyed** (`notification_plan_slots.revision`, unique `(plan_id, revision, sort_order)`), so a
  new revision carries a complete slot set and an old one keeps its own.
- **The template is frozen, never copied.** Each plan revision carries one `(template_id, template_revision)`
  pointer; making the revision in force freezes the library revision it names, so the plan's rows never hold a second
  copy of the text. A template edit writes a new library revision; a plan in force keeps the revision it froze until
  the officer **re-freezes** it (FR-63, FR-82).
- **One template per plan.** A plan never switches template by itself. Changing it is a correction - Cancel, then
  Revise with the new template (FR-85) - and a plan whose template has since been edited keeps rendering its frozen
  revision.
- **Making a revision in force freezes the content-bearing defaults** on the revision as a snapshot (`default_snapshot`:
  the church name, the signature, the reply-to and the WhatsApp name map), because those are content the member's
  message carries. Send mode, hours and thresholds stay **live**, because they are policy and apply to the queue, not
  to the text.
- Every slot instance records the revision it was created from. An instance already created keeps its revision;
  future instances use the latest revision in force.
- No revision with a created instance is deleted, and no sent message is rewritten.
- **Re-freeze, never a changed-revision diff.** A plan adopts a newer template revision only through **Re-freeze**
  (FR-63), which moves no instance and needs no acknowledgement; the changed-revision diff and the moved-instant
  confirmation retire with per-event plan authoring.
- **A large SMS blast needs a typed acknowledgement, at the committing act.** When the act's **SMS reach** exceeds
  `notification_defaults.sms_confirm_threshold` (default 250), the act MUST carry the typed **`acknowledgement`** and
  the server MUST refuse it without one as `422 acknowledgement_required` - at **both** the activation that opens a
  plan (N-1, FR-98) and a Revise. The reach is computed **server-side, before materialisation**, from the same slot and
  occurrence resolution the materialiser uses. There is one field and one rule: `confirmed: true` retires as the
  Revise-only spelling, and the UI still makes the officer type the count before either act. The reason is that
  **publishing is a materialisation**: it commits dated SMS instances, and the `revision`-anchored announce fires on the
  next tick with no later gate, so the confirmation lives at the act that commits the spend. The sends themselves still
  follow each instance's `sendAt` date; nothing is sent at the moment of the act. Below the threshold no acknowledgement
  is needed.

### N-4. Recipients

- The recipients of an instance are the members the event's **audience intersection** covers at the instance's date
  (audience A-2a and A-3), deduplicated, excluding purged and archived members and members who had not joined. This is
  the same predicate that answers member-facing visibility, so a `tracksMembers = false` event — the Sunday service —
  is announced from that predicate and not from a roster (`expected` stays uncomputed for it). **The recipients are the
  event's own audience** (owner, 2026-12-02): a template carries **no member audience**, so it contributes nothing to
  this set and cannot withhold a member the event covers. The earlier "the template audience narrows the event's"
  reading retired with FR-73; the `audience` **scope target** only helps select which events a template is offered for
  (FR-89), and never filters a recipient.
- A first-time visitor has no member record and therefore no inbox message. A registered visitor is a recipient only
  when the audience names visitors.
- **Reachability picks the destination, not age.** A member's delivery may use their own owned contact or, when they
  have none or none for that channel, the resolved `guardian` chain (member-record MR-39 makes a guardian mandatory for
  any member with no own contact; MR-46 forbids age deciding contact eligibility). The guardian's message names the
  member. A member is never delivered twice for one channel.
- **A member who cannot authenticate has no inbox row, and that is why a delivery is not a message.** USSD identifies
  a caller only by an owned contact, so a member reachable only through a guardian cannot open an inbox. For them the
  register writes a **delivery with no `message_id`** (`routed_via = 'guardian'`), addressed to the guardian's contact
  but keyed to that member and that instance. The delivery row therefore hangs off `(instance_id, member_id)` rather
  than off a message, which is the schema's shape in N-14. A guardian who is themselves in the audience receives their
  own message and their own deliveries independently.
- FR-7's "inbox always written" therefore means _every otherwise-eligible member who owns at least one contact_. A
  member who owns no contact at all is reachable only through their guardian and has no inbox row; the only other
  inbox-less case is a slot with no SMS body, which records `inbox_skipped` (FR-70, FR-84). An
  email-only member does own a contact and therefore has a row, even though USSD cannot yet authenticate them to read
  it - a read-path gap, not a row that should be withheld (`documents/backlog.md`).
- The recipient count is computed at preview and recomputed at each instance. A member who joins between preview and
  instance receives it; a member who leaves does not.

### N-5. Channel resolution and skip precedence

- Channels are exactly `email`, `sms`, `whatsapp`. A fourth render, `ussd`, is the inbox body, not a delivery channel.
- Email resolves to an owned `email` contact, WhatsApp to an owned `whatsapp` contact and SMS to an owned `phone`
  contact, falling back to the guardian chain when the member owns none. A verified contact is preferred; otherwise the
  lowest `display_order`, then the oldest.
- Each delivery records `routed_via` (`own | guardian`), the `contact_id` it used and a `destination_masked` snapshot.
  The raw value is read to send and never written to a log, an error, a response or a metric.
- **The decision is taken at delivery time, against live state.** A mute or a block applies only while
  `expires_at > now()` and `revoked_at is null`, so an expiring block stops applying without anyone's action.
- **Expiry is swept, not merely read.** The queue's daily maintenance run revokes rows whose `expires_at` has passed
  (`revoked_at` set, `revoked_by` `system`) so the partial indexes self-heal and a member's next block never collides
  with a lapsed row. The read filters `expires_at > now()` as well, so a lapsed row is invisible even between sweeps.
- **Setting a mute or a block revokes the live one for the same scope in the same transaction.** A member re-blocking
  SMS after thirty days, or re-muting an event, revokes the previous row before inserting the new one. Nothing is
  updated in place and nothing is deleted (AGENTS §5), so the history reads as a sequence of periods.
- **Skip precedence is fixed and tested**: `channel_blocked` → `event_muted` → `period_muted` → `cadence_filtered` →
  `no_template` → `no_contact`. The first applicable reason is the one recorded; a skipped delivery is never retried. A narrowed event mute (kinds, N-10) records `event_muted` and applies only to its kinds; it never suppresses a
  `change` delivery.
  `no_template` sits after cadence because a channel the cadence already filtered never needs a body, and before
  `no_contact` because a recipient who has a contact but no body for the kind is a different fact from one with no
  destination at all.
- **Two failure codes, two fates.** `channel_unconfigured` is terminal on the first attempt (no provider is wired);
  `transport_unavailable` is retryable and backs off (a provider 5xx, a timeout). Collapsing
  them into one code would either retry a missing provider for ever or drop a transient outage.

### N-6. Cadence

Three values, all evaluated **per occurrence**. They are the engine's vocabulary; **no V2 member surface sets them**
(the handset's alert settings carry mutes and channel blocks only):

| Cadence     | Delivers                                 | Skips                               |
| ----------- | ---------------------------------------- | ----------------------------------- |
| `all`       | every instance                           | none                                |
| `essential` | `announce`, `starts`, `last`             | every `reminder` (the daily run-up) |
| `minimal`   | the occurrence's `starts` and its `last` | `announce`, every `reminder`        |

- `essential` is the answer to a chatty plan: an officer may schedule a daily run-up for a fortnight, and the member
  keeps the announcement, the start and the last call without the run-up.
- `minimal` is the "start and last" the owner asked for. With no `starts` (or no `last`) in the plan, the occurrence's
  first (or last) instance of any kind stands in, so the member is never silent.
- The **inbox receives every instance whose slot carries an SMS body** - the body it inherits - whatever the cadence
  (FR-84). Cadence
  filters deliveries only.
- A standalone event with one occurrence collapses all three settings to "two or three messages", which is the point:
  the difference only matters for a plan that repeats.

### N-7. Templates, the library, the formats and the editors

- **A template is the single authoring point (N-15).** It carries a name, a description, its scope, its schedule and
  its content **by kind and content channel**; the four per-channel records and the `default` body retire. Its
  revisions are `draft | ready | superseded`, and only a **ready** revision serves (FR-87). The formats below carry,
  applied per kind and per channel; USSD is the inbox body and never a delivery channel.
- **A revision is immutable.** An edit writes `revision + 1`; nothing is deleted, and an archived record is hidden
  from new picks while every plan that has materialised it still renders its frozen revision (AGENTS §5). A plan
  **names** a template and **freezes** its revision as `(template_id, template_revision)` (N-3), so a sent message
  can never change underneath the officer's text.
- **Scope selects; an event outside it is not eligible.** A revision's scope is include and exclude targets of six
  types - `event` (uuid), `period` (`period_id` text), `audience` (an audience id, matched when the event's audience
  set intersects it), `venueType` (the closed `auditorium | virtual | hybrid`, **never** a venue's name), `weekday`
  (at least one occurrence date falls on it) and `tag` (the event carries it; FR-89 names the deferred tag entity); no
  include rows means **global**. A target keyed to a `period_id` reaches every event carrying that period in any cycle,
  as a period mute does. Scope is not permission, the audience or the send window. There is **no Discontinue verb**:
  excluding an event is an edit of the scope, which writes a new revision and moves no plan already in force (FR-72).
  **Archive** retires the record (FR-75).
- **Readiness replaces the effective dates** (owner, 2026-12-02). `effective_from`/`effective_to` retire on the
  revision, and so does any window on a kind: there is **no validity window at all**, because **timing is the slot's
  offset** (N-2, FR-70). A revision is `draft` while it is being authored, `ready` once **Publish** flips it, and
  `superseded` when a newer ready revision replaces it. A template edit writes a **draft beside the ready revision**,
  so the ready one keeps serving until the draft is published; materialisation and re-freeze take the **newest ready**
  revision and ignore a draft (FR-87). A `weekday` or a `tag` target states which events a template applies to, never
  when it is current.
- **The formats.** A revision carries, per kind and content channel, one payload: email `{subject, body_json,
body_text?}`, WhatsApp `{name, parameters[]}` whose optional header media is resolved **per instance** from the plan's
  design set (a slot that resolves to no design uses the text-only variant), SMS and USSD `{body_text}`. There is no
  `default` body and no per-kind variant: a kind with no payload for a content channel sends nothing there and
  reports `no_template`. A kind that appears in the schedule with no payload at all is refused `422 no_content` **at
  publish** (FR-88). A **change notice** is not a slot and not a content kind: its document is authored per date
  (FR-19, FR-83) and is not carried by the revision (FR-95).
  - **Email** — the payload is `{subject, body_json, body_text?}`, where the `?` is **input** optionality only: the
    alternative may be omitted on save and is then generated, so a stored revision always carries one (FR-61). It is a
    subject and a TipTap body drawn from the closed
    node set, with a stored plain-text alternative that stays generated unless edited. It renders in an inline-styled
    shell; the poster goes **not as an attachment** but through the body's own `{{flierImage}}` or `{{flierUrl}}`
    variable (FR-14), so the officer places it in a paragraph and may write around it; the footer carries the church
    name, a "Manage alerts in USSD" line and a reply-to.
  - **WhatsApp** — the payload is `{name, parameters[]}`: the provider-approved template name with an ordered
    parameter list, whose optional header is filled **per instance** from the plan's design set; never free text and
    never HTML. The allowlist and the pre-fill come
    from `notification_defaults.whatsapp_templates`, which stays **the allowlist and the pre-fill**. Validation
    refuses a name outside the allowlist, or parameters that miss a variable. The plan's design is the header media, so
    the poster is **shown in the chat, never pasted as a link** (owner, 2026-11-25); a slot that resolves to no design
    uses the text-only variant of the same template. A change notice's WhatsApp name is still checked against the
    allowlist.
  - **SMS** — the payload is `{body_text}`: plain text, GSM-7 or UCS-2 detected, segment count computed (160/153 or
    70/67) and shown.
  - **USSD / inbox** — the payload is `{body_text}`: plain text rendered as a paginated screen sequence under the
    whole-screen budget, with the adapter's own cap and `pageSize` applied (Nalo 120, `{2,3}`). The **derived inbox**
    (a slot with SMS and no stored USSD) renders `{{flierUrl}}` as the same **short `GET /f/{token}` form** SMS uses,
    counting toward the screen budget (FR-70, FR-84); an **authored USSD body** naming `flierUrl` or `flierImage` is
    refused at save as `422 unknown_variable`, because neither name is in the USSD allowed set.
- **Variables are typed literal `{{name}}` text, shown as an atom.** The **stored form is the literal `{{name}}` text**,
  which is the validator's form, so a stored document and a plain-text render read the same string. The editor renders a
  **presentational atom over that text** - a decoration that makes the name one unit to the officer's eye and keyboard,
  and **never a document node**, so it can carry no name the validator cannot read. The **Variables panel is a reference
  with no insert control**: it lists each name and what it renders, and the officer types or pastes the text. The closed
  set is `firstName`, `fullName`, `eventName`, `eventDate`,
  `startTime`, `endTime`, `venue`, `periodName`, `memberNo`, `churchName`, `daysToGo`, `reminderNumber`,
  `reminderCount`, `weekday`, `occurrenceDate` and `eventEndDate`, plus `reason` on a reason template and a notice
  (FR-83). Two **flier** names sit **outside the sixteen** and are listed on the Variables reference as their own
  rows: `flierUrl` is legal in the **email body, the email plain-text alternative and SMS**, is refused in USSD and in
  WhatsApp parameters (the header carries the poster there), and renders **absolute** - origin-prefixed, never the
  relative `/fliers/{token}` path - while in SMS it renders as the **short `GET /f/{token}` form** (owner,
  2026-12-13), also absolute; `flierImage` is legal in the **email body only**, **alone in its paragraph**, and the
  renderer emits the poster `<img>` in place of the substituted text, while beside other text it is refused at save
  with `422 flier_variable_not_alone`. `flierImage` is **not a TipTap node**: it is a variable in a text node, and the
  alone-paragraph rule is a save and render validation, not a document shape. Both names are **slot content only**: a
  change-notice document refuses either with `422 unknown_variable` (FR-14, FR-83). **The editor's produce-set and the
  validator's accept-set are two layers.** The editor can only **produce**
  the closed node set - **no `image`**, because the poster arrives through `{{flierImage}}` and a pasted image would be
  a second, unattributed copy - and link targets beginning `https://` or `mailto:`;
  its link extension is configured to that pair and refuses any other scheme. The shared validator's accept-set is
  wider for **stored** content: it keeps accepting `http://`, same-origin `/` and `image` nodes until a census of
  stored revisions shows none, and narrowing it is backlogged (`documents/backlog.md`).
  A null field renders empty; `{{firstName}}` falls back to `{{fullName}}`, then "friend"; each channel escapes for its
  own syntax.
- **The positional and date names.** `daysToGo` renders the whole calendar days to the instance's occurrence date,
  floored, `0` on the day and **empty** after it, read in the series timezone when set and UTC otherwise (§4).
  `reminderNumber` is the 1-based position among `reminder` slots in the slot's own anchor frame, and
  `reminderCount` is how many `reminder` slots that frame has. `weekday` is the occurrence date's weekday.
  `occurrenceDate` is **this** occurrence's date, where `eventDate` is the event's; `eventEndDate` is the event's end
  date, so a multi-day event can say "closes Sunday". `eventDate`, `occurrenceDate` and `eventEndDate` render
  **ISO-8601** in v1; localisation is deferred (`documents/backlog.md`).
- **The counting frame is the slot's own anchor.** An `occurrence_start`/`occurrence_end` slot counts within that
  occurrence; an `event_start`/`event_end`/`revision` slot counts within the event. Frames never mix, so a weekly
  run-up restarts at 1 each week. The rank is **offset-stable**: every occurrence repeats the same slots, so a given
  slot holds the same position in every occurrence, which is why one counter pair per slot is correct although the
  frame is per occurrence.
- **The basis is scheduled slots, never sent deliveries.** A cadence filter, mute or deferral must not change any
  member's text, and one instance keeps one rendered body per member per instance. Slots rank by resolved `send_at`
  ascending, tie-broken by `sort_order`; a cancelled occurrence produces no instance, and a deferred send keeps its
  rank.
- **Cardinal numerals only.** `reminderNumber` renders `4`, never `4th`; the officer writes the ordinal. A built-in
  ordinal would be a separate name and is deferred (`documents/backlog.md`).
- **Empty, never refused.** A positional **variable** with no value - a change notice, or a body whose kind mentions a
  name that kind does not carry - renders **that name** empty. The **body** is never substituted from another kind -
  EC-24 retires - and only the name inside it renders nothing. The editor's palette offers only the names that resolve
  for the kind
  being authored, and the change form's palette omits every positional name. `kindName` is not a name; it was
  rejected. `officePhone` is a user-defined variable, deferred (`documents/backlog.md`).
- **The extension seam.** Variable resolution is one `resolveVariable(name, context)` behind a registry whose entries
  carry `scope: global | plan | event | member`, with only `global` populated in v1. v1 must not reserve a prefix, hold
  a name in any form other than the literal `{{…}}` text the shared validator reads, or let the WhatsApp parameter
  allowlist diverge from the body allowlist. User-defined per-event variables are the deferred feature this seam exists
  for; v1 does not build them (`documents/backlog.md`).
- **One validator, three points.** A single shared validator refuses an unknown node, mark or attribute at **save**,
  at **preview** and at **render**, with `422 body_not_allowed` naming the offending node; a `{{name}}` whose name is
  outside the allowlist is `422 unknown_variable`. Every kind's content payload is validated by the same rule against
  its channel's payload shape. The renderer accepts only a validated document and never sanitises: sanitising at render
  would be a second rule, and the one at the end would win silently.
- **The plain-text alternative is generated on save unless the officer has edited it**, with an explicit
  **Regenerate**; the saved revision records which of the two it holds (`body_text_generated`). A `{{flierImage}}`
  paragraph generates as the **absolute `{{flierUrl}}` value**, so the token never reaches a member (FR-61).
- **Injected chrome is email-only**: the signature, the reply-to and the manage-alerts footer. SMS and USSD carry no
  signature, because every character is billed and the sender ID names the church; WhatsApp's church name is an
  ordered parameter and is therefore counted.
- **Budgets.** Making a revision in force refuses a WhatsApp ordered parameter that resolves empty, and a USSD body
  above **four screens**. `sms_max_segments` (default **3**, bounds 1-10) sits on `notification_defaults`; the editor,
  composer and preview counters show the measured count **against the cap** and warn over it.
  Template save and publish do not refuse above the cap yet (observe-first, 2026-12-19; FR-57);
  the change-notice path refuses above the field value; until enforcement lands the template
  counters are advisory.
  `sms_confirm_threshold` stays the spend guard, not a length guard.
- **Zero recipients still needs a matching, ready template** (R3): the revision succeeds with zero counts only when a
  template matches the event; no match is `422 no_matching_template` whatever the recipient count, and a match with no
  ready revision is `422 template_not_ready` (FR-80, FR-87). An empty or whitespace-only body the officer touched is
  refused **at save** with `422 template_empty`; the same check runs **across the whole revision at publish** (FR-88).
- **Preview is one slot × one channel, fully rendered.** The read carries one block per **slot** per content channel
  for a `sampleEventId` (defaulting to the first matching event, which the picker sends explicitly), and a slot
  carrying SMS shows its derived inbox block from that body (FR-70, FR-78, AC-85); the **presentation** shows **one
  slot × one channel at a time** - the wizard step fixes the slot, the page dialog adds a slot chooser, and the channel
  tabs name the channel - replacing the whole-template all-blocks view. Each block carries its rendered `html`: email
  the message as it sends (the inline shell, footer and signature, substituted variables and the resolved flier),
  server-escaped and drawn by the client in a sandboxed iframe; SMS its render with the segment count; USSD its
  screens; and WhatsApp its name, ordered parameters and header. The sample is the event's real values with
  the labelled **Sample recipient**, and flier variables resolve from the **sample event's plan revision in force**
  (FR-78): a resolved design gives the absolute poster URL, the poster image and the WhatsApp header; with no plan or
  no design the block shows the labelled **Sample flier** placeholder, captioned that this event's plan carries no
  design yet, and never the literal `{{…}}` token. The WhatsApp preview shows the header poster where a design resolves
  (owner, 2026-12-12) and the text-only variant otherwise, with a caption that the provider's spacing may differ. The
  plan-scoped preview remains the richer surface (counts, each design named) and this preview does not repeat its
  contract.
- **Editors: one shell, a kind and its channels.** The officer picks a kind, then its content channel; the form
  swaps. Email is the only rich surface; SMS and USSD are plain with counters; WhatsApp is a structured form over the
  approved template. Each form edits one kind on one channel: there is no `default` body and no per-slot variant.
- **The editor engine.** Fluent UI v9 has no rich-text editor, so a bespoke one is a §16 finding. The engine is
  **TipTap** (MIT core, headless, ProseMirror) with a closed extension set: paragraph, heading 2 and 3, bold, italic,
  underline, strike, bullet list, ordered list, link, hard break, history. StarterKit is configured **down to that
  set**, so the nodes and marks it ships that the set omits (heading 1 and 4-6, code, code block, blockquote,
  horizontal rule) are disabled, and the link extension's protocols are configured to `https:` and `mailto:` only. The
  `image` extension is **removed** with the node, since the flier is the only image. The toolbar composes Fluent
  `Button`, `ToggleButton`, `Menu` and `Tooltip`; no second component library.

### N-8. The queue: pg-boss behind a port

- **pg-boss v12** (MIT) owns the queued work: one fan-out job per slot instance, one send job per delivery. It gives
  retries with backoff, dead-letter queues, concurrency and `SKIP LOCKED` claiming, so this spec does not hand-roll a
  lease, a reclaim sweep or a backoff ladder.
- **The backend follows the driver**, which is what keeps the repo vendor-neutral: `backend: 'pglite'` with
  `fromPglite` in tests and the embedded path, `backend: 'postgres'` against Neon. All three drivers must pass the
  same repository and queue tests (AGENTS §12).
- **Schema.** pg-boss installs its own `pgboss` schema. To keep AGENTS §12's single tracked runner, its DDL is
  generated with `pg-boss plans migrate --dry-run`, committed as a tracked migration, and pg-boss runs with
  `migrate: false`; `pg-boss doctor` runs in CI as the drift check, mirroring the Drizzle drift test. (The alternative
  — letting `start()` install its own schema — is put to the owner in the follow-up round.)
- **The worker** is `src/worker.ts`: it starts pg-boss and registers the two handlers. Compose runs it as the
  `worker` service; the local MVP is a long-lived process, which is what "local first" buys. The Vercel path is a
  later adapter that runs the same handlers inside a bounded `/internal/notifications/tick` call, so the domain code
  never learns which trigger it runs under. The cadence is the deployment value `NOTIFICATION_TRIGGER_MINUTES`, which
  has **no default in code**: `0` means continuous, Compose sets `0`, the hosted deployment sets `15`, and the config
  schema refuses to boot when it is unset. It is surfaced read-only on the Admin page through
  `GET /v1/notification-defaults` as a decoded `{ kind, minutes }`, so the coarse-cadence refusal and the UI cannot
  disagree.
- **The cadence is a hosting fact, not a rule.** The local stack polls **continuously** because its Postgres is a
  container in the same Compose file: always on, no per-hour meter, so cadence buys nothing there (owner,
  2026-11-25). The **hosted** trigger runs **every 15 minutes**, because a managed Postgres sleeps after five idle
  minutes and a one- or five-minute poll keeps it awake for ~182 CU-hours (~$19/month) instead of ~$1. The two
  cadences deliver the same messages; only the worst-case lateness differs.
- **A `starts` slot needs a cadence of 15 minutes or finer.** Making a revision in force that contains one is refused
  `409 cadence_too_coarse` when the deployed trigger is coarser, so the register never promises a start alert it cannot
  honour. At a **publish opening** the same fault **holds** instead of refusing (FR-98): the event publishes active with
  no plan row and coverage `held` naming the cadence, because a refusal there would deadlock activation. The deployed
  cadence is shown read-only on the Admin page.
- **The pg-boss dashboard is a local operations tool.** `@pg-boss/dashboard` (MIT) ships in Compose behind basic auth,
  is never deployed to production, and is never linked from the officer UI. It can retry, cancel and delete jobs, which
  is a second path to an outcome this spec audits (FR-32) and whose counts the plan detail reports, so an operational
  requeue goes through the audited API retry and the dashboard stays a monitor.
- **Idempotency.** `boss.send` uses a singleton key per unit: `instance:<id>` for the one fan-out job of that instance
  (the job pages its 500-row batches itself), and `delivery:<id>` for a send. A retried job therefore cannot duplicate a
  message or a delivery, and `sent` is terminal.
- **Retry.** `transport_unavailable` (a timeout, a provider 5xx) uses pg-boss's exponential
  backoff for at most 5 attempts, then dead-letters; the dead letter is the "failed" list an officer sees.
  `provider_rejected` (a 4xx naming the destination) and `channel_unconfigured` (no provider wired) are terminal on the
  first attempt. The stored code is from that closed set, never the provider's body.
- **Fan-out is paged.** A slot instance's fan-out creates inbox messages in batches of 500 inside one transaction per
  batch, so a large audience does not hold one long transaction, and a re-run resumes from the rows that do not yet
  exist (`unique (instance_id, member_id)`).
- **Provider port.** A **`NotificationSender`** port beside the existing `MessageSender`/`EmailSender`:
  `send(to, { subject?, html?, text?, mediaUrl?, template?, attachments? })`. The existing `WHATSAPP_SEND_URL`,
  `SMS_SEND_URL` and `MESSAGE_SEND_TOKEN` are reused; `NOTIFICATIONS_EMAIL_FROM` defaults to `MAGIC_LINK_FROM`. An
  unconfigured channel is `null`, and its deliveries are `failed/channel_unconfigured` on the first attempt, never
  silently `sent` and never retried.
- **Concurrency.** Per-channel provider concurrency is 5. SMS throughput is the provider's.
- **Why not a hand-rolled queue.** It was the draft's first answer, and the owner replaced it: pg-boss is MIT,
  Postgres-backed, has a first-class PGlite backend, and its retry/dead-letter/concurrency behaviour is the part most
  worth not writing. The cost is a dependency, its schema, and the vendored-DDL discipline above.

#### The send-time policy

An officer sets **when the church is willing to be messaged**, and the policy is applied **when a job is enqueued**
(`startAfter`), not when it is claimed, so the worker stays dumb and the behaviour is testable. The setting is a mode
plus its hours, all wall-clock in `church_timezone` (owner, 2026-11-25: the officer may "toggle between all 3 windows
per budget reasons").

| Mode     | Delivery instant                                                                                                                                                                                                                              | Trigger the mode wants | Bill    |
| -------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------- | ------- |
| `always` | the slot's resolved instant, any hour                                                                                                                                                                                                         | continuous             | highest |
| `window` | inside `send_from`-`send_to` (default 08:00-20:00); later hours defer to the next opening. A deferred `starts` needs an acknowledgement; `announce`/`reminder` defer silently; a notice sent with the plan defers, a send-now notice does not | continuous             | high    |
| `daily`  | one batch at `send_hour` (default 14:00); everything due that day waits                                                                                                                                                                       | daily                  | lowest  |

- **`starts` bypasses a `window`; a send-now change notice does too.** A 06:00 start alert is time-critical, and an
  eleven-hour-late start alert is worse than an early one (owner, 2026-11-25: "as-is"). A notice **sent with the plan**
  obeys the window and the send hour like any instance, and a **send now** notice ignores the window, the daily batch and
  cadence (FR-19).
- **`daily` batches every kind, including `starts`**, because that is the mode's whole purpose: the preview and the
  plan detail warn that a 06:00 service is announced at 14:00. A notice sent with the plan waits for the batch; a
  send-now notice does not.
- **The trigger and the policy are different things, and the Admin page says so.** On Vercel the cron entry is
  deployed configuration, so a mode cannot change it at runtime; the Admin page shows the deployed cadence read-only
  and warns when a mode cannot realise its saving until the trigger changes. The mode always governs _delivery_; it
  governs the _bill_ only when the trigger agrees.
- **A policy change applies to jobs enqueued after it, and a mode or hours change also re-enqueues the future.**
  Saving a new `send_mode`, `send_from`, `send_to` or `send_hour` runs **one bounded, audited pass** over every
  not-yet-due `scheduled` instance inside the horizon: it recomputes `delivery_at` and re-enqueues each one, so
  "daily from tomorrow" is true tomorrow. An instance already `fanning_out`, `sent` or `failed` is untouched, the pass records the
  actor and the count it moved, and a threshold-only change moves nothing.
- **The plan detail shows the resolved send instant per instance**, so an officer sees what the current mode does
  before revising.
- **Two zones, two jobs.** A slot's **instant** is computed in `events.timezone` (events FR-12). The **window** is then
  applied in `church_timezone`, and only asks one question: does that instant fall inside the sending hours of the
  church's own day? A per-event zone that differs from the church zone therefore shifts when a slot is due, not how the
  window is read, and the preview shows both the instant and the UTC time it will send. The hours are wall-clock in
  `church_timezone`, displayed beside their UTC equivalent. Multi-zone
  tenancy is V2's problem (owner, 2026-11-25), so v1 carries one church zone.

### N-9. The flier: poster image, swappable store

- **The plan owns the flier.** A **plan revision** carries a **design set**: at most one `default` design plus optional
  per-slot entries keyed by **slot identity** `(kind, position_in_kind)`, whose label is derived from the slot and is
  never free text. Each slot resolves **own design -> explicit-none marker -> plan default -> text-only**. A slot key's
  entry is one of **three states**: a design (**own**, used as it is), an **explicit-none marker** (the slot stops at
  None and does not inherit the default), or **absent** (the slot inherits the `default`, and with no default resolves
  text-only). The marker is a row too: an explicit-none marker is an `event_fliers` row keyed by `design_key` whose
  `token`, `content_type`, `byte_size`, `sha256`, `uploaded_by`, `storage`, `storage_key` and `bytes` are **NULL** - a
  **plan-scoped** row with a token is a design and always carries its store and locator per the existing shape check
  (`s3` needs `storage_key`, `db` needs `bytes`), while a row with `token IS NULL` is the marker and exists by its
  `design_key` alone. The design verb
  records the marker by explicitly naming none for that key; its wire literal is a JSON body `{"none": true}` on the same PUT, and these three
  states are the semantics. The **plan read** reports the marker as that key's design-set entry reading **explicit
  none** (no type, size or URL fields), distinct from an **absent** key, which is an inheritance in the resolution map.
  A design whose slot the revision does not schedule is refused `422 design_slot_not_scheduled` on an **explicit upload
  only**; a carried entry whose slot the new revision no longer schedules is **dropped silently at carry**, never
  refused (FR-22). A **template** carries no flier at all, because a reusable wording would carry one event's artwork
  into every other event that reuses it.
- **Accepted types and size.** `image/webp`, `image/jpeg` or `image/png`, at most **2 MB**, magic-byte sniffed as the
  member photo is (`src/domain/photos.ts`).
- **Animated media is refused on the flier path** (settled by the owner 2026-11-30, sixth grill round, Q10; made
  flier-path-only by the 2026-12-11 realignment). A poster is WebP, JPEG or PNG, at most 2 MiB, stored exactly as
  uploaded and never converted; a GIF, an animated WebP or an APNG is refused at upload and the dialog says so plainly,
  so a church whose only poster is a GIF knows to export a still. The sniff is the **flier's own** - the WebP
  `ANIM`/`VP8X` animation flag, or a PNG `acTL` chunk before the first `IDAT` - and the member-photo sniff is
  unchanged. A moving poster is a different asset with a different cost: v1 has no conversion pipeline, and accepting
  animation would also need a size rule for motion and a second decision about how WhatsApp renders a moving header.
  That is a later decision, not an upload flag.
- **Storage is a port, not a table.** `FlierStore` has two adapters:
  - `s3` — any S3-compatible target: **MinIO** in Compose (AGPL-3.0, self-hosted, no account) and **Cloudflare R2**
    in a hosted deployment (10 GB-month, 1 M Class A and 10 M Class B operations free, zero egress — verified
    2026-11-25). The same adapter serves both because both speak S3.
  - `db` — `bytea` in the register, the fallback when no store is configured, so a clone with no bucket still runs.
- The **storage key** is `fliers/<token>`, the token 32 random bytes, and the row records `storage`, `storage_key`,
  `content_type`, `byte_size` and `sha256`.
- **A flier is a poster, never a record.** It MUST NOT contain member data — a name, a number, a photograph of a
  register page — because the URL is public and forwarded with every email (AGENTS §14's rule for mocks, applied to a
  public asset). The upload dialog says so.
- **Serving.** `GET /fliers/{token}` is public, outside `/v1` (AGENTS §6 reserves `/v1` for bearer routes; `/ussd/*`
  is the existing precedent), with `Content-Type` from the stored type, `X-Content-Type-Options: nosniff`,
  `Content-Disposition: inline` and `Cache-Control: public, max-age=31536000, immutable`. The app streams from the
  store, so the URL is stable whichever adapter is configured and no bucket is ever exposed directly. The **short SMS
  form** is `GET /f/{token}`: the same poster for any token prefix of **at least 16 hex characters** that matches
  exactly **one** stored flier, and `404` otherwise - first-party, with no stored codes and no third party, so a
  preview stays provider-free. Email renders the absolute long URL; SMS and the derived inbox render the short form.
- **Delivery.** Email draws the image through the body's own `{{flierImage}}`/`{{flierUrl}}` variable and never
  auto-attaches it (FR-14); WhatsApp sends it in the **WhatsApp
  header, filled from the instance's resolved design** — the provider fetches it from `GET /fliers/{token}`, so the
  poster renders in the chat and no **WhatsApp** body contains a URL (owner, 2026-11-25); SMS carries the write-up and
  the **short `GET /f/{token}` link** where `{{flierUrl}}` appears, and USSD cannot show an image.
- **The write is plan-scoped and writes the next revision in force.** Uploading, replacing or removing one design is
  `PUT` or `DELETE` on the plan's design route (N-14); the write carries the slots, the template pointer,
  `default_snapshot` and the acknowledgement **verbatim**, so a design refresh is one decision and never a
  re-authoring. Carried designs take **new tokens with copied objects**, so the old `/fliers/{token}` keeps resolving
  to the image it sent (FR-22). A `DELETE` of a slot key removes whichever entry it holds - the design or the none
  marker - and returns the slot to inheritance; a `DELETE` of `default` removes the default, after which every
  inheriting slot resolves text-only. A wrong upload is corrected by another upload - a new revision - never by
  discarding a draft.
- **A frozen revision is never mutated.** Re-freeze carries the design set forward **exactly for the keys the new
  revision still schedules** - the same entries, new tokens and copied objects - and drops a carried key whose slot no
  longer exists, silently; a plan revision may carry designs its frozen template never had. A template save or revise
  carries no flier (FR-61).
- **Replacement reach.** Materialisation sets each instance's **`flier_id`**, the resolved `event_fliers` row id, from
  the plan revision's resolution: the own design's row, the `default` row, or the marker row, and NULL only where the
  chain resolves text-only through **absence** (no own, no marker, no default). The write re-points the in-reach
  instances - `scheduled`, unclaimed, with `send_at` after now - by updating their `flier_id` to their newly resolved
  row (or NULL when a removal leaves them text-only); a claimed, sending or sent instance keeps the row it froze with,
  an inbox row already written keeps its `flier_id`, and `notification_messages.flier_id` is copied from the instance
  at fan-out. The confirmation states the ceiling as **up to N future sends**.
- **Legacy rows are history, never an event's poster.** The template columns are **kept and become nullable**: on every
  live plan-scoped design or marker row they are NULL, and a legacy row holds its token and object with all plan keys
  NULL. A legacy row is still served at its token URL unchanged and is never attached to a plan. A fresh plan starts
  **design-less**: no plan inherits an event's current poster.
- No resizing or conversion; the upload dialog warns that a large image is fetched by every mail client.

### N-10. Member preferences, mutes, blocks and the inbox

- **Settings.** `member_notification_settings` holds one row per member: `cadence` (`all | essential | minimal`).
  Default `all`. A read with no row returns the default and creates nothing; a first write creates the row. **No V2
  member surface sets it**: the handset carries no global alert setting, the drawer shows mutes and blocks only, and
  the value stays `all` unless a direct API caller writes it. Channel state is **not** here — it is the block table.
- **Mutes carry a duration.** `notification_mutes` holds `scope_type` `event | period`, `scope_id` (**text** — period
  ids are constants such as `communion-week`; `events.period_id` is `text`), `scope_name` snapshot, `duration_days`
  ∈ {30, 90, 365}, `expires_at`, `created_at`, `created_by`, `source` (`ussd | admin`), `revoked_at`/`revoked_by`, plus the narrowing column `kinds text[]` (null = every muteable kind).
  A period mute names the period and covers **every event whose `period_id` is that period, now and later** (owner,
  2026-11-25). An event with no `period_id` can only be muted by event. There is **no permanent mute**: every mute
  states its length, and it ends silently at `expires_at` with the end date shown wherever it is listed. An **event** mute may be **narrowed** to a non-empty
  subset of `announce | reminder | starts | last`; kinds are a refinement of a selected event only — never standalone,
  never on a period mute — and a narrowed mute never suppresses a `change` notice. One live row per
  (member, scope_type, scope_id): a narrowed mute and a whole-event mute on the same event replace each other. A narrowed mute still suppresses deliveries only; the inbox message is still written.
- **A mute suppresses deliveries only.** The inbox message is still written.
- **Channel blocks are self-service or officer-set.** `member_channel_blocks` holds `channel`, `duration_days`
  ∈ {30, 90, 365}, `expires_at`, `created_by`, `source` (`ussd | admin`), `revoked_at`/`revoked_by` — no kinds
  narrowing (a block is whole-channel). One live row per (member, channel); blocks coexist with mutes. A member sets one
  in USSD, or an officer sets one at their request; both paths write the same row, the same audit entry and the same
  confirmation. Re-blocking a channel revokes the live row first (N-5).
- **Adding a block sends a confirmation notice.** On creation — from either path — the member receives a **system
  inbox message** (`kind = 'system'`, no instance and no event; N-14's check allows this) plus a **best-effort send**
  through the shared sender on the best channel that is **not** blocked (email, then WhatsApp, then SMS, then none),
  naming the channel, the reason and the end date. If every channel is blocked, the notice is inbox-only. The notice
  has **no `notification_deliveries` row**: that table keys a delivery to a slot instance (`instance_id` is not
  null), and the notice is not tied to one — the inbox message is its durable record, and the Deliveries grid
  neither shows it nor retries it (backlog). The send is attempted **after** the transaction that writes the block,
  the inbox message and the audit commits, and a failed send is logged with the channel only: it never rolls back or
  fails the block.
- **The USSD item for a system message** has no event and no period, so it carries `1 Open` (the body) and
  `4 Mark read` only; it never offers a mute (N-11).
- **Audit.** Every settings, mute and block write appends a `notification_preference_events` row (`field`,
  `from_value`, `to_value`, `source`, `actor`, `at`). The current state is a projection; the history is the audit.
- **Inbox.** `notification_messages` stores the rendered body, `kind` (`event | system`), the instance id and event id
  (both null for a system notice), the flier reference, `created_at` and `read_at`. It stores the **rendered** body so
  the inbox shows what was sent, and joins the event for live name/date/venue.
- **Pending and read, not deleted.** A message is **pending** until `read_at` is set. Opening it sets it; a member may
  also mark a pending message read without opening it, so the pending list stays the focus — the owner's LinkedIn-style
  model. Nothing is deleted by a member; a read message moves to **Earlier** and stays retrievable.
- `GET /v1/members/{memberNo}/notifications?cursor=&limit=` returns `{ items, nextCursor, pendingCount }`, **pending
  first then read**, and within each by `created_at desc, id desc`. The cursor is the triple
  `(readAtIsNull, createdAt, id)` and the index is `(member_id, (read_at is not null), created_at desc, id desc)`, so
  the ordering is served rather than sorted. `POST .../{id}/read` sets `readAt` once (idempotent) and
  `POST .../read-all` sets it for every pending message. Both are `Cache-Control: no-store`.
- This read is the future app's read: member-scoped, no other member, no destination, no template internals.
- **Purge** runs in one transaction, **in this order**: stamp `anonymised_at` and clear `destination_masked`/`contact_id`
  on the delivery rows **first**, then delete the settings, mutes, blocks and inbox rows. The order matters because
  `message_id` is `on delete set null` and the routed check accepts a null message only once `anonymised_at` is set;
  deleting the inbox first would trip the check mid-transaction. In short: clears `destination_masked` and nulls
  `contact_id` on their delivery rows (the row keeps its status, attempts, error code and times, so the register still
  knows a send was attempted without knowing to whom); and keeps `notification_preference_events` with `member_id` set
  null. `contact_id` is `on delete set null` so removing a contact never blocks (N-14).

### N-11. USSD surfaces

- The identified member's main menu gains **Notifications** immediately **before My Profile** (owner, 2026-11-25);
  the anonymous menu does not.
- The USSD display glossary gains the `menu.notifications` and `notifications.*` keys in this round, because its
  completeness and budget property test renders every reachable state and fails on an unknown key.
- **Inbox.** The latest **three** messages at the 182 budget and **two** at 120, **pending first and then read**
  (FR-23, AC-48), each a line with the event and a compact date (`9 Nov`, with the year only when it is not the
  current UTC year); `0 More` pages older. The head carries the pending count (`notifications.pending`) while it is
  above zero and is plain `Notifications` at zero. Selecting an item opens its **summary**: `1 Open`,
  `2 Mute this event`, `3 Mute ‹period›` when the event carries a `period_id`, `4 Mark read` **only while the
  message is pending**, `9 Back`.
- **The body.** `1 Open` shows the body as a screen sequence, with the event date, venue and a "A flier is in your
  email/WhatsApp" line where applicable; it sets `read_at` when pressed, never inside a render. The body's
  `0 More` pages it through a packer that reserves the head and the nav, never a silent truncation. `4 Mark read`
  on the summary clears a pending item without opening it, so the pending list stays the focus (FR-24). There is
  **no read-all on USSD**; `1 Open event` retires: the event is reached from Activities, and one name keeps one home.
- **Returning refreshes.** A back from a summary, a body, a mute confirmation or a block confirmation re-reads the
  inbox's first page, so the pending count and the order are honest and a block's system notice appears.
- **A system message** (`kind = system`, no event) shows the same summary without `2` and `3`, and its body without
  the event date or venue.
- **Muting.** Muting asks the shared duration (`1` 30 days, `2` 90 days, `3` a year), confirms with
  `notifications.muted_until`, and returns to the inbox.
- **Settings.** `8 Alert settings`: `1` Muted items, `2` Blocked channels (each with its end date, `1` to add a block, and the blocks numbered from `2` so every row is selectable), `9` Back.
- **Muted items.** Current mutes, newest first, each with its end date and, for a narrowed mute, its narrowing
  (`<scope> - reminders` — the handset separator is `-`, the frame separator, because `·` is not basic GSM 03.38);
  opening one offers `Unmute`. The handset lifts narrowed mutes but
  never creates them: its mute verbs stay whole-event.
- **Blocking a channel.** From `2 Blocked channels`, `1` lists **email, WhatsApp and SMS** (never USSD, which is the
  channel being read); the chosen channel takes the **same duration screen** as a mute; the confirmation names the
  channel and the end date (`notifications.block_confirm`) and says "Inbox messages still arrive"
  (`notifications.inbox_still`). Opening a live block offers `Unblock`. The block writes the system inbox message
  N-10 defines, so the same flow produces a system summary item.
- **Refusals.** A selection that no longer exists answers `notifications.gone`; a lift of a row that has already
  ended answers `notifications.not_live`; any other refused write answers `error.try_again`; the screen returns to
  the list it came from with the notice on its first line.
- A member's own USSD lift records **no authorisation pair**; the member is the authoriser in their own session
  (N-10's audit carries the source `ussd` and the actor `member:<memberNo>`).
- The USSD session service calls the same domain service as the API.

### N-12. The Notifications section, its sub-nav and its pages

- **The section is a top-level item and a sidebar section.** The app's main navigation carries **Notifications**,
  immediately after **Events**; the sidebar section head is **Notifications**, and its **landing page is Notification
  templates**. The section carries a **six-item section sub-nav in the sidebar** - **Templates · Deliveries · Plans ·
  Mutes & blocks · Reasons · Defaults** - each item with an icon and the active one marked. The app shell renders the top-nav item and
  the sub-nav on every **Notifications** route; the **page head carries the page title and the page's own verbs**, not a
  second nav. The event's plan page is an **Events route**: it carries **Events** active, the event as its breadcrumb,
  **no Notifications sub-nav**, a link to the frozen template and one line that the event owns the plan and the template
  owns the words, and its back link names its event. The **Events section's sidebar no longer lists a Notifications
  item**: the plan page is reached from the event detail's summary card and the Deliveries grid's Event cell, so one
  name has one home.
- **Templates is the landing, and it lists templates only.** One row per template with its **name**, **description**,
  **Applies to**, **Matching events** count, **`In force`** count, **kinds**, **content channels**, revision count,
  its state (`draft` while its head revision is unpublished) and last
  edit, and one **New template** verb. A footnote reads _matching events would apply today; events in force have a
  revision frozen from this template and still send_, because the two sets are not nested. An archived row reads
  `archived · in force on N` and stays editable. `Used by` retires: it was the old per-channel model's word. A row opens the editor, a read-only **In force** section
  and the revision history: the section is **grouped by frozen revision, newest first**, each row naming the event, its
  status, the frozen revision and when it went in force, with the event linking to its plan page, and its empty state
  reads "In force on no event". There is no record-kind chip and no pattern row:
  the standard schedule is a preset, not a record (Q8).
- **Deliveries is the operations home.** It shows, per channel, four counts over a chosen range (default seven
  days, dates in UTC): **sent**, **skipped**, **failed**, **queued** — and the grid below is scoped by the same
  range. A skipped delivery is never counted as a failure. Below the counts sits the **grid of deliveries** —
  member, event, kind, channel, status, attempts, masked destination, and **created** and **sent** as two
  instants (an em dash until a delivery is sent) — in a P-2 filter bar (search first, then channel chips, the
  status select and the date range), searchable server-side by event name and member number. The status
  select's **Queued** is `pending` ∪ `sending` and **Retryable failures (N)** is `failed` with
  `transport_unavailable`, its count the summary's `retryableFailed`; both are derived options on the list
  read, not stored statuses. The list applies the counts' own occurrence-cancelled exclusion (the drawer
  keeps the full history), pages by a cursor stack at 50 rows (Previous/Next; a filter or range change resets
  the stack; a malformed cursor answers `422 cursor_not_valid`), and its meta reads **N of T in view · R
  retryable · K terminal** with T the summary's range total. The member cell names the member and number and
  opens that member's **notification drawer** (FR-51); the member record page opens the same drawer from its
  Actions menu and carries a mutes/blocks + notifications listing panel on its overview (FR-51). Failed rows carry one audited retry each; selection
  (with select-all) exists only over retryable rows in the Failed / Retryable failures filters, and the view
  carries **Retry the retryable failures** (FR-53) opening the shared retry dialog. A sent delivery offers
  **Replay** one at a time (FR-52); a retryable failed one offers **Retry**; a skipped one offers an action
  that navigates to that member's Mutes & blocks detail — the lift itself never opens from the grid (FR-44,
  FR-50). The grid's **Event cell links to that event's plan page**, and the plan page gains a **back link to
  its event**. The head carries the range presets (Today / 7 days / 30 days, writing the bar's range; 7 days
  is the default) and **Send failure report** (the on-demand digest, confirmed before sending); there is **no
  Message search** — the full-history search is its own round.
- **Plans is the plans landing.** It lists **one row per active event**, left-joined to that event's plan, so an
  event whose plan was never revised still appears and reads **Not revised**; the chips **All / In force / Not
  revised / Cancelled** hold **Search event** (search resolves server-side; chip counts and the panel meta are
  derived client-side over the fetched rows, so they are search-scoped, and there is no pager this round), and
  each row carries the **Event** name — the row's identity link to that event's plan page — with its cycle or
  next occurrence, the **Plan** state chip with its in-force or cancelled date, the frozen **Template** revision,
  named and described by the template record's current name and description beneath (one line; the whole cell an
  em dash when the event has no plan revision), the **Next send** date and kind (an em dash when none) and the
  event's own **Audience** count, behind a trailing menu with **Open event** only (P-1: the menu never repeats
  the identity link's navigation). It carries no **New plan** verb: **publishing** the event opens a plan when a
  single **offerable** match exists (or the save carries a `templateId` pick), and **Revise** on the plan page is the
  officer's opener when several are offerable or the plan needs re-arming after a Cancel or a held publish (FR-98) - and
  no destructive verb: Cancel, Re-freeze and the change notice stay on the plan page, which stays an **Events**
  route whose breadcrumb is its event and which carries no **back to Plans** link.
- **Mutes & blocks** is the live list with its lift, **one row per member**: the member shown by the shared
  identity label (name with gender and age, member number beneath, linking to that member's detail page below),
  the **Status** with counts (`Muted 2`, `Blocked 1`), **Covers** (the scopes/channels, first two then `+N`) and
  **Next to end** (the earliest end date). Rows order by member name, then member number. Each landing row's trailing
  menu holds **Open member record** and **New mute or block for this member**; no lift sits on the landing. A client
  filter narrows
  by member (name or number) and by class (All; Mutes: members with a mute; Blocks: members with a block) with
  member counts over the unfiltered live rows — Mutes + Blocks may exceed All — and the grid paginates those
  member rows client-side at 10 a page (Previous/Next over those rows; a filter change returns to the first page) —
  the wire stays one live read with no `nextCursor`, `totalCount` or offset parameter, so the pager is presentation
  only (OS-17). The panel meta counts the current page's members over the filtered members (e.g. `10 of 13 in
view`); there is **no
  cadence control** — no member surface sets it (N-6, N-10). Opening a member (`#/notifications/mutes-blocks/:memberNo`)
  lists that member's live preferences — status, scope or channel, end date, how it was set — each with its
  `Unmute`/`Unblock`, under the identity label as its head — from the settings read, falling back to `displayName`
  when no live row supplies gender/age — and a back link carrying the landing's search, chip and page (a direct load
  with no router state returns to the landing); lifting the last live row leaves its empty state, not a pop back. The
  detail carries its own **New mute or block** with the member fixed (no picker), and a create from the landing lands
  on that member's detail. The head carries one verb, **New mute or block**, opening
  one dialog — the member picker first (typed search, 10 results, nothing listed before typing), then Mute an event,
  Mute a period or Block a channel with its value (events within ±180 days of today and not archived, periods, or Email/WhatsApp/SMS),
  the shared duration, a block-only reason and the authorisation pair; in the event branch only, **Which alerts**
  checkboxes (all checked = the whole event and sends no `kinds`; none checked refused inline); changing what
  clears a narrowing already set; no second dialog opens from it. The lift dialog offers `In person` and `By phone` with
  none preselected, asks for the reference that the audit records, and is refused until method and reference are both
  given; a USSD-originated lift is the member's own handset action and leaves no live row for an officer to lift
  (FR-44, FR-50).
- **Defaults links to the Admin surface FR-31 already gives the church defaults.** There is **one editor and no
  second one**: the Notifications section links to it and never edits a default itself.
- **The failure digest can be sent on demand** from Deliveries, composed by the same code the daily job uses, refused
  when `failure_digest_to` is unset, and audited with the actor so a manual send is not mistaken for the scheduled one.
- **The event's plan page is a status page** (`#/events/:id/notifications`) with **Not revised** and **In force**
  states on one shell (a cancelled plan reads the nothing-in-force layout with its Cancelled chip and reason
  line, Revise remaining legal) and **Revisions** and **Poster designs** tabs beside Instances in the main column, a full-width **event strip** between the plan line and the tabs (amended in place 2026-12-15: the event details the rail carried), and a **right rail** carrying **Send controls** first, then the Plan panel with the sending revision, then any cancelled-date line.
  **Not revised**: the event's status and why the verb is blocked, the derived **coverage** state - covered, held with
  its reason, waiting or uncovered (FR-99) - the matching template under FR-80's caption vocabulary - `No template
matches this event`, `Matches «X» - not ready yet`, `Matches «X» - archived`, `Matches «X» - ready to open`,
  `Held - <reason>` -
  per-channel counts for the revision Revise would freeze and one **Revise** (a direct verb opening one
  confirmation restating template and counts, with a ready-match picker when several **ready** matches exist,
  and the FR-46 acknowledgement step where a `starts` would defer; drawn as three sub-states: one ready match,
  no ready match, several ready matches). Publishing the event is the plan's **other** opener and is not this page's
  verb: a publish with a single offerable match - or a carried pick - opens revision 1 in force, and this page then
  reads **In force** (FR-98).
  **In force**: the frozen template and revision, the plan revision, status **In force since <time>**, the next
  send, an **Instances section** (the Instances tab of the Instances|Revisions pair; the in-force revision only, no pagination this round,
  cancelled rows kept with their reason and a retry verb only where the read serves it), **Re-freeze** inline
  (identical schedule only) and **Cancel** as the head verb (its confirmation stating members will not be told
  and naming future instances, channels and any queued notice); while in force, **Revise** sits on the
  newer-ready line in place of Re-freeze only when that revision changes the plan's schedule — the two are
  exclusive by that schedule test — its confirmation restating template and counts as the not-revised Revise's does and naming the future instances it rematerialises, while a
  different template still needs Cancel first (FR-17). Send controls, the Deliveries tab, the Change notices tab and the
  change-notice composer are the follow-on surfaces, not this page yet, and the page never advertises them
  (AC-92 stays whole; this round proves its status-page half). **Revisions** is the tab beside Instances
  listing the superseded and cancelled revisions, not a third state; a cancelled
  **date** keeps its instance rows, reading `cancelled - occurrence cancelled` with the reason beneath, and the
  rail carries **one line** for the cancelled dates no notice has named (AC-104), never a banner and with no
  notice verb until the composer lands. It carries no **Frozen-pair** panel - those facts are on the plan line
  - and authors no slot, template or audience: those live on the template (N-15). The plan's **design set** is its
    own, and its design control is the page's one authoring exception (FR-22, FR-49).
- **The lock is visible.** While the event is `active`, the detail carries a locked banner naming the event's
  publication time and the revision in force, with a **Return to draft** action (refused `409 plan_in_force` while a
  revision is in force), so the lock has a stated, findable release. The events list shows the lock beside the
  **Notified <time>** mark.
- **Mute and block counts are aggregate only.** The event's card shows "12 muted · 4 blocked", never a list of names
  (owner, 2026-11-25): a named list of who declined the Convention is a privacy breach dressed as an explanation. The
  named list lives on the member record and on Mutes & blocks, one member at a time.
- **Message search** — an advanced search across every inbox message by member, event, date range, read state and
  text — is **deferred to its own round** (owner, 2026-12-11): it does not live under Deliveries yet, and no
  Deliveries surface carries a Message search verb until that round lands the read. Nothing is ever removed by a
  member, so when it lands it searches the full history rather than a hidden subset.

### N-13. The failure digest

- The queue sends a **compiled failed-send digest** by email to the address in `notification_defaults`
  (`failure_digest_to`), on a daily schedule, listing each failed delivery since the previous digest: event, slot,
  channel, masked destination, attempts, sanitised error code and time.
- It sends once a day at `notification_defaults.digest_hour` (default 09:00, church timezone), **only when there is
  at least one failure**, and it records `last_digest_at` so a quiet day is silent rather than an empty email. It
  carries the "inbox not written" line for a slot with no SMS body (FR-84), but an inbox-skipped day with no failure
  still sends nothing.
- An unconfigured address turns it off. The digest is an officer message, not a member message: it ignores member
  settings, blocks and mutes.

### N-14. Data model

Migrations `0030_event_notifications` (the plan side), `0031_pgboss_schema`, `0032_notification_send`,
`0033_event_period_definition` and `0034_event_period_days` are landed. The per-date notice and the live suppressions
took `0035` and `0036` ahead of the replay and lift-authorisation work: `0035_change_notice_and_cancellation` (the
notice's date, draft, reason and document columns, the `notification_change_reasons` table, the instance's
cancellation columns and the widened `skip_reason`) and `0036_event_notification_suppressions` (the live suppression
table, its shape check and the closed sets). The replay and lift-authorisation pair landed in the
`notifications-r3b` round (2026-12-07): `0037_notification_replay` (the replay pointer, the partial unit key, the
`notification_delivery_events` audit) and `0038_notification_lift_authorisation` (`authorised_via`, `reference`, and
the closed set and pair checks). The reason's `about` lands in this round (2026-12-08, once its two gates are
named) as
`0039_notification_change_reasons_about`: the `about` column (`date | announce | reminder | starts | last | plan`,
not null, default `date`), its named check `notification_change_reasons_about_check`, and a **backfill by default**,
so every reason written since `0035` reads `date` without a data pass. The template library landed as
`0040_notification_templates_first` (records, revisions, scope, **readiness**, schedule and kind -> content channel)
and the materialised plan as `0041_notification_plan_materialised` (the plan pointer, `inbox_skipped`, the widened
`skip_reason`, the widened slot offset check and the drops), and `0042_notification_mute_kinds` followed. The schema
is split because a table lands with the code that uses it. The flier's **third keying** is not in either: the
2026-12-11 realignment's `0043_notification_flier_plan_scoped` **replaces** the template-side keying `0040`/`0041`
landed, keying the design rows to the plan revision and the design key (N-9).

**Readiness landed with the library (`0040`), and the tag entity lands elsewhere.** The readiness states (`state`,
`published_at`) and the scope target types were written into `0040`, so they added no migration number. The **tag**
entity (FR-89) is not part of this migration at all: it is a **separate round with its own migration gate**, which the
owner must name before it is built. Until it lands, a `tag` target cannot be authored because there is no tag to pick,
and the other five targets work.

The library is a **rewrite, not a backfill** (Q11). `0040` renames the landed plan-scoped `notification_templates`
aside and creates the library of that name; `0041` deletes the local plan rows in dependency order - deliveries,
messages, `event_fliers` rows, instances, change notices, slots, `notification_plan_revisions`, plans - and drops the
legacy table. Nothing in the plan-scoped table becomes a template: with `default` retired a per-channel body has no
kind to become, so there is no move for the `default`/`body_key` values and no name to invent.

**Nothing is backfilled.** The legacy table has no name column at all, and Q11 removes the need for the deterministic
name the 2026-11-30 round designed: no legacy row becomes a record, so no `(channel, name)` key has to be derived and
no plan keeps pointing at a body its revision carried. The drop is the whole migration, and the changelog keeps the
earlier naming decision as history.

**Sequencing.** (1) The **library**: the schema, the repository and the API. (2) The **plan rewiring**: materialising
from the frozen template revision, the **re-freeze**, send-time resolution and FR-12, with the old per-plan body
columns removed. (3) The **UI**, with the mocks re-cut and signed **before** its first code commit.

```sql
-- The template-first library (0040) and the materialised plan (0041). Exact DDL is the migration
-- round's; this block names the shape the text requires.
--
--   notification_templates            id, name (unique), description, created_by, updated_by, archived_by,
--                                     archived_at, timestamps
--   notification_template_revisions   template_id, revision, state (draft | ready | superseded), scope (include/
--                                     exclude targets, jsonb), schedule (jsonb slot rows: slotId, kind, anchor,
--                                     offsetMinutes), content (jsonb: kind -> content channel -> payload), created_by,
--                                     updated_by, published_by, published_at, frozen_at; immutable except the state
--                                     transition
--   notification_tags                 does not exist (2026-12-02: a separate round, with its own migration gate)
--   notification_plans                event_id (unique), next_revision
--   notification_plan_revisions       plan_id, revision, status, template_id, template_revision,
--                                     made_in_force_at, cancelled_at, cancelled_by, cancel_reason
--   notification_plan_slots           plan_id, revision, kind, anchor, offset_minutes, sort_order
--   notification_slot_instances       gains flier_id (FK event_fliers(id), nullable), the resolved design row set at
--                                     materialisation from the plan revision's resolution, NULL only where the chain
--                                     resolves text-only through absence, and re-pointed by the design verb
--   event_fliers                      third shape (0043): plan_id, revision, design_key, token, storage,
--                                     storage_key, bytes, content_type, byte_size, sha256, uploaded_by; unique on
--                                     (plan_id, revision, design_key); a design row always carries token, storage and
--                                     its locator (storage_key for s3, bytes for db), content_type, byte_size, sha256
--                                     and uploaded_by, while an explicit-none marker row carries all of those NULL and
--                                     exists by its design_key alone; the template columns are kept and become nullable,
--                                     and a legacy row holds its token and object with all plan keys NULL (never a poster)
--   notification_defaults.slots       the standard schedule PRESET (a value, not a record)
--   notification_defaults.change_whatsapp   the composer's default WhatsApp template name
--   notification_slot_patterns*       do not exist (Q8)
--   notification_change_reasons       id, label, content (one body, an optional email deviation, a WhatsApp binding),
--                                     about (date | announce | reminder | starts | last | plan; not null, default date),
--                                     retired_at, created_by, created_at, updated_by, updated_at (FR-83)
--   notification_change_notices       plan_id, occurrence_date (required), occurrence_id, draft_id, reason_id,
--                                     reason_sent, title, content (channel -> validated document), published_by,
--                                     published_at (FR-19; append-only; unique on (plan_id, draft_id))
--   notification_plan_templates       does not exist (Q9: one pair on the plan revision)
--   notification_scope_targets        does not exist (Q3: targets live in the revision's scope)
--   the landed plan-scoped notification_templates is dropped by 0041, with no backfill (Q11)
```

**Content by kind and the slot counters.** A revision's `content` holds one payload per kind per content channel
(`kind -> content channel -> payload`); there is no `default` and no `body_key`. A later slot of a kind renders that
kind's body unless the revision carries a **per-slot override** for it, keyed on the slot's `slotId` and shaped
`slotId -> content channel -> payload`, which is the slot's own message and stands alone (FR-70). The **first** slot
of a kind owns the kind's body and cannot carry an override; `reminderNumber`/`reminderCount` distinguish a run-up
inside the text. A kind with no payload for a
delivery channel sends nothing there and reports `no_template`. `notification_plan_slots.position_in_kind` and
`kind_count` are written by the resolver and stay null until it does: a plan's slot set is fixed per revision, while an
instance row is deliberately kept for an unchanged instant and may name a revision whose slots no longer agree, so the
counters are frozen with the slot rather than recomputed at render time.

**The change notice's record and the instance read.** A notice row stores `occurrence_date` (**required**),
`occurrence_id` where known, its `draft_id` (the idempotency key), `reason_id`, `reason_sent`, its `title`, its actor
and instant, and the validated **document** each channel sent - rendered per member at fan-out, never one resolved
string. A unique index on `(plan_id, draft_id)` (`notification_change_notices_draft_key`, landed with
`0035_change_notice_and_cancellation`) enforces
the idempotency under a race: a concurrent repeat send collides and returns the row the first writer made, so the
check is the constraint, not a read-then-write. A notice is an instance linked to its own row through `change_notice_id`, which is also how the sweep tells a
notice from a slot instance. The occurrence note is stored only as `cancellation_reason` on the swept instance, where
it explains silence to officers; it is never prefilled into member-facing text. The instance read
(`GET .../notification-plan` below) exposes the occurrence, `cancellation_code`, `cancellation_reason` and `noticeId`,
so the plan page explains silence without reading the events tables; a row with no reason reads
`cancelled - occurrence cancelled` with **"No reason recorded"** beneath it. The instances tab label and the panel meta exclude slot instances
whose code is `occurrence_cancelled`; the "N cancelled" rail line counts the cancelled **dates**, not the instances,
because one date sweeps several kinds; a notice appears in the notice history, not
in the instances list.

**The reason catalogue.** Reasons live in their own table, `notification_change_reasons`, not inside a notice or a
plan: `{ id, label, about, content, retired_at, created_by, created_at, updated_by, updated_at }`, where
`content` is the inherited shape - one body, an optional email deviation, and a WhatsApp binding. Retiring is not
deleting; a sent notice stores the document that sent - its non-member text already resolved and frozen at the send,
with only member atoms left to render per member - and a later edit never rewrites it (AGENTS 5).

**Why the deliveries hang off the instance, not the message.** N-4's uncontactable member has no inbox row, so
`message_id` cannot be the key; `(instance_id, member_id, channel)` is the unit that is unique whichever route the
delivery took. `routed_via` names the **destination** (own contact or the guardian's), not the record: a delivery to a
member who does have an inbox row is `guardian`-routed and still carries its `message_id`. `message_id` is null only
when there is no message to point at — the uncontactable member, or a row a purge has anonymised and stamped with
`anonymised_at` — which is exactly what the check allows and nothing more.

Every new table carries the Drizzle mirror in `src/db/schema.ts` for the drift check; the SQL migration stays the owner.
The `pgboss` schema is the documented exception (N-8) and has its own drift check. The library and its revisions are new
tables in the same sense: the mirror lands with `0040`, and `notification_defaults.slots` keeps its preset column and
reader.

| Method       | Path                                                               | Result                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| ------------ | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `GET`        | `/v1/notification-templates?scope&q`                               | The library: name, description, scope, matching-event count, `inForceCount`, `inForceOlderRevisionCount`, kinds, content channels, revision count, last edit                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `POST`       | `/v1/notification-templates`                                       | Create a template and revision 1 as a **draft**; a duplicate name is `409 template_name_in_use`; `422 template_name_too_long` (over 120), `422 template_description_empty` and `422 template_description_too_long` (over 60)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `GET`        | `/v1/notification-templates/{id}`                                  | The record, its head revision, its newest **ready** revision, and that revision's scope, schedule, content and state, and every revision's `publishSummary`/`publishReason` when published (null before)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `PUT`        | `/v1/notification-templates/{id}`                                  | Write `revision + 1` as a **draft** beside the ready revision; a second save before Publish overwrites that draft in place at the same revision; save-time refusals `422 body_not_allowed`, `422 unknown_variable`, `422 flier_variable_not_alone` when `flierImage` sits beside other text, `422 template_empty` for an empty body the officer touched, `422 slot_override_invalid`, `422 inbox_without_sms`, `422 unknown_target` for a `tag` type, `409 template_name_in_use`; `If-Match` on the head revision; `409 template_revision_stale` when stale, `422 if_match_required` when absent; `422 template_name_too_long` (over 120), `422 template_description_empty` and `422 template_description_too_long` (over 60)                                                                                                                                                                                                                                                                                                                                                           |
| `POST`       | `/v1/notification-templates/{id}/publish`                          | Flip the head draft to **ready** and the ready revision it replaces to `superseded`; idempotent `200` when the head is already ready; body `{ publishReason }` required (trimmed 1-500; `422 reason_required` when blank), `If-Match` on the head revision (`409 template_revision_stale`, `422 if_match_required`; overlong reason `422 reason_too_long`), idempotent repeat ignoring the carried reason and token; the published revision carries frozen `publishSummary` + `publishReason` (migration `0045_template_revision_publish_summary`, additive, no backfill); publish-time refusals `422 no_content`, `422 template_empty` across the revision, `422 template_schedule_empty`, and `422 unknown_target` naming the type and id                                                                                                                                                                                                                                                                                                                                             |
| `GET`        | `/v1/notification-templates/{id}/publish-preview`                  | The compiled change summary for the head draft against the ready revision it would supersede (grouped Applies to / Schedule / Messages lines, `unchanged` when nothing resolved moved), the baseline and draft revision numbers, and the in-force plan counts by frozen revision the publish consequence names; `409 template_not_draft` when the head is not a draft; `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GET`        | `/v1/notification-templates/{id}/events`                           | The events the scope selects; derived at read time                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `GET`        | `/v1/notification-templates/{id}/in-force`                         | The events whose plan revision is in force from this template: event name, event status, frozen revision, in force since; cursor-paged; carries `total` and `olderRevisionCount`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GET`        | `/v1/notification-templates/{id}/preview?sampleEventId=&revision=` | Optional `revision` selects the template revision previewed (default the head revision; an unknown revision answers `422 template_revision_not_found`); one block per slot per content channel (a slot storing no `ussd` but carrying SMS renders its **derived inbox block** from that body), the per-channel count, the SMS segment range, `sampleEventTimezone` and one `slots[]` entry per schedule slot (`slotId`, `resolvedAt`, `occurrenceCount`, both null together for a `revision` anchor); **three branches, keyed on the request**: an unnamed request matching no event answers `200` with nulls and empty arrays, a named id the scope does not select answers `422 validation_error` naming it, and a named, selected event whose occurrence-anchored slots have no live occurrence answers `200` with those slots' `resolvedAt` null and `occurrenceCount` 0 while an event-anchored slot still resolves to its instant and counts 1; each block carries its `html`; the WhatsApp block shows the header poster where the sample plan resolves a design; writes nothing |
| `POST`       | `/v1/notification-templates/{id}/archive`                          | Retire it; every plan that has materialised it still renders its frozen revision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ~~`PUT`~~    | ~~`/v1/notification-templates/{id}/flier`~~                        | **Retired (the flier realignment, 2026-12-11)** - a template carries no flier; upload, replace or remove a design on the plan instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ~~`GET`~~    | ~~`/v1/notification-templates/{id}/flier`~~                        | **Retired (the flier realignment, 2026-12-11)** - the plan read carries each revision's design set instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ~~`DELETE`~~ | ~~`/v1/notification-templates/{id}/flier`~~                        | **Retired (the flier realignment, 2026-12-11)** - remove a design by key on the plan instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| ~~`GET`~~    | ~~`/v1/notification-slot-patterns`~~                               | **Retired (FR-56)** - there is no pattern resource; a template revision carries its own `schedule`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| ~~`POST`~~   | ~~`/v1/notification-slot-patterns`~~                               | **Retired (FR-56)** - a template revision carries its own `schedule`; duplicate names are `409 template_name_in_use`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| ~~`GET`~~    | ~~`/v1/notification-slot-patterns/{id}`~~                          | **Retired (FR-56)** - read the template instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ~~`PUT`~~    | ~~`/v1/notification-slot-patterns/{id}`~~                          | **Retired (FR-56)** - edit the template's schedule instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ~~`POST`~~   | ~~`/v1/notification-slot-patterns/{id}/archive`~~                  | **Retired (FR-56)** - no pattern to retire and no `standard_pattern_in_use`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| ~~`GET`~~    | ~~`/v1/notification-slot-patterns/{id}/plans`~~                    | **Retired (FR-56)** - a template's matching events are `GET /v1/notification-templates/{id}/events`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `GET`        | `/v1/notification-plans?state&q`                                   | The plans landing: one row per active event, left-joined to its plan - the event's name, cycle and next occurrence, the plan's state with its in-force or cancelled date, the flat `templateName` and `templateDescription` (the template record's live values, left-joined so an archived template still resolves) and `templateRevision` (the frozen revision from the plan's own pointer), the next send's date and kind, and the event's audience count; a never-revised event reads **Not revised**; `state` (`all`, `in_force`, `not_revised`, `cancelled`) and `q` are resolved server-side; `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GET`        | `/v1/events/{eventId}/notification-plan`                           | Plan state: revisions, the revision in force, the event's eligibility and its matching templates (whose ready revision each entry carries), the frozen `(template_id, template_revision)`, the derived **coverage** state with its held reason (FR-99), slots, **each instance's occurrence, `cancellation_code`, `cancellation_reason` and `noticeId`**, **per-revision design sets** (each design's key, content type, byte size and public URL, or an explicit-none entry carrying no type, size or URL) **with each slot's resolution** (own design, explicit none, plan default or text-only), counts                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `PUT`        | `/v1/events/{eventId}/notification-plan/designs/{key}`             | Upload or replace one design, or record the explicit-none marker for a key, and write the **next plan revision in force**, carrying the slots, the template pointer, `default_snapshot` and the acknowledgement verbatim; the marker is the same verb naming none for `{key}` as a JSON body `{"none": true}` (application/json); the PUT and DELETE answer `201` with the plan detail; `{key}` is `default` or `<kind>-<positionInKind>` with the **1-based** position in its kind, e.g. `reminder-2`, labelled from its slot; `422 design_slot_not_scheduled` for an explicit upload to a slot the revision does not schedule, `409 plan_not_in_force`                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `DELETE`     | `/v1/events/{eventId}/notification-plan/designs/{key}`             | Remove one design and write the next revision in force: a slot key removes whichever entry it holds (the design or the none marker) and returns the slot to inheritance - the `default`, or text-only without one - and `default` removes the default so every inheriting slot resolves text-only; claimed, sending and sent instances and written inbox rows keep theirs, and the removed object's token keeps resolving                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `GET`        | `/v1/events/{eventId}/notification-plan/designs/{key}/reach`       | The count a replacement or removal would re-point - `scheduled`, unclaimed instances with `send_at` after the request (for `default`, the inheriting slots' instances) - as `{ futureSendCount }` for the confirmation's **up to N future sends**; `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GET`        | `/v1/events/{eventId}/notification-plan/preview`                   | The plan-scoped preview: one block per slot per content channel rendered from the head revision's **design set**, in the same block shape as the FR-78 template preview, **each block carrying its `html`** with its header media taken from the design set, each block naming the design it resolves (own, default or None); writes nothing and calls no provider; no revision in force answers `409 plan_not_in_force`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| ~~`PUT`~~    | ~~`/v1/events/{eventId}/notification-plan`~~                       | **Retired (N-15, Q12)** - a plan row is created by the first revision and authoring lives on the template editor                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ~~`POST`~~   | ~~`/v1/events/{eventId}/notification-plan/preview`~~               | **Retired (N-15, Q12)** - the template preview stays at `GET /v1/notification-templates/{id}/preview?sampleEventId=`, and the design-aware preview returns as `GET /v1/events/{eventId}/notification-plan/preview` (the 2026-12-11 realignment)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ~~`POST`~~   | ~~`/v1/events/{eventId}/notification-plan/publish`~~               | **Retired (the vocabulary amendment)** - replaced in place by `POST /v1/events/{eventId}/notification-plan/revisions`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `POST`       | `/v1/events/{eventId}/notification-plan/revisions`                 | Make a revision in force and materialise instances - **the officer's path, the one who picks when several are offerable, and the only re-arm after a Cancel or a held publish** (FR-98): freezes the template revision and the content-bearing defaults. While in force, a same-template Revise is offered only when a newer ready revision changes the plan's schedule (an identical schedule stays Re-freeze) and rematerialises future instances; a different `templateId` still answers `409 plan_in_force`. `templateId` optional when exactly one template matches; the typed `acknowledgement` is required when the act's SMS reach exceeds `sms_confirm_threshold` (the same rule as the publish opening); `409 event_not_active`, `409 plan_in_force`, `409 cadence_too_coarse`, `422 slot_in_past`, `422 duplicate_slot_time`, `422 event_has_no_future_occurrence`, `422 acknowledgement_required`, `422 template_ambiguous`, `422 no_matching_template`, `422 template_archived`, `422 template_not_ready`                                                                  |
| `POST`       | `/v1/events/{eventId}/notification-plan/re-freeze`                 | Adopt the newest **ready** revision of the frozen template; `revision + 1`, no instance moves, no acknowledgement; `409 no_newer_revision` when the plan holds the newest ready, `422 template_not_ready` when the template has no ready revision                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `POST`       | `/v1/events/{eventId}/notification-plan/cancel`                    | Cancel the revision in force, body `{ reason }` required `422 reason_required`; future instances stop and the reason is stored on the cancel stamp                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |     |
| `GET`        | `/v1/events/{eventId}/notification-suppressions`                   | The live suppressions for the event: axis, named kind or slot or channel, note, author and instant; `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `POST`       | `/v1/events/{eventId}/notification-suppressions`                   | Add one; `422 suppression_invalid` for `ussd`, a position outside 1-20, or a value outside the closed sets                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `DELETE`     | `/v1/events/{eventId}/notification-suppressions/{id}`              | Revoke it (never delete); `404` when absent, `409 suppression_revoked` when already revoked                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `PUT`        | `/v1/events/{eventId}/notification-plan/change-notice-draft`       | Compose a notice for one date; returns a `draftId`, the rendered document, its `title` and `sample` beside it, and a `composeEtag` over the rendered values; `422 occurrence_not_found`, `422 occurrence_ended`, `422 reason_not_found` (absent or retired), `422 body_empty`, `422 reason_empty`, `422 reason_not_plain`, `422 reason_too_long` naming the channel; sends nothing and stores no draft                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `POST`       | `/v1/events/{eventId}/notification-plan/change`                    | Send the drafted notice; names the `draftId`, carries the document the draft write returned and the `composeEtag`, and the timing (`now` by default, or `with_plan`), and is idempotent on the draft id; it re-validates the carried document, so it can raise the draft's `422` codes (`body_empty`, `reason_empty`, `reason_not_plain`, `reason_too_long`, `unknown_variable`, `whatsapp_parameter_missing`, `whatsapp_parameter_gap`, `whatsapp_parameter_empty`); `409 plan_not_in_force`, `409 event_not_active`, `422 occurrence_not_found`, `422 occurrence_ended`, `409 compose_stale`, `422 plan_send_after_occurrence`, `422 plan_send_none`, `409 whatsapp_template_retired`, `409 notice_conflict` (FR-19, FR-83, FR-94)                                                                                                                                                                                                                                                                                                                                                    |
| `GET`        | `/v1/notification-change-reasons`                                  | The reason catalogue: label, content, **`about`**, retirement, each reason's `usedInCount` and the list's `fromScratchCount`; `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `POST`       | `/v1/notification-change-reasons`                                  | Create a reason; `about` is **required** in the body and is one of `date`, `announce`, `reminder`, `starts`, `last` or `plan` - an omitted one is `422 validation_error` naming `about`; `422 reason_placeholder_required` when a body or its email subject lacks `{{reason}}`, and `422 about_invalid` outside that closed set                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `PUT`        | `/v1/notification-change-reasons/{id}`                             | Edit a reason; the same refusals, with `about` **required** in the body on every write                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `POST`       | `/v1/notification-change-reasons/{id}/retire`                      | Retire it, never delete it; a sent notice keeps the document it sent                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GET`        | `/v1/events/{eventId}/notification-plan/change-notices`            | The plan's change notices, newest first (the newest 50; no pager this round): each notice's occurrence date, title, timing, status with per-channel counts, reason label or the sent reason text, author and sent instant; `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `GET`        | `/v1/events/{eventId}/notification-plan/deliveries`                | Delivery log, `?kind&status&q&cursor`; `status=retryable` is the derived option; cursor-paged; rows carry `instanceId`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `POST`       | `/v1/notification-deliveries/{id}/retry`                           | One audited retry of a `failed` delivery                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `POST`       | `/v1/notification-deliveries/{id}/replay`                          | Replay one original as a new row; `409 replay_not_valid` naming the failed checks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `POST`       | `/v1/notification-deliveries/retry`                                | Retry up to 100 `failed` deliveries by explicit id; actor recorded per row                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ~~`PUT`~~    | ~~`/v1/events/{eventId}/flier`~~                                   | **Retired (N-15, Q7)** - the bare event flier retires; a design is plan-scoped at `/v1/events/{eventId}/notification-plan/designs/{key}` (2026-12-11)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| ~~`DELETE`~~ | ~~`/v1/events/{eventId}/flier`~~                                   | **Retired (N-15, Q7)** - remove a design by key on the plan instead (2026-12-11)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| ~~`GET`~~    | ~~`/v1/events/{eventId}/flier`~~                                   | **Retired (N-15, Q7)** - the plan read carries each revision's design set with each slot's resolution instead                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `GET`        | `/fliers/{token}`                                                  | Public immutable image; no bearer, outside `/v1`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GET`        | `/f/{token}`                                                       | The short SMS form of the same public poster: any token prefix of at least **16 hex characters** matching exactly one stored flier, `404` otherwise; no bearer, outside `/v1`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `PATCH`      | `/v1/events/{eventId}`                                             | The events route that **publishes**, and the plan's **second door** (FR-98, 2026-12-14): activating takes the optional `templateId` pick and the typed `acknowledgement` (required above the SMS threshold), and with no plan row opens plan revision 1 in force; refusals `422 no_matching_template`, `422 template_not_ready`, `422 template_archived`, `422 template_ambiguous`, `422 event_has_no_future_occurrence` and `422 acknowledgement_required` leave the event `draft`, while a duplicate slot instant or a `starts` slot under a coarse cadence publishes **held** (active, no plan row); the response carries the opened-plan summary - template, revision, instance count, SMS reach                                                                                                                                                                                                                                                                                                                                                                                    |
| `PUT`        | `/v1/series/{id}`                                                  | The series **unarchive** door that opens the plan (FR-98, 2026-12-14, grill round 2): an `archived: false` save activates the series and runs the same opening in the same transaction. `templateId` and the typed `acknowledgement` sit flat beside `archived`, read **only** on the `archived -> active` save and ignored on any other save; the response carries the nullable `openedPlan` summary - frozen template, plan revision, instance count, SMS reach. Refusals `422 no_matching_template`, `422 template_not_ready`, `422 template_archived`, `422 template_ambiguous` and `422 acknowledgement_required` leave the series archived with no plan row; a duplicate slot instant or a coarse `starts` cadence publishes **held**, and a series with **no future occurrence** unarchives **held** - active, no plan row, coverage naming `event_has_no_future_occurrence`                                                                                                                                                                                                     |
| `POST`       | `/v1/events/{eventId}/return-to-draft`                             | Release the lock; `409 plan_in_force` while a revision is in force                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `GET`        | `/v1/members/{memberNo}/notifications`                             | Inbox, pending first then read, cursor-paged (`?cursor=&limit=`, limit 1-100, default 50); `pendingCount` is the whole inbox's pending total on every page; `no-store`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `GET`        | `/v1/members/{memberNo}/notification-deliveries`                   | That member's deliveries, cursor-paged by the same microsecond-exact cursor, masked destinations; optional `status` (stored values plus the derived `queued`/`retryable`) filters the member's rows, and without it the full history is returned                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `POST`       | `/v1/members/{memberNo}/notifications/{id}/read`                   | Mark read once; idempotent; `404 not_found` for an unknown message or member                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `POST`       | `/v1/members/{memberNo}/notifications/read-all`                    | Mark every pending message read; `404 not_found` for an unknown member; a known member with none pending returns `{ marked: 0 }`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `GET`        | `/v1/members/{memberNo}/notification-settings`                     | Cadence, live mutes, live blocks                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `PUT`        | `/v1/members/{memberNo}/notification-settings`                     | Set the cadence; audited; `422 invalid_cadence`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| `POST`       | `/v1/members/{memberNo}/notification-mutes`                        | Mute an event or a period for 30/90/365 days, optionally narrowed to kinds of the selected event; audited; officer creates carry `authorisedVia` (`in_person`/`phone`) and `reference` together (a half pair answers `422 validation_error`); `422 invalid_mute_narrowing`, `422 invalid_kinds`; `422 invalid_scope_type`, `422 invalid_duration`, `422 event_not_found`, `422 period_not_found`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `POST`       | `/v1/members/{memberNo}/notification-mutes/{id}/revoke`            | Revoke a mute                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                           |
| `POST`       | `/v1/members/{memberNo}/channel-blocks`                            | Block a channel for 30/90/365 days; sends the notice; audited; officer creates carry `authorisedVia` (`in_person`/`phone`) and `reference` together (a half pair answers `422 validation_error`); `422 invalid_channel`, `422 invalid_duration`, `422 reason_too_long`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `POST`       | `/v1/members/{memberNo}/channel-blocks/{id}/revoke`                | Revoke a block                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `GET`        | `/v1/notification-summary?from&to`                                 | Overall and per-channel sent, skipped, failed and queued in one payload, plus the derived `retryableFailed` count                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `GET`        | `/v1/notification-deliveries?channel&status&q&from&to&cursor`      | Cross-event deliveries, member joined, masked, cursor-paged, scoped by `from`/`to` when given; `status=queued` and `status=retryable` are derived options; rows carry the instance `kind` and `attempts` and, for a sent row, its message's `readAt` (null until the member reads it); a malformed cursor answers `422 cursor_not_valid`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `GET`        | `/v1/notification-preferences?live=true`                           | Live mutes and channel blocks with member name and number, gender and age (UTC years, null when the date of birth is absent or unusable), kind, kinds, scope or channel, end date, source and `authorisedVia` (from the create event; null for member-set and legacy officer rows)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| `POST`       | `/v1/notification-digest`                                          | The failure report on demand, composed by the daily job's code; audited                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GET`        | `/v1/notification-messages`                                        | Admin advanced search over the full history — **deferred to its own round** (owner, 2026-12-11); no route exists yet                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `GET`        | `/v1/notification-defaults`                                        | Church defaults, including the standard schedule `slots` preset, the WhatsApp allowlist and the trigger cadence (read-only)                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| `PUT`        | `/v1/notification-defaults`                                        | Edit policy and chrome, including the standard schedule preset; a send-mode or hours change runs the audited re-enqueue                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `GET`        | `/internal/notifications/tick`                                     | The hosted worker entry; `CRON_SECRET`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |

### N-15. The template-first authoring model (2026-12-02)

- **One template record, not four.** A template is the single authoring point. The record carries `name` (unique across
  the library, 1-120 characters), `description` and its archived state; its **revision** carries `scope`, `schedule`,
  `content` and a **state** (`draft | ready | superseded`). The channel becomes a dimension of the kind, so the four
  per-channel records of N-7 retire, along with the plan-scoped `notification_templates`. It carries **no member
  audience** and **no effective dates** (owner, 2026-12-02).
- **Kind first, channel second.** Content is a map `kind -> content channel -> payload` over
  `announce | reminder | starts | last` and `email | sms | whatsapp | ussd`. The wire
  values of N-2 are unchanged; the UI labels are **Announcement, Reminder, Start, Last**. `change` is **not** a content
  kind (FR-95): the content-kind enum is those four, while the instance-kind enum adds `change`, the slot-less notice
  instance (FR-19). There is no `default` body and no cross-kind fallback: a kind
  with no body for a delivery channel sends nothing there and reports `no_template`. A later slot of a kind renders that
  kind's body unless it carries its own override (FR-70, FR-54), and `reminderNumber`/`reminderCount` distinguish a
  run-up inside the text, so `body_key` retires.
- **A template may carry more than one slot of a kind.** At **publish** a scheduled kind with no body on any content
  channel is refused `422 no_content`, and an empty or whitespace-only body anywhere in the revision is
  `422 template_empty`; at **save** an empty body the officer touched is refused with the same code, because a body
  cannot be stored empty and then published (FR-88).
- **Scope selects; a ready revision serves.** Include and exclude targets of the six types FR-89 lists; no include rows
  means global. The matching-event list is **derived at read time** from the same query materialisation uses, so there
  is no table and no refresh job. There is **no validity window**: a template is eligible for an event its scope selects
  **and** for which it has a **ready revision**, and timing is the slot's offset (N-2, FR-70, FR-87).
- **Audience narrows (**superseded 2026-12-02**).** The revision used to name an `audienceId`, and recipients were its
  intersection with the event's audience. The template now carries **no member audience**: recipients are the event's
  own audience at the instance's date (N-4, FR-86), the same predicate that answers member-facing visibility. The
  `audience` **scope target** selects which events the template is offered for, and never withholds a recipient.
- **Readiness: draft, ready, superseded.** A new template's revision 1 is a **draft**.
  `POST /v1/notification-templates/{id}/publish` flips the head draft to **ready** and the ready revision it replaces to
  `superseded`; when the head is already ready it is idempotent `200` and changes nothing. An edit writes a **draft
  beside the ready revision**, so the ready one keeps serving until the draft is published. **Materialisation and
  re-freeze freeze the newest ready revision and ignore a draft**; re-freeze answers `409 no_newer_revision` when the
  plan already holds the newest ready, and `422 template_not_ready` when the template has no ready revision at all. A
  draft is never offered and is never frozen. The word for "scope selects **and** the head is ready" is **offerable**
  (FR-80): Revise's automatic pick and the publish opening use offerable matches only.
- **Schedule is the plan.** 1-20 slots, each with an allowed anchor and an offset in `[-20160, 20160]`. The plan's
  landed input schema is narrower than this text - 12 slots and `[-10080, 10080]` minutes - until R2 rewrites the plan,
  so a template wider than 12 slots cannot materialise before then; this is a recorded divergence, not a second rule.
  The church's standard shape is a **preset** in `notification_defaults.slots` that the editor copies at create; there
  is no slot-pattern record, no provenance and no re-take (FR-56).
- **Materialisation.** An event the scope selects, for a template with a ready revision, is **eligible**. Revising that
  event's plan **materialises** it from the frozen template revision: slots against the event's occurrences, **the
  event's own audience**, the inbox bodies the kinds carry and the per-channel deliveries; **each instance's design
  reference is set from the plan revision's own design set**, never from the template, which carries none (N-9, FR-22).
  A revision can be made in force only on an `active` event; it is idempotent per revision and records one
  `(template_id, template_revision)` pointer on the plan revision. A template save never sends (N-1). **Publishing is
  the second door** (2026-12-14): an activation with no plan row opens revision 1 through this same materialisation
  (FR-98), so the slots, the audience, the inbox bodies, the deliveries and the design reference are the ones Revise
  writes.
- **The pick.** A revision names its template with an optional `templateId`. It may be omitted only when exactly one
  **offerable** template exists for the event (its head scope selects, its head revision is ready); several without it
  is `422 template_ambiguous`; a name that
  does not select the event is `422 no_matching_template`, and one that selects it but has no ready revision is
  `422 template_not_ready`. Only offerable templates are offered, and the **publish opening picks by this same rule**,
  carrying the pick on its own save (FR-98). A wrong pick is corrected by Cancel then Revise
  - there is no change-template verb - and re-making a revision in force with a different pick is `409 plan_in_force`.
- **The plan page is a status page with three states.** **Not revised** (the event's status and why the verb is
  blocked, the derived **coverage** state - covered, held with its reason, waiting or uncovered (FR-99) - the
  per-channel counts and one **Revise**, the matching template under FR-80's caption vocabulary - `No template
matches this event`, `Matches «X» - not ready yet`, `Matches «X» - archived`, `Matches «X» - ready to open`,
  `Held - <reason>`), **in force** (the frozen template and
  revision, the plan revision, status "In force since <time>", the next send, instances, deliveries, retry, replay,
  **Re-freeze**, **Cancel** and the change-notice composer) and **history** (superseded and cancelled revisions). No
  slot, template or audience authoring; the plan's **design set** is its own and its design control is the page's one
  authoring exception (FR-22, FR-49); and no create route: the plan row is created by its first revision. Re-freeze
  adopts the **newest ready** revision of the frozen template with identical slots and no moved instance, and works even
  when that template is archived (`409 no_newer_revision` when the plan already holds the newest ready,
  `422 template_not_ready` when the template has no ready revision).
- **Archiving** stops a template being used for new materialisations (`422 template_archived`, named or the single
  match) and keeps every frozen plan rendering. An archived template still accepts edits, still publishes (a newer ready
  revision is what a re-freeze takes) and is still re-freezable; archive excludes it from new picks, and nothing else.
- **The inbox** is the USSD body and inherits the slot's SMS body unless the officer customises it (FR-70). An
  instance of a slot with no SMS body writes **no** inbox message, records `inbox_skipped` on the instance, and shows
  "inbox not written" on the plan status page and in a failure digest already being sent; its other delivery channels
  proceed normally.
- **The data.** `notification_templates` (id, name, description, created_by, updated_by, archived_by, archived_at),
  `notification_template_revisions` (state, scope, schedule, content, created_by, updated_by, published_by,
  published_at, frozen_at), and `event_fliers` in its **third shape** - `(plan_id, revision, design_key)` plus the
  storage columns (`storage`, `storage_key`, `bytes`) and `uploaded_by`, unique on that triple - written by
  `0043_notification_flier_plan_scoped`, which keeps the template columns and makes them nullable, drops their
  uniqueness, and leaves a legacy row token-only with all plan keys NULL (N-9). A design row always carries its store
  and locator per the existing shape check (`s3` a `storage_key`, `db` `bytes`) plus `token`, `content_type`,
  `byte_size`, `sha256` and `uploaded_by`; an explicit-none marker row carries **all of those NULL** and exists by its
  `design_key` alone. `notification_plan_revisions` gains the
  template pointer;
  `notification_slot_instances` gains `inbox_skipped` **and its design reference** (`flier_id`, FK to
  `event_fliers(id)` and nullable, set at materialisation from the plan revision's resolution - the own design's row,
  the `default` row or the marker row, NULL only where the chain resolves text-only through absence - and re-pointed by
  the design verb); `notification_deliveries.skip_reason` admits `no_template`.
  The landed plan-scoped `notification_templates` and every local plan row are **dropped**, with no backfill
  (migrations `0040`/`0041`); the `default`/`body_key` values live only inside that dropped table, so there is no
  data move for them. Template acts are attributed in those columns, and FR-37 governs the plan acts it lists.
- **The API.** `GET/POST /v1/notification-templates`, `GET/PUT /v1/notification-templates/{id}`,
  `POST /v1/notification-templates/{id}/publish`, `POST /v1/notification-templates/{id}/archive`,
  `GET /v1/notification-templates/{id}/events` and
  `GET /v1/notification-templates/{id}/preview?sampleEventId=`. The event plan keeps its read, revisions, cancel,
  change-notice and instances routes and gains `POST .../notification-plan/re-freeze`, the design verb
  (`PUT`/`DELETE .../notification-plan/designs/{key}`), its reach read and a
  `GET .../notification-plan/preview`; the authoring `PUT`, the `POST` plan-authoring preview, the three event-scoped
  flier verbs and the template flier trio retire, and there is no create route.

## Decisions (2026-12-02, the template-first reshape)

The owner's words: "templates define the content, the scope, the plan, and who it applies to. it has multiple kinds
defined - announcement|reminder|last|start. the kinds define the content. so move the channel to tie to the kinds."
Fourteen questions and five follow-ups were settled by two `grill-flash` rounds, all answered "yes" or "all as
recommended". The record is `documents/rounds/notifications-templates-reshape.md`; the decisions themselves are N-15
and FR-64-FR-85, and the ones that changed a source clause are:

| #                              | Decision                                                                                                                                                                                                                                               | Consequence                                                                                                        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ |
| Q1 (**superseded 2026-12-14**) | A template marks an event eligible; an officer revises that event's plan.                                                                                                                                                                              | Activation sends nothing; revising is the materialisation act; the lock and the "Not notified yet" mark carry.     |
| Q2 (**reversed 2026-12-02**)   | The template's audience narrows the event's (intersection). The owner reversed it: "applicability is the **Applies to** (scope) alone; a plan's recipients are **the event's own audience** at the instance date".                                     | N-4's narrowing sentence rewritten; FR-73 and AC-86 superseded in place; FR-86.                                    |
| Q3                             | The scope selects; the matching list is derived, not stored.                                                                                                                                                                                           | No `notification_template_events`; FR-55's "filters, never refuses" is superseded.                                 |
| Q4                             | `default` and the cross-kind fallback retire.                                                                                                                                                                                                          | N-7, FR-13, FR-54, EC-24 and AC-16 are superseded; the queued 2026-12-02 correction is **withdrawn**, not applied. |
| Q5                             | The wire kinds keep `announce`/`starts`; only the labels change.                                                                                                                                                                                       | No kind rename and no data move.                                                                                   |
| Q6                             | A kind MAY carry any subset of the four content channels; an empty scheduled kind is refused.                                                                                                                                                          | FR-68/FR-71.                                                                                                       |
| Q7 (**superseded 2026-12-11**) | The flier moves to the template revision.                                                                                                                                                                                                              | N-9, FR-22 and `event_fliers` amended.                                                                             |
| Q8                             | The slot-pattern record retires; the standard is a preset.                                                                                                                                                                                             | FR-56, AC-60, AC-73, AC-74 superseded.                                                                             |
| Q9                             | Re-freeze, Cancel and Change stay; the changed-revision diff retires.                                                                                                                                                                                  | FR-60, AC-70, AC-77 superseded; one pointer per plan revision.                                                     |
| Q10                            | Nine mocks voided, seven carried, one retired, one new state.                                                                                                                                                                                          | Recorded in `notifications-mocks.md`.                                                                              |
| Q11                            | The landed plan-scoped table and its backfill are dropped.                                                                                                                                                                                             | No data migration; AC-59's backfill case retires.                                                                  |
| Q12                            | The plan read stays; the authoring `PUT` and plan preview retire.                                                                                                                                                                                      | A landed wire change, gated under AGENTS §17.                                                                      |
| Q13                            | The preview takes a `sampleEventId`, defaulting to the first match.                                                                                                                                                                                    | FR-78, AC-85.                                                                                                      |
| Q14 (**reversed 2026-12-02**)  | The validity windows stay and compose with the scope. The owner retired them: "effective dates retire entirely - the revision window and the kind window both", and "a template is eligible when its scope selects the event **and** it is **ready**". | FR-74, AC-62 and EC-23 superseded in place, and the Vocabulary's **current**; FR-87; timing is the slot's offset.  |
| R1                             | A revision names its template.                                                                                                                                                                                                                         | FR-79; `422 template_ambiguous`, `422 no_matching_template`.                                                       |
| R2                             | A slot with no SMS body writes no inbox message; the inbox otherwise inherits SMS.                                                                                                                                                                     | FR-84, AC-90; N-4/N-6 amend.                                                                                       |
| R3                             | Zero recipients does not excuse a missing template.                                                                                                                                                                                                    | FR-80; FR-58's "no template required" is vacuous.                                                                  |
| R4                             | A wrong pick is Cancel then Revise.                                                                                                                                                                                                                    | FR-85; no fifth verb.                                                                                              |
| R5                             | An archived template stays editable and re-freezable.                                                                                                                                                                                                  | FR-75, FR-82.                                                                                                      |

### Decisions (2026-12-02, kinds, readiness and Applies to)

The owner's words, from the amendment brief: "applicability is the **Applies to** (scope) alone; a plan's recipients are
**the event's own audience** at the instance date", "effective dates retire entirely - the revision window and the kind
window both", "the template gains readiness", and "only a ready template is offered". Nine decisions, settled; none was
re-opened.

| #   | Decision                                                                                                                            | Consequence                                                                                                        |
| --- | ----------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| K1  | The template's member audience retires; recipients are the event's own audience.                                                    | Reverses Q2; N-4 rewritten; FR-73 and AC-86 superseded; FR-86; `audience_id` leaves the revision.                  |
| K2  | The UI says **Applies to**; the spec keeps **Scope** as the term of art.                                                            | The mapping is noted once, in the Vocabulary's **Scope** bullet.                                                   |
| K3  | Effective dates retire entirely; a template is eligible when its scope selects the event **and** it is **ready**.                   | Reverses Q14; FR-74, AC-62, EC-23 and **current** marked superseded; AC-81's window clause goes; FR-87.            |
| K4  | Readiness `draft \| ready \| superseded`, a `POST .../publish`, a draft written beside the ready revision, the newest ready frozen. | N-15, FR-54, FR-72, FR-82, AC-84, AC-93; `422 template_not_ready`, `409 no_newer_revision`.                        |
| K5  | Validation splits: save structural, publish completeness, revise the runtime checks.                                                | FR-71, FR-88, AC-80, AC-94; `422 template_schedule_empty` is a new code.                                           |
| K6  | Only a ready template is offered, under three captions.                                                                             | FR-80, AC-92; `422 no_matching_template`, `422 template_not_ready`, `422 template_archived`.                       |
| K7  | `422 nothing_to_send` is dropped.                                                                                                   | The window caused it, and `422 slot_in_past` covers the rest. It had no clause in this text, so nothing is marked. |
| K8  | The scope gains `audience`, `venueType`, `weekday` and `tag` targets beside `event` and `period`.                                   | FR-65, FR-89, AC-95; the tag entity is a separate round with its own migration gate.                               |
| K9  | The offset carries the timing, expressed in words in the editor.                                                                    | N-2, FR-70, AC-96.                                                                                                 |

## Functional Requirements

- **FR-1 (separation).** An event's status and its notification plan MUST be separate, and **publishing** is the one
  event act that may open one: activating an event MUST NOT send a message **except through the publish opening**
  (FR-98) - when exactly one offerable match exists, or the save carries a `templateId` pick naming one, the activation
  makes plan revision 1 in force in its own transaction and that revision's `announce` sends on the next tick. An
  activation that opens nothing MUST send nothing, and an activation MUST NOT re-open a plan in force or a cancelled
  one.
- **FR-2 (one plan).** An event MUST have at most one notification plan. Each revision MUST carry a `status`
  (`in_force | superseded | cancelled`), its own slots and its frozen `(template_id, template_revision)` pointer, and
  exactly one revision per plan MAY be `in_force` at a time.
- **FR-3 (slots).** A plan MUST have 1–20 slots of a kind in `announce | reminder | starts | last`, each with
  an allowed anchor, an offset in `[-20160, 20160]` and an order. The slots are copied from the frozen template
  revision when a revision is made in force and kept as the plan's own rows. No two slots of one plan MAY resolve to
  the same instant for the same occurrence.
- **FR-4 (resolution).** A slot MUST resolve in `events.timezone` and be stored as `timestamptz`. A template
  revision's slots MUST resolve into the plan's own rows when a revision is made in force, and a later template
  revision MUST NOT move the plan. A slot resolved into the past when a revision is made in force MUST be refused
  `422 slot_in_past`, except `announce` at offset 0; a change notice is not a slot (FR-19) and is never resolved by
  this rule.
- **FR-5 (instances).** A plan in force MUST materialise one instance per slot and occurrence (or per slot for
  event-anchored slots), capped to a 90-day horizon and **366 instances per plan**. A cancelled occurrence MUST NOT produce an instance, and a cancellation after materialisation MUST stop that
  date's scheduled instances under FR-96; an occurrence generated after the revision was made in force MUST
  materialise inside that cap.
- **FR-6 (recipients).** Recipients MUST be the members the event's audience intersection covers at the instance's
  date, deduplicated, excluding purged and archived members and members who had not joined. A `tracksMembers = false`
  event MUST use the visibility predicate, not a roster. A first-time visitor MUST NOT receive an inbox message. A
  template MUST NOT narrow this set: it carries no member audience, and the plan's recipients are the event's own
  (FR-86).
- **FR-7 (inbox).** Every eligible recipient who owns at least one contact MUST receive exactly one inbox message per
  instance, written before any delivery, regardless of blocks, mutes or cadence. A member who owns no contact at all is
  reachable only through a guardian and MUST NOT receive an inbox row (N-4). **Second exception**: when the slot
  carries no SMS body there is no inbox body to inherit or write, so no row is written, the instance records `inbox_skipped`,
  and the other channels proceed (FR-84). An instance covered by a **kind or slot suppression** is cancelled before
  fan-out and is no instance for this rule, so it writes no inbox row (FR-91). An instance cancelled by its
  **occurrence** keeps every inbox row already written, which is never deleted (FR-96).
- **FR-8 (deliveries).** A delivery row MUST exist for every recipient-channel an instance resolves, whether or not an
  inbox row was written (FR-7, N-4), with status `pending | sending | sent | failed | skipped`; every `skipped` row
  MUST carry a `skipReason` from the closed set.
- **FR-9 (precedence).** The skip reason MUST be the first applicable of `occurrence_cancelled`, `event_suppressed`, `channel_blocked`,
  `event_muted`, `period_muted`, `cadence_filtered`, `no_template`, `no_contact`, evaluated at delivery time, because a
  cancelled date is the most total fact about the work. A suppressed kind or slot cancels the instance before any
  delivery row exists, so `event_suppressed` covers the channel axis alone; `occurrence_cancelled` covers a delivery
  created before the cancellation. `no_template`
  covers a channel that has a recipient at the instance but whose kind carries no body there (FR-84); the frozen
  template revision is the only content a send may use. A skipped delivery MUST NOT be
  retried.
- **FR-10 (cadence).** `all` MUST deliver every instance; `essential` MUST deliver `announce`, `starts` and `last` and
  skip every `reminder`; `minimal` MUST deliver only the occurrence's `starts` and `last`. All three are per occurrence,
  and the inbox MUST receive every instance whose slot carries an SMS body (FR-70). **Cadence MUST NOT suppress a
  change notice** (FR-19): a cancellation is not a preference. The notice MUST therefore be excluded from the
  per-occurrence sibling set cadence is computed over - a sent notice never displaces a date's first or last stand-in
  - and its own delivery MUST never be refused `cadence_filtered` (owner, 2026-12-04).
- **FR-11 (channel resolution).** Email MUST resolve to an owned email contact, WhatsApp to an owned WhatsApp contact
  and SMS to an owned phone contact, falling back to the resolved guardian chain. A verified contact MUST be
  preferred, then the lowest display order. The delivery MUST record the contact id and a masked destination.
- **FR-12 (the template is frozen).** A plan revision in force MUST carry exactly one frozen
  `(template_id, template_revision)` pointer, recorded when the revision was made in force (FR-79), and MUST NOT hold
  a per-channel assignment. A frozen revision MUST name the template it materialised from, and a new
  materialisation naming an archived template MUST be `422 template_archived`. The per-channel form is superseded by
  FR-54 and N-15.
- **FR-13 (renderer).** The server MUST render the slot's own body for that content channel when it has an override,
  and otherwise the kind's body; it MUST NOT fall back to a `default` body or across kinds (Q4), and it records the
  kind, channel and, when one was used, the slot whose override it rendered. Email MUST render as HTML
  plus a stored plain-text alternative, with the poster drawn through the body's own `{{flierImage}}`/`{{flierUrl}}`
  variable and **never auto-attached** (FR-14); WhatsApp MUST use the approved template's name and
  ordered parameters for that kind, with the header media filled from the instance's resolved design at send - never a
  body variable and never a pasted link; SMS
  MUST be plain text with an encoding and segment count; and USSD MUST be a plain screen sequence within the screen
  budget.
- **FR-14 (variables).** A variable MUST be typed as the literal `{{name}}` text - the stored form the validator reads
  - and MUST name an allowlisted name; the editor MAY draw it as a **presentational atom over that text**, but the stored
    document holds no node for it. The
    set MUST be closed and server-substituted; an unknown name MUST be `422 unknown_variable`, an unknown node, mark
    or attribute MUST be `422 body_not_allowed` naming it; a null value MUST render empty; each channel MUST escape for
    its own syntax. The editor's **produce-set** is narrower than this validator's **accept-set**: the editor produces
    the closed node set (no `image`) and link targets beginning `https://` or `mailto:`, while the validator keeps
    accepting `http://`, same-origin `/` and `image` nodes in **stored** content until a census of stored revisions
    shows none - the two layers sit over one validator at save, preview and render. The set is `firstName`, `fullName`,
    `eventName`, `eventDate`, `startTime`, `endTime`, `venue`,
    `periodName`, `memberNo`, `churchName`, `daysToGo`, `reminderNumber`, `reminderCount`, `weekday`,
    `occurrenceDate` and `eventEndDate`, plus `reason`, which is scoped to a reason template and a notice and MUST be
    refused on slot content, where a schedule has no change to explain (FR-83). Two **flier** names sit outside the
    sixteen and are scoped to **slot content**: `flierUrl` (legal in the email body, the email plain-text alternative
    and SMS; refused in USSD and in
    WhatsApp parameters; rendered **absolute** - origin-prefixed, never the relative `/fliers/{token}` path - and in
    SMS as the short `GET /f/{token}` form, N-9) and `flierImage` (legal in the email body only, **alone in its
    paragraph**, rendered as the poster `<img>`, and refused beside other text with `422 flier_variable_not_alone`; it
    is not a document node). A **change-notice document** names neither: a notice is slot-less and defines no flier
    resolution, so either name in it MUST be refused `422 unknown_variable` (FR-83). Resolution MUST be one `resolveVariable(name, context)` behind a registry
    whose entries carry `scope: global | plan | event | member`, with only `global` populated in v1; the implementation
    MUST NOT reserve a prefix, hold a name in any form other than the literal `{{…}}` text the validator reads, or let
    the WhatsApp parameter allowlist diverge from the body allowlist except for those two flier names, which are
    body-only and never parameters. A positional name MUST count only the slots of the
    slot's own anchor frame and MUST rank scheduled slots by resolved `sendAt`, then `sortOrder`; `reminderNumber`
    MUST be a cardinal numeral; a date variable MUST be ISO-8601 in v1; and a positional name with no value MUST render
    empty rather than refuse.
- **FR-15 (no client HTML).** The browser MUST send structured JSON or plain text, never HTML; **one shared
  validator** MUST run at save, preview and render, and the renderer MUST accept only a validated document rather
  than sanitise it.
- **FR-16 (preview).** A preview MUST return one block per **slot per content channel** the template revision
  carries, so a slot that owns its own body is previewed as itself rather than as its kind, each carrying the per-channel recipient count, the SMS **segment range** over the audience's shortest and
  longest names, the excluded counts **by reason including `event_suppressed`**, a synthetic sample built from the event's real values with a fixed
  placeholder name, and a named sample **only of the `no_contact` exclusions** - FR-44 forbids naming the members who
  muted or blocked. The WhatsApp preview MUST be ours (name, ordered parameters and the header poster from the sample
  event's plan revision when a design resolves; the text-only variant otherwise) with a caption that the provider's
  spacing may differ. The change form MUST render every positional name empty. It MUST write nothing and
  call no provider.
- **FR-17 (revise).** Making a revision in force MUST require a published (`active`) event and a valid template match,
  MUST freeze the `(template_id, template_revision)` pointer and the content-bearing defaults, and MUST record on the
  revision the template it materialised from. It MUST be idempotent per revision; a re-make with a different
  `templateId` MUST be refused `409 plan_in_force` (FR-85). While a revision is in force, the same-template adoption may instead be a **Revise** when a newer ready revision exists whose **schedule (slots/instants) differs** from the frozen revision's — detection compares the plan read's slots with that revision's slots from the template read. Its confirmation restates the template and the counts as the not-revised Revise's confirmation does (AC-82/AC-92) and adds the future instances it will rematerialise (sent history untouched); a different template still needs Cancel then Revise. An identical-schedule adoption stays **Re-freeze** (no instance moves).
- **FR-18 (cancel).** Cancelling the plan MUST cancel future instances, carrying `cancellation_code` `plan_cancelled` so
  the rail's date split never counts them as a date cancellation; created inbox messages and sent deliveries MUST
  remain. The cancel MUST carry a **required reason**, stored with the revision's cancel stamp and shown in its
  History row; it is never sent to members. A plan cancel MUST cancel any queued notice and MUST name each one in its
  response - id, date, title and instant - because a notice sent **with the plan** is a future instance (FR-19).
  Cancelling one **occurrence** is the narrower act and follows FR-96.
- **FR-19 (change notice).** A change notice MUST be authored **per date of an event**, on its own append-only row,
  and MUST NOT be carried by a template revision (FR-83 composes it). Authoring MUST require a **revision in force** and
  MUST answer `409 plan_not_in_force` otherwise. It MUST assert only facts the register holds for **that date**: a
  cancellation and a venue, name or period change are announcable; a **moved date or a changed time is not**, because
  the occurrence row is the per-date truth and only the cancel act writes it (owner, 2026-12-04). A notice for a date
  that has **ended** MUST be refused `422 occurrence_ended`, and one for a date the event does not hold
  `422 occurrence_not_found`. It MUST send **now** by default, like the audited retry and ignoring
  the window, the daily batch and cadence, or **with the plan**, at the plan's next send **for that date** - the
  earliest future `delivery_at` among the date's slot instances, never another date's send - which obeys the window and the
  send hour but not cadence, and MUST be refused `422 plan_send_after_occurrence` when that instant falls after the
  occurrence's start and `422 plan_send_none` when the date has no pending slot instance. Its recipients MUST be
  resolved at the **send instant**, not at the occurrence date, and it MUST
  go to **everyone** the plan's audience covers, never only those already notified. The notice MUST carry a **required
  `occurrence_date`** - `422 occurrence_not_found` when the event has no date on it - the `occurrence_id` where known,
  the **reason id** and the **`reason_sent`** sentence it sent, a **title**, its actor and instant, and the **document
  each channel sent**. It MUST obey a **channel** suppression only (FR-94), never a kind or slot suppression, and
  **cadence MUST NOT filter it** (FR-10). It MUST NOT be edited or deleted after sending (AGENTS 5).
- **FR-20 (queue).** The queued work MUST run on pg-boss with the backend selected by the driver (PGlite or
  Postgres), MUST be idempotent per unit under a retried job, and MUST be driven by a long-lived worker locally and a
  bounded authenticated entry on the hosted path.
- **FR-21 (retry).** `transport_unavailable` MUST back off through pg-boss for at most 5 attempts, then dead-letter;
  provider_rejected and channel_unconfigured MUST be terminal on the first attempt; a stored error MUST be one of
  those closed codes, never the provider body.
- **FR-22 (flier).** Fliers MUST belong to the event's **plan**, not to a template: a **plan revision** MUST carry a
  **design set** of at most one `default` design plus optional per-slot entries keyed by **slot identity**
  `(kind, position_in_kind)`, whose labels MUST be derived from the slot. Each slot MUST resolve **own design ->
  explicit-none marker -> plan default -> text-only**, and a slot key's entry MUST be one of **three states**: a design
  (**own**), an **explicit-none marker** (the slot stops at None and does not inherit the default), or **absent** (the
  slot inherits the `default`, and with none resolves text-only). The marker MUST be an `event_fliers` row keyed by
  `design_key` whose `token`, `content_type`, `byte_size`, `sha256`, `uploaded_by`, `storage`, `storage_key` and
  `bytes` are **NULL** - a **plan-scoped** row with a token is a design and always carries its store and locator per
  the existing shape check (`s3` `storage_key`, `db` `bytes`), while a row with `token IS NULL` is the marker and
  exists by its `design_key` alone; the verb MUST record the marker by explicitly naming none for that key, and the
  plan read MUST report that key as **explicit none** (no type, size or URL fields), distinct from an **absent** key,
  which inherits. The build round's wire literal for naming none is a JSON body `{"none": true}` on the same
  PUT with `application/json`; the design PUT and DELETE answer `201` with the plan detail, and a marker may
  be recorded for a slot the revision does not schedule (only an explicit upload refuses; such an entry drops
  silently at the next carry). The reach read counts, for a slot key, that slot's scheduled future instances
  and, for `default`, the inheriting slots' instances plus change instances; the plan preview with no revision
  in force answers `409 plan_not_in_force` and the reach read answers `futureSendCount` 0. A design for a slot the revision does not schedule MUST be refused
  `422 design_slot_not_scheduled` on an **explicit upload only**: a carried entry whose slot the new revision no longer
  schedules MUST be **dropped silently at carry**, never refused. A design MUST be one of the three accepted raster
  types (WebP, JPEG, PNG) at most 2 MiB, and an **animated image MUST be refused at upload** - the WebP
  `ANIM`/`VP8X` animation flag, or a PNG `acTL` chunk before the first `IDAT`, on the flier path only, with the
  member-photo sniff unchanged. Upload, replace and removal MUST be one **plan-scoped** verb that writes the **next plan
  revision in force**, carrying the slots, the template pointer, `default_snapshot` and the acknowledgement verbatim;
  carried designs MUST take new tokens with copied objects; a `DELETE` of a slot key MUST remove whichever entry it
  holds - the design or the marker - and return the slot to inheritance, and a `DELETE` of `default` MUST remove the
  default so the inheriting slots resolve text-only. A frozen plan revision MUST never be mutated: a re-freeze MUST
  carry the design set forward exactly for the keys the re-frozen revision still schedules, dropping an orphaned key
  silently, and a plan revision MAY carry designs its frozen template never had. Each instance's reference MUST be the
  resolved `event_fliers` row id (`notification_slot_instances.flier_id`, FK to `event_fliers(id)`, nullable) - the own
  design's row, the `default` row or the marker row - and NULL only where the chain resolves text-only through
  **absence**; the design key selects the row within a revision at materialise or write time only. The write MUST
  re-point `scheduled`, not-yet-claimed instances with `send_at > now` by updating `flier_id` to their newly resolved
  row (or NULL where a removal leaves them text-only), MUST leave claimed, sending and sent instances and
  written inbox rows on theirs, and MUST copy `notification_messages.flier_id` from the instance at fan-out; its
  confirmation MUST state the ceiling as **up to N future sends**. It is held in the configured `FlierStore` and served
  at an unguessable immutable public URL outside `/v1`. Email MUST draw it through the body's flier variable and never
  auto-attach it (FR-14), and WhatsApp MUST **display it in the
  WhatsApp header, filled from the instance's resolved design**, never as a link; SMS and USSD MUST NOT carry an image.
  A template MUST carry no flier; a template preview's WhatsApp block shows the header poster only from the sample
  event's plan revision, and the text-only variant where none resolves.
- **FR-23 (inbox read).** The inbox read MUST be member-scoped, cursor-paged, `no-store`, return **pending items
  first and then read** within each group by `created_at desc, id desc`, and carry the event summary, the rendered
  body, the read state and the pending count. The cursor MUST be `(readAtIsNull, createdAt, id)` and an index MUST
  serve that order. Marking read MUST be idempotent, for one message and for all.
- **FR-24 (pending).** A member MUST be able to move a pending message to read without opening it, so the pending
  list stays the focus. Nothing MUST be deleted by a member; a read message stays in the inbox history and in an
  administrator's search.
- **FR-25 (USSD).** An identified member's menu MUST carry Notifications immediately before My Profile; it MUST
  list the latest three (two at Nalo's 120) pending-first with `0 More` and the pending count, open an item as a summary whose `1 Open`
  paginates the body and sets it read, offer `4 Mark read` without opening, and offer the settings screen. A system
  message MUST carry no event actions. The block flow MUST offer email, WhatsApp and SMS and the shared duration,
  and MUST NOT offer USSD. The glossary MUST carry the notification keys.
- **FR-26 (settings).** A member MUST be able to mute an event or a period. Every mute MUST state a duration of 30, 90
  or 365 days.
- **FR-27 (mute scope).** A mute MUST be settable by the member in USSD **or** by an officer at the member's request,
  MUST be `event` or `period`, with a text scope id and a name snapshot, and MUST NOT suppress the inbox message. An `event` mute MAY carry a non-empty `kinds` subset of
  `announce | reminder | starts | last` (kinds accompany a selected event and are never standalone); a `period` mute
  MUST carry no kinds, and kinds without an event scope MUST be refused (`422 invalid_mute_narrowing`); an empty
  kinds list MUST be refused (`422 invalid_kinds`).
- **FR-28 (channel block).** A channel block MUST be settable by the member in USSD **or** by an officer, MUST carry
  a duration of 30, 90 or 365 days, MUST **attempt** a best-effort confirmation send on creation from either path,
  with the system inbox message as its durable record (N-10), and MUST NOT suppress the inbox message or a
  verification code. The attempt MUST happen after the write's transaction commits, and a failed attempt MUST NOT
  roll back or fail the block.
- **FR-29 (expiry).** A mute or block MUST stop applying at its `expires_at` without an officer's action, and MUST be
  evaluated at delivery time.
- **FR-30 (verification exempt).** Verification and OTP messages MUST bypass settings, blocks and mutes.
- **FR-31 (defaults).** The church defaults - the **standard schedule preset**, church name, signature,
  reply-to, SMS threshold, `sms_max_segments`, digest recipient and switch, the WhatsApp allowlist, the composer's
  `change_whatsapp` default, and the send mode,
  hours and zone - MUST be **policy and chrome, not content**. They MUST be editable on the **Admin page**, and there
  MUST be one editor: a new template MUST **pre-select** its schedule from the preset and no notification surface MUST
  carry a second defaults editor. The standard is a **preset value** in `notification_defaults.slots`, not a record and
  not a pointer: nothing can be archived out from under it, and there is no `standard_pattern_in_use` refusal to make.
  A new template pre-selects the preset's slots and the officer edits them (FR-76). The defaults list carries `sms_max_segments` (default 3, bounds 1-10): counters warn over it,
  template save/publish do not yet refuse (observe-first, FR-57), and the change-notice path
  refuses above the field value. No editor control for the field exists yet: until the
  defaults editor screen lands (backlogged), the value is settable only through the defaults
  write (`PUT /v1/notification-defaults`).
- **FR-32 (delivery log).** The **Deliveries** page MUST show per-instance counts and a grid of deliveries with
  channel, **kind**, status and search filters - the status control MUST offer a derived **`Retryable failures`**
  option (`failed` with `transport_unavailable`) whose label carries its count, served by the summary read - MUST link each row's event cell to that event's plan page, and MUST offer one
  audited retry per failed delivery through `POST /v1/notification-deliveries/{id}/retry`. The event-scoped plan page
  shows that plan's own counts and failures and links back to its event.
- **FR-33 (digest).** The queue MUST email a compiled failed-send digest to the configured officer address, daily,
  only when failures exist; the **Deliveries** sub-page MUST offer the same digest on demand, composed by the same
  code, refused when no address is configured, and audited with the actor.
- **FR-34 (advanced search).** An administrator MUST be able to search every inbox message by member, event, date
  range, read state and text, from **Deliveries**.
- **FR-35 (privacy).** Destinations MUST be masked in every response, log and error; the flier URL MUST be
  unguessable; the hosted worker entry MUST use `CRON_SECRET`, not the API bearer.
- **FR-36 (purge).** A member purge MUST erase settings, mutes, blocks and inbox messages, clear delivery destinations,
  and null the member id on preference events.
- **FR-37 (audit).** Revising, cancelling, a change notice, preference writes, mute and block writes, retries, replays and
  removals MUST record the actor and time.
- **FR-38 (no per-officer authorization).** Any authenticated officer MAY author, revise and block; the UI MUST NOT
  imply a permission model V2 does not have.
- **FR-39 (edit lock).** An `active` event MUST be locked from edit: a write to its record, schedule, audience or
  venue MUST answer `409 event_locked`. Activating MUST be the transition that locks it, and revising or sending a
  notification MUST NOT change the lock either way. The event MUST remain notification-ready and member-visible while
  locked, MUST still be archivable, and MUST still allow a single occurrence to be cancelled. The event's **tags** are
  the one exception: tag membership stays editable while the event is `active` (FR-89, owner 2026-12-02). `POST
/v1/events/{id}/return-to-draft` MUST release the lock, MUST refuse `409 plan_in_force` while a revision is in force,
  and MUST be audited.

- **FR-40 (send-time policy).** The church defaults MUST carry a `send_mode` of `always`, `window` or `daily`, the
  window's `send_from`/`send_to`, `send_hour`, and `church_timezone`. Each job's `startAfter` MUST be the resolved
  instant adjusted by the mode in that zone: `window` defers every slot kind except `starts` to the next opening, and `daily` defers every slot kind to
  `send_hour`; a change notice sent **with the plan** obeys the window and the hour, and a **send now** notice ignores
  them, because it rides the audited retry path (FR-19).
- **FR-41 (policy visibility).** The Admin page MUST offer the three modes with their precision and cost, MUST show
  the deployed trigger cadence read-only, MUST warn when a mode cannot realise its saving until the trigger changes,
  and the plan detail MUST show the resolved send instant per instance.
- **FR-42 (cadence floor).** Making a revision in force that contains a `starts` slot MUST be refused `409
cadence_too_coarse` when the deployed trigger cadence is coarser than 15 minutes. At a **publish opening** the same
  fault MUST **hold** rather than refuse (FR-98): the event publishes active with no plan row and coverage `held` naming
  the cadence. The local stack MUST poll
  continuously; the hosted trigger MUST be a 15-minute cron.
- **FR-43 (dashboard scope).** The pg-boss dashboard MUST run only in the local Compose stack, MUST sit behind basic
  auth, MUST NOT be deployed to production, and MUST NOT be linked from the officer UI; an operational requeue MUST use
  the audited API retry.

- **FR-44 (aggregate only).** The **event** surface MUST show mute and block **counts**, never a list of the members who
  set them. The named list MUST exist on the member record, one member at a time, and - as one exception - on the
  **Mutes & blocks** page of the Notifications section, whose landing lists one summary row per member and whose detail
  page lists that one member's live mutes and channel blocks with the member's
  shared identity label (name, gender, age, member number), scope or channel, end date and how it was set, and may
  look a member up by typed search (10 results, nothing listed before typing; the lookup returns only the identity
  label — name, gender, age, member number — never a contact value, and names no preference) to set a preference on
  them, and no other surface gains it; the Mutes & blocks detail page (one member at a time) is the canonical list a
  lift acts on, which the member record and the drawer link to rather than re-render — because lifting one early means finding the person who asked
  (owner, 2026-11-27). That page's list MUST NOT be reachable from an event, and no other surface may name who
  declined.
- **FR-50 (lifting a mute or block).** Lifting a live mute or block before its end date MUST require the member's
  authorisation, and the request MUST record **how** it was given - in person, by phone, or by USSD code - with the
  actor, the reference and the time, in `notification_preference_events`. The officer dialog in V2 offers `In person`
  and `By phone` only, with none preselected: a USSD-originated lift is the member's own handset action, which records
  no pair and leaves no live row, so `ussd_code` remains a wire value for direct callers and stored history but no V2
  officer surface offers it. That table MUST carry `authorised_via`
  (`in_person | phone | ussd_code`) and `reference`, both nullable so the other preference writes are unaffected; a lift
  MUST set both. An officer-created preference (`source = admin`) MUST likewise carry `authorisedVia` (`in_person | phone` — the create pair's allowed set is these two; `ussd_code`
  stays legal on the lift wire)
  and a non-empty `reference`; the member's USSD creates carry neither. A lift of a row that is already revoked or has expired MUST answer `409 preference_not_live`: there
  is nothing to lift, and a second lift is not a second authorisation. The row is revoked, never deleted, and the
  member's next matching instance reaches them again. An unconfigured channel is unaffected: this lifts a preference,
  it does not wire a provider.
- **FR-45 (retry route).** `POST /v1/notification-deliveries/{id}/retry` MUST accept only a `failed` delivery whose
  `last_error_code` is `transport_unavailable` - the dead-lettered code - and MUST refuse a terminal failure
  (`provider_rejected`, `channel_unconfigured`) with `409 delivery_not_retryable`, because a retry cannot fix a rejected
  destination or a missing provider. It MUST re-enqueue through the audited path and MUST record the actor in
  `notification_delivery_events`.
- **FR-51 (member notification drawer).** From the Deliveries sub-page an officer MUST be able to open one
  member's notification history without leaving the page: the shared drawer base **`DrawerShell`**
  (`ui/src/components/` - the presentational overlay frame subsequent drawers compose, as `DialogShell` is for
  dialogs (P-3); it composes Fluent's drawer primitives and is not a rewrite of them, so focus management, the
  Escape key and the ARIA wiring stay Fluent's (AGENTS §16)) carrying the member feature component
  `MemberNotificationDrawer` (a cross-page feature component: subsequent surfaces reuse it rather than
  re-rendering the history, and it fetches for its member). The base is a Fluent `OverlayDrawer` (end, ~700 px),
  state-only (no route or URL; closing returns to the grid with its filters, page and scroll intact) and provides
  the head slot, which `MemberNotificationDrawer` heads with the member's `displayName` and member number from
  the row that opened it, or from the member fixed by the member record page. The same drawer MUST also open from the member record page (`#/members/:memberNo`)
  through the **Notifications** item of its **Actions** menu, with the member fixed by that page — the feature
  component's second call site (the `DrawerShell` base itself still has one consumer; owner-directed, see the
  round's Deviations). The member overview page MUST also carry a sidebar-style notifications panel listing what
  is upcoming, what was recently sent, and what is muted or blocked, with a little detail: the next pending
  deliveries named by event, kind and channel (opening the drawer at Deliveries; the pending count opens it at
  Inbox); the most recent sent and failed deliveries named by event, channel, kind, status and date — a sent row
  also naming whether the member has read its message (`Read` / `Unread`), opening the drawer at Deliveries (a
  failed row's status word carries the error colour, its retry lives in the drawer);
  each live mute by its scope with any narrowed kinds and its end date, and each channel block by channel and
  end date — each line ending with its authorisation indicator (`via In person` / `via By phone` where the
  create event carries the pair, otherwise the source word: `Officer` for an officer-set row without one,
  `Self-service` for a member-set row), both linking to
  the member's Mutes & blocks detail; its header carries an **Inbox** button at the right of the Notifications
  title, opening the drawer at Inbox — the header button stays present in every state, populated, empty or failed;
  with nothing pending, muted or blocked and no deliveries it reads
  `No notifications yet` (static), and on a read failure `Notifications unavailable` (static, no retry control).
  The panel adds no cadence line and no lift control. It carries two tabs: an
  **Inbox** tab of that member's messages — pending first, then read, each with the **rendered body**,
  because an event notification is a broadcast and not private (owner, 2026-11-27) — paged at 50 with
  **Load more** and the read's `pendingCount`; and a **Deliveries** tab grouped by event (groups ordered by
  their newest row, regrouped as pages append at 50 with **Load more**), each group carrying its channel rows
  and a **Retry the retryable failures** action that retries that group's retryable rows, naming the count
  and channels — there is no per-row selection in the drawer, and the tab keeps the member’s full history
  including occurrence-cancelled rows (the exclusion is the grid’s only; N-12). The drawer MUST show the member’s live mutes
  and blocks as a summary (counts and earliest end) linking to that member's Mutes & blocks detail — the
  canonical list (FR-44) — with no cadence line and no lift control of its own. It MUST NOT set `read_at`:
  only the member's own read marks a message read. Destinations stay masked. Both list reads page by a
  microsecond-exact cursor (`422 cursor_not_valid` on a malformed one), so no same-millisecond row is skipped.
- **FR-52 (replay).** Replay MUST create a **new** delivery row that points at the original through `replay_of`, MUST
  leave the original untouched, and MUST be offered **one delivery at a time** - never for a list or a group - because a
  bulk replay is how an officer duplicates a message to many members (owner, 2026-11-27). Only a row with `replay_of`
  null MAY be replayed, and each original **at most once**; a replay that fails is **retried**, never replayed again.
  A **change notice** MUST NOT be replayed: it describes a change at a moment, and a later copy states something
  false. Every other delivery MUST be refused unless each check holds at the time of the request: the instance is not
  cancelled and the event is not cancelled or archived; the message still exists and is not anonymised, or - for the
  guardian-routed delivery FR-47 defines - the guardian route is still live; a live contact exists for the channel, or
  the guardian's does; no live mute covers that event or period and no live channel block applies; no live
  suppression covers that delivery's channel, kind or slot; the cadence would
  not filter it; and the occurrence is today or later. A refusal MUST answer `409 replay_not_valid` naming the failed
  checks. A `skipped` delivery MUST NOT be replayed until the reason has been lifted through FR-50, or - when the reason is
  `event_suppressed` - until the suppression has been revoked (FR-90). The actor and the
  original id MUST be recorded in `notification_delivery_events`.
- **FR-53 (retry in bulk).** The page and a member's delivery group MUST offer one action that retries the
  **retryable** `failed` deliveries the officer selects, **defaulting to every retryable row in view**, naming the count
  and the channels before it runs. The grid MUST offer a **per-row selection** and a **select-all over the retryable
  rows only**: a terminal row carries no selection and can never be retried. The action's label MUST state its reach
  in numbers ("Select all 12 retryable" over the filtered set the client has received, "Select the 8 shown" otherwise), and **selection is over
  rows the client has received** - never over rows it has not rendered. When the selection exceeds the 100 cap, the
  client MUST run **sequential audited calls** and MUST state the batches before the first ("140 retryable - 100 per
  call, batch 1 of 2"). The request MUST carry the
  **explicit delivery ids** it saw - never a filter - MUST re-check that each id is still `failed` and
  `transport_unavailable`, MUST cap one call at 100 and refuse more with `422 batch_too_large`, and MUST record the
  actor per retried row in `notification_delivery_events`. A delivery that is no longer `failed`, is terminal, or
  no longer exists MUST be reported as refused - `delivery_not_failed`, `delivery_not_retryable` and `not_found`
  respectively - and a live suppression over its channel, kind or slot MUST refuse it as `delivery_not_retryable`, rather than silently retried, and the response MUST name both counts and every id's outcome.
- **FR-54 (template library).** A template MUST be the single authoring point: its revision carries `scope`, the
  `schedule`, the `content` and a `state`, and the record carries the name, the description and the archived state. The
  channel MUST be a dimension of the kind, not a discriminator of records: `content` is
  `kind -> content channel -> payload` over `announce | reminder | starts | last` and
  `email | sms | whatsapp | ussd`,
  and one template MAY carry any subset. `change` MUST NOT appear in this map: it is not a content kind (FR-95), so a
  revision that carries one MUST be refused `422 body_not_allowed` at save and at publish (FR-88), and the
  content-kind enum and the instance-kind enum now differ. Each revision MUST carry a payload per kind per channel it
  uses, and MAY carry a **per-slot override** keyed on that slot's `slotId` for a slot that owns its own message
  (FR-70); there is no `default` body and no `body_key`. An edit MUST write `revision + 1` as a **draft** and MUST NOT
  update or delete a revision; the ready revision it sits beside keeps serving until the draft is published
  (FR-87). An
  archived record MUST be hidden from new picks, MUST still render every revision a plan has frozen, and MUST answer
  `422 template_archived` when a new revision names it. A duplicate template name across the library MUST be
  `409 template_name_in_use`, mapped in the repository so no driver error reaches a route (§12).
- **FR-55 (scope and its targets).** A template revision MUST carry **include** and **exclude** targets of the six types
  FR-89 defines; no include rows MUST mean global. Scope MUST select the events a template is offered for, and MUST NOT
  be the audience or move a send window. A `period_id` target MUST reach every event carrying that period in any cycle.
  A revision MUST NOT carry an effective date: `effective_from`/`effective_to`, and the word **current**, retire
  (owner, 2026-12-02), and eligibility is **scope + ready** (FR-87). Timing is the slot's offset (FR-70).
- **FR-56 (slot patterns).** The slot-pattern record MUST NOT exist: a template revision carries its own 1-20
  slots (FR-70) and the standard shape is the preset in `notification_defaults.slots` (FR-31). There is no pattern
  revision, no provenance and no re-take.
- **FR-57 (length and content budgets).** Making a revision in force MUST refuse a WhatsApp ordered parameter that
  resolves empty. A
  USSD body above **four screens** MUST be refused. `notification_defaults` carries `sms_max_segments` (integer, default **3**, bounds **1-10**, named
  check + write-schema bounds; an out-of-range defaults write is refused `422 validation_error`
  naming `smsMaxSegments` and the 1-10 range). The wire property is **`smsMaxSegments`** on both
  defaults reads and writes; an absent `church` row reads the same `3` fallback
  `smsConfirmThreshold`'s `250` pattern sets, and clients warn **nothing** while the defaults
  read is in flight (never a `0` fallback that warns on every body). The segment count MUST
  be shown live **against that cap**: the editor, notice composer, reason-editor sample and preview warn when the measured count
  exceeds it (the preview warns when its audience range maximum exceeds the cap). **Template save and publish do NOT refuse above the cap**
  (observe-first, owner decision 2026-12-19): enforcement as a save/publish refusal
  (`sms_too_long`) is deferred behind one cycle of real usage and an owner-named enforcement
  round. The change-notice path **refuses above the field value** on its widest-known-recipient
  basis - no hardcoded constant remains. The comparison is one domain helper,
  `smsCapViolation(body, values, cap)`, beside `smsSegments`/`renderSms` in
  `src/domain/notifications/render.ts`, called by the notice refusal and the preview flag; the client counters
  carry the same comparison in their parity-pinned copies, reading only the cap from the defaults
  read.
  **Fan-out and send never measure or refuse on this
  cap**: the spend rule stays `sms_confirm_threshold` (and, when it lands, the service-plans
  per-channel SMS cap, SP-FR-8). **The save-time refusal this clause used to carry was
  withdrawn (corrected 2026-12-09, AC-64/N-7) and stays withdrawn under observe-first.** An empty or whitespace-only body MUST be `422 template_empty` at
  save on any kind/channel the officer touches, and again at publish across the whole revision (FR-88). Every kind's
  body MUST be held to its own channel's budget; there is no `default` body to hold it to.
- **FR-58 (no recipients).** A plan with zero recipients MUST still materialise and succeed only when a matching
  template exists (FR-80, R3), with zero counts and no inbox rows (EC-3).
- **FR-59 (policy change re-enqueue).** Saving a new send mode or send hours MUST run one bounded, audited pass that
  recomputes `delivery_at` and re-enqueues every `scheduled` instance inside the horizon whose `delivery_at` is still in
  the future; a `fanning_out`, `sent` or `failed` instance MUST NOT move, and a threshold-only change MUST move nothing.
- **FR-60 (changed-revision diff - superseded).** Superseded by Q9 and FR-63: a further revision computes no instance
  diff and asks for no moved-instant acknowledgement. The plan page and its Revise confirmation operate one revision at a
  time, and a wrong pick is corrected by Cancel then Revise (FR-85). The SMS spend guard is FR-46's `acknowledgement`
  (N-3).
- **FR-63 (re-freeze).** Adopting a newer **ready** revision of the frozen template on a plan in force MUST write
  `revision + 1` through `POST /v1/events/{eventId}/notification-plan/re-freeze`, with identical slots and the frozen
  pointer moved to the newer ready revision. A draft MUST be ignored: a plan holding the newest ready revision answers
  `409 no_newer_revision`, and a template with no ready revision answers `422 template_not_ready` (FR-87). A re-freeze
  MUST move no instance and MUST need no `acknowledgement`.
- **FR-61 (email alternative, no flier on a template, and chrome).** `body_text` MUST be **optional on the
  write**: when the officer omits it the server MUST generate the plain-text alternative from the body and MUST record
  `body_text_generated: true`; an edited alternative MUST be stored with `false`, and the explicit **Regenerate** MUST
  replace it and set `true` again. The **read** MUST carry `body_text_generated` (a required field), and a stored row
  without it MUST normalise to `false` - a legacy row reads as edited, so no client infers the flag. The write schema
  MUST **accept and ignore** a `bodyTextGenerated` a client echoes, because the server derives it; generation MUST run
  **before** the non-empty-body check, so a generated body is not seen as missing; and the shared payload's non-empty
  rule MUST apply on the **read**, not on the write. When the body uses `{{flierImage}}` and the alternative is
  omitted, the generated plain text MUST render that paragraph as the **absolute `{{flierUrl}}` value** - the token
  never reaches a member and delivery never fails on it. A template save MUST carry **no flier**: a template has no
  design, and the carry rule is the plan revision's - a plan revise or re-freeze carries its design set forward for the
  keys the new revision still schedules, as **new tokens with copied objects**, drops an orphaned key silently (never
  refused), and so the old `/fliers/{token}` keeps resolving (FR-22, N-9). The signature,
  reply-to and manage-alerts footer MUST be injected on **email only**; SMS,
  USSD and WhatsApp MUST NOT carry a signature.
- **FR-62 (WhatsApp per slot kind).** A WhatsApp revision MUST carry, for each kind it defines, a
  `(name, ordered parameters)` payload on the `whatsapp` content channel, seeded from
  `notification_defaults.whatsapp_templates`, which stays the allowlist and the pre-fill. Making a revision in force
  MUST refuse a name outside the allowlist, or parameters that miss a variable.
- **FR-46 (acknowledgement).** When a **`starts`** slot's resolved send instant differs from its anchor
  instant — `daily` mode, or a `window` deferral of a time-critical slot — making the revision in force MUST record a
  typed acknowledgement on the revision (`acknowledgement`) and MUST refuse it without that acknowledgement. A routine
  `announce` or `reminder` deferral needs none: the officer chose the window. The same field carries the SMS spend guard
  at the committing act: when the act's **SMS reach** exceeds `sms_confirm_threshold`, **both** the activation-opening
  and a Revise MUST carry it and MUST answer `422 acknowledgement_required` without it; the reach is computed
  server-side, before materialisation, from the same slot/occurrence resolution the materialiser uses. `confirmed: true`
  does not exist, and sends still follow each instance's `send_at` date.
- **FR-47 (guardian-routed delivery).** A delivery to a member who cannot authenticate MUST exist as a delivery with
  `routed_via = 'guardian'` and a null `message_id`, keyed by `(instance_id, member_id, channel)`. The schema MUST
  allow it and MUST reject a null `message_id` on an `own`-routed delivery.
- **FR-48 (gates declared).** The migration, the wire contract, the public `/fliers/{token}` surface and the queue
  library's own schema MUST each be declared as a hard gate under AGENTS.md §17; approving this spec MUST NOT be read
  as pre-authorising them.
- **FR-49 (the Notifications section).** The app's main navigation MUST carry **Notifications**, immediately after
  **Events**, and the sidebar section MUST be **Notifications**; its **landing page MUST be Notification templates**,
  and it MUST carry a **six-item section sub-nav in the sidebar** - **Templates · Deliveries · Plans · Mutes & blocks ·
  Reasons · Defaults**, icon and active state on each - rendered by the app shell, so every **Notifications** route carries both
  the top-nav item and the sub-nav; the page head carries the page title and its own verbs, not a second nav. The
  event's **plan page is an Events route, not a Notifications destination**: it MUST carry the **Events** top-nav item
  active, the event as its breadcrumb, **no Notifications sub-nav**, one line saying the **event owns the plan and the
  template owns the words**, and - when a revision is in force - one link to the frozen template; it MUST be entered first-class from the event detail's
  card and MUST link back to its event, and the Events sidebar MUST NOT list a Notifications item. The plan page is the
  one notification surface that lives under Events, because a plan is about one event and templates are a library
  (owner, 2026-12-02). **Templates** MUST list one row per template - its name, description, **Applies to**, **Matching events**, **`In force`**, kinds, content channels, revision count, state and last
  edit - behind one **New template** verb, with the footnote N-12 states; there MUST be no record-kind chip and no
  pattern row (Q8).
  **Deliveries** MUST carry the four counts across all channels over the chosen range - **sent**, **skipped**,
  **failed**, **queued** - excluding an instance cancelled by its occurrence - which MUST partition that range's deliveries, and the derived **`retryableFailed`**
  sub-count that labels the `Retryable failures` filter and does not join the partition (`queued` is `pending` or `sending`) and MUST
  NOT count a skip as a failure, the per-channel rail, the deliveries grid with the member column and its drawer,
  **created** and **sent** as two instants (`sent` an em dash until sent), retry (FR-53), replay (FR-52) and the
  on-demand digest; the chosen range MUST scope the grid list as well as the counts, the status filter MUST offer
  the derived `queued` and `retryable` options, and the grid MUST carry the instance kind and attempts beside
  AC-53's facts. The message search is deferred to its own round. **Plans** MUST list one row per active event, left-joined to its plan, with a
  never-revised event reading **Not revised**, and MUST carry no authoring or destructive verb (FR-97). **Mutes & blocks** MUST carry the live
  list and its lift. **Defaults** MUST link to the Admin editor FR-31 owns and MUST NOT edit a default itself. The
  grid's Event cell MUST link to that event's plan page, and the plan page MUST link back to its event. The counts
  MUST be computed live from `notification_deliveries` over the range - no rollup table - and the search MUST be a
  server-side join over event name and member number, never a client-side filter. Revise, cancel, re-freeze and the
  change notice live on the event's **plan status page** at `#/events/:id/notifications`; the template's editor and
  preview live under Templates, while **fliers are the plan's own**, so the plan page's **design control** is that
  page's one authoring exception (FR-22, AC-92); the event detail carries a **summary card only**: plan status, the
  frozen template and plan revision, the next send and a link to the plan, and no authoring controls, because
  authoring lives on the template (N-15). The card and the plan page MUST show the event's derived **coverage** state -
  **covered**, **held** with its reason, **waiting** or **uncovered** (FR-99) - and the **Plans** landing MUST keep its
  four chips, its columns and its meta with **no coverage column, chip or reason field** this round: that field is
  deferred to the landing's own round (FR-97).

- **FR-64 (the template record).** A template MUST have a `name` and a `description`, the name unique across
  the library, and a description trimmed of surrounding whitespace and
  required at 1-60 characters (N-15 caps the name at 1-120), so the record's free text is bounded and a blank
  description is refused `422 template_description_empty`; a name over 120 is refused `422 template_name_too_long`
  and a description over 60 is refused `422 template_description_too_long`; a duplicate name MUST answer
  `409 template_name_in_use`.
- **FR-65 (scope selects).** A template revision MUST carry include and exclude targets of these six types - `event`,
  `period`, `audience`, `venueType`, `weekday` and `tag` (FR-89) - no include rows MUST mean global, and scope MUST NOT
  be the audience.
- **FR-66 (matching list).** A template MUST list the events its scope selects, derived at read time from the same query
  materialisation uses, without a refresh job. The list MUST NOT imply that a matching event is in force: matching is
  derived from the scope, while **in force** is a frozen plan revision (FR-82), and eligibility for a revision is
  **scope + ready** (FR-87).
- **FR-67 (kinds).** A template MUST define one or more kinds from `announce`, `reminder`, `starts`, `last`.
  `change` MUST NOT be one of them: it is not a content kind (FR-95), and a revision carrying it MUST be refused
  `422 body_not_allowed` (FR-88).
- **FR-68 (content by kind).** For each kind a template MAY carry content on any subset of `email`, `sms`,
  `whatsapp` and `ussd`, and MUST NOT create a separate record per channel. `change` MUST NOT appear in the map: it is
  not a kind at all, so it has no content and no slot, and a revision carrying it MUST be refused `422 body_not_allowed`
  (FR-88).
- **FR-69 (no fallback).** A kind with no content for a delivery channel MUST NOT render another kind's content; that
  channel sends nothing for the kind and is reported `no_template`.
- **FR-70 (slots).** A template MUST define 1-20 slots, each with an allowed anchor and an offset in
  `[-20160, 20160]`. Several slots of a kind MAY exist: the **first** slot of a kind owns its content, and every later
  slot of that kind **inherits** it unless the officer gives that slot its **own** body, keyed on its `slotId`, which
  MUST copy the inherited text and then stand alone - a kind's slots are no longer forced to share one message (owner,
  2026-12-02). An override **replaces the whole kind payload**, never one channel: choosing **Own message** copies every
  channel payload the kind carries and the slot then stands alone on each of them. A slot is removable **only when it is
  the last slot of its kind**, so no positional `slotId` ever shifts; the server never re-keys an override, and a save
  that renumbers a kind's slots while an override still names a later one MUST be refused `422 slot_override_invalid`.
  The save detects this by **comparing the schedule it derives against the stored head revision's schedule, per
  kind**: the new list of a kind MUST either equal the head's list or be a **strict prefix** of it (a trailing
  removal), and a list that is neither - an insert, a reorder or a middle removal - MUST be refused
  `422 slot_override_invalid` when any override key names a slot of that kind, and MUST be allowed when no override
  names it. The check is therefore a comparison with the head, not a reading of the incoming content alone: a slot's
  position within its kind never changes without the save being refused.
  Slots MUST NOT be reordered, and a slot's **kind MUST be fixed once it is added** - a correction is remove and add, so
  a positional id is never stranded. The editor's presets MUST be the five standard instants - **at the event's start**
  (`event_start` +0), **1 hour before each occurrence** (`occurrence_start` -60), **1 day before each occurrence**
  (`occurrence_start` -1440), **1 week before each occurrence** (`occurrence_start` -10080) and **30 minutes after each
  occurrence** (`occurrence_end` +30) - which are the wizard's own suggestions and are **distinct from FR-31's standard
  schedule preset**. An override whose `slotId` names the first slot of its kind, or one the schedule does not carry, MUST
  be refused `422 slot_override_invalid` naming the slot. `change` has **no row in the schedule and no kind in it**
  (FR-95): the notice is authored per date (FR-19, FR-83), so the
  editor neither draws it beside the schedule nor offers it as a slot kind. The editor MUST express the
  offset in words as `<n> <unit> before|after <anchor>` - units minutes, hours, days and weeks, anchors in words, with
  **the event** (once) and **each occurrence** (every time) visibly distinct - MUST show each row's resolved instant
  against a real event (a revision-anchored slot reads "resolves at the revise instant"), MUST offer presets for the common cases, and MUST disable its controls at the 20-slot cap and the
  ±14-day bound rather than let the officer reach save and be refused (N-2).
  The 1-20 count is enforced **at publish** with `422 template_schedule_empty` (FR-88), so a draft may be saved
  with no slots yet.
  The **inbox (USSD) body inherits that slot's SMS body** unless the officer customises it, and the inbox is present on
  every slot that carries an SMS body - it is the member's readable copy, not an optional delivery channel; a slot
  with no SMS body has no inbox body, and its instance records `inbox_skipped` (FR-84) (owner, 2026-12-02). The
  **derived inbox** renders `{{flierUrl}}` as the same **short `GET /f/{token}` form** SMS uses, counting toward the
  screen budget (N-7, N-9); an **authored `ussd` body** naming `flierUrl` or `flierImage` MUST be refused at save as
  `422 unknown_variable`, because neither name is in the USSD allowed set. A slot that
  carries a `ussd` payload MUST also carry an `sms` payload for the inbox to inherit; a `ussd` body without one MUST be
  refused `422 inbox_without_sms` at **save**, naming the slot. The editor MUST offer **Revert to inherited** on a slot
  that owns its own body, and MUST name all four content
  channels when it says an own body applies to every one of them (owner, 2026-12-02). A **`revision`-anchored slot MUST
  materialise exactly once per plan revision**, at the instant that revision is made in force, whether the opener was
  Revise or a publish (FR-98): the daily horizon job MUST NOT create a second instance of it for the same plan revision,
  and an instance already created keeps the revision it was made from (N-2, N-3).
- **FR-71 (body refusals).** **At publish**, a scheduled kind with no body on any content channel MUST be refused
  `422 no_content`, an empty or whitespace-only body anywhere in the revision MUST be refused `422 template_empty`, and
  a revision with no slots MUST be refused `422 template_schedule_empty`. **At save**, an empty body the officer touched
  MUST be refused `422 template_empty` (FR-88).
- **FR-72 (immutability).** A revision MUST be immutable in content; an edit MUST write `revision + 1` as a draft, and
  only the state transition **draft → ready → superseded** moves on an existing row. Scope, schedule and content MUST
  live on the revision; name, description and archived state on the record. A revision MUST NOT carry an `audience_id`
  or an effective date.
- **FR-73 (**superseded** by FR-86 and the 2026-12-02 amendment - a template carries no member audience).** A template
  MUST name an audience, and materialisation MUST resolve recipients as its intersection with the event's audience at
  the instance's date; it MUST NOT widen it. The owner reversed this: recipients are the event's own audience (FR-86).
- **FR-74 (**superseded** by FR-87 and the 2026-12-02 amendment - effective dates retire).** A template MAY carry a
  validity window; it MUST compose with the scope, and MUST be current for an event when at least one occurrence date
  falls inside it. Eligibility is now **scope + ready**, and timing is the slot's offset (FR-70, FR-87).
- **FR-75 (archive).** An archived template MUST stop being used for new materialisations and MUST keep rendering frozen
  plans; it MUST still accept edits, MUST still publish a newer ready revision and MUST still be re-freezable.
- **FR-76 (one editor).** Creating or editing a template MUST be one editor - details and **Applies to**, schedule,
  then content by kind and channel - and create MUST save revision 1 as a **draft**, which **Publish** then makes
  ready (FR-87). The **matching events** MUST be a read-only preview beside the form, never a step in it (owner,
  2026-12-02).
  Each slot MUST be **one row that carries its content**: the kind, the schedule with its resolved instant, and every
  content channel it carries as an inherited mark or a short snippet that opens the full editor on that channel, with
  the **inbox present in the same row** wherever the slot carries SMS (FR-70). The row MUST NOT expand in place, and
  the arrangement inside it - columns for the channels or a labelled line per channel - is the UI's choice, because
  a fixed arrangement spends width on a channel that carries nothing (owner, 2026-12-02). Opening a row MUST edit the
  slot in the three-step **Message → Content → Preview** wizard, with the channel panes inside **Content**, so a
  channel is chosen after the message and before the preview.
- **FR-77 (landing).** The Templates landing MUST list one row per template with its name, description, **Applies to**,
  **Matching events**, **`In force`**, kinds, channels, revision count, its state (`draft` when its head revision is
  unpublished) and last edit - the **name and its description sit in one cell**, the description beneath the name,
  and that description line MUST clip to at most **two lines** with an ellipsis (a line
  clamp) at the 1440 x 900 design frame, the full text being the editor's own field - and one **New template** verb.
- **FR-78 (preview).** The preview MUST render **one slot × one channel at a time, fully as the message will send**,
  replacing the whole-template all-blocks presentation: the wizard step fixes the slot, the page dialog offers a slot
  chooser, and the channel tabs name the channel. The preview MUST take its church name and reply-to - and the manage-alerts footer that carries them - from the frozen `default_snapshot` of the revision in force a send of that content would use (the sample event's plan revision for the template preview; the plan's own revision in force for the plan preview), naming the snapshot keys `churchName` and `emailReplyTo`, never from live `notification_defaults`. The template preview alone may fall back to live defaults when the sample event has no plan revision in force, there being nothing frozen to contradict; the plan preview keeps its `409 plan_not_in_force`. An empty or legacy snapshot (`{}`) yields a null reply-to and the `'The Church'` fallback on preview and send alike, never a live read. Sends MUST carry that frozen reply-to per message on the payload, and the email sender MUST set the provider `reply_to` from the payload value when present, never from its constructor wiring or live defaults. The read MUST take a `sampleEventId`, defaulting to the first matching
  event and sent explicitly by the picker, and MUST carry one block per slot per content channel (FR-16) with the
  event's real values, the labelled **Sample recipient**, the per-channel recipient count and the SMS segment range; it
  MUST write nothing and call no provider. Each block MUST carry its rendered `html` - email the **message as it
  sends**: the inline shell, its footer and signature, substituted variables and the resolved flier, server-escaped
  and drawn by the client in a sandboxed iframe; SMS its render with the segment count; USSD its screens; and
  WhatsApp its name, ordered parameters and header. Flier variables MUST resolve from the **sample event's plan
  revision in force**, a read-only lookup with no new parameter: a resolved design gives the absolute poster URL, the
  poster image and the WhatsApp header, and with no plan or no design the block MUST show the labelled **Sample
  flier** placeholder - the URL form non-navigable, captioned that this event's plan carries no design yet - and MUST
  NEVER draw the literal `{{…}}` token. The read MUST also carry
  `sampleEventTimezone: string | null` - the sample event's series timezone, null when the sample carries none - and
  `slots: [{ slotId, resolvedAt, occurrenceCount }]`, one entry per schedule slot in schedule order: `resolvedAt` is
  that slot's **first** instant against the sample event as UTC ISO-8601 (a past instant included; **null** for the
  `revision` anchor and for an anchor that has no live occurrence) and `occurrenceCount` is the number of its live
  instants; for the `revision` anchor **both are null together**, because the slot resolves at the act of revising and
  has no instant to count. A slot whose **effective** payload carries SMS and no stored `ussd` MUST render the **derived
  inbox block** from that SMS body, so a block exists per slot per content channel and never per kind alone (AC-85),
  and the derived inbox block renders `flierUrl` in the same short `GET /f/{token}` form. The
  preview has **three branches, keyed on the request**: (i) the request omits `sampleEventId` and no event selected by
  the scope exists MUST answer `200` with `sampleEventTimezone: null`, `slots: []`, empty blocks and zero counts (the
  **no-sample branch** validates rather than erroring); (ii) a request naming a `sampleEventId` the scope does not select
  MUST answer `422 validation_error` naming the id; (iii) a named, selected event whose **occurrence-anchored** slots
  have no live occurrence MUST still answer `200` - every slot anchored to an **occurrence** has `resolvedAt` null and
  `occurrenceCount` 0, while a slot anchored to the event's **start or end** still resolves to that instant and counts
  **1**, because that anchor needs no occurrence to exist; the read answers `200` in both cases. The branches carry
  their copy direction: no match explains there is nothing to fill in, a slot with no live occurrence reads no instant,
  and the `revision` anchor reads resolves at the revise instant.
  The template editor's slot wizard carries a Preview step that renders the **stored** revision only. The Content step's
  primary verb is **Save and preview** (it replaces Save: it saves the template revision through the same PUT the page
  save uses, stays open, and advances to Preview on the detail that PUT returns). The Preview step is available only
  when the stored head revision is this wizard's own save — revision and `updatedAt` from that PUT's response identify it — and
  stays entered while the form accrues unsaved edits: those edits never enter the preview, which keeps rendering the
  stored revision under the caveat `Showing the saved revision — your unsaved edits are not in this preview`, with a
  dirty mark on the Preview rail step; unsaved edits are previewed only after a save. The step offers a **Full preview**
  door that closes the wizard and opens the page preview dialog at the same slot and channel (falling to the first
  channel the slot carries, captioned, when it carries none on the visible channel), where the slot block is outlined
  briefly (`focusSlotId`, honouring reduced motion).
- **FR-79 (a revision names its template).** Making a revision in force MUST accept an optional `templateId`,
  omittable only when exactly one **offerable** template exists for the event (its head scope selects and its head
  revision is ready); several without it MUST
  answer `422 template_ambiguous`, a name that does not select the event MUST answer `422 no_matching_template`, and one
  that selects it without a ready revision MUST answer `422 template_not_ready`. The revision MUST require an `active`
  event, be idempotent per revision and record the frozen `(template_id, template_revision)`, taken from the newest ready
  revision. The **publish opening** picks by this same rule and carries the pick on its own save (FR-98).
- **FR-80 (no match, not ready, archived, and the publish refusal).** An event with no template its scope selects MUST
  NOT be revised, whatever
  its recipient count, and MUST answer `422 no_matching_template`; a template that selects it but has no ready revision
  MUST answer `422 template_not_ready`; an archived one MUST answer `422 template_archived`. **A publish opening
  answers the same three codes** (FR-98) - a failed match refuses the activation, so the codes are the publish's own -
  and a `templateId` pick that is not offerable MUST answer the matching one (`422 no_matching_template` when no head
  scope selects it, `422 template_not_ready` when it selects the event without a ready head). One vocabulary serves both
  surfaces: **matching** is head-scope, **offerable** adds the head's readiness (FR-87), and coverage is the derived
  state `covered`, `held` (a structural opening refusal, its reason named), `waiting` or `uncovered` (FR-99). Its detail
  MUST carry exactly one caption from the closed vocabulary: `No template matches this event`,
  `Matches «X» - not ready yet`, `Matches «X» - archived`, `Matches «X» - ready to open` (an offerable head with no plan
  row) or `Held - <reason>` (a structural opening fault).
- **FR-81 (cancel).** Cancelling one event's plan MUST stop its future instances and MUST NOT touch the template or
  another event.
- **FR-82 (re-freeze).** Re-freezing MUST write `revision + 1` with identical slots, adopt the **newest ready** revision
  of the template the plan froze, move no instance and require no acknowledgement; it MUST work on an archived template,
  MUST answer `409 no_newer_revision` when the plan holds the newest ready revision, and MUST answer
  `422 template_not_ready` when the template has no ready revision. A draft MUST be ignored on both counts. The plan page
  MUST name a newer ready revision when the frozen template has one and offer **Re-freeze** inline, so "is there anything
  to take" is answered where the officer is.
- **FR-83 (composing a change notice).** The composer MUST be a **dialog over the plan page**, not a page of its own. The dialog has its own shell - stepper rail, context band, channel pane and foot verbs - sharing the preview's render
  components, and does not host inside the template preview dialog; it MUST show, as a **read-only context line**, the notice's **date and time**, the **split** of that date's
  instances - what has already sent and what the cancellation stopped, by kind - the live channel state, and any
  `scheduled` notice for that date, which the stop will cancel; the line
  is recomputed at open and carries no control. It MUST sit in a full-width band above the stepper, so it holds on every step (owner, 2026-12-04). It MUST open in one of two starting states: **from a reason**, with a
  **reason-template dropdown**, or **from scratch**, which edits one body and an email subject and, where the plan
  enables WhatsApp, picks the allowlisted change template, defaulted from
  `notification_defaults.change_whatsapp`. From scratch there is no Title field this round: the inbox title is the event's name. A notice body carries **no flier resolution**: naming `flierUrl` or
  `flierImage` in it MUST be refused `422 unknown_variable` (FR-14). The dialog MUST be a **three-step stepper** - **Why**, **Content**,
  **Review and send** - with a **vertical stepper on a left rail**, because the officer answers three different
  questions rather than scrolling one column (owner, 2026-12-04). The band above the stepper carries the context line; **Why** carries the reason template and the one
  sentence, and from scratch it edits the one body and the email subject instead. **Why decides and routes; it never
  acts** (owner, 2026-12-04): it states what changed, derived from the register, and carries exactly **one door** -
  _Cancel this date…_ - which closes the composer and runs the occurrence cancel, reopening the composer with the date
  cancelled; **Next is unavailable until the fact the step asserts is true**, so a cancellation statement cannot be
  sent for a date that still stands; it shows the live channel state read-only and carries **no suppression control**
  and no plan-wide control. The reason dropdown MUST be **ordered**: a reason whose `about` names a **stopped kind**
  first, then `about = date`, then `about = plan`, then `updatedAt` **descending** and the label as the last
  tie-break - and **every non-retired reason MUST stay visible and selectable**; the field orders, it never
  filters. The comparator is the **UI round's** deliverable; the route keeps its stable order and gains no
  parameter, and no read filters by `about`. `about` is a property of the **sentence**, asserted by the officer:
  the register corroborates it through the date's stopped kinds and MUST never confirm it, block a save on it, or
  derive it from a notice. When no non-retired reason exists, the dropdown's empty state says so and offers writing from scratch, rather than presenting an empty list as a choice. The dropdown's option list also carries a leading **Write it from scratch** entry in all states, so an officer with reasons can always escape the assisted text; choosing either a reason or scratch over typed text asks for confirmation first. **Content** carries the switchable
  pane and the per-pane takeover. **Review and send** MUST repeat every channel's **final render** read-only - so
  the officer approves what will actually be sent - then name **every** channel's count, a suppressed channel
  reading `0 - off` with its reason, the line naming what the notice does **not** touch - "the plan and every other
  date are untouched" - and, for a reason whose `about` is a kind or the plan, the warning that the notice reaches
  **everyone** for that date; it carries the timing and the send verb. The counts, the live suppression state behind each `off` marker and the next-send instant for `with_plan` are read at compose time - the plan preview's counts, the suppressions read and the plan read's next send - and resolve then, not at the send instant; `with_plan` is disabled with its reason when that instant falls after the occurrence start. Back keeps the step's entries, the
  pane and the same draft id; the `composeEtag` is re-issued when a rendered fact moved - the event's values, the
  **occurrence's status, cancel instant and note**, the date's per-kind split, the reason's `updated_at`, the plan
  revision, or the **live suppression state** of a channel the notice drafts - so a
  suppression toggled mid-compose is re-approved rather than silently changing what sends (owner, 2026-12-04). The
  draft is held **client-side** under its id: the draft write returns the rendered document and the send carries it
  back beside the id and the `composeEtag`, so no draft is stored server-side (owner, 2026-12-04). The client-side draft also survives a refresh - its id, etag, date, step and entries in `sessionStorage` keyed by event and date, carrying no member data and no bearer - restored on reopen; a `409 compose_stale` keeps the restored entries and asks for review again rather than discarding them. The send
  **re-validates** the carried document against the draft write's schema and policy checks - the closed channel set,
  every ordered WhatsApp parameter filled, the body caps - and re-renders nothing, so a document it cannot accept is
  refused with the same `422` codes rather than stored; the etag guards the facts, the schema guards the document,
  and a **Write this channel myself** deviation is a legitimate difference the officer approved. The dialog MUST show **one channel at a
  time** in a switchable panel - SMS, Inbox, Email, WhatsApp - each with its own status line (segments, screens,
  subject, template and parameters), and the confirmation MUST still name every channel's count. The
  panel is a **named channel pager**: one channel per page, the pages named by channel in the channel order
  (SMS, Inbox, Email, WhatsApp), each page carrying the channel's state marker (`ready` rendered, `off`
  suppressed, `own` taken over) and, beneath its fields, the **actual render for this date** - the composer
  holds the event, and the reason editor's fixed labelled sample is AC-105's. The pane offers **Next channel**
  in the channel order, the last one reading **Next: Review and send**; the dialog foot keeps the only step
  verbs, and the three-step rail stays authoritative - the pager is pagination inside the step, not a second
  stepper (owner, 2026-12-05, Q5 - no sub-steppers under Content; reversed 2026-12-07, Q2 - a channel pager
  under Content; numbering reversed 2026-12-11 - pages are named by channel, not numbered, the owner finding
  numerals unhelpful for telling which channel a page is). From a reason, the
  server MUST resolve the
  template's placeholders from **this event's** values and render each channel with FR-16's synthetic sample recipient,
  labelled "Sample recipient". The sample and the send MUST use **one resolver**: the occurrence for the date, its
  start and end time and its status, and the event for the name, venue and period; at the **send** every non-member
  variable is resolved and frozen into the stored document, so a later edit never rewrites what was sent (N-12), and at
  fan-out only `firstName`, `fullName` and `memberNo` resolve. The officer MUST write **one reason sentence** in a
  single textarea that fills the template's `{{reason}}` placeholder: it is an **opaque value**, substituted last and
  never re-scanned, refused `422 reason_not_plain` if it contains `{{`, refused `422 reason_empty` when empty or
  whitespace-only, and capped against the **merged** body (`422 reason_too_long`, naming the channel and measured
  against the audience's longest name). **One body** MUST be inherited by SMS and the inbox; email MUST keep its own
  **subject** and MAY deviate its body; WhatsApp MUST bind an approved template by name through the explicit
  name-to-slot map, never free text, with every ordered parameter filled, and MUST NOT bind an image-header template it
  cannot fill. Each rendered channel MUST be read-only, and a **Write this channel myself** control MAY take one channel
  over as a deviation that never silently replaces `reason_sent`. A switch to a reason MUST ask before it replaces typed
  text. The notice's **title** MUST default to the reason template's label, for the inbox row, and the reason text MUST
  be stored as `reason_sent`. A reason whose body, or whose email subject, lacks `{{reason}}` MUST be refused
  `422 reason_placeholder_required` at the reason editor.
- **FR-84 (inbox).** An instance of a slot with no SMS body - and therefore no inbox body to inherit or own - MUST NOT write an inbox
  message; it MUST record
  `inbox_skipped`, show "inbox not written" on the plan status page and in a failure digest already being sent, and
  still deliver on the other channels. A slot that carries a `ussd` body without an `sms` body is refused at save
  (FR-70, `422 inbox_without_sms`), so it never reaches a revision; `inbox_skipped` stays the plan's recorded column.
  The editor MUST show such a slot as inbox-silent in the band the inbox would occupy.
- **FR-85 (a wrong pick).** Re-making a revision in force with a differing `templateId` MUST answer
  `409 plan_in_force`; the correction is Cancel then Revise, and there is no change-template verb.
- **FR-86 (recipients are the event's own audience).** A notification plan's recipients MUST be the members the event's
  audience covers at the instance's date (N-4, FR-6). A template MUST NOT carry a member audience, and the `audience`
  **scope target** MUST select events and MUST NOT filter a recipient, so a template can neither widen nor narrow the
  event's audience (owner, 2026-12-02; FR-73 superseded).
- **FR-87 (template readiness).** A template revision MUST be `draft`, `ready` or `superseded`, and only a **ready**
  revision MAY serve. `POST /v1/notification-templates/{id}/publish` MUST flip the head draft to `ready` and the ready
  revision it replaces to `superseded`; when the head is already ready it MUST answer idempotent `200` and change
  nothing, ignoring any carried reason; neither the reason requirement nor the token requirement below
  applies to such a repeat. Publish MUST carry a reason - `publishReason`, required, trimmed to
  1-500 characters and refused `422 reason_required` when blank, and a refused publish writes nothing (no flip, no summary or reason
  stored) - and MUST carry the head revision's `If-Match`
  token (`409 template_revision_stale` when stale, `422 if_match_required` when absent, as save). In the publish
  transaction the server MUST compile a **change summary** against the ready revision it supersedes (or, with
  none, of what the template sets) and store it frozen on the revision beside the officer's reason: three
  sections - **Applies to** (scope targets added or removed, by target, never by label), **Schedule** (slots
  added, removed or retimed), **Messages** (resolved per-slot content by channel and field, structural moves
  named separately, derived `bodyText` never summarised) - with no line for Variables (derived) or the
  record's name and description. A publish whose resolved content is identical to the ready revision it
  supersedes MUST still succeed, its summary naming that nothing changed since that revision, the reason still
  required. The publish confirmation MUST show the compiled list grouped by section and
  state that plans in force keep their frozen revision until re-frozen — or, when the newer ready revision's schedule differs, until revised
  (AC-92's schedule test decides which); the confirmation publishes the saved
  head only, and the page's Publish verb stays disabled while the form holds unsaved edits. Both fields read back as
  `publishSummary` and `publishReason`, null until published and read on the template editor's Revisions tab, and
  neither is ever edited after publish. An edit MUST write a draft **beside** the ready revision, which MUST keep serving until the draft is
  published. A template MUST hold **at most one draft**: a second save before **Publish** MUST overwrite that draft
  in place at the same revision number rather than write a second, and every save MUST carry the template revision's
  `If-Match` token; a stale token MUST answer `409` with the code `template_revision_stale`, and an absent token MUST be refused `422 if_match_required` rather than skipping the check. The `If-Match` token names the current draft's content - the contract fixes its exact form - so an overwrite in place and a stale-revision refusal are the same check. Materialisation and re-freeze MUST freeze the **newest ready** revision and MUST ignore a draft: re-freeze
  answers `409 no_newer_revision` when the plan holds the newest ready revision, and `422 template_not_ready` when the
  template has no ready revision. Only a ready template MAY be offered for a revision: the revise pick MUST list only
  ready matches - the **offerable** set (FR-80) - and the plan page MUST name a scoped but unready template under its
  `not ready yet` caption rather than
  offering it (FR-80, FR-98). A template MUST NOT carry an effective date (owner, 2026-12-02; FR-74 superseded).
- **FR-88 (three validation points).** **Save** MUST refuse only structural faults - `422 body_not_allowed`,
  `422 unknown_variable`, `422 template_empty` for an empty body the officer touched, `422 slot_override_invalid`,
  `422 inbox_without_sms`, `422 unknown_target` for a `tag` type, `409 template_name_in_use`.
  **Publish** MUST refuse incompleteness -
  `422 no_content`, `422 template_empty` across every body in the revision, and `422 template_schedule_empty` when the
  revision has no slots, and `422 unknown_target` naming the type and id when an include or exclude target does not
  exist, and `422 reason_required` for a blank publish reason - a target whose entity disappears after publish matches nothing and is not a new refusal. The `tag`
  **type** is refused at **save** with `422 unknown_target` naming `tag`, because its entity does not exist yet (FR-89);
  an `event`, `period`, `audience`, `venueType` or `weekday` id is validated at **publish**. A revision carrying
  a `change` body MUST be refused `422 body_not_allowed` at **save and at publish**, because `change` is not a content
  kind (FR-95). **Revise** MUST refuse the runtime facts - `422 slot_in_past`, `422 duplicate_slot_time`, a
  WhatsApp name outside the allowlist or parameters missing a variable, and `409 cadence_too_coarse`. The three points
  MUST NOT be merged: a structural fault is refused at save, so publish is never the first to discover it (owner,
  2026-12-02).
- **FR-89 (the Applies to targets, and the tag deferral).** A scope target MUST be one of `event`, `period`, `audience`,
  `venueType`, `weekday` or `tag`, on both the **include** and the **exclude** side. `audience` MUST match an event whose
  audience set intersects the named `audienceId`. `venueType` MUST be the closed `auditorium | virtual | hybrid` and MUST
  NEVER match a venue's name. `weekday` MUST match an event when at least one of its occurrence dates falls on that
  weekday. `tag` MUST match an event carrying that tag, and **the tag entity does not exist yet**: a curated catalogue
  with a case-insensitive unique name, many tags per event, create-from-picker, Admin rename and archive, optional on the
  event form, **editable while the event is published**, and officer-side only. It is a **separate round with its own
  migration gate**, which the owner must name; until it lands a `tag` target cannot be authored and the other five work
  (owner, 2026-12-02). Because the entity does not exist, a `tag` target is refused at **save** with `422 unknown_target`
  naming `tag`, while the other five targets' ids are validated at **publish** (FR-88). The UI label for the whole
  scope is **Applies to**.
  The page MUST show **one compact list of applications**, each row marked **include** or **except** and removable
  in place, with one **Add include** and one **Add except** button together beside the list, in the section head row; choosing a target MUST open a
  dialog that picks the **type first** and then its value, because the six types do not share one list (owner,
  2026-12-02).
- **FR-90 (send controls).** An officer MUST be able to **suppress**, for one event, a whole **kind**
  (`announce | reminder | starts | last`), **one slot** of a kind, or one content **channel** (`email | sms |
whatsapp`), from one section of the event's notification plan page labelled **Send controls**, editable whether or
  not a revision is in force. A suppression is **live**: it is read at fan-out and at delivery time, is never copied
  into a frozen plan revision, carries no duration, and is revoked rather than deleted (AGENTS 5). Each row carries
  `created_by`, `created_at`, an optional `note` of at most **280 characters** - the API cap, a clarifying sentence
  with no counter in the surface - `revoked_by` and `revoked_at`, in
  `event_notification_suppressions` with `event_id`, `axis` (`kind | slot | channel`) and the named value. A **slot** is named by its **kind and its 1-based position in that kind** ("the second `reminder`"), not by a slot
  id, so the same row means the same slot after a revision or a re-freeze and can be authored before a plan exists; a
  position that no revision fills is carried as **inert** and shown as "no second reminder in this revision" rather
  than being refused. The plan's stored slot rows keep that kind + 1-based `position_in_kind` key, and materialisation
  maps each template `slotId` to the row it becomes, so a preview and a send use one mapping. Each `slot` row therefore
  carries `kind` and `position_in_kind`, and MUST be refused
  `422 suppression_invalid` only when it names `ussd` (the inbox is not a delivery channel, N-5), a position below 1 or
  above the 20-slot cap, or value outside the closed sets. Revoking MUST answer `404` when the row is absent and
  `409 suppression_revoked` when it is already revoked. Any authenticated officer MAY suppress: V2 has
  no per-officer authorization and the UI MUST NOT imply one (FR-38) (owner, 2026-12-02).
- **FR-91 (what each axis removes).** A **kind** suppression MUST stop every instance of that kind and MUST write no
  inbox row for it, whichever slot produced it and whether that slot inherits its body or owns one. A **slot**
  suppression MUST stop the instance at that position in that kind and its inbox row, MUST leave its siblings of the
  same kind untouched, and MUST follow the position across a revision or re-freeze. A **channel** suppression MUST skip only deliveries on that channel: the inbox row is still written and
  still renders the SMS body it inherits, and the other channels still send (FR-70). A suppression MUST override the
  template and any hand-written slot body without editing either (owner, 2026-12-02).
- **FR-92 (work already in flight).** A `fanning_out`, `sent` or `failed` instance MUST NOT move. A `scheduled`
  instance of a suppressed kind or slot MUST become `cancelled` with `cancellation_code` `kind_suppressed` or
  `slot_suppressed`, the control's note as `cancellation_reason`, and no delivery row is created for it. A
  `pending` delivery on a suppressed channel MUST be `skipped/event_suppressed`, which sits second in
  FR-9's order behind `occurrence_cancelled`, because a cancelled date outranks every officer act. A retry or a replay whose
  channel, kind or slot is now suppressed MUST be refused `delivery_not_retryable` (FR-52, FR-53). The plan page MUST
  state that the counts are live and can fall without a revision.
- **FR-93 (what the officer sees).** The plan page MUST render each channel's count with its effective number - "240
  SMS - 0 will send, SMS is off for this event" - MUST name the slots a kind suppression removes, and MUST list each
  live suppression with its note, author and instant. A **cancelled instance and its date MUST NOT be counted** in those numbers or in the next-send line (FR-96). The event
  detail's summary card MUST carry one read-only line naming any live suppression ("SMS off for this event"), and MUST
  carry no control. The template preview MUST show a
  neutral line when its `sampleEventId` suppresses the channel rather than reporting a count that will not happen,
  and the typed SMS confirmation (N-3) MUST NOT be asked when SMS is suppressed (owner, 2026-12-02).
- **FR-94 (change notice and verification).** A change notice MUST obey a **channel** suppression (FR-91) and nothing
  else. The **kind** axis MUST NOT match it - a kind suppression names one of `announce | reminder | starts | last`, and
  `change` is not one of them - and the **slot** axis MUST NOT match it, because a notice has no slot. Suppressing
  cancellations by kind would hide the one message an officer sends when something goes wrong. The notice's **send
  write** MUST re-check the named WhatsApp template against the allowlist at send time and MUST refuse a retired one
  with `409 whatsapp_template_retired`, naming it, rather than send a template the provider has withdrawn. Verification
  and one-time codes MUST NOT be suppressed by any axis (FR-30).
- **FR-96 (a cancelled occurrence stops that date).** Cancelling an occurrence MUST write the occurrence and call the
  notification seam **in one transaction**; if the sweep throws, the occurrence MUST NOT be cancelled. The sweep MUST
  cancel every `scheduled` instance whose **`occurrence_date`** is that date, **scoped through the event's plan**, so
  it covers **every slot kind** - the announce, its reminders, the start and the last - **and any `scheduled` notice
  for that date**: a notice queued before the cancellation can only predate it, so it cannot describe it, and it is
  cancelled with the same code (owner, 2026-12-04). `occurrence_id` MUST be set where known and MUST NOT be the key; a null-date instance is
  outside the sweep, and the event-anchored extension is **cut** except when the cancellation leaves **no date today
  or later**: then the event's `scheduled` event-anchored instances MUST be cancelled with `occurrence_cancelled` too,
  so an announcement cannot fire for a date that is off (owner, 2026-12-04). A `scheduled` instance MUST become `cancelled` with
  `cancellation_code` `occurrence_cancelled` (or `plan_cancelled` when the plan is cancelled, FR-18), the occurrence's
  mandatory `note` (events spec FR-4a) in
  `cancellation_reason`, and `cancelled_at` and `cancelled_by`; **first writer wins**, so a row already cancelled is
  never relabelled. A `fanning_out` instance MUST keep its status and be **stamped** with the same code and instant; its
  undispatched deliveries MUST become `skipped/occurrence_cancelled`, and the send handler MUST re-check the stamp so a
  delivery created after the sweep is skipped too. `sending`, `sent` and `failed` deliveries MUST stand, and the sweep
  MUST create no delivery. The queue is not part of the transaction: the worker's claim re-reads the instance status, so
  a row cancelled after enqueue is a no-op. Every inbox row already written MUST be kept and stays readable, because the
  date's message still describes the session as it was. A repeat cancel with the **same trimmed note** MUST return the
  cancelled occurrence (`200`) and sweep nothing again; a **different** note MUST answer `409` and MUST NOT rewrite the
  frozen reason. The recurrence-exception route MUST refuse `kind: 'cancelled'` with `409 use_occurrence_cancel`, so
  there is one cancel door in practice. A revision made after the cancellation, and the daily horizon pass, MUST
  materialise nothing for that date. Un-cancelling a date MUST NOT resurrect its instances: that needs a new revision.
  **The rule lives here, not in the events spec**; the occurrences cancel route points at this clause (owner,
  2026-12-03).
- **FR-95 (withdrawn 2026-12-03: the change kind).** `change` is no longer a **content
  kind**: a template revision carries `announce`, `reminder`, `starts` and `last` only, and a revision carrying a
  `change` body MUST be refused `422 body_not_allowed` at save and at publish (FR-88). The notice is authored per
  **date** of the event under FR-19 and composed under FR-83, on its own append-only row. The **instance** kind `change`
  **survives with no slot**, so a notice is still an instance, distinguished by its notice link, and the content-kind
  enum and the instance-kind enum now differ. The trigger, its prefilled occurrence note and the template-carried body
  this clause defined retire with it; the plan offers no trigger for a body a revision no longer carries.
- **FR-97 (the plans landing).** The Notifications section MUST carry a **Plans** landing that lists **one row
  per active event**, left-joined to that event's plan, so an event whose plan was never revised still appears and
  reads **Not revised**; a plan whose event is archived MUST leave the list, and its history MUST stay on the
  event. The chips **All / In force / Not revised / Cancelled** MUST hold **Search event**, resolved server-side by
  `GET /v1/notification-plans` (the search is server-side; the state chips and their counts are client-side over
  the fetched rows), and each row MUST carry the columns **Event** (the name with its cycle or next
  occurrence), **Plan** (the state chip with its in-force or cancelled date), **Template** (the frozen template
  revision, named and described by the template record's current name and description as one line, clipped with
  an ellipsis when long - the pair is the frozen fact and the record's labels are live, so a later name or
  description edit shows beside an older frozen revision, a deliberate reading; the whole cell reads an em dash
  when the event has no plan revision), **Next send** (the date and kind, an em dash when none) and **Audience**
  (the event's own count), behind one trailing row menu carrying **Open event** only — the **Event** cell is the row's identity link to the plan page (P-1: the menu never repeats the identity link's navigation). The
  panel meta MUST read **N of N in view · N sending**, and every number on the page MUST derive from the rows
  shown: the landing fetch is unfiltered by state (search still resolves server-side), chip counts and the meta
  describe the fetched, search-scoped rows, and there is no pager this round. The landing MUST carry **no New plan verb** - Revise on the plan page makes a plan - and MUST carry no
  destructive or authoring verb: Cancel, Re-freeze and the change notice stay on the plan page. Its **Template**
  cell MUST NOT run the per-event matching query; the three matching captions stay on the plan page (FR-49,
  FR-79, FR-80). **Publishing** the event is the plan's _other_ opener (FR-98): a publish with a single
  **offerable** match, or a carried `templateId` pick, opens revision 1 in force, and **Revise** is the officer's
  opener when several are offerable or the plan needs re-arming after a Cancel or a held publish - so the landing's
  no-verb rule stands while who opens stops being Revise's alone. The landing MUST keep its **four chips**, its columns and its panel meta, and MUST NOT gain a coverage
  column, chip or reason field this round: coverage lives on the event card and the plan page (FR-99), and the landing's
  own field is deferred to that page's round. The landing resolves each row's audience server-side (one resolution per
  row, accepted this round; a set-based audience count is backlogged with a trigger at >50 active events or a >1s
  landing load).

- **FR-98 (publishing opens the plan).** Activating an event MUST run the plan opening inside the activation's own
  transaction, **after** the status write, and MUST open only when the event has **no plan row**: exactly one
  **offerable** match, or several with a `templateId` pick carried on the save that names an offerable one, MUST make
  plan **revision 1 in force** and materialise it through the same code Revise uses - slots, the event's audience, the
  inbox bodies, the deliveries and the design reference - so a **`revision`-anchored `announce` resolves at that instant
  and sends on the next tick**. The save MUST accept the optional `templateId` pick and the typed `acknowledgement`, and
  the response MUST carry the **opened-plan summary**: the template, the revision, the instance count and the SMS reach.
  The refusal order is fixed, and the **match failures come first**:
  `422 no_matching_template` (no template's head scope selects the event), `422 template_not_ready` (a head scope
  selects and no head is ready), `422 template_archived` (the ready heads that select it are archived, FR-80) and
  `422 template_ambiguous` (several offerable and no pick) each **refuse the
  publish** - the event stays `draft` and no plan row is written - and a `templateId` that is not offerable MUST answer
  the matching code (FR-80). **Then**, when a match exists and the event has no future occurrence, the publish MUST be
  refused `422 event_has_no_future_occurrence` - the occurrence fact, never a count of resolved instants - and **no plan
  is ever opened for an event with no future occurrence**. The event door keeps refusing this fact because the refusal
  leaves the event `draft`, where its schedule stays repairable; the **series door holds instead** (below), because only
  it can repair the same fact, and a refusal there would roll the unarchive back and leave the series archived - a
  permanent deadlock, with the generate never seeing an archived event and Revise blocked `409 event_not_active` (the
  deliberate asymmetry). **Then** the
  structural faults, which MUST NOT refuse: a **duplicate slot instant** and a **cadence too coarse for a `starts`
  slot** (FR-42) MUST publish the event **active with no plan row**, and a slot's past instants MUST simply not be
  materialised, so the opening succeeds on the instants that remain. An activation that would open a plan whose **SMS
  reach** - computed server-side, before materialisation, from the same slot/occurrence resolution the materialiser
  uses - exceeds `notification_defaults.sms_confirm_threshold` MUST carry the typed acknowledgement (N-3) and MUST
  answer `422 acknowledgement_required` without it, leaving the event `draft`; a Revise carries the same field under the
  same rule. A Revise answers the event-level code when no slot is named, but the per-slot `422 slot_in_past` answers
  first when a slot's every instant is past, naming the slot (N-2). The opening MUST be a **no-op** for an event
  whose plan already holds a revision in force and MUST **never re-open** a **cancelled** plan - officer Revise is the
  re-arm. Activation is one-way (`active` is never returned to draft by it), so the opening fires once per publish.

- **The series door takes the same opening** (2026-12-14, grill round 2). `PUT /v1/series/{id}` with `archived: false`
  activates the series' event, so it MUST open the plan by the same route, inside the same transaction and after the
  status write. `UpdateSeries` MUST carry `templateId` and the typed `acknowledgement` **flat beside `archived`**, read
  **only** on the `archived -> active` save and ignored on any other save. The response MUST carry a nullable
  **`openedPlan`** summary - the frozen template, the plan revision, the instance count and the SMS reach - null when
  the save opened nothing. A match failure, a pick that is not offerable or a missing required acknowledgement MUST
  refuse the save with the event door's code (`422 no_matching_template`, `422 template_not_ready`,
  `422 template_archived`, `422 template_ambiguous`, `422 acknowledgement_required`), leaving the series archived as it
  was and writing no plan row; a duplicate slot instant or a coarse `starts` cadence publishes **held**, as above.
  **When the series has no future occurrence the unarchive MUST succeed and hold**: the series becomes active, **no plan
  row is written**, and the derived coverage MUST name `event_has_no_future_occurrence` (FR-99) - never a refusal, and
  never a plan. The daily generate then fills occurrences (it expands only `active` events) and the officer **Revises**
  (the EC-47/EC-49 model).

- **FR-99 (coverage is derived).** The event's **coverage** MUST be derived at read, never stored, and MUST add no
  migration: **covered** when a plan revision is in force; **held** when an offerable match exists and an opening's
  structural checks would refuse it (a slot instant computed twice for one occurrence, the deployed cadence against a
  `starts` slot, or the event-level `event_has_no_future_occurrence` a series unarchive held on), with that reason named
  (`Held - <reason>`); **waiting** whenever a match exists but **no plan revision
  is in force** - subsuming (a) a head scope selects and no head is ready (`Matches «X» - not ready yet`) and (b) an
  **offerable head exists and no plan row is open** (`Matches «X» - ready to open`), including the post-held-fix case
  where the structural fault is corrected, the event is active and no plan row exists; **uncovered** when no head scope
  selects (`No template matches this event`). `event_has_no_future_occurrence` is a **held** reason, never a waiting
  caption or a refusal on the series door: it names the fact no opening opens a plan on, so the event door refuses it
  while a series unarchive succeeds and holds with no plan row (FR-98), and the series reads **held** until the
  generate yields an occurrence and an officer Revises. The **event-level** reason is **head-independent** and derives
  at any offerable-head count on a non-draft event, so a series that held with no future occurrence reads **held** even
  when several heads were offerable. The **structural** reasons derive only on the **single** offerable head, because a
  carried pick is not derivable at read; with several offerable and a structural fault, the read says **waiting** and
  the plan page's opening attempt names the code (the derivable limit). The state and both waiting captions MUST derive from the plan
  read's matching entries (their head scope and readiness). The **held reason** does **not** derive from a matching entry's
  `readyRevision`: it MUST be computed server-side from the offerable head's schedule against the event's occurrences
  and the deployed cadence, and the read's field name stays the build round's. A revision in force that was
  **cancelled** MUST read its plan state (`Cancelled`), never a coverage word: coverage answers why nothing will send,
  and a cancel is the officer's own answer. The event's summary card and the plan page MUST show the state, and the
  **Plans** landing MUST NOT gain a coverage field this round (FR-97).

## Acceptance Criteria

### AC-1: **Given** an active event with no plan, **When** the detail loads, **Then** it reads "Not notified yet" beside its coverage state, and editing or viewing sends nothing and creates no delivery; **Given** a draft event activated with exactly one offerable match, **When** the activation commits, **Then** plan revision 1 is in force and its announce-at-revision delivery exists on the next tick; **Given** an activation with no offerable match, **Then** it is refused and no delivery exists. (FR-1, FR-2, FR-98, FR-99)

### AC-2: **Given** a plan in force with an `announce`, a `starts` and a `last`, **When** each instance falls due, **Then** one inbox message per recipient per instance exists before any provider call, and deliveries exist only for permitted channels. (FR-5, FR-7, FR-8)

### AC-3: **Given** a member with a live SMS block and a live event mute, **When** an instance falls due, **Then** the inbox message exists, SMS is `skipped/channel_blocked`, every other channel is `skipped/event_muted`, no provider is called, and the precedence is FR-9's; **Given** the event also suppresses SMS, **Then** the recorded reason is `event_suppressed`, not `channel_blocked`. (FR-9, FR-26, FR-92)

### AC-4: **Given** a weekly plan and a member on `minimal`, **When** five occurrences fire, **Then** each occurrence's `starts` and `last` are delivered, `announce` and every `reminder` are `skipped/cadence_filtered`, and every inbox message exists. (FR-10)

### AC-5: **Given** a plan with a daily `reminder` run-up and a member on `essential`, **When** the run-up fires, **Then** the reminder is `skipped/cadence_filtered`, the `announce`, `starts` and `last` are delivered, a change notice is never filtered by cadence, and the

inbox holds every instance. (FR-10)

### AC-6: **Given** a member who muted Communion Week for 30 days, **When** an event carrying that `period_id` fires inside the window, **Then** its deliveries are `period_muted`; **When** the 30th day passes without action, **Then** the deliveries resume because the mute has expired. (FR-27, FR-29)

### AC-7: **Given** a member with a verified email and an unverified phone, **When** a message is delivered, **Then** email uses the verified contact, SMS uses the phone, both are masked, and no raw value appears in a response or log. (FR-11, FR-35)

### AC-8: **Given** a member with no contact for a channel and no guardian, **When** the delivery is created, **Then** it is `skipped/no_contact`; **Given** a guardian chain to a reachable adult, **Then** the delivery uses that contact and names the member. (FR-11, N-4)

### AC-9: **Given** a member reachable only through a guardian, **When** an instance fires, **Then** the guardian's channel receives the message, **no** inbox row exists for the member, and the guardian's own audience membership is unaffected. (FR-7, N-4)

### AC-10: **Given** two slots resolving to the same instant for one occurrence, **When** a revision is attempted, **Then** `422 duplicate_slot_time` names both and no instance is created. (FR-3)

### AC-11: **Given** a slot whose time has passed, **When** a revision is attempted, **Then** `422 slot_in_past` names it and nothing is made in force. (FR-4)

### AC-12: **Given** a revision in force, **When** the revise action is called again, **Then** the same instances are returned and nothing is duplicated. (FR-17)

### AC-13: **Given** a plan in force and a date of its event, **When** the officer composes a change notice for that

date, **Then** it is authored on its own append-only row with the required `occurrence_date`, it reaches the plan's
audience once on every channel not suppressed (FR-94), the **cadence filter does not suppress it**, the event's slots
and future instances are untouched, and the row records the reason id, `reason_sent`, the title, the actor, the instant
and the document each channel sent; **Given** no reason fits, **Then** it is composed from scratch (FR-83); **Given** no
revision is in force, **Then** the composer refuses `409 plan_not_in_force`. (FR-19, FR-83)

### AC-14: **Given** a worker job that is retried after completing, **When** it runs again, **Then** no second inbox message and no second delivery is created, because the singleton key and the unique indexes hold. (FR-20)

### AC-15: **Given** a provider 503, **When** the delivery is attempted, **Then** pg-boss retries with backoff and the delivery dead-letters after five attempts; **Given** a 4xx naming the destination, **Then** it fails immediately; **Given** any failure, **Then** the stored error is a sanitised code. (FR-21)

### AC-16 (**superseded** - superseded by AC-80 - the preview is per kind and channel, with no `default` variant): **Given** one authored body per channel, **When** the preview renders, **Then** email is HTML plus text with the flier attached, WhatsApp is the approved template whose header **shows the flier image** with ordered body parameters and no URL, SMS carries 160/153 or 70/67 segmentation, USSD is a screen sequence within budget, and a variable with no value renders empty. (FR-13, FR-14)

### AC-17: **Given** a template with an unknown variable or a client HTML body, **When** it is saved, **Then** the API answers `422` and stores nothing. (FR-14, FR-15)

### AC-18: **Given** a design over 2 MB, of an unaccepted type, animated, or keyed to a slot the revision does not schedule, **When** it is uploaded on the event's plan, **Then** it is refused and nothing is stored (`422 design_slot_not_scheduled` for the orphan key); **Given** an accepted design, **Then** the plan-scoped write stores the **next plan revision in force** carrying it, the image is held in the configured store, its URL is unguessable and immutable, the email **body draws the poster through `{{flierImage}}`/`{{flierUrl}}` and nothing is attached**, and the USSD body carries no image. (FR-22)

### AC-19: **Given** the same upload with `s3` configured and with `db` configured, **When** the flier is fetched, **Then** both paths serve the same bytes and the same headers. (FR-22)

### AC-20: **Given** an identified member in USSD, **When** they open Notifications, **Then** the menu entry sits before My Profile, the latest three are listed pending-first (two at Nalo's 120) with `0 More` and the pending count, an item opens as a summary whose `1 Open` paginates the body and marks it read, `4 Mark read` clears a pending item without opening it, and the settings screen lists the live mutes and channel blocks. (FR-23, FR-24, FR-25, FR-26)

### AC-21: **Given** a member has three pending messages, **When** they mark two read without opening them, **Then** those two move to Earlier, one stays pending, nothing is deleted, and the pending count reads one. (FR-23, FR-24)

### AC-22: **Given** a member blocks SMS for 90 days in USSD, or an officer blocks it at their request, **When** the block is saved, **Then** a confirmation notice is sent best-effort on the best unblocked channel and in the inbox naming the channel and the end date, the system inbox message is the notice's record (it has no delivery row), the audit records the source (`ussd` or `admin`), and the next SMS delivery is `channel_blocked`. (FR-28)

### AC-23: **Given** a member with every channel blocked and every event muted, **When** the register issues a verification code, **Then** the code is still sent and the block notification is not confused with it. (FR-30)

### AC-24: **Given** a settings, mute or block write from USSD or the back office, **When** it commits, **Then** a preference-event row records the field, both values, the source and the actor, and nothing is hard-deleted. (FR-26, FR-37)

### AC-25: **Given** a plan with failed deliveries, **When** the digest window closes, **Then** one email lists each failure with its masked destination and sanitised code to the configured officer, and a day with no failure sends nothing. (FR-33)

### AC-26: **Given** an `active` event, **When** a schedule write is attempted, **Then** it answers `409 event_locked` and no occurrence is replaced, so no instance can be orphaned; **Given** the event is returned to draft after its plan is cancelled, **Then** the write succeeds and the cancelled instances remain as history. (FR-5, FR-39)

### AC-27: **Given** a member purge, **When** it completes, **Then** settings, mutes, blocks and inbox rows are gone, delivery rows carry no destination, and preference events survive with a null member id. (FR-36)

### AC-28: **Given** the hosted worker entry, **When** it is called without `CRON_SECRET`, **Then** it answers `401` and claims nothing. (FR-35)

### AC-29: **Given** a plan in force, **When** an officer edits its template, **Then** the library writes `revision + 1` and touches no plan, the plan keeps the revision it froze, instances already created keep theirs, and no sent message changes. (FR-54, N-3)

### AC-30: **Given** an anonymous USSD caller, **When** the main menu renders, **Then** it carries no Notifications entry. (FR-25)

### AC-31: **Given** the USSD glossary, **When** the completeness and budget property test renders every reachable state, **Then** every notification key resolves and every screen fits its budget. (FR-25)

### AC-32: **Given** an `active` event, **When** an officer attempts to edit its record, its schedule, its audience or its venue, **Then** the write answers `409 event_locked` and nothing changes; **When** the event is a draft, **Then** the same write succeeds; **When** the event is active and a notification is sent, **Then** it stays active, locked and visible to members; **When** `return-to-draft` is called on an active event with a revision in force, **Then** it answers `409 plan_in_force` and stays locked; **When** the plan is cancelled and `return-to-draft` is called, **Then** the event becomes editable and reactivation publishes the event again, after which a new revision can be made in force. (FR-39)

### AC-33: **Given** `send_mode = window` with 08:00–20:00 in Africa/Lagos, **When** an `announce` resolves to 02:00, **Then** its job is enqueued for 08:00; **When** a `starts` resolves to 06:00, **Then** it is enqueued for 06:00 because `starts` bypasses the window. (FR-40)

### AC-34: **Given** `send_mode = daily` at 14:00, **When** a `starts` resolves to 06:00, **Then** it is enqueued for 14:00, and the preview and plan detail say the start

alert will not arrive at the service time. (FR-40)

### AC-35: **Given** a mode chosen on the Admin page while the deployed trigger is continuous, **When** the page loads, **Then** the deployed cadence is shown read-only and the saving is stated as unavailable until the trigger changes. (FR-41)

### AC-36: **Given** a deployed trigger coarser than 15 minutes, **When** an officer makes a revision in force that contains a `starts` slot, **Then** the API answers `409 cadence_too_coarse` and nothing is scheduled; **Given** a 15-minute trigger, **Then** the same revision succeeds. (FR-42)

### AC-37: **Given** the local Compose stack, **When** the worker starts, **Then** it polls continuously regardless of the hosted cadence; **Given** production, **Then** the trigger is a 15-minute cron. (FR-42)

### AC-38: **Given** a production deployment, **When** it is inspected, **Then** the pg-boss dashboard is not served and no officer page links to it; **Given** a failed delivery requeued operationally, **Then** it went through the audited API retry and the plan counts moved. (FR-43)

### AC-39: **Given** a plan in force, **When** it is cancelled, **Then** future instances stop, existing inbox messages stay readable, sent deliveries keep their rows, and no new delivery is created. (FR-18)

### AC-40: **Given** the church defaults with the standard schedule preset, **When** an officer creates a template, **Then** its slots are pre-selected from the preset and the officer edits them on the template, and the preset itself is unchanged. (FR-31, FR-76)

### AC-41: **Given** an administrator searches messages by member, event, date range, read state and text, **Then** the response is cursor-paged, `no-store` and includes read and pending messages alike. (FR-34)

### AC-42: **Given** a revision in force, a cancel, a `change` notice and a retry, **When** each commits, **Then** the actor and time are recorded for each, and the audit names which one it was. (FR-37)

### AC-43: **Given** an event with no matching template, **When** a revision is attempted, **Then** the API answers `422 no_matching_template` and creates no instance; **Given** several matches and no `templateId`, **Then** it answers `422 template_ambiguous`; **Given** a template that selects the event but has no ready revision, **Then** it answers `422 template_not_ready` and nothing materialises. (FR-12, FR-79, FR-87)

### AC-44: **Given** a member reachable only through a guardian, **When** the instance fans out, **Then** a delivery row exists with a null `message_id`, `routed_via = 'guardian'` and a non-null `instance_id`, no inbox row exists for that member, and an `own`-routed delivery with a null `message_id` is rejected by the check. (FR-47)

### AC-45: **Given** `daily` mode, **or** a `window` that defers a `starts` slot, **When** the revision carries no acknowledgement, **Then** it is refused `422 acknowledgement_required`; **When** it carries one naming the resolved instant, **Then** it is stored on the revision and returned by the plan read; **Given** a `window` that defers only an `announce` or `reminder`, **Then** no acknowledgement is required. (FR-46)

### AC-46: **Given** twelve members muted an event and four blocked SMS, **When** the event detail renders, **Then** it shows those counts and no member names. (FR-44)

### AC-47: **Given** a `failed` delivery with `transport_unavailable`, **When** the audited retry route is called, **Then** it is re-enqueued once and the actor is recorded in `notification_delivery_events`; **Given** a `sent` delivery, **Then** it is refused; **Given** a `provider_rejected` or `channel_unconfigured` failure, **Then** it is refused `409 delivery_not_retryable`. (FR-45)

### AC-48: **Given** a member with both pending and read messages, **When** the first inbox page is read, **Then** every pending item precedes every read item, the page carries `pendingCount`, and the cursor resumes at the right group boundary. (FR-23)

### AC-49: **Given** the Deliveries sub-page, **When** it loads over the default seven days, **Then** the top row shows sent, skipped, failed and queued across all channels, the right rail shows the same four per channel, and the four partition that range's deliveries - every delivery is exactly one of them, with `queued` covering `pending`

and `sending` - while skipped is not counted as a failure; **And** the derived `retryableFailed` count labels the
`Retryable failures` filter and is a sub-count of `failed`, not a fifth partition; **And** the same range scopes the grid list, whose meta total is that same population. (FR-49)

### AC-53: **Given** the deliveries grid, **When** it lists a row, **Then** it names the member and their number beside the event, **kind**, channel, status, **attempts** and a masked destination, and carries **created** and **sent** as two instants (`sent` an em dash until it is sent), so a failed row can be traced to the person without exposing a contact value. (FR-49)

### AC-54: **Given** a member with live mutes or channel blocks, **When** the Mutes & blocks sub-page lists them, **Then** one row per member shows the identity label, the Status counts, what is covered and the next end date, ordered by member name, paginated at 10 members a page with member counts (Mutes + Blocks may exceed All) and no lift on the landing row; **When** the officer opens that member, **Then** their detail lists each preference with its status, scope or channel, end date and how it was set; **When** an officer lifts one, **Then** the dialog records `authorised_via`, the `reference` the member gave and the actor, the row is revoked rather than deleted, and the audit entry names all three. (FR-44, FR-50)

### AC-55: **Given** a delivery row, **When** the officer opens the member cell (or uses the member record page's Actions-menu **Notifications** item), **Then** the drawer (the shared `MemberNotificationDrawer`) lists that member's messages pending-first with their rendered bodies in its Inbox tab and their deliveries grouped by event in its Deliveries tab, shows the live mutes and blocks as a summary linking to the member's Mutes & blocks detail, and opening a message sets no `read_at`; **And** the member overview page carries a sidebar-style notifications panel (header **Inbox** button opening the drawer at Inbox) listing the next pending deliveries by event · kind · channel, the most recent sent and failed deliveries by event · channel · kind · status · date (sent rows marked Read/Unread), and each live mute by scope with narrowed kinds and end date and each channel block by channel and end date, each ending with its authorisation indicator (linking to the detail and opening the drawer as FR-51 states, with its empty/failure sentences). (FR-51)

### AC-56: **Given** a `sent` delivery whose occurrence is still ahead, **When** an officer replays it, **Then** a new delivery row exists with `replay_of` set, the original is unchanged, and the actor and original id are recorded in `notification_delivery_events`; **Given** each of a cancelled instance, a cancelled or archived event, an anonymised message, no live contact, a live mute or block, a cadence filter, a past occurrence, or a `change` notice, **Then** the replay answers `409 replay_not_valid` naming that check and no row is created; **Given** a guardian-routed delivery whose guardian route is still live, **Then** the replay is allowed and targets the guardian's contact; **Given** the original has already been replayed once, **Then** a second replay is refused. (FR-52)

### AC-57: **Given** a view holding sixteen failed deliveries, twelve `transport_unavailable` and four terminal, **When** the officer retries the selected rows - all twelve retryable - **Then** the dialog names twelve of sixteen and the channels, the request carries those twelve ids, each is re-checked, the actor is recorded per row, the four terminal rows are shown as not retryable and never enter the request, and a row that changed status in the meantime is reported refused; **Given** 101 ids in one call, **Then** the call is refused `422 batch_too_large`; **Given** 140 selected, **Then** the

client states two batches before the first call and runs 100 then 40, each audited separately. (FR-53)

### AC-50: **Given** the deliveries grid, **When** the officer picks a channel tab and types an event name, **Then** only that channel's matching rows are listed, and a failed row offers the audited retry; **When** the officer

chooses **`Retryable failures`**, **Then** only `failed` rows with `transport_unavailable` are listed, the option's
label carries their count, and the terminal failures stay counted beside it. (FR-32, FR-49)

### AC-51: **Given** failures exist and a digest recipient is configured, **When** the officer sends the failure report on demand, **Then** the same digest the daily job would send is emailed once, the actor is recorded, and a second click while it is in flight does not send twice; **Given** no recipient is configured, **Then** the action is refused `409 digest_unconfigured` and nothing is sent. (FR-33)

### AC-52: **Given** an active event with a revision in force, **When** its detail loads, **Then** it carries a summary card - plan status, the frozen template and plan revision, the next send, one read-only line naming any live suppression by channel or kind ("SMS off for this event", "Reminders off for this event", joined at most two then +N, and no line when there are none), the derived coverage state **Covered** and a link to the plan that is its **only control** - and no authoring controls; **Given** an event with nothing in force, **Then** the card reads **Not notified yet** with the derived coverage state - **Waiting** with `Matches «X» - not ready yet`, **Uncovered** with `No template matches this event`, or **Held** with the structural reason (a duplicate slot instant, a cadence too coarse for a `starts` slot, or `event_has_no_future_occurrence` on a series unarchive) - and the same link opens the plan page's state, "because authoring lives on the template (N-15)"; **Given** a draft event, **Then** the card names the event's status as the reason, because a revision is made in force only on an active event; **Given** a cancelled plan, **Then** the card reads **Cancelled**, never a coverage word; **Given** either read (plan or suppressions) fails, **Then** the card reads **Plan unavailable** and never as no plan; a **Waiting** card names `Matches «X» - ready to open` once an offerable head exists and no plan row is open, and a **Held** card names its structural reason (FR-99). (FR-49, FR-99)

### AC-58 (**superseded** - superseded by AC-79 and N-15 - one row per template, no channel discriminator): **Given** the template library, **When** it lists, **Then** every **template** row carries exactly one channel, its own name, its scope and its revision count, every **pattern** row carries its own name, its scope, its slot count and its revision count, and two records of the same channel can be created and listed beside each other with no grouping row above them; **When** an officer edits one, **Then** `revision + 1` is written, the previous revision is unchanged and the list shows the new revision count; **When** one is archived, **Then** it leaves new picks, still renders every revision a plan has frozen, and a new assignment answers `422 template_archived`. (FR-54)

### AC-59 (**superseded** - superseded by FR-12 and FR-79 - one frozen pair, not one assignment per channel): **Given** a plan revision being published, **When** it names its templates, **Then** one assignment per channel with recipients exists with its frozen `(template_id, template_revision)` plus the `ussd` one, and a missing one is `422 template_required`; **When** the library writes a newer revision of a frozen template, **Then** the published plan and every created instance still render the frozen revision. (FR-12, FR-54)

### AC-60 (**superseded** - superseded by FR-56 and Q8 - no slot-pattern record, no provenance, no re-take): **Given** a plan saved from the Communion Week pattern at revision 4, **When** the pattern gains revision 5, **Then** the plan's slots and their provenance stay at revision 4, the plan shows "from Communion Week pattern, revision 4" with a `differs` chip, and **Use the Communion Week pattern (r5)** re-resolves the draft and records r5; **When** the plan is published, **Then** the pattern revision is frozen on the plan revision, and the pattern's screen lists that plan at that revision. (FR-56)

### AC-61 (**superseded** - superseded by Q3 - the scope selects, so there is no warn-and-assign path): **Given** a template with an exclude target for the Carol Service, **When** an officer authors that event's plan, **Then** the template is not pre-selected but may still be assigned, the preview warns, publish proceeds, and the warning is recorded on the revision; **Given** a frozen revision the library has since superseded, **Then** the same warn-and-proceed holds; **Given** an archived template, **Then** a new assignment is refused `422 template_archived` while an existing frozen revision still renders. (FR-54, FR-55, FR-17)

### AC-62 (**superseded 2026-12-02** - by FR-87 - the validity window and the word `current` retire; eligibility is scope + ready): **Given** a template revision whose `effective_to` is 1 December and an event with an occurrence after that date, **When** eligibility is evaluated, **Then** the event is current only while an occurrence date falls inside the window, and a plan in force keeps rendering its frozen revision. (FR-55, FR-74, N-3)

### AC-63: **Given** a body with an unknown node, mark or attribute, **When** it is saved, previewed or rendered, **Then** the API answers `422 body_not_allowed` naming the offending node and stores nothing; **Given** a `{{name}}` whose name is outside the allowlist, **Then** it is `422 unknown_variable`; **Given** a validated document, **Then** the renderer accepts it without sanitising. (FR-14, FR-15)

### AC-64: **Given** a WhatsApp revision whose ordered parameter resolves empty, **When** a revision is attempted, **Then** it is refused; **Given** a USSD body above four screens, **Then** it is refused; **Given** an SMS body at or below `sms_max_segments`, **Then** save and publish succeed with no

warning; **Given** a body above it, **Then** save and publish still succeed (observe-first,
2026-12-19) while the editor, notice composer, reason-editor sample and preview
counters show the measured count against the cap and warn over it (the preview warns when its
audience range maximum exceeds the cap); **And** the change-notice path refuses above the field value on its
widest-known-recipient basis, following a raised cap with no hardcoded constant. (FR-57)

### AC-65 (**amended** - zero recipients no longer excuses a missing template, R3): **Given** a plan whose audience has zero recipients and a matching template, **When** a revision is made in force, **Then** it succeeds with zero counts and no inbox row is written; **Given** no matching template, **Then** it answers `422 no_matching_template` (FR-80); **Given** an empty or whitespace-only body on any channel the officer touches, **Then** save answers `422 template_empty`. (FR-57, FR-58, FR-80, EC-3)

### AC-66 (**superseded** - superseded by AC-85 - one block per kind and channel, no `body_key` variant): **Given** a preview, **Then** it returns one block per channel per **slot** the plan has, each carrying that slot's stored position, so five reminders render "1 of 5" through "5 of 5" rather than a single representative block, and a slot whose `body_key` chooses a variant previews that variant; **Given** the change form, **Then** it renders every positional name empty. The sample uses the event's real values with a fixed placeholder name, the SMS **segment range** is computed over the audience's shortest and longest names, the WhatsApp preview shows the approved name, the ordered parameters and a header thumbnail with the provider-spacing caption, and the preview writes nothing and calls no provider. (FR-16)

### AC-67: **Given** an officer authors a daily run-up for a fortnight, **When** the plan is saved, **Then** fourteen `reminder` slots fit within the `[-20160, 20160]` offset range and the 20-slot cap and each resolves, so N-6's promise and N-2's limits agree. (FR-3, N-6)

### AC-68: **Given** a plan in force with scheduled instances, **When** the send mode or its hours change, **Then** one audited pass recomputes `delivery_at` and re-enqueues every `scheduled` instance inside the horizon whose `delivery_at` is still in the future, a `fanning_out`,

`sent` or `failed` instance does not move, and a threshold-only change moves nothing. (FR-59)

### AC-69: **Given** a weekly series in force and an occurrence generated after the revision was made in force, **When** the horizon job runs, **Then** an instance materialises for it, the plan never exceeds 366 instances, and the plan detail names the horizon. (FR-5)

### AC-70 (**superseded** - superseded by Q9 and FR-63 - the changed-revision diff and its acknowledgement retire): **Given** a further revision, **When** its instances would differ, **Then** no instance diff is computed and no moved-instant acknowledgement is required; a wrong pick is corrected by Cancel then Revise (FR-85). (FR-17, FR-60, N-3)

### AC-71: **Given** any **Notifications** route, **When** it renders, **Then** the app's main navigation carries **Notifications** immediately after **Events** and marks it active on every Notifications route, the app shell renders the **Templates · Deliveries · Plans · Mutes & blocks · Reasons · Defaults** sub-nav **in the sidebar**, and the page head carries the page title and its own verbs, not a second nav; the landing is **Notification templates**; the plan page is **not a Notifications route** - it carries **Events** active, the event as its breadcrumb and no sub-nav, and links back to its event - and the Events sidebar lists no Notifications item; **Defaults** is a hand-off to the Admin editor FR-31 owns and no second editor exists; and the deliveries grid's Event cell opens that event's plan page. (FR-31, FR-49)

### AC-72: The body-text flag and the chrome, and a WhatsApp revision with its name and ordered parameters (FR-61, FR-62)

**Given** an email revision saved with the alternative omitted, **When** it is saved, **Then** the server
generates the plain-text alternative and stores `body_text_generated: true`, and the read carries that flag, **And**
generation runs before the non-empty-body check so the generated body is not seen as missing; **Given** a write that
echoes `bodyTextGenerated`, **Then** it is accepted and ignored because the server derives it; **When**
the officer edits the alternative and saves, **Then** it is `false` and **Regenerate** replaces it and sets `true`
again; **Given** a stored row with no such flag, **Then** the read normalises it to `false` (legacy reads as edited);
**Given** an SMS or USSD body, **Then** no signature or footer is injected;
**Given** a WhatsApp revision, **Then** its name and ordered parameters come from the `whatsapp` payload of the kind the instance's slot carries and no signature is injected.
The shared payload's non-empty rule applies on the **read**, not on the write.

### AC-73 (**superseded** - superseded by FR-31 and Q8 - the standard is a preset, not a pointer): **Given** the standard slot pattern is renamed, **When** an officer creates a new plan, **Then** its slots are still pre-selected from that pattern, because the standard is held by `standardSlotPatternId` and not by the name; **When** an attempt is made to archive the standard, **Then** the API answers `422 standard_pattern_in_use`, and it succeeds only after another pattern is chosen as the standard. (FR-31)

### AC-74 (**superseded** - superseded by AC-79 - templates only, no record-kind chip and no pattern row): **Given** the Notification templates landing, **When** it lists, **Then** both templates and slot patterns appear, each with a record-kind chip (**Template** or **Slot pattern**), and the **New** menu offers both; **When** a pattern row is opened, **Then** the pattern editor and its plans-that-use-it list render at that route, with no fifth sub-nav item and no second library page. (FR-49, FR-56)

### AC-75 (**superseded** - superseded by AC-89 - a channel gained after materialisation uses the slot's body): **Given** a plan in force when no member was reachable on WhatsApp, **When** a member becomes reachable there before the instance, **Then** that member's WhatsApp delivery carries the kind's WhatsApp body; `no_template` fires only when the kind has no body there, is counted as skipped and never retried, and no send resolves a template other than the frozen one. (FR-7, FR-9, FR-12, FR-69)

### AC-76 (**superseded** - superseded by AC-87 - the name is unique across the library): **Given** an existing template named "Sunday reminder" in email, **When** another email template is created with the same name, **Then** the API answers `409 template_name_in_use` and stores nothing, while the same name in another channel is accepted; **Given** two patterns share a name, **Then** the second is `409 pattern_name_in_use`. (FR-54)

### AC-77 (**superseded** - superseded by FR-85 - the republish diff and its acknowledgement retire): **Given** a plan with a published revision, **When** the preview is called before a republish, **Then** it carries `instanceDiff` with added, moved, removed and unchanged instances, and a first publish carries it as null; **When** the diff moves a future instant and the request carries no `acknowledgement`, **Then** publish answers `422 acknowledgement_required`; **When** it carries `{ kind: 'moved_instant', oldInstant, newInstant }`, **Then** it proceeds and records the acknowledgement on the revision. (FR-46, FR-60)

### AC-78: **Given** a plan in force whose frozen template has a newer library revision, **When** an officer re-freezes it, **Then** the plan writes `revision + 1` with identical slots and the frozen pointer moved to the newer revision, no instance moves, no `acknowledgement` is required. (FR-63)

### AC-79: Create a template (FR-64, FR-65, FR-67, FR-76, FR-77)

**Given** the Templates landing, **When** the officer chooses **New template**, **Then** the editor opens with name,
description, **Applies to**, schedule and the preset's slots copied from the notification defaults, edited in place,
**And** saving with a name and the preset's slots edited writes
revision 1 as a **draft**, **And** the template appears on the landing and lists its matching events, **And** it is not
offered for a revision until **Publish** makes the revision ready, **And** a description of 61 characters is refused
`422 template_description_too_long`, while a description of whitespace only is refused `422 template_description_empty`.

### AC-80: Content by kind, channel inside the kind (FR-68, FR-69, FR-71, FR-88)

**Given** a template with an `announce` and a `reminder`, **When** the officer opens the content, **Then** each kind is
authored separately, **And** within a kind each channel it uses has its own body, **And** a kind with no SMS body sends
no SMS and reports `no_template`, never another kind's text, **And** at **publish** a scheduled kind with no body is
`422 no_content`, an empty body anywhere in the revision is `422 template_empty`, and a revision with no slots is
`422 template_schedule_empty`, **And** an empty body the officer touched is refused `422 template_empty` at save.

### AC-81: Applies to and matching events (FR-65, FR-66, FR-89)

**Given** a template whose Applies to names Communion Week, **When** it is saved, **Then** the template lists every
event carrying that period, **And** an event outside it is not matched and gets no plan, **And** an explicit include
adds an event.

### AC-82: Revise materialises one event (FR-79, FR-80, FR-86)

**Given** a template with `announce` at revision, `reminder` at -1440, `starts` at -30 and `last` at +30, **When** an
event it matches is active and the officer revises, **Then** the plan materialises those four slots with **the event's own
audience** and the frozen pair, **And** a second revision duplicates nothing, **And** saving the template sends
nothing, **And** two matches without a name is `422 template_ambiguous`, **And** a name that does not match is
`422 no_matching_template`, **And** a name that matches without a ready revision is `422 template_not_ready`.

### AC-83: Revision freeze (FR-72)

**Given** a materialised plan, **When** the template is edited, **Then** revision + 1 is written as a draft, the plan
keeps the ready revision it froze, and no sent message changes.

### AC-84: Cancel, archive and re-freeze are per event (FR-75, FR-81, FR-82)

**Given** a template matching three events, **When** one event's plan is cancelled, **Then** only that event's future
instances stop, **And** archiving stops new materialisations while the three keep rendering, **And** re-freezing writes
`revision + 1` and moves no instance, **And** re-freezing a plan whose template is archived succeeds but answers
`409 no_newer_revision` when it holds the newest ready revision and `422 template_not_ready` when there is none.

### AC-85: Preview (FR-78)

**Given** a template with three kinds and three channels, **When** the preview renders, **Then** it shows **one slot ×
one channel at a time**, fully as the message will send - the wizard step fixing the slot, the page dialog offering a
slot chooser, the channel tabs naming the channel, and the sample-event picker defaulting to the first match and
sending it explicitly; **And** the read still carries one block per slot per channel, each with its rendered `html`
(email HTML, the SMS render with its segment count, the USSD screens, the WhatsApp name, ordered parameters and
header) drawn for the selected pair; **And** the sample uses the event's real values with the labelled **Sample
recipient**; **And** flier variables resolve from the sample event's plan revision in force - the absolute poster URL,
the poster image and the WhatsApp header - while an event with no plan or no design shows the labelled **Sample
flier** placeholder and never the literal token; **And** it carries the recipient count and the SMS segment range,
`sampleEventTimezone` and one `slots[]` entry per schedule slot in schedule order - `resolvedAt` the slot's first instant
against the sample event as UTC ISO-8601 with a past instant included, and `occurrenceCount` the count of its live
instants, where the `revision` anchor returns **both null together** and reads resolves at the revise instant, and a
slot with no live occurrence reads no instant - **And** a slot carrying SMS with no stored
`ussd` renders the derived inbox block from that SMS body, **And** the request omits `sampleEventId` and no event
selected by the scope exists answers `200` with `sampleEventTimezone: null`, `slots: []`, empty blocks and zero counts
and the copy explains there is nothing to fill in, **And** a named `sampleEventId` the scope does not select answers
`422 validation_error` naming the id, **And** a named, selected event whose anchored slots have no live occurrence
answers `200` with every `resolvedAt` null and every `occurrenceCount` 0; **And** the preview email shell's church name and reply-to read the same frozen snapshot a send uses where a revision is in force (the template preview falls back to live defaults when the sample event has no plan revision in force), and the provider `reply_to` is set from the per-message frozen value, so what the officer previews is what the member receives even after live defaults change; **And** the preview writes nothing.

### AC-86 (**superseded 2026-12-02** - by FR-86 - a template carries no member audience, so nothing narrows): **Given** a template audience of one ministry and an event whose audience includes members outside it, **When** the plan materialises, **Then** only the intersection is messaged and no member who cannot see the event is messaged. (FR-73)

### AC-87: Name collision across the library (FR-64)

**Given** an existing template named "Sunday reminder", **When** another is created with that name, **Then** the API
answers `409 template_name_in_use` and stores nothing.

### AC-88: A change notice is authored per date, not a content kind (FR-19, FR-83, FR-95)

**Given** a template revision carrying a `change` body, **When** it is saved or published, **Then** it is refused
`422 body_not_allowed`; **Given** a plan in force, **When** the officer composes a notice for one date of the event,
**Then** the template and every other date are untouched, no instance or slot moves, and a second composition is a new
append-only row; **Given** a send repeating one draft id, **Then** it returns the existing notice and fans out nothing
(FR-19).

### AC-89: A recipient gained after a revision is in force (FR-69, FR-86)

**Given** a plan revised when no member was reachable on WhatsApp, **When** a member becomes reachable before the
instance, **Then** that delivery carries the slot's WhatsApp body - its own override when it has one, otherwise the
kind's - and `no_template` fires only when neither carries a body for that channel.

### AC-90: A slot with no SMS body (FR-84)

**Given** a slot carrying email but no SMS body, and so no inbox body, **When** its instance is created, **Then** no
inbox message is written, `inbox_skipped` is recorded, the status page shows "inbox not written" and a digest sent that day carries the
line, **And** the email delivery is created normally and the SMS channel reports `no_template`.

### AC-91: A wrong template pick (FR-85)

**Given** a plan in force, **When** a revision names a different template, **Then** it is refused `409 plan_in_force`;
**And** after the plan is cancelled, a revision naming the new template succeeds and freezes the new pair.

### AC-92: The plan page's states (FR-49, FR-79, FR-80, FR-85)

**Given** an event's plan page, **When** nothing is in force, **Then** it reads **Not revised**, shows the event's
status and why the verb is blocked, the derived coverage state with its caption (FR-99), the matching template under
FR-80's caption vocabulary - `No template matches this event`, `Matches «X» - not ready yet`, `Matches «X» - archived`,
`Matches «X» - ready to open`, `Held - <reason>` - the per-channel counts and one **Revise**; **When** a
revision is in force, **Then** the **plan line** carries the frozen template and revision, the plan revision, "In
force since <time>", the next send not suppressed, any live control and, only when there are failures, the failed
count; the page carries **Send controls** as a panel at the top of the right rail - the four channel cards, each with a **switch** for its channel (on sends, off suppresses), the live controls list with their **Revoke**, and one **Add control** for the kind, slot and channel axes; a switch opens a confirmation dialog naming the channel (and any live control it would end) with a note field, and the suppression or its revocation is effected only on the dialog's confirmation, never by the switch alone - and **five tabs**, **Instances**, **Deliveries**, **Change notices**, **Poster designs** and **Revisions**; the Deliveries tab is a read-only trace with one bulk **Retry the N retryable failures** and a link
to the Deliveries landing filtered to this event, and a delivery's own retry and replay live there and in the member
drawer, never here, and the tab's rows ride the plan-scoped deliveries read whose rows carry `instanceId`, so one instance's failed rows assemble client-side; an instance row whose failed count is above zero carries **Retry the N failed from this
instance**; the **Instances** tab groups its rows **one group per occurrence date**, plus one undated group for a revision-anchored instance (`At revise`) pinned first - groups sorted by date with a today divider between the last past group and the first upcoming one, rows inside a group by send instant - each group header naming the date or revise instant, its instance count, its status summary (one badge when uniform, counted states when mixed), its next send (the group's earliest scheduled send instant, omitted when none is scheduled) and, only when above zero, its failed count; a group starts collapsed when every row is terminal and none failed, expanded otherwise, the header button's accessible name carrying the same facts; the panel head names the queue count, the occurrence count (cancelled dates excluded from it), that cancelled rows are kept, and the 366 cap and 90-day horizon (AC-69); a cancelled plan reads this same nothing-in-force layout with its **Cancelled** chip and reason line and **Revise** legal; **no instance row carries a notice verb** - a notice is a per-date act, so its verb lives on the date's
own row and on AC-104's per-date rows, never on a kind instance - and the **Change notices** tab's general door opens
the composer with the date required; the tab lists the plan's notices newest first - the newest 50, no pager this round - each naming its date, title, timing, status with per-channel counts, reason label or the sent reason text, author and instant, over `GET /v1/events/{eventId}/notification-plan/change-notices`, with a true empty state before the first notice; the door first offers the event's future dates in a menu - a past or ended date is never offered, and the server refuses one regardless - and the chosen date opens the composer, the date never being chosen inside the band; the head carries **Cancel** as its only verb, whose confirmation states that
**members will not be told** and names the future instances, their
channels and any queued change notice; **Re-freeze** stays inline and is not a page verb — while in force, **Revise** sits on that same newer-ready line in place of Re-freeze only when that revision changes the plan's schedule (the two are exclusive by that schedule test; it is not the page's head verb), its confirmation restating the template and the counts as the not-revised Revise's does and adding the future instances it rematerialises, while a different template still needs Cancel first (FR-17); a full-width **event strip** between the plan line and the tab strip carries the event's cycle, next occurrence, venue, audience, status and a link back, spread across the page in one to two rows; the **rail** carries **Send controls** first (above), then a **Plan panel**
carrying the plan line (in force since, the frozen link, the plan revision, the next send, any live control and a
failure count only when there are failures) and the newer-ready line with Re-freeze inline, then any cancelled-date
line and no KPI tile grid and no per-channel recipients block; an instance row's menu
MAY carry **Suppress `<kind>`**, which opens the plan-wide kind control scoped to that kind - a shortcut to the same
control the **Kind and slot controls** line adds, never a date-scoped act; when the
frozen template has a newer **ready** revision, **one line names it with the Re-freeze verb inline**; **When** the **Revisions** tab is opened, **Then** its full-width grid lists the superseded and cancelled revisions, each cancelled one naming its
cancel reason, author and instant; **When** a date was
cancelled, **Then** its instance rows stay and read `cancelled - occurrence cancelled`, the reason stated once in the date's group header when its cancelled rows share one code and reason (per-row otherwise; a plan-cancelled group does not restate the plan's reason), and the rail
carries one line for the dates no notice has named (AC-104). The **right rail** carries no KPI tile grid and no per-channel recipients block, and neither a cancelled instance nor
its date is counted in the tab counts or the next-send line. There is **no Frozen-pair panel**, because those facts are on the plan
line. **Revise** is a direct verb that opens one confirmation restating the template and the counts, with a
ready-match picker when several **ready** (offerable) matches exist (`422 template_ambiguous`). The plan page carries no slot, template,
audience authoring control; its **design set** is its own, and one **design control** (upload, replace, remove) is
its sole authoring exception (FR-22); it presents as the **Poster designs** tab - the **Default poster** in its own panel beside the slot grid (its thumbnail, its file facts, and its own **Replace poster** and **Remove poster**), the panel head counting slots by outcome (own, inheriting, without a poster), then one row per scheduled slot in kind order, each row showing the resolved thumbnail and two controls: an **Inherit the default poster** checkbox, ticked exactly when the slot's key holds no entry of its own and **disabled while the slot holds its own poster**, and a poster button reading **Upload a poster** when the key holds none and **Replace poster** when it holds one; a row holding its own poster also offers **Remove poster**, which writes the explicit-none marker so the slot sends without a poster; unticking **Inherit the default poster** likewise records the explicit-none marker, so the slot sends text-only on every date, including after a default poster is later uploaded; every row carries no menu; the dialog the poster button opens names the slot in its title and states in its head whether the slot inherits or holds its own; a write **confirms against the reach read - up to N future sends - before it writes, and only when it takes a poster away from future sends** (unticking under a default, `Remove poster`, a default's removal), an upload never confirming, and a default's removal naming the inheriting slots and counting the change instances - then refetches and names the new plan revision in one line; the dialog carries the no-member-data warning and the animated-refusal sentence, animated WebP/APNG being refused by the server; thumbnails resolve the read's relative `url` against the API origin; a plan-scoped preview door on the panel is deferred, its trigger being an officer unable to see the composed message with this plan's posters, the template preview showing only the sample plan's; with no revision in force the tab shows no controls and states the plan must be revised first; it carries **Events** active, the **event as its breadcrumb**, the line that the
event owns the plan and the template owns the words and, when a revision is in force, a separate link to the frozen
template, and it links back to its event.

### AC-93: Readiness, and only a ready template is offered (FR-54, FR-66, FR-79, FR-80, FR-82, FR-87)

**Given** a new template, **When** its revision 1 is saved, **Then** it is a `draft` and the template is listed but not
offered for a revision, and a revision naming it answers `422 template_not_ready`; **When** **Publish** is called,
**Then** the head draft becomes `ready`, the ready revision it replaces becomes `superseded`, and a second **Publish**
answers idempotent `200` and changes nothing; **Given** a plan in force holding r3, **When** an edit writes r4 as a
draft, **Then** the plan keeps r3 and a re-freeze answers `409 no_newer_revision`; **Given** a draft r4 and a second save
before **Publish**, **Then** r4 is overwritten in place and no second draft exists, and a save with a stale `If-Match`
answers `409 template_revision_stale`; **When** r4 is published and the plan
re-freezes, **Then** it moves to r4 with identical slots and no instance moves; **Given** a template with no ready
revision, **Then** a re-freeze answers `422 template_not_ready`.

### AC-94: The three validation points (FR-71, FR-88)

**Given** an officer saves a body containing an unknown node or an empty touched body, **Then** save answers
`422 body_not_allowed` or `422 template_empty` and stores nothing, and no completeness check runs; **Given** a template
whose every body is non-empty, **When** an unrelated field is saved, **Then** save succeeds; **When** **Publish** is
called with a scheduled kind carrying no body anywhere in the revision, an empty body, no slots, or a target whose entity does not exist, **Then** it answers
`422 no_content`, `422 template_empty`, `422 template_schedule_empty` or `422 unknown_target` respectively; **Given** a revision is made in
force with a past slot, a duplicated instant, a WhatsApp name outside the allowlist or a coarse cadence, **Then** it
answers `422 slot_in_past`, `422 duplicate_slot_time`, the allowlist refusal or `409 cadence_too_coarse`.

### AC-95: Applies to targets, and the tag deferral (FR-65, FR-89)

**Given** the Applies to section, **Then** it is one compact list whose every row is marked **include** or
**except** and can be removed in place, with **Add include** and **Add except** together beside the list in the section head row, and each button
opens the one dialog that picks the type first.

**Given** a template whose Applies to has an `audience` include and a `venueType: virtual` include, **Then** it lists the
events whose audience set intersects that audience and whose venue type is virtual, and excludes the others; **Given** a
`weekday: sunday` include, **Then** every event with at least one Sunday occurrence matches; **Given** a `venueType` of
`venue_name`, **Then** it is refused as outside the closed set; **Given** the tag round has not landed, **Then** a `tag`
target cannot be authored and the other five targets work; **Given** the tag round has landed, **Then** an event's tags
stay editable while the event is `active` and a `tag` include matches every event carrying that tag.

### AC-96: The offset in words (N-2, FR-70)

**Given** a slot with `{ slotId, kind: reminder, anchor: occurrence_start, offsetMinutes: -1440 }`, **When** the editor renders
it, **Then** it reads "1 day before each occurrence" and the event-anchored equivalent reads "1 day before the event",
so "once" and "every time" are visibly distinct; **And** a resolved line under the row names the instant it computes for
a real event, except a revision-anchored slot, whose instant is the act of revising and so reads "resolves at the
revise instant"; **And** the presets set their offset and anchor in one choice; **And** at the 20th slot or beyond the
±14-day bound the controls are disabled rather than accepting a value the save would refuse.

### AC-97: Suppressing a whole kind (FR-90, FR-91)

**Given** an event whose template carries two `reminder` slots, **When** the officer suppresses the `reminder` kind,
**Then** neither reminder has an instance or an inbox row, every other kind still fires, and the plan page names the two
slots the suppression removed.

### AC-98: Suppressing one slot only (FR-90, FR-91)

**Given** the same event, **When** the officer suppresses the second reminder slot only, **Then** the first reminder
still sends and writes its inbox row, the second has no instance and no inbox row, and the section reads "1 reminder
off, slot 2 days before" rather than naming the kind.

### AC-99: Suppressing channels keeps the inbox (FR-91, FR-70)

**Given** an event whose slots carry email, SMS and WhatsApp bodies, **When** the officer suppresses `sms` and
`whatsapp`, **Then** the email deliveries send, each SMS and WhatsApp delivery is `skipped/event_suppressed`, and every
inbox row still exists and renders the slot's SMS body; **When** the officer instead suppresses the `announce` kind,
**Then** its inbox rows are absent too.

### AC-100: Live effect on pending work only (FR-92)

**Given** a `scheduled` instance when a suppression is added, **When** fan-out claims it, **Then** it is
`cancelled/suppressed` and no delivery row is created; **Given** an instance already `fanning_out`, `sent` or `failed`,
**Then** it does not move and its deliveries stand; **Given** a retry of a failed delivery whose channel is now suppressed,
**Then** it is refused `delivery_not_retryable`.

### AC-101: Precedence and the readout (FR-9, FR-93)

**Given** a member with a live SMS channel block and an event that suppresses SMS, **When** the instance falls due,
**Then** the recorded skip reason is `event_suppressed` and not `channel_blocked`, the inbox row exists, and the plan
page reads "0 will send, SMS is off for this event" rather than promising the template's count.

### AC-102: A cancelled occurrence stops that date (FR-96)

**Given** a plan in force whose instances for Sun 14 Dec are `scheduled`, **When** the officer cancels that
occurrence with a reason, **Then** every scheduled instance of that date - announce, reminders, start and last - is
`cancelled` with `occurrence_cancelled`, no delivery row is created, each instance carries the reason copied from the
occurrence, and the inbox rows already written remain; **Given** an instance already `fanning_out`, **Then** it keeps
its status, is stamped with the same code and instant, and its undispatched deliveries are
`skipped/occurrence_cancelled`; **Given** an instance already `sent`, **Then** it and its deliveries do not move.
(FR-96, FR-9)

### AC-103: A revision after a cancellation (FR-5, FR-96)

**Given** a date cancelled after its instances were created, **When** the officer makes a new revision or the daily
horizon pass runs, **Then** nothing is materialised for that date, and **When** the date is un-cancelled, **Then** its
instances do not return until a further revision is made. (FR-5, FR-96)

### AC-104: The silent date is visible (FR-93, FR-96)

**Given** a cancelled date whose instances are cancelled and no notice has named it, **When** the plan page loads,
**Then** the rail carries **one line** - `1 cancelled date · no notice sent` - not a banner, listing the dates in its disclosure list, scoped to dates that are **cancelled, today or later, and whose notice has neither reached `sent` nor is
`scheduled`**, shown only when the plan has **at least one instance in `sent` ever** - a date added after the
announcement still counts - whether or not
a `scheduled` instance remained at cancellation; the verb appears only while a **revision is in force and the event is
active**, otherwise the date is counted with no verb; the line is a **disclosure, never a verb**, and each date in its disclosure list carries **Send a change notice**, which opens the composer with that date; those date rows read
`cancelled` with the reason beneath and carry that one verb, and no kind instance under a date carries a
verb (AC-92); all are absent from the tab counts and the next-send line; a date with no scheduled instance left reads "no scheduled
notifications left" beside it; **And** a **separate** cancelled-count line counts the dates; **When** a notice for
that date reaches `sent`, or the date passes, **Then** the line clears. (FR-93, FR-96)

### AC-105: The reason catalogue is managed (FR-83, FR-31)

**Given** the Notifications section, **When** an officer opens **Reasons**, **Then** the list names each reason's
label and its **About** - one date, one kind of message, or the whole plan. It names
the channels it drafts, the notices that used it, its state and **Edit**/**Retire**; **When** a reason is
edited, **Then** its label, its **About**, one body with the required `{{reason}}`, its email subject and its WhatsApp template with
ordered parameters are editable, a body or subject without `{{reason}}` is refused
`422 reason_placeholder_required`, and the save enforces **no** SMS segment cap - the SMS count warns against `sms_max_segments`
(FR-57) and the change-notice path refuses above the field value (FR-57, AC-64), and the screen count is measured, not bounded; **When** a reason is retired, **Then** it is not offered in the composer and every notice that
used it still reads the text it sent. The editor MAY present these in **steps**; a step MUST appear only for a
channel the reason drafts, and the **review MUST be the last step**. The Reason step offers **Also draft email** and **Bind a WhatsApp template**: ticking one adds its step, unticking removes it and saves no content for that channel, and re-ticking starts that channel empty. Its live steps MUST show the render previews
stacked beneath the fields - the **Reason** step the SMS bubble and the inbox row (the body is theirs), the
**Email** step the email card (subject, body and signature/footer), the **WhatsApp** step the WhatsApp bubble
(approved template and ordered parameters), and the **Review** step all four. The reason editor holds no event, so
the previews MUST carry a **fixed labelled sample** - "Sunday Service · Sun 29 Nov 2026 · 09:00–11:00 ·
Auditorium", a sample sentence and "Sample recipient" - labelled as a sample; they MUST write nothing and MUST
carry no real member data. (FR-83, FR-16)

### AC-106: The plans landing (FR-49, FR-97)

**Given** three active events - one with a plan in force, one never revised and one cancelled - **When** the
**Plans** landing loads, **Then** it lists three rows, the never-revised row's **Plan** cell reads **Not revised**
and its **Template** cell an em dash, and each row that has a plan revision carries the template's current
description as one line beneath its name and revision, the chips **All / In force / Not revised / Cancelled**
carry those counts beside **Search event**, and the panel meta reads "3 of 3 in view · 1 sending"; **When** the
officer picks **Not revised**, **Then** one row is listed and the meta reads "1 of 3 in view · 0 sending"; **When** a
row's menu opens, **Then** it carries **Open event** only (the Event cell itself links to the plan page) and no destructive verb, and the page carries
no **New plan** verb; **Given** a search matching nothing, **Then** the list reads **No event matches**; **Given** no
active events, **Then** it reads **No active events**; **Given** the read fails, **Then** a MessageBar warning
with a retry shows and no counts are claimed; **Given** an event archived while its plan is in force, **Then** its row leaves the list and
its history stays on the event. (FR-49, FR-97)

### AC-107: The officer creates a preference (FR-27, FR-28, FR-44, FR-50)

**Given** an officer on Mutes & blocks, **When** they choose **New mute or block**, pick a member by typed search (nothing
listed before typing), choose Mute a period, its period, 90 days and the authorisation pair, **Then** the live mute
appears in that member's detail (a landing create lands the officer there) with its end date, the audit names `admin`, the pair and the actor, and no message is sent; **When** they instead
block SMS for 30 days with a reason, **Then** the block appears, the audit names the pair, the system inbox message is written naming the reason,
and one best-effort notice is sent on the best unblocked channel; **When** the member already has a live row for that
scope or channel (from the page's loaded live rows), **Then** the dialog names the replacement before submit and saving
revokes the old row; **When** they instead mute only reminders for one event, **Then**
only reminders skip as `event_muted`, a `change` notice still sends, and no kind narrowing exists without the
selected event; all four kinds checked stores null and none checked is refused; a create from the detail fixes the
member and offers no picker.

### AC-108: Publishing opens the plan (FR-1, FR-98)

**Given** a draft event with no plan row and exactly one offerable match, **When** it is activated, **Then** plan
revision 1 is in force in the same transaction, its slots, instances, inbox bodies and deliveries are the ones a Revise
would write, the announce-at-revision instance is queued and its delivery happens on the next tick, and the response
carries the opened-plan summary (template, revision, instance count, SMS reach); **Given** two offerable matches and no
`templateId`, **Then** the activation answers `422 template_ambiguous`, the event is still `draft` and there is no plan
row; **Given** a pick naming a template whose head scope selects the event but whose head is a draft, **Then**
`422 template_not_ready` on the same terms; **Given** no template's head scope selects it, **Then**
`422 no_matching_template`; **Given** a match and an event with no future occurrence, **Then**
`422 event_has_no_future_occurrence`;
**Given** a plan revision already in force, or a cancelled plan, **Then** the activation opens nothing and sends nothing
of its own; **Given** an SMS reach above the threshold and no acknowledgement, **Then** `422 acknowledgement_required`
and the event stays draft; **Given** the same reach and an acknowledgement, **Then** the opening proceeds; **Given** a
match whose slots collide on one instant, or a `starts` slot under a coarser cadence than 15 minutes, **Then** the event
publishes active with no plan row. (FR-98)

### AC-109: The event's coverage state, and the landing's deferral (FR-99)

**Given** an active event whose plan revision is in force, **When** the event detail and the plan page load, **Then**
they read **Covered**; **Given** a match whose head revision is a draft, **Then** both read **Waiting** with
`Matches «X» - not ready yet`; **Given** an offerable head and no plan row - including a held fault since corrected -
**Then** both read **Waiting** with `Matches «X» - ready to open`; **Given** an event no head scope selects, **Then**
**Uncovered** with `No template matches this event`; **Given** a structural refusal at publish, **Then** **Held** with
the reason named (a duplicate slot instant, a cadence too coarse for a `starts` slot, or
`event_has_no_future_occurrence` on a series unarchive); **Given** a cancelled plan,
**Then** **Cancelled**; **And** the state is derived at read with no stored row and no migration, from the plan read's
matching entries (head scope and readiness) and, for a held reason, from the offerable head's schedule computed against
the occurrences and the deployed cadence - not from a matching entry's `readyRevision`; **And** the Plans landing keeps
its four chips, its columns and its meta and carries no coverage field. (FR-49, FR-97, FR-99)

### AC-110: The series unarchive door (FR-98, FR-99)

**Given** an archived series with an offerable match, **When** it is unarchived with `archived: false`, **Then** the
plan opens by the publish route in the same transaction and the response carries the nullable `openedPlan` summary
(frozen template, plan revision, instance count, SMS reach), the `templateId` pick and the typed `acknowledgement`
being read only on the `archived -> active` save; **Given** no offerable match, or an SMS reach above the threshold
with no acknowledgement, **Then** the save answers `422` (the event door's match code, or
`422 acknowledgement_required`) and the series stays archived with no plan row; **Given** a series with **no future
occurrence**, **Then** the unarchive succeeds, the series is active, no plan row exists, and coverage reads **Held** with
`event_has_no_future_occurrence` until the daily generate yields an occurrence and officer Revise opens the plan.
(FR-98, FR-99)

### AC-111: **Given** the slot wizard on a template, **When** the officer has not saved from Content, **Then** the Preview rail step is unavailable; **When** they choose **Save and preview**, **Then** the template revision saves and the wizard stays open on Preview showing that stored revision; **Given** edits made after that save, **When** the officer returns to Preview, **Then** the stored revision still renders under the caveat `Showing the saved revision — your unsaved edits are not in this preview` with the dirty mark on the Preview step and no unsaved edit appears; **Given** the Full preview door, **When** chosen, **Then** the wizard closes and the page preview dialog opens at the same slot and channel (falling to the first channel the slot carries, captioned); **Given** a save from outside the wizard after Preview was entered, **Then** the step is unavailable again until Save and preview runs. (FR-78)

## Edge Cases

- **EC-1.** An event is archived after a revision is in force for its plan: future instances are cancelled, inbox
  messages remain readable, and no new delivery is created.
- **EC-2.** An occurrence is cancelled after its instances were created: that date's `scheduled` instances of **every**
  kind are cancelled with `occurrence_cancelled`, a `fanning_out` instance is stamped and its undispatched deliveries
  are skipped with the same reason, the inbox rows are not deleted, the notice's absence is one rail line on the plan
  page, and the officer composes a change notice as a second, explicit act (FR-96).
- **EC-3.** A revision is made in force with zero recipients: it succeeds, the counts are zero, and the detail says "No
  member matches the audience at these dates". No empty inbox rows are written.
- **EC-4.** A member's contact is removed between message creation and delivery: the delivery becomes
  `skipped/no_contact`; if already `sent`, the row keeps its masked snapshot.
- **EC-5.** A provider is unconfigured for a channel: its deliveries are `failed/channel_unconfigured` on the first
  attempt, never retried, and the plan detail names the channel.
- **EC-6.** The digest address is unset: no digest is sent, and the failed rows stay in the log.
- **EC-7.** A template's WhatsApp approved name is missing or rejected: the preview and the revision refuse the WhatsApp
  channel while the others remain revisable.
- **EC-8.** An event's timezone changes after a revision is made in force: created instances keep their instant; future
  resolution uses the new zone.
- **EC-9.** A member mutes a period and the event later loses its `period_id`: the mute row keeps its snapshot name and
  no longer matches, and the inbox is unaffected.
- **EC-10.** A member's mute is revoked early: the next instance delivers normally and the audit records the revoke.
- **EC-11.** A guardian has two dependants in the same event: the guardian contact receives one **delivery** per
  dependant, and neither dependant gets an inbox row (N-4). The guardian's own messages, if they are in the audience,
  are separate again.
- **EC-12.** The USSD body exceeds one screen: it paginates with the fixed `0 More` key, never a silent truncation and
  never a new navigation key, because the glossary property test asserts the fixed set.
- **EC-13.** An SMS body contains one emoji: the counter switches to UCS-2 (70/67) and the segment count doubles
  before the revision.
- **EC-14.** A member purges while a send job is running: the purge removes their inbox row; an in-flight delivery is
  allowed to finish and its row is anonymised.
- **EC-15.** A design is replaced on the plan, which writes the next revision in force: the sent message's public URL
  still resolves to the image it sent, and the new revision carries a new token.
- **EC-16.** The mode or its hours change after a plan has a revision in force: one audited pass moves every
  `scheduled` instance inside the horizon whose `delivery_at` is still in the future to its new `delivery_at`, a
  `fanning_out`, `sent` or `failed` instance keeps its own, and the plan detail shows which instant each instance holds.
- **EC-17.** A `window` opening falls in a DST-shifted zone: the wall-clock hour is preserved in `church_timezone`, and
  the stored instant moves with the offset.
- **EC-18.** An officer tries `Return to draft` on a notified event: `409 plan_in_force` names the revision, and the
  officer cancels it first, accepting that the cancellation stops future sends.
- **EC-19.** The S3 store is unreachable after a send: nothing fails at send, because no delivery reads `FlierStore`;
  the later public fetch - the member's mail client, or the WhatsApp provider fetching the header - sees no poster.
  The store's outage is not a delivery failure and the queue does not retry it.
- **EC-20.** A template a plan has materialised is archived: the plan keeps rendering its frozen revision, a new
  plan cannot pick it, and a new revision naming it answers `422 template_archived`.
- **EC-21 (superseded by Q3: an event outside a scope is not eligible, so nothing warns and proceeds).** A template excludes the Carol Service: the Carol Service's plan does not pre-select it, but an officer
  may still assign it. The preview warns, publish proceeds, and the warning is stored on the revision - the officer's
  assignment is the record.
- **EC-22 (superseded by Q8: there is no pattern revision to diverge).** A pattern gains revision 5 while a draft records revision 4: the draft does not move, shows the `differs`
  chip, and only the explicit re-take writes r5's slots into the draft.
- **EC-23 (**superseded 2026-12-02** by FR-87 - a template has no window; eligibility is scope + ready).** A template revision's window ends inside a plan's horizon: the event is current only while an occurrence
  date falls inside the window, a plan in force keeps rendering its frozen revision, and a later revision may freeze a
  current one.
- **EC-24 (superseded by Q4: there is no `default` body to fall back to).** A WhatsApp revision's `kind_bodies` has no `starts` entry but the plan has a `starts` slot: the slot
  renders the `default` body, the renderer records that it used `default`, and publish proceeds - a kind with no
  variant falls back to `default`, never across kinds.
- **EC-25 (superseded by R3: a zero-recipient publish still needs a matching template (FR-80)).** A plan has zero recipients and no template assigned at all: publish succeeds, the counts are zero and no
  template is asked for; an officer who typed only spaces into a body is refused `422 template_empty` at save.
- **EC-26.** An officer edits a template while another officer has it open: the second save is refused on the stale
  revision and re-reads, rather than overwriting the new revision.

- **EC-27.** A scope matching zero events: the template saves and lists zero; no event is eligible.
- **EC-28.** A kind with no body for a delivery channel: that channel is `no_template`; a slot with no SMS body
  writes no inbox message and records `inbox_skipped`. The kind is never silently dropped from the preview.
- **EC-29.** A channel gains a recipient after materialisation: the member receives the slot's body on that channel - its own
  override when it has one, otherwise the kind's body; `no_template` only when neither carries a body for it (this is
  not the retired AC-75 outcome).
- **EC-30.** An edit while a materialisation runs: the run keeps the revision it started with.
- **EC-31.** A slot resolving into the past when a revision is made in force: `422 slot_in_past`, naming the kind;
  `announce` at offset 0 is the stated exception.
- **EC-32.** An event no template's scope selects: not matched, so no plan and the caption `No template matches this
event`; a revision answers `422 no_matching_template`.
- **EC-33.** A template archived between eligibility and a revision: `422 template_archived`, and the event stays
  eligible for another template.
- **EC-34.** A duplicate template name: `409 template_name_in_use`, nothing stored.
- **EC-35.** Seventeen slots or a twenty-first removal attempt: the cap disables the editor's controls, and a save that
  still carries 21 is refused, naming the count.
- **EC-36.** A plan whose template is archived and then edited: the plan keeps rendering its frozen revision; only an
  explicit Re-freeze adopts the newer ready one.
- **EC-37.** A template whose newest revision is a draft and whose previous revision is ready: a new materialisation
  freezes the **ready** revision, the draft is ignored, and the plan page names no "newer revision" to take.
- **EC-38.** **Publish** is called on a template that has never been published: the head draft becomes ready and the
  template is offered from then on; called again, it answers idempotent `200` and writes no revision.
- **EC-39.** A re-freeze on a template with a newer draft and no newer ready revision: `409 no_newer_revision`; on a
  template with no ready revision at all: `422 template_not_ready`. Neither moves an instance.
- **EC-40.** An officer clears one body and saves: `422 template_empty` names that kind and channel. An unrelated field
  saves; publish then runs the completeness check across the whole revision.
- **EC-41.** A `tag` target is authored before the tag round lands: the target cannot be picked, and the other five
  targets save and match normally.
- **EC-42.** An officer reaches the 20th slot or drags an offset past ±14 days: the editor disables the control and
  explains the bound, rather than accepting it and letting save refuse.
- **EC-43.** An officer suppresses the `reminder` kind while a reminder instance is `pending`: the instance is
  cancelled with `suppressed`, the inbox row is not written, and the already-sent announcement stands.
- **EC-44.** An officer suppresses SMS to cut cost, then reverses it ten minutes before a due instance: the reversal
  is a revocation, the instance's deliveries are created normally, and the section records both the suppression and
  the revocation with their actors.
- **EC-45.** An event's plan is re-frozen while a suppression is live: a **kind** or **channel** suppression still
  applies, and a **slot** suppression follows its kind and position into the new schedule; when the new revision has
  no slot at that position the row is inert and the section says so, rather than silently suppressing a different
  slot.
- **EC-46.** A draft event is activated with no offerable match: the publish is refused, the event stays draft and no
  plan row exists; the officer publishes the template's revision (or fixes the scope) and activates again, and that
  activation opens revision 1. The series unarchive door takes the same match refusals and the same acknowledgement
  rule, and a refusal leaves the series archived with no plan row; but where the fault is a **series with no future
  occurrence**, the unarchive **holds** instead of refusing - it succeeds, writes no plan row and reads **Held** with
  `event_has_no_future_occurrence` (EC-47), because a refusal would roll it back into a permanent deadlock.
- **EC-47.** An active event with no plan row - a legacy event published before the opening existed, or one whose held
  structural fault has since been corrected - reads **Waiting**: `Matches «X» - not ready yet` while no head is ready,
  and `Matches «X» - ready to open` once one is. It does not clear to **Covered** on that readiness change, because no
  plan revision exists, and nothing opens; officer Revise (or Cancel then Revise) is the only opener, and no occurrence
  catches up. A series unarchived with **no future occurrence** is the held case, not this one: it reads **Held** with
  `event_has_no_future_occurrence`, because no opening may open a plan on that fact; once the daily generate yields a
  future occurrence (it expands only `active` events), it becomes **Waiting** with `Matches «X» - ready to open` and
  officer Revise opens the plan - the same no-plan, no-catch-up rule.
- **EC-48.** An active event with a plan revision in force is published again after `return-to-draft`: the cancelled
  revision stays cancelled, the activation opens nothing, coverage reads **Cancelled**, and officer Revise makes the
  next revision - a publish never resurrects a cancelled plan.
- **EC-49.** A publish succeeds held because two slots resolve to one instant: the event is active with no plan row,
  the card reads **Held** and names the collision, and the officer's correction is to publish the template's schedule
  fix and then Revise - nothing opens automatically when the template changes.

## Testing Decisions

- **What makes a good test here.** Assert external behaviour: the API response, the persisted rows, the rendered
  string, the computed count, the provider call that did or did not happen. The fake providers count calls and capture
  `{ to, subject, html, text, mediaUrl, template, attachments }`, so "no SMS was sent" is a fact.
- **Domain, `tests/domain/notification-slots.test.ts` and `tests/unit/notification-renderer.test.ts`.** Anchors,
  offsets to the fortnight bound, the 20-slot cap, `events.timezone` resolution, past-slot refusal, duplicate
  resolution, the slot-less notice instance, the 90-day horizon and the 366 cap; variable substitution and escaping, the
  positional names' counting frame and schedule basis, SMS encoding and segments, USSD screen pagination, variable
  rendering (`flierImage`'s alone rule and the `flierUrl` short form).
- **Domain, `tests/domain/notification-templates.test.ts`.** The library's immutability (`revision + 1` written as a
  draft, no update, no delete), the readiness states (`draft | ready | superseded`, publish idempotence, newest ready
  frozen, a draft ignored, `409 no_newer_revision` and `422 template_not_ready`), scope include and exclude with no
  includes meaning global, the six target predicates (`audience` intersection, `venueType`'s closed set, `weekday` over
  occurrence dates, `tag`), the three validation points with `no_content`, `template_empty` and
  `template_schedule_empty`, the validator's three call sites (`body_not_allowed` naming the node,
  `unknown_variable`), content by kind and channel, the WhatsApp
  allowlist, and plain-text generation versus an edited alternative.
- **API library, `tests/api/notification-templates.test.ts`.** Create, edit, **publish**, archive, `422 template_archived`
  on a new revision, `422 template_not_ready`, name uniqueness across the library, the matching-event list, the
  Applies to editor, and the preview's `sampleEventId`.
- **API plans, `tests/api/notification-plans.test.ts`.** The plan read, a revision made in force, `409
event_not_active`, slot validation, the frozen pointer, idempotency, a re-freeze that moves no instance, cancel, the
  change notice, and revision freezing.
- **API queue, `tests/api/notification-queue.test.ts`.** Seed a due instance, run the worker handler on PGlite, and
  assert inbox rows, the skip precedence, provider calls, the singleton-key idempotency, the dead letter after five
  attempts, and the schedule rewrite's cancellation.
- **API preferences, `tests/api/notification-preferences.test.ts`.** Cadence, expiring mutes, officer-set blocks with
  the confirmation notice, the audit rows, and expiry at delivery time (freeze the clock).
- **API inbox, `tests/api/notification-inbox.test.ts`.** `no-store`, pending-before-read ordering, the pending
  count, read-once, read-all, and the administrative search over the full history.
- **API flier, `tests/api/notification-flier.test.ts`.** 2 MB cap, magic bytes, the public route outside `/v1`, and
  the same bytes through the `s3` (MinIO or a fake) and `db` adapters.
- **Digest, `tests/api/notification-digest.test.ts`.** One email per failure window, none on a quiet day.
- **USSD, `tests/api/ussd-notifications.test.ts`.** The entry before My Profile, its absence for an anonymous caller,
  the latest three with `0 More`, the duration prompt, the settings toggles, and the audit source `ussd`.
- **DB, `tests/db/event-notifications-migration.test.ts` and `tests/db/schema-drift.test.ts`.** The migration on
  PGlite, the unique indexes, the check constraints, the defaults row, the Drizzle mirror, and `pg-boss doctor` for
  the vendored schema.
- **UI, `ui/src/pages/NotificationPlanPage.dom.test.tsx`, `ui/src/components/RichTextEditor.dom.test.tsx` and
  `ui/src/pages/MemberNotificationsTab.dom.test.tsx`.** The plan page's states, its history disclosure and its Revise confirmation, the channel
  tabs, the TipTap toolbar's structured output, the variable palette, the live preview, the notice composer, the digest
  settings, the block dialog with its duration, and the absence of client HTML in the request.
- **End to end, `ui/e2e/notifications.spec.ts`.** One revise-to-inbox path with the fake provider and one axe pass
  over the plan page and the member settings.
- The queue test is the one that must fail before the feature and pass after; a suite that runs zero tests is a
  failure (AGENTS §8).

## Out of Scope

- **A native mobile app or public member web portal.** ~~The inbox API is designed for it; the client is not built.~~
  **Superseded 2026-12-26** by `documents/specs/member-registrations-mobile.md` (owner-approved 2026-12-26),
  which specifies the native mobile app; a public member web portal beyond that app is not built.
- **Push notifications** (APNs/FCM/Web Push). **Superseded 2026-12-26** by
  `documents/specs/member-registrations-mobile.md` (owner-approved 2026-12-26): push for event notifications is a
  normal `push` delivery channel in this fan-out pipeline — same templates, audience resolution, skip precedence,
  pg-boss retry/dead-letter and delivery log; the inbox stays the system of record; the payload is a content-free
  nudge; transport is direct FCM (Android) and APNs (iOS) behind a server-side `PushSender` port; device tokens are
  session-scoped; event/period mutes (including narrowed kinds), cadence and `push` channel blocks in
  `member_channel_blocks` apply, with no guardian fallback (the member's own registered devices only,
  `skipped/no_contact` when none). Permitted-when-ready,
  not R1-committed; production push stays disabled until provider terms and the §16 Lane-A approval of the mobile
  packages are recorded.
- **Two-way replies, inbound WhatsApp/SMS, delivery receipts and provider webhooks.** A provider 2xx is the delivery
  fact.
- **A/B testing, send-time optimisation and per-member personalisation beyond the closed variable set.** The
  template library itself is in v1 (N-7).
- **User-defined named variables per event or church.** v1 ships the closed global set behind FR-14's registry seam;
  the owner's deferred feature, including `officePhone`, is in `documents/backlog.md`.
- **A scheduled format switch, a real-member preview sample, and a media library outside a plan.** They are deferred
  to `documents/backlog.md`. A plan's own **design set** is not a library: one `default` plus per-slot designs on the
  plan revision is the poster's only home (FR-22). **Animated media is not deferred but refused**: a GIF, an animated
  WebP or an APNG is refused at upload and never converted (N-9, settled 2026-11-30).
- **A separate approver or per-officer permission for revising.**
- **Image resizing, cropping, CDN transforms or signed upload URLs.** The flier is stored and served as uploaded.
- **A permanent mute and a global "all notifications off" switch.** Mutes and blocks always expire.
- **Unifying the pledge `reminders` table or birthday wishes with this pipeline.**
- **A public, signed email-preferences page.**
- **WhatsApp template submission and approval automation.**
- **Member-to-member or ministry-leader messaging.**

## Sibling specs this round must amend

This spec changes behaviour that other specs already define. They are named here so the build round amends them in the
same change, rather than leaving two texts that disagree (AGENTS.md §1).

- **`member-registrations-event-periods.md`** — its schedule guard is status-blind and answers `409 recurrence_locked`;
  FR-39 now locks the schedule of an `active` event and answers `409 event_locked`. The later text must name the
  notifications lock, or the guard must be retired in its favour.
- **`member-registrations-ui.md`** — FR-42e and AC-62 give the activity detail its write verbs; they gain
  **Publish**, **Return to draft** and the Notifications panel, and the 2026-11-23 "archived is terminal" ruling is
  untouched by this round. Its navigation map gains the **Notifications** top-level item, immediately after **Events**,
  with the **Templates · Deliveries · Plans · Mutes & blocks · Reasons · Defaults** submenu and the event plan route
  `#/events/:id/notifications`, the template editor, and the Admin defaults page FR-31 now owns as the
  **only** defaults editor; the Events submenu loses its Notifications item. Its route map also moves flier authoring
  to the plan route (`#/events/:id/notifications`) and lists no flier under Templates (the 2026-12-11 realignment).
  Its preview surface renders one slot × one channel at a time with a slot chooser and a sandboxed iframe for the email
  block, and its Variables reference lists `flierUrl` and `flierImage` (the 2026-12-12 amendment).
- **`member-registrations-api.md`** — the route list gains the template reads and writes, the template **publish**
  route, the plan, preferences, inbox,
  flier, search, retry, bulk-retry and replay routes, the `delivery_not_retryable`, `replay_not_valid`,
  `batch_too_large`, `template_archived`, `template_not_ready`, `template_schedule_empty`, `body_not_allowed`,
  `slot_override_invalid`, `inbox_without_sms` and
  `template_empty` codes, and `/fliers/{token}` sits
  outside `/v1` with `/ussd/*`. It also retires the template flier trio and gains the plan's design verb, its reach read
  and the plan-scoped preview (the 2026-12-11 realignment); with the preview amendment it carries `html` on the
  template and plan-scoped preview blocks, `422 flier_variable_not_alone`, and the short public `GET /f/{token}` route
  outside `/v1`. Its `GET`/`PUT /v1/notification-defaults` entries keep `slots` as the standard schedule
  preset and lose `standardSlotPatternId`; the error list gains `template_name_in_use` and
  `acknowledgement_required`, and the pattern codes retire. Its activation entry must also carry the publish opening
  (FR-98): the `422 no_matching_template`, `422 template_not_ready`, `422 template_ambiguous`,
  `422 event_has_no_future_occurrence` and `422 acknowledgement_required` refusals, the optional `templateId` pick, the
  typed `acknowledgement` and the opened-plan summary on the response, with the Revise route's added
  `422 event_has_no_future_occurrence`. Its `PUT /v1/series/{id}` entry carries the same opening for the unarchive save:
  `templateId` and `acknowledgement` flat beside `archived`, read only on the `archived -> active` save, the nullable
  `openedPlan` summary, the same refusal codes, and the hold with `event_has_no_future_occurrence` (FR-98).
- **`member-registrations-ussd.md`** — the identified menu gains Notifications before My Profile, and the display
  glossary gains the `menu.notifications` and `notifications.*` keys that its completeness test requires, and its
  `pageSize` map gains the inbox list (5 at 182, 3 at Nalo's 120).
- **`member-registrations-event-audience.md`** — A-6 names the refusal for an archived audience on `PATCH`; the locked
  event now refuses that write earlier, with `409 event_locked`. Its audience predicate is also the **`audience` scope
  target's** matching rule (FR-89), so the two texts must define one intersection.
- **`member-registrations-events-offerings.md`** — the event form gains the optional **tag** field and the event carries
  many tags (FR-89). The tag entity itself is a **separate round with its own migration gate**, which the owner must
  name; its catalogue (case-insensitive unique name, create-from-picker, Admin rename and archive, officer-side only)
  belongs to that round, not this one.

## Appendix: what the reshape changed

Every source item the template-first reshape touches, and where. An item not named here carries unchanged.

| Source item                                                          | Disposition                            | Where it now lives                                                                                                       |
| -------------------------------------------------------------------- | -------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ |
| Solution, Vocabulary                                                 | rewritten                              | the template-first model in the notification vocabulary; an event is published, a notification is revised                |
| N-1                                                                  | amended                                | the event is published; the notification is revised; the lock, the mark and `return-to-draft` carry                      |
| N-2                                                                  | amended                                | anchors, caps, horizon and change notice carry; the pattern record and its provenance retire (FR-56)                     |
| N-3                                                                  | amended                                | one frozen `(template_id, template_revision)` replaces the per-channel assignments; the draft ETag retires               |
| N-4                                                                  | amended, then superseded on 2026-12-02 | recipients are the **event's own audience** (FR-86); the template no longer names one                                    |
| N-6                                                                  | amended                                | the inbox receives every instance **whose slot carries an SMS body**, which it inherits (FR-70, FR-84)                   |
| N-7                                                                  | superseded                             | the template-first model (N-15); `default`, `body_key` and the four per-channel records retire                           |
| N-9                                                                  | amended                                | the flier hangs off the template revision                                                                                |
| N-12                                                                 | amended                                | the library lists templates only; the plan page has three states                                                         |
| N-13                                                                 | amended                                | the digest gains the "inbox not written" line, but still sends only for a failure                                        |
| N-14                                                                 | superseded                             | the rewrite in `0040`/`0041`, with no backfill; the endpoint table marks each retired row in place                       |
| FR-3, FR-4                                                           | rewritten                              | slots come from the frozen template revision; no pattern provenance or resolve-into-the-draft                            |
| FR-7, FR-9                                                           | rewritten                              | the inbox exception is a slot with no SMS body; `no_template` is a missing kind body                                     |
| FR-12                                                                | amended                                | one frozen pair, not one assignment per channel (FR-12)                                                                  |
| FR-13                                                                | amended                                | render the slot's own body when it has an override, otherwise the kind's body; no `default` fallback                     |
| FR-16                                                                | rewritten                              | the preview is per slot per content channel, with no `body_key` variant                                                  |
| FR-17                                                                | rewritten                              | making a revision in force; no draft token, pattern revision or moved-instant confirmation                               |
| FR-19                                                                | rewritten                              | a change notice sends; it carries no per-kind content                                                                    |
| FR-22                                                                | amended                                | the flier is per template revision                                                                                       |
| FR-31                                                                | amended                                | the standard is a preset, not a pointer (FR-31)                                                                          |
| FR-33                                                                | amended                                | the digest trigger is unchanged; inbox-skipped alone sends nothing                                                       |
| FR-39                                                                | amended                                | the lock carries; revising is the materialisation act                                                                    |
| FR-49                                                                | amended                                | templates only in the library; the plan page is a status page with three states                                          |
| FR-54                                                                | superseded                             | one record per template, name unique across the library (FR-64)                                                          |
| FR-55                                                                | superseded                             | the scope selects (FR-65); **no window** - eligibility is scope + ready (FR-87)                                          |
| FR-56                                                                | superseded                             | no slot-pattern record (FR-56)                                                                                           |
| FR-57                                                                | amended                                | budgets are per kind and channel; no `default` to hold a body to                                                         |
| FR-58                                                                | amended                                | zero recipients does not excuse a missing template (FR-80)                                                               |
| FR-60                                                                | superseded                             | the changed-revision diff and its acknowledgement retire; re-freeze only (FR-82)                                         |
| FR-62, FR-63                                                         | amended                                | WhatsApp content per kind on the channel; re-freeze the frozen template on a plan in force                               |
| FR-79, FR-85                                                         | amended                                | a revision names its template; a wrong pick is Cancel then Revise                                                        |
| AC-16, AC-58, AC-59, AC-60, AC-61, AC-66, AC-73, AC-74, AC-76, AC-77 | superseded                             | each is marked in place and replaced by AC-79-AC-92                                                                      |
| AC-40                                                                | amended                                | the standard preset pre-selects the template's schedule; nothing is authored on the plan                                 |
| AC-43                                                                | amended                                | no matching template is `422 no_matching_template`; several without a pick is `422 template_ambiguous`                   |
| AC-52                                                                | amended                                | the summary card names the frozen template and plan revision, with no authoring controls                                 |
| AC-62, AC-65, AC-70, AC-75, AC-78                                    | amended / superseded                   | marked in place; AC-62's warn-and-revise, AC-65's "no template required", AC-70's diff and AC-75's skip retire           |
| AC-92                                                                | new                                    | the plan page's three states, verbs and refusals                                                                         |
| EC-21, EC-22, EC-24, EC-25                                           | superseded                             | marked in place (Q3, Q8, Q4, R3)                                                                                         |
| EC-23                                                                | superseded on 2026-12-02               | there is no window, so nothing stops being current; a template gains or loses eligibility by scope and readiness (FR-87) |

The superseded items are **marked in place** rather than deleted, so a reader who lands on an old criterion sees the
replacement instead of a silently vanished rule.

### Appendix: what the 2026-12-02 second amendment changed

| Source item         | Disposition | Where it now lives                                                                                                                                                                                                                  |
| ------------------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR-70               | amended     | the first slot of a kind owns its content; a later slot inherits and may own its own body, which copies and stands alone; the inbox inherits the slot's SMS unless customised; **Revert to inherited**; the revise-anchored instant |
| FR-7, FR-84, AC-90  | amended     | the inbox-less case is **a slot with no SMS body**, not a kind with no `ussd` body; the SMS channel then reports `no_template`                                                                                                      |
| FR-16, FR-78, AC-85 | amended     | the preview is **one block per slot per content channel**, so an owned body is previewed as itself                                                                                                                                  |
| FR-54, N-14         | amended     | `content` gains a per-slot override keyed by slot id; the first slot of a kind cannot carry one                                                                                                                                     |
| FR-89, AC-95        | amended     | the two Applies-to verbs sit together beside the list, in the section head row                                                                                                                                                      |
| AC-96               | amended     | a revision-anchored slot reads "resolves at the revise instant" instead of a fabricated time                                                                                                                                        |

### Appendix: what the 2026-12-02 kinds-and-readiness amendment changed

The rows above describe the reshape as the owner approved it earlier the same day. This second table records the
settled amendment that followed; where the two overlap, this one is authoritative.

| Source item                                                                        | Disposition         | Where it now lives                                                                                              |
| ---------------------------------------------------------------------------------- | ------------------- | --------------------------------------------------------------------------------------------------------------- |
| Solution, Vocabulary                                                               | rewritten           | no validity window and no template audience; readiness and Applies to; the Scope/Applies-to mapping noted once  |
| N-2                                                                                | amended             | the offset carries the timing, in words (FR-70)                                                                 |
| N-3, N-4                                                                           | amended / rewritten | the plan keeps its frozen revision (N-3); recipients are the event's own audience (N-4, FR-86)                  |
| N-7                                                                                | amended             | the effective-date bullet replaced by readiness; the scope gains the six targets                                |
| N-14                                                                               | amended             | `state`/`published_at` replace `effective_from`/`effective_to`/`audience_id`; the endpoint table gains publish  |
| N-15                                                                               | amended             | readiness, the newest ready, the three captions                                                                 |
| FR-6, FR-39                                                                        | amended             | recipients are the event's own; tags stay editable on a published event                                         |
| FR-54, FR-55, FR-63, FR-65, FR-66, FR-71, FR-72, FR-76, FR-77, FR-79, FR-80, FR-82 | amended             | readiness, the six targets, the three validation points, the three captions, both re-freeze refusals            |
| FR-73                                                                              | superseded          | FR-86 (the event's own audience)                                                                                |
| FR-74                                                                              | superseded          | FR-87 (scope + ready, no effective dates)                                                                       |
| AC-62, AC-86                                                                       | superseded          | marked in place; FR-87 and FR-86                                                                                |
| AC-80, AC-81, AC-82, AC-84, AC-89, AC-92                                           | amended             | the split, the Applies to clause, the event audience, the readiness refusals, the three captions                |
| EC-23                                                                              | superseded          | marked in place (FR-87)                                                                                         |
| EC-32, EC-35, EC-36                                                                | amended             | a scope miss; the cap disables the controls; re-freeze takes the newer ready                                    |
| FR-86, FR-87, FR-88, FR-89                                                         | new                 | the event audience, readiness, the three validation points, the Applies to targets                              |
| AC-93, AC-94, AC-95, AC-96                                                         | new                 | readiness, the three validation points, the Applies to targets, the offset in words                             |
| EC-37-EC-42                                                                        | new                 | readiness, publish idempotence, both re-freeze refusals, the touched-body split, the tag deferral, the controls |

### Appendix: what the 2026-12-03 occurrence-cancellation amendment changed

| Source item             | Disposition | Where it now lives                                                                                                  |
| ----------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------- |
| FR-5, FR-7, FR-9, FR-18 | amended     | a cancellation stops the date's pending instances; inbox rows are kept; `occurrence_cancelled` heads the skip order |
| FR-96                   | new         | the sweep: every kind, `pending` only, the note copied as the reason, later revisions materialise nothing           |
| EC-2                    | replaced    | the per-state rule, not the `starts`-only sentence                                                                  |
| N-12                    | amended     | the plan page keeps cancelled rows; the banner becomes one rail line (2026-12-03, AC-104)                           |
| AC-102-AC-104           | new         | the sweep, a revision after a cancellation, the silent date                                                         |

### Appendix: what the 2026-12-03 change-kind amendment changed (superseded the same day by the per-event-notice amendment below)

| Source item                | Disposition | Where it now lives                                                                                              |
| -------------------------- | ----------- | --------------------------------------------------------------------------------------------------------------- |
| FR-19, FR-83               | superseded  | the notice is the slot-less `change` kind, triggered on demand (FR-95)                                          |
| FR-95                      | new         | the change kind: slot-less, triggered, reason prefilled from the occurrence note, cadence never suppresses it   |
| FR-54, FR-68, FR-76, FR-88 | amended     | `change` in the content map; slot-less content; no schedule row; a revision with no change body still publishes |
| FR-32                      | amended     | Deliveries gains a kind filter                                                                                  |
| FR-94                      | amended     | the channel axis covers a notice; the kind and slot axes never do                                               |
| AC-13, AC-88               | rewritten   | a triggered notice; append-only; no instance moves                                                              |
| AC-92                      | rewritten   | the right rail, no Frozen-pair panel, history as a disclosure, Revise as a verb and one confirmation            |

### Appendix: what the 2026-12-03 per-event-notice amendment changed

It reverses the same day's change-kind amendment: the notice is authored again, per date, and `change` is not a content
kind.

| Source item                                     | Disposition | Where it now lives                                                                                                             |
| ----------------------------------------------- | ----------- | ------------------------------------------------------------------------------------------------------------------------------ |
| FR-19, FR-83                                    | rewritten   | the notice is authored per date; composed from a reason or from scratch, one body inherited by SMS and the inbox               |
| FR-95                                           | withdrawn   | `change` is not a content kind; the slot-less **instance** kind survives                                                       |
| FR-10, FR-54, FR-67, FR-68, FR-70, FR-88, FR-94 | amended     | `change` leaves the content map and the clauses that spoke the old model; a revision carrying one is `422 body_not_allowed`    |
| FR-96                                           | rewritten   | the `occurrence_date` sweep, the `fanning_out` stamp, the idempotent cancel and `409 use_occurrence_cancel`                    |
| N-2, N-7, N-14, N-15, Vocabulary                | amended     | no slot and no content kind; the notice's record, the instance read and the reason catalogue                                   |
| AC-5, AC-13, AC-88, AC-92                       | rewritten   | a per-date notice, not a trigger                                                                                               |
| AC-104                                          | rewritten   | one rail line, not a banner, and a separate cancelled-count line                                                               |
| Gates                                           | replaced    | the notice migration **supersedes** `notifications-change-kind`, plus the composer and events wire gates and the reason editor |

### Appendix: what the 2026-12-02 plan-home amendment changed

| Source item | Disposition | Where it now lives                                                                                                                  |
| ----------- | ----------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| FR-49       | amended     | the plan page is an Events route: Events active, event breadcrumb, no Notifications sub-nav, a template link and the ownership line |
| AC-52       | amended     | the card link is its only control; **Not notified yet** with the status as the reason                                               |
| AC-71       | amended     | the plan page is not a Notifications route; the precondition reads "any Notifications route"                                        |
| AC-92       | amended     | the same chrome, the frozen-template link and the ownership line                                                                    |
| N-12        | amended     | the shell renders the sub-nav on Notifications routes only; the plan is an Events route                                             |

### Appendix: what the 2026-12-02 send-suppression amendment changed

| Source item         | Disposition | Where it now lives                                                                                 |
| ------------------- | ----------- | -------------------------------------------------------------------------------------------------- |
| Vocabulary          | amended     | **Suppression**: live, per event, never frozen, revoked not deleted                                |
| FR-9, AC-3          | amended     | `event_suppressed` first; the instance is cancelled before a delivery exists                       |
| FR-16               | amended     | the excluded counts name `event_suppressed`                                                        |
| FR-52, FR-53        | amended     | replay and retry refuse a suppressed channel, kind or slot                                         |
| AC-52, AC-92        | amended     | one summary line on the event card; the **Send controls** section on the plan page                 |
| FR-90-FR-94         | new         | the control, each axis, work in flight, the readouts, the change notice                            |
| AC-97-AC-101        | new         | a whole kind, one slot, channels with the inbox kept, live effect, precedence                      |
| EC-43-EC-45         | new         | a pending reminder, a reversal, a re-freeze under suppression                                      |
| FR-7                | amended     | a kind or slot suppression cancels the instance before fan-out, so no inbox row is written (FR-91) |
| FR-19, FR-83, AC-13 | amended     | the change notice obeys a channel suppression and is never kind- or slot-suppressed                |
| AC-100              | amended     | `due` is tested beside `sending` and `sent`                                                        |

## Gates

Under AGENTS.md §17 these are **hard gates**: they park for the owner unless the owner names _that round_ and the gate.
Approving this spec is not that authorisation, and this section says so plainly rather than leaving it implied.

- **A migration and a wire contract - the reason `about`.** This round builds **two** gates, and the owner must name
  **this round and both**: the migration `0039_notification_change_reasons_about` (the `about` column, its named
  check `notification_change_reasons_about_check` and the `date` backfill by the default) and the wire contract
  (`about` on `NotificationChangeReason` and `NotificationChangeReasonInput`, the `422 about_invalid` code, and
  `openapi.json` regenerated from the schemas). A go that names one without the other is not authorisation.
- **A migration** - `0040_notification_templates_first` (the library: records, revisions, **readiness**, scope,
  schedule and kind -> content channel) and `0041_notification_plan_materialised` (the plan pointer,
  `inbox_skipped`, the widened `skip_reason`, the widened slot offset check, and the **destructive** drop of the
  landed plan-scoped `notification_templates` and every local plan row, deleted in dependency order and including
  `notification_change_notices`). The drop is an AGENTS §5 exception for local authoring that never shipped, and the
  round doc records it. The build round **must name this migration gate** under §17.
- **A migration, a wire contract and a deleted public route - the flier realignment (2026-12-11).** The owner named
  **all three** for that round: the **migration** `0043_notification_flier_plan_scoped`, which nulls the template
  columns on `event_fliers` and drops their uniqueness, keys the design rows to `(plan_id, revision, design_key)` and
  adds the instance design reference - **replacing** the template-side keying `0040`/`0041` landed - the **wire
  contract** (the plan read's per-revision design sets and per-slot resolution, the design verb and its delete-by-key,
  the reach read, the plan-scoped preview and `422 design_slot_not_scheduled`), and the **deleted public route** - the
  `PUT`/`GET`/`DELETE /v1/notification-templates/{id}/flier` trio. `GET /fliers/{token}` is explicitly **unchanged**
  and is not part of this authorisation. Naming one or two of the three is not authorisation for the round.
- **A wire contract - the preview block gains `html`.** The preview block - the template preview and the plan-scoped
  preview, which share one block shape - carries the server-escaped, substituted HTML for an email block, beside the
  SMS render with its segment count, the USSD screens, and the WhatsApp name, ordered parameters and header, so the
  client draws one slot × one channel exactly as it will send. **The owner named this gate on 2026-12-12 for the
  preview-fidelity round**; the same named wire contract covers the short public `GET /f/{token}` route (N-9), which
  adds no second gate. Approving this spec is not that authorisation.
- **A migration - send suppressions.** `event_notification_suppressions` (event id, axis, kind or slot or
  channel, note, author and instant, revocation) and the widened `skip_reason` and instance status. It is a hard gate
  under AGENTS 17: the round **must name** it.
- **A migration - occurrence cancellation.** **Folded into the per-event change notice migration below**, which carries
  the instance's `cancellation_code`, `cancellation_reason`, `cancelled_at` and `cancelled_by`; it is not a separate
  gate.
- **A migration - the per-event change notice.** It **supersedes** the pending `notifications-change-kind` migration:
  the notice's `occurrence_date`, `occurrence_id`, `draft_id`, `reason_id`, `reason_sent`, `title` and per-channel
  documents; the instance's `change_notice_id` (the notice link), `cancellation_code`, `cancellation_reason`,
  `cancelled_at` and `cancelled_by`; the widened
  `skip_reason` for `occurrence_cancelled`; the `notification_change_reasons` table; the revision cancel stamp and its `cancel_reason`; and
  `notification_defaults.change_whatsapp`. It is a hard gate under §17: the round **must name** it, and naming the
  superseded migration does not authorise this one.
- **A wire contract - occurrence cancellation.** The plan read exposes each instance's occurrence and its
  cancellation reason, and the skip set gains `occurrence_cancelled`.
- **A wire contract - the notice composer.** The draft write with its `composeEtag` and the rendered document it
  returns, the send write carrying the document back beside its timing and draft id, and the instance read's
  `cancellation_code`, `cancellation_reason` and `noticeId`.
- **A wire contract - the events cancels.** The occurrence cancel's idempotent `200` on the same trimmed note and its
  `409` on a different one, and the recurrence-exception route's `409 use_occurrence_cancel`.
- **A wire contract - send suppressions.** The three routes above, the `event_suppressed` reason and the cancelled
  instance with its reason. The round **must name** this gate too; approving this spec is not that authorisation.
- **A migration - the tag entity.** FR-89's `tag` target needs a catalogue that does not exist. It is a **separate
  round with its own migration gate**, and the owner **must name that gate** before the round builds; it is not covered
  by approving this spec, and the five other Applies to targets ship without it.
- **A second wire contract - templates.** The library reads and writes, the **`POST /v1/notification-templates/{id}/publish`
  route and the revision state enum `draft | ready | superseded`**, the Applies to editor with its six target types and
  the matching-event list form their own contract behind the plan's, because a UI track cannot build an editor against a
  shape that is still moving. That route is a wire change, so it parks under §17 like the plan's.
- **A wire contract - the notification vocabulary.** The three landed shapes the owner named are each a gate:
  `POST /v1/events/{eventId}/notification-plan/revisions` and `409 plan_in_force` replace the old route and the
  result literal (gate 1); the revision status enum becomes `in_force | superseded | cancelled` (gate 2); and the
  `revision` slot anchor replaces the retired anchor value in the wire enum and the fixture sites (gate 3).
- **A wire contract** — the plan's frozen template revision, its re-freeze, its **design set** and the plan-scoped
  preview, the preference, inbox, search, retry, bulk-retry and replay routes, the summary, cross-event deliveries,
  live preferences and on-demand digest, and the two event transitions.
- **A wire contract - publishing opens the plan (2026-12-14).** No migration and no deleted route: the **activation
  route** (`PATCH /v1/events/{eventId}`) gains the publish-opening refusals (`422 no_matching_template`,
  `422 template_not_ready`, `422 template_ambiguous`, `422 event_has_no_future_occurrence`,
  `422 acknowledgement_required`), the optional `templateId` pick and the typed `acknowledgement`, and the
  **opened-plan summary** on its response; the Revise route gains `422 event_has_no_future_occurrence` and the same
  `422 acknowledgement_required` rule; and the plan
  read serves the derived **coverage** state with its held reason (FR-99). **Extended in writing (grill round 2):** the
  same gate covers the series **unarchive** door - `templateId` and the typed `acknowledgement` on `UpdateSeries`, read
  only on the `archived -> active` save, the nullable `openedPlan` summary on its response, and the
  `event_has_no_future_occurrence` held reason - with no migration added. The build round **must name this gate** under
  §17. Approving this spec is not that authorisation.
- **A UI surface - the reason editor.** Reasons get their own surface under Notifications - **a dialog
  opened over the Reasons list, reusing the composer's shell** (head, vertical left rail, pane, foot)
  and reached by `New reason` and the row menu - with its own drawing and mock-claim; it is not the
  Admin defaults editor (FR-31, FR-83). It is not a page of its own (owner, 2026-12-05).
- **A behavioural re-approval** — N-7's closed node set changes: the variable atom and `image` leave, the
  positional and date names join in this amendment, and the per-kind bodies replace `whatsapp_kinds`. The node set is
  part of the approved text, so the owner must re-approve this amendment before the build continues (AGENTS.md §2).
- **A new unauthenticated surface** — `GET /fliers/{token}`, outside `/v1`.
- **Security-adjacent** — the queue library installing its own schema under the one-tracked-runner rule (§12), handled
  by the vendored DDL in N-8 but still a gate.

## Decided

The owner's answers to the first frontier, 2026-11-25. Each is written into the text above.

These are recorded in the words of the day. The 2026-12-02 vocabulary amendment supersedes the notification sense of
"publish" here and in the round records that follow: read "publish" and "published plan" as "revise" and "a revision in
force". The event's own publication and an offering's terms keep their words.

| #                              | Decision                                                                                                                                                                                                | Where        |
| ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 1 (**superseded 2026-12-14**)  | Publication is a separate plan; activation never sends                                                                                                                                                  | N-1          |
| 2                              | One plan per event; a second announcement is a revision                                                                                                                                                 | N-1, N-3     |
| 3                              | Not opt-in. Members opt out for a stated duration — 30 days, 90 days or a year — and the inbox is still written                                                                                         | N-6, N-10    |
| 4                              | A plan may be dense (daily run-up, every 3 days); the member opts out of that frequency with `essential` (**historical**: superseded by the 2026-12-10 retirement — no member surface sets the cadence) | N-6          |
| 5                              | Period mutes use a text scope id; the mute covers the definition for its duration                                                                                                                       | N-10         |
| 6                              | A channel block may be set by the member in USSD or by an officer, is confirmed by a notice, and expires after 30/90/365 days                                                                           | N-10         |
| 7                              | Reachability, not age, picks the destination; a member who cannot authenticate has no inbox row                                                                                                         | N-4          |
| 8                              | A **change notice** ships in v1 for cancellation and venue changes; it is its own record, not a slot kind                                                                                               | N-2, N-14    |
| 9                              | Instances key on `occurrence_id`; slots are revision-keyed; a schedule rewrite reconciles them                                                                                                          | N-3, N-14    |
| 10                             | Email, SMS and WhatsApp all ship; WhatsApp is an approved template plus values                                                                                                                          | N-7          |
| 11 (**superseded 2026-12-12**) | Fliers are attached images in a swappable S3 store (MinIO locally, R2 hosted), served outside `/v1`, attached in email and **shown as the WhatsApp template header**                                    | N-7, N-9     |
| 12                             | Only aggregate mute counts on the event; the named list stays on the member record                                                                                                                      | N-12         |
| 13                             | Purge deletes settings, mutes, blocks and inbox rows and nulls the member id on preference events                                                                                                       | N-10         |
| 14                             | pg-boss, local-first, with the backend following the driver so the vendor stays swappable                                                                                                               | N-8          |
| 15                             | A member moves a notification from pending to read (LinkedIn-style); nothing is deleted, and advanced search covers every message                                                                       | N-10, N-12   |
| 16                             | A compiled failed-send digest is emailed to an officer address held in settings                                                                                                                         | N-13         |
| 17                             | Notifications sits immediately before My Profile in the USSD menu                                                                                                                                       | N-11         |
| 18                             | Cadence has three values — `all`, `essential`, `minimal` — evaluated per occurrence                                                                                                                     | N-6          |
| 19                             | A period mute covers every event whose `period_id` is that period, now and later, for the stated duration                                                                                               | N-10         |
| 20                             | A mute expires silently; the end date is shown wherever the mute is listed                                                                                                                              | N-10         |
| 21                             | pg-boss's DDL is vendored as a tracked migration, run with `migrate: false`, with `pg-boss doctor` as the drift check                                                                                   | N-8          |
| 22                             | `s3` (MinIO) in Compose by default, `db` when `FLIER_STORE` is unset                                                                                                                                    | N-9          |
| 23                             | One failed-send digest a day at a fixed hour, only on a day with a failure, to one address in settings                                                                                                  | N-13         |
| 24                             | Pending/read replaces removal; `read-all` clears the pending list                                                                                                                                       | N-10         |
| 25                             | The edit lock anchors to the event's own publication (`active`), not the plan: activation takes it out of edit and makes it notification-ready and member-visible                                       | N-1, FR-39   |
| 26                             | The lock covers the record, schedule, audience and venue; plan authoring and single-occurrence cancellation stay available                                                                              | N-1          |
| 27                             | `Return to draft` releases the lock; it refuses while a plan is published, because an active event may have no plan at all                                                                              | N-1, FR-39   |
| 28                             | Archiving and cancelling stay available; a locked banner names the publish time and revision                                                                                                            | N-12         |
| 29                             | The release is audited, records the actor, and leaves the cancelled instances as history                                                                                                                | FR-37, FR-39 |
| 30                             | The officer toggles among three send-time modes — `always`, `window` (08:00-20:00), `daily` (14:00) — choosing precision against the hosting budget                                                     | N-8, FR-40   |
| 31                             | `starts` and `change` bypass a `window`; `daily` batches every kind; hours are wall-clock in `church_timezone`, with multi-zone tenancy deferred to V2                                                  | N-8, FR-40   |
| 32                             | The hosted trigger is a 15-minute cron (~$1/month of database against ~$19 at one minute); the local worker polls continuously because Compose Postgres has no hourly meter                             | N-8, FR-42   |
| 33                             | The cadence is deploy-time and shown read-only; the mode governs delivery times at once, the bill on the next deploy                                                                                    | N-8, FR-41   |
| 34                             | A `starts` slot is refused `409 cadence_too_coarse` when the deployed cadence is coarser than 15 minutes                                                                                                | FR-42        |
| 35                             | `daily` with a `starts` slot is allowed behind a typed acknowledgement naming the resolved instant, **recorded on the revision**                                                                        | FR-46, N-14  |
| 36                             | The pg-boss dashboard is local Compose only, behind basic auth, never in production; requeues go through the audited API                                                                                | FR-43        |
| 37                             | The local stack does not mirror the hosted cadence; lateness is tested with a frozen clock                                                                                                              | AC-37        |

### Send suppressions (2026-12-02, answered)

The owner asked for a per-event officer switch "to block any of these kinds ... Eg. due to sms cost", and answered the
round: Q1, Q3-Q12 as recommended, Q2 agreed with one addition - **a single slot must be suppressible too**, so two
reminders resolving at different times can lose one without losing the other.

| Q   | Decision                                                                                                  | Where        |
| --- | --------------------------------------------------------------------------------------------------------- | ------------ |
| Q1  | Officer-side, per event, called a **suppression**; UI section **Send controls**; church default deferred. | FR-90        |
| Q2  | Two axes plus **slot**: kind, slot, channel; `ussd` not switchable.                                       | FR-90, FR-91 |
| Q3  | Controls live on the plan page; the event card gains one read-only line.                                  | FR-93, AC-52 |
| Q4  | **Live rows**, never copied into a frozen revision.                                                       | FR-90        |
| Q5  | `pending` only: instance `cancelled/suppressed`, delivery `skipped/event_suppressed`.                     | FR-92        |
| Q6  | `event_suppressed` first in FR-9s order.                                                                  | FR-9, AC-3   |
| Q7  | Counts read "0 will send, SMS is off"; preview gains the reason; typed confirmation skipped.              | FR-93        |
| Q8  | Append-only rows with author, instant, note and revocation; any officer; no duration.                     | FR-90        |
| Q9  | Spend/segment ceiling stays deferred.                                                                     | Out of scope |
| Q10 | The amendment set as listed; the frozen-plan line says the freeze is content, not sending.                | FR-92, FR-93 |
| Q11 | **Tier 2**, migration and wire-contract gates named by the owner.                                         | Gates        |
| Q12 | Change notice obeys the channel axis; verification is never suppressed.                                   | FR-94        |

## Round Two (answered)

Owner, 2026-11-25, verbatim: "member can also opt-out in self service. not only officer", "I'll prefer not a link in
whatsapp message to flier, but shown (visible)", "Q19: Eg. opt-out of all events setup with 'communion-week' period
name", "Q24: Can we adopt linkedLn style of removing notifications from pending to read, to keep unread focussed",
"all other as recommended".

What changed:

- **Channel blocks are self-service as well as officer-set.** One table, one audit entry, two sources; a USSD settings
  screen that adds and ends them, and the same confirmation notice either way (N-10, FR-28).
- **WhatsApp shows the flier.** The approved template carries an image header and the provider fetches
  `/fliers/{token}`; no message body carries a URL, and `{{flierUrl}}` is now for email's plain-text alternative only
  (N-7, N-9, FR-13, FR-22).
- **A period mute is definition-wide.** It covers every event whose `period_id` is that period, now and later, for the
  stated duration (N-10).
- **Pending and read, not removed.** A message is pending until `read_at`; a member may mark one read without opening
  it, and `read-all` clears the list. Nothing is deleted, so the administrative search covers the full history rather
  than a hidden subset (N-10, N-12, FR-23, FR-24, FR-34).
- Rounds 18, 20, 21, 22 and 23 taken as recommended: three cadence values, silent expiry, vendored pg-boss DDL with
  `migrate: false` and `doctor` as the drift check, MinIO with the `db` fallback, and one digest a day.

## Round Three (answered)

Owner, 2026-11-25: "published event is out of edit and ready for notification or view by member even when notification
sent", and "all other as recommended".

- **The lock anchors to the event's own publication**, not the plan's: `active` takes the event out of edit, makes it
  notification-ready and member-visible, and sending a notification changes none of that (N-1, FR-39).
- **What it covers, taken as recommended:** the record, schedule, audience and venue answer `409 event_locked`; plan
  authoring stays available (the plan is not the event), and cancelling a single occurrence stays available.
- **What it does not stop, taken as recommended:** the event stays archivable and cancellable, the detail shows a
  locked banner naming the publish time and the revision, and the list shows the lock beside the Announced mark.
- **Q27's answer cannot survive the new anchor.** "Cancelling the plan is the unlock" only works when a plan exists,
  and an `active` event may have no plan at all. That is the single open question left.

## Round Four (answered)

Owner, 2026-11-25: "as recommended". `Return to draft` is the release: an audited
`POST /v1/events/{id}/return-to-draft` returns an active event to draft, refuses `409 plan_published` while a plan is
published, and `Save and activate` republishes with the next notification publish as a new revision. It is written
into N-1, FR-39, AC-32, the route table and EC-17.

**The frontier is empty.** Every question the four rounds raised is answered and recorded, and each answer is written
into the text above rather than only into the round doc. What remains is not a decision: the owner's explicit approval
of this amended spec, then the reviewer seat's pass, then a build round with a mock.

## Round Five (answered)

Owner, 2026-11-25: "Note: Neon doesn't run locally. this doesn't apply to docker compose, right?", "all other as
recommended". The note was correct and is now explicit in the text rather than implied:

- **The cadence is a hosting fact.** Compose polls continuously because its Postgres is a container — always on, no
  hourly meter — while the hosted trigger runs every 15 minutes because a managed database sleeps after five idle
  minutes and a one- or five-minute poll keeps it awake for ~182 CU-hours (~$19/month) against ~$1 (N-8, FR-42).
- **`starts` needs a cadence of 15 minutes or finer**, refused `409 cadence_too_coarse` otherwise (FR-42, AC-36).
- **`daily` with a `starts` slot is allowed behind a typed acknowledgement** naming the resolved instant, recorded on
  the publish.
- **The pg-boss dashboard is local-only**, behind basic auth, absent from production and never linked from the officer
  UI; an operational requeue goes through the audited API retry (FR-43, AC-38).
- **The local stack does not mirror the hosted cadence**; a lateness test freezes the clock (AC-37).

**The frontier is empty.** Every question the five rounds raised is answered and written into the text above rather
than only into the round doc. What remains is not a decision: the owner's explicit approval of this amended spec, then
the reviewer seat's pass, then a build round with a mock.

## Further Notes

### The scheduler research

Facts checked on 2026-11-25 against the vendors' current documentation.

- **pg-boss 12** runs on stock PostgreSQL and has first-class backends for **PGlite** (embedded, via `fromPglite`),
  CockroachDB and Citus; `backend` is the only setting, and the PGlite profile needs no compatibility flags because
  PGlite is real PostgreSQL. It needs Node 22.12+. It provides retries with exponential backoff, priority, dead
  letters, singleton keys, cron and job dependencies, and ships a CLI that can print its own schema
  (`pg-boss plans migrate --dry-run`) and check drift (`pg-boss doctor`). `migrate: false` skips migrations but
  **throws if any are pending**, which is why the schema must be vendored at the matching version. The v11/v12 line
  repartitioned job storage, and there is no direct migration path from v10, so the version is pinned.
  Sources: <https://pgboss.io/database-backends>, <https://pgboss.io/api/constructor>, <https://pgboss.io/cli>.
- **Vercel Cron** stays the hosted trigger when it arrives: UTC, production only, `Authorization: Bearer
$CRON_SECRET`, no retries, possible duplicate invocations (which the singleton keys absorb). One minute on Pro,
  once a day on Hobby; **Vercel Schedules** (beta) allow 15 minutes with a 1–15 minute jitter.
  Sources: <https://vercel.com/docs/cron-jobs>, <https://vercel.com/docs/schedules>.
- **The local MVP is a long-lived worker**, which is why the "local first" answer fits pg-boss: a process that runs
  the handlers is exactly what Compose gives, and it removes the need for a tick endpoint to exist at all until the
  hosted path needs one.
- **The fifteen-minute choice is a managed-Postgres fact, not a product rule.** A Compose Postgres is always on and
  costs nothing per hour, so the local worker polls continuously; only a managed database that bills by active compute
  makes a slow poll cheaper. The trigger cadence is therefore an environment value, and the same code serves both.

### The flier storage research

- **MinIO** — AGPL-3.0, S3-compatible, self-hosted, one container. The default for the local MVP because it needs no
  account and no bill, and it makes the storage path identical to production.
- **Cloudflare R2** — S3-compatible, **10 GB-month storage, 1 M Class A and 10 M Class B operations free each month,
  with zero egress fees** (verified 2026-11-25). A 2 MB poster fetched ten thousand times is 20 GB of egress for
  nothing; the free operation allowance covers a parish for years.
- **Backblaze B2** — S3-compatible, small free allowance, paid beyond it; a credible second managed target because
  the adapter is the same.
- **Vercel Blob** — convenient inside Vercel, but it is neither free at this volume nor available to the Compose
  build, so it does not satisfy the vendor-neutral requirement.
- The adapter is the point: whichever target, the app serves `/fliers/{token}` itself, so the public URL never
  changes and no bucket is exposed.

### Why the inbox is the system of record

The owner's follow-up settles the model: a member may opt out of a recurring event's notifications and still see the
event in the notifications area. That is only coherent if the inbox message is written independently of delivery. It
also gives the future app one read and makes "the church tried to reach this member" a fact under provider failure.
The one exception the owner's answers created is a member who cannot authenticate at all (N-4).

### Why the plan is separate from the event

The event's `active` state answers "is this on the calendar?". A revision in force answers "has the church told
anyone?". The plan is a separate record, never a status on the event, so the act that opens it still leaves the
revision, the cancellation and the delivery log behind: folding them together would leave nowhere to record which
revision sent, what was cancelled or what a member received - and publishing may now open the plan itself (FR-98,
2026-12-14).

### The WYSIWYG options

- **TipTap** — MIT core, headless, React bindings, ProseMirror JSON. Chosen: the headless model lets the toolbar be
  Fluent controls, and JSON is the structured form the server can validate and render without trusting HTML.
- **Lexical** — MIT, React-first, JSON state; still pre-1.0 with a smaller extension set. Credible, not chosen.
- **Quill** — BSD, mature, Delta format; the React wrapper is unmaintained. Not chosen.
- **CKEditor 5 / TinyMCE** — full editors with their own UI and GPL/commercial licensing. Not chosen.
- Fluent UI v9 has no rich-text editor, so an external headless engine is not a §16 violation; wrapping a Fluent
  primitive to restyle it would be.

### Why content is per kind and channel, not one body with a switch

The channels have different syntax, different limits and different external approval rules. One body with a "strip
the formatting" switch produces a worse SMS than a plain composer and cannot express the WhatsApp template's ordered
parameters. A payload per kind per content channel makes the cost and the truncation visible at authoring time. **They
live on one template revision**, because the kind is what a slot renders and the channel is a dimension of that kind;
there is no per-channel record and no parent.

### The vocabulary collision

`subscription` in this register means a welfare product with a payer, a period and coverage (USSD spec). The brief's
"member subscription to receive events" is a different thing, so this spec calls it **alert settings**. A future
reader should not have to guess which subscription is meant.

### Deferred decisions

- The rich body's node set beyond the closed set above, and how a variable atom is stored in future JSON shapes.
- **User-defined named variables per event or church** (`officePhone` is the example): a registry, a type and a
  length bound, per-channel escaping, a rename/delete rule and a resolution order against the built-in names, behind
  FR-14's `resolveVariable` seam. Deferred in full; `officePhone` is not a built-in.
- A **built-in ordinal** (`reminderOrdinal` rendering `4th`): v1 renders `reminderNumber` as a cardinal and the
  officer writes the ordinal.
- **Localisation of the date atoms**: `eventDate`, `occurrenceDate` and `eventEndDate` render ISO-8601 in v1.
- A **media library outside a plan**: a plan carries its own design set - one `default` plus per-slot designs - and
  the flier is still the only kind of image it carries (FR-22).
- A **scheduled format switch**, where a template changes its own format on a date rather than being re-frozen.
- A **real-member preview sample**, as a recipient-and-consent question beside the synthetic one.
- A test send that calls a provider.
- One-click unsubscribe, `List-Unsubscribe` and a public signed preferences page.
- Whether a retry of a failed delivery re-evaluates mutes and blocks set after the failure.
- A monthly SMS spend cap or budget alarm.
- A ministry or category mute scope (follow-up 19).
- Push notifications — amended 2026-12-26: permitted-when-ready as a normal `push` delivery channel under
  `documents/specs/member-registrations-mobile.md` (owner-approved 2026-12-26); not R1-committed.

### Mock

The surfaces are user-visible, so the build obeys the mock-first gate in `documents/agents/orchestrator-policy.md`
("Mock parity"): a comparison mock and an owner sign-off **before the UI round's first code commit**. R1 to R3 are
migration and API rounds and are exempt, because none of them alters a screen.

- **Where the mocks sit.** Inside the UI round (R4): it opens, cuts them, parks for the owner's signature, and only
  then writes code. One round, one gate, one record. Owner, 2026-11-25.
- **Which set each surface joins.** A surface joins the set that already owns its route. **Notifications is the one
  specialised set**, under the policy's specialised-surface exception in `documents/agents/orchestrator-policy.md`: it is
  a section with its own operations home, so its states - the **templates landing**, the **template editor** with its
  kind and channel selector, the **Applies to** editor, the plan page's two states (not revised, in force), its history disclosure and
  its **Revise** confirmation, the preview, the change notice, the summary card, the lift, the drawer, the replay and the
  retry-all - live in `mockups/notifications/`, named for the surface and not for the round (owner, 2026-11-27). The
  Admin defaults page and the member's notifications view stay in `mockups/v2-shell/`; the member USSD screens go into
  `mockups/ussd/`.
- **The tab-switch landing was withdrawn.** The 2026-11-29 request to compose the deliveries grid and the muted list
  as one section with a tab switch was reverted on 2026-11-30 (sixth grill round, Q1): this spec gives **Mutes &
  blocks its own sub-nav item**, so a tab between the two cannot survive on that page, and the revert returns six
  states to their recorded signatures without a protected-document change. The archived composition is kept under
  `mockups/_archive/notifications/`; the landing that ships is cut fresh in the UI round.
- **Which states are re-cut.** The plan states that carried the per-plan body editors - states 28-30 of the round's
  record - are **voided** by this amendment and re-cut against the library before the UI round's first code commit:
  the plan page is now a three-state status page that materialises a frozen template revision. The new library states
  (the templates landing, the editor with its kind and channel selector, the Applies to editor) are cut and signed in the
  same pass, because a library surface that is not drawn
  is the drift the mock gate exists to catch.
- **Which states.** Success where a table can be empty, an empty state where the list is genuinely empty, and no
  loading or error images: those states are reviewed in code. The USSD set is cut at the 182 budget, with the item
  body and the settings list also cut at Nalo's 120 as `target` states, because those two are the ones that overflow.
- **The sign-off row carries two artefacts.** `documents/rounds/README.md` makes the signed mock and the re-run
  baseline under `ui/e2e/baseline/` non-substitutes, so R4's `## Mock sign-off` row names the mock first and the
  baseline behind it, added when the screen exists.
- The durable record is the spec and the round doc; `mockups/` is git-ignored, so the sha pin in the catalogue is a
  tripwire over an untracked artefact, not proof.

## Change log

- **2026-12-26 (mobile supersede note; owning-spec amendment).** The Out-of-Scope bullets "A native mobile app
  or public member web portal" and "Push notifications (APNs/FCM/Web Push)" are superseded by
  `documents/specs/member-registrations-mobile.md` (owner-approved 2026-12-26): the native mobile app is
  specified there, and push for event notifications is a normal `push` delivery channel in this pipeline
  (same plan revisions/templates, audience resolution, skip precedence, pg-boss retry/dead-letter and delivery
  log; inbox system of record; content-free nudge; direct FCM/APNs behind the `PushSender` port; session-scoped
  device tokens; mutes/cadence/`push` channel blocks apply; no guardian fallback), permitted-when-ready and not
  R1-committed. The Deferred-decisions bullet records the same amendment. No other rule changes; no push or
  mobile code lands with this text-only amendment.

- **2026-12-23 (trigger instances; occurrence-media spec).** Vocabulary gains **Trigger instance**:
  slot-less occurrence trigger kinds `occurrence_opened`, `activity_start`, `media_posted` run through the
  same fan-out, gates, inbox, deliveries, retry and SP-FR-4 admission; trigger content kinds and variables
  (`{{subActivityName}}`, `{{mediaTitle}}`, `{{mediaUrl}}`; mediaUrl refused in WhatsApp parameters) live
  in the frozen revision; existing slots unchanged.

- **2026-12-15 (the wizard Preview gate).** FR-78 gains the wizard step's save gate: the Preview step renders the stored
  revision only, reached by Save and preview once the wizard's own save is the stored head, with the unsaved-edits
  caveat when dirtied afterwards, and a Full-preview door into the page dialog at the slot. No wire change (the preview
  read is unchanged; the gate is client state keyed to the saved revision's identity). Subject to the §2 spec review and
  the owner's re-approval. Clarifying edit (2026-12-15): the Content verb replaces Save, and AC-111 covers an
  external save moving the identity. See `documents/rounds/notifications-preview-fidelity.md`.

- **2026-12-14 (the series door, second grill round).** The unarchive path named in the entry below is now stated as its
  own door: `PUT /v1/series/{id}` with `archived: false` opens the plan by the event door's route, in the same
  transaction. `UpdateSeries` gains `templateId` and the typed `acknowledgement`, **flat beside `archived`** and read
  **only** on the `archived -> active` save (ignored otherwise), because a door that cannot name its pick or confirm its
  spend is a dead end; the response carries a nullable **`openedPlan`** summary - frozen template, plan revision,
  instance count, SMS reach - the same MUST the publish response already owes. The same match and acknowledgement
  refusals leave the series archived; the structural faults publish **held**. One deliberate asymmetry: a series with
  **no future occurrence** **succeeds and holds** - active, no plan row, coverage naming the new held reason
  **`event_has_no_future_occurrence`** - while the event publish door **keeps refusing**
  `422 event_has_no_future_occurrence`, and **no plan is ever opened for an event with no future occurrence**. Refusing
  the unarchive would roll it back into a deadlock (archived, `409 event_not_active` on Revise, the generate blind to
  it), so the unarchive holds and the generate-then-Revise repair (EC-47/EC-49) applies. Two reconciling edits land with
  it: FR-98's publish row and refusal list gain `422 template_archived`, which FR-80 and the build already return, and
  the late-Revise sentence is qualified - a slot whose every instant is past answers the per-slot `422 slot_in_past`
  first, naming the slot, and the event-level code answers when no slot is named. The coverage vocabulary therefore
  gains the held reason `event_has_no_future_occurrence` (FR-99). The review's AC-coverage P2 is reconciled in this same
  amendment: AC-52 and AC-109 name the third Held reason, and the new **AC-110** covers the series door and the hold's
  generate-then-Revise recovery. A grill-round-3 clarification states FR-99's derivation: the event-level reason is
  **head-independent** at any offerable-head count, while the structural reasons derive only on the single offerable
  head, several offerable heads reading **waiting** until the opening attempt names the code. It extends the named wire gate in the Gates section,
  adds no migration and deletes no route; subject to the §2 spec review and the owner's re-approval. The
  flier-realignment build (0043) records its wire literals here: the design marker is a JSON `{"none": true}`
  body on the same PUT, the design PUT/DELETE answer `201` with the plan detail, an explicit-none entry
  carries no type/size/URL fields, a marker may name an unscheduled slot, reach counts inheriting instances
  for `default`, and the plan preview answers `409 plan_not_in_force` with none in force. Historical entries
  below are untouched. See `documents/rounds/plan-opening-build.md`.

- **2026-12-14 (publishing opens the plan).** Making a revision in force is no longer the only opener. **Activating**
  an event - draft -> active, and the series unarchive path - now opens the plan inside the activation's own transaction
  when the event has no plan row and exactly one **offerable** match exists (head scope selects **and** head revision
  ready) or the save carries a `templateId` pick naming one: plan revision 1 in force, materialised through the same
  code Revise uses, so the `revision`-anchored `announce` sends on the next tick. The precedence is stated once, in
  FR-98: **match failures refuse the publish** (`422 no_matching_template`, `422 template_not_ready`,
  `422 template_ambiguous`, each leaving the event `draft` and writing no plan row), then
  **`422 event_has_no_future_occurrence`** when a match exists and the **event has no future occurrence** (an
  occurrence fact, not an instant count), then the **structural**
  faults, which do not refuse - a duplicate slot instant and a cadence too coarse for a `starts` slot publish **held**
  (active, no plan row, the reason named), and a slot's past instants are simply not materialised. An act's **SMS
  reach** above `sms_confirm_threshold` needs the typed **`acknowledgement`** at **both** the activation-opening and a
  Revise, enforced server-side before materialisation (computed from the same slot/occurrence resolution the
  materialiser uses) with `422 acknowledgement_required`; `confirmed: true` retires, and the activation response carries
  the **opened-plan summary**
  (template, revision, instance count, SMS reach). **Coverage** is a derived read-time state - **covered / held /
  waiting / uncovered** with the held reason, a cancelled revision reading `Cancelled` - where **waiting** subsumes a
  not-ready head and an offerable head with no plan row; shown on the event card and the
  plan page; the Plans landing keeps its four chips and gains no coverage field this round (deferred to that page's
  round). A cancelled plan is never re-opened by a publish, and officer Revise stays the re-arm. **This supersedes** the
  Solution's "revising the plan is the only send trigger; activating an event never sends" sentence, and the same claim
  in FR-1, N-1, AC-1 and N-15's materialisation bullet. It states the normative rule that a **`revision`-anchored slot
  materialises exactly once per plan revision** (N-2, FR-70) - the implementation round's blocking pre-check. It is a
  **wire contract with no migration and no deleted route** - the activation refusal codes, the `templateId` pick, the
  acknowledgement's enforcement, the opened-plan summary, the Revise code and the plan read's coverage value, all named
  in the Gates section - subject to the §2 spec review and the owner's re-approval. Historical entries below are
  untouched. See `documents/rounds/plan-opening.md`.

- **2026-12-12 (the preview unit and the flier variables).** The template preview is **one slot × one channel at a
  time, fully rendered as it will send**, replacing the whole-template all-blocks presentation: the wizard step fixes
  the slot, the page dialog adds a slot chooser, the channel tabs name the channel, and the sample-event picker
  defaults to the first match and sends it explicitly. Each preview block gains `html` - the server-escaped,
  substituted HTML the client draws in a sandboxed iframe (the **named wire gate** in the Gates section) - beside the
  SMS render with its segment count, the USSD screens and the WhatsApp name, ordered parameters and header; the
  template preview's WhatsApp block shows the header poster where the sample event's plan revision resolves a design.
  `{{flierUrl}}` widens to the **email body, the email plain-text alternative and SMS** (refused in USSD and in
  WhatsApp parameters), renders **absolute** - origin-prefixed, never the relative `/fliers/{token}` path - and as the
  **short `GET /f/{token}` form** in SMS (a first-party route: any token prefix of at least 16 hex characters matching
  exactly one stored flier, `404` otherwise; no third party, and previews stay provider-free). The **derived inbox**
  renders that short form too, counting toward the screen budget, while an **authored USSD body** naming either flier
  name is refused `422 unknown_variable`, and a **change-notice document** refuses them the same way. A generated
  plain-text alternative renders a `flierImage` paragraph as the absolute `flierUrl` value. **`{{flierImage}}`** is
  new, email body only and **alone in its
  paragraph**, rendered as the poster `<img>` and refused beside other text with `422 flier_variable_not_alone`.
  **Email no longer auto-attaches the flier**: the body decides through those two variables, so text can sit around
  the poster, and `notification_messages.flier_id` is still copied from the instance at fan-out; WhatsApp's header and
  the inbox line keep design-set resolution. Preview samples resolve flier variables from the **sample event's plan
  revision in force** - the real absolute URL, image and WhatsApp header - and fall back to the labelled **Sample
  flier** placeholder, never the literal token, with the labelled **Sample recipient** for member names; the
  plan-scoped preview stays the richer surface. It **supersedes the 2026-12-11 entry's preview clauses** - no header
  media in the template preview and email's attachment - and the earlier all-blocks presentation, which stay as
  history. This is a **behavioural amendment with a named wire gate** (`html` on
  the preview block), subject to the §2 spec review and the owner's re-approval; it touches no migration. Historical
  entries below are untouched.

- **2026-12-12 (plan revisability).** While in force, Revise (same template) is offered only when a newer ready
  revision **changes the plan's schedule** (slots/instants, compared from the plan read and the template read);
  an identical-schedule adoption stays Re-freeze, and a different template still needs Cancel then Revise
  (`409 plan_in_force`). Behavioural delta to the Plans amendment below, subject to §2 confirmation and the
  owner's re-approval recorded in Status.

- **2026-12-12 (the Plans + plan page, two-screen scope).** The landing's Event cell is the identity link to the
  plan page (menu: Open event only); chip counts/meta derive client-side from the fetched, search-scoped rows with
  no pager; the plan page ships as a status page (Not revised / In force / Cancelled-on-one-shell, Instances section
  with Instances|Revisions tabs, Revise confirmation, Cancel with its required reason naming queued notices,
  silent-date line with no verb) and the AC-52 event-detail card joins it. Send controls, the Deliveries and
  Change-notices tabs and the composer are deferred to the follow-on round; AC-92 is **not** amended down for them
  — this entry is the delivery note, and the round's Acceptance marks AC-92 partial. Behavioural with named wire
  gates (Cancel reason conformance to FR-18; preview `revision` param; FR-46 acknowledgement refusal+read-back)
  and no migration. Subject to the §2 spec review and the owner's re-approval recorded in Status. See
  `documents/rounds/notifications-plans.md`. These two entries are **approved history**; the 2026-12-14 entry above
  governs wherever an opener rule differs.

- **2026-12-11 (the flier realignment: the plan owns the poster).** The owner directed that **fliers belong to the
  event's plan, not to a template revision** - the poster is the event's, reviewed and replaced as the run progresses,
  and it varies by the moment it announces. A plan revision now carries a **design set**: at most one `default` design
  plus optional per-slot designs keyed by **slot identity** `(kind, position_in_kind)` with labels derived from the
  slot, resolved per slot **own design -> explicit-none marker -> plan default -> text-only**, and a design for a slot
  the revision does not schedule is `422 design_slot_not_scheduled` (an explicit upload's refusal; a carried key that no
  longer schedules is dropped silently). Upload, replace and remove are **plan-scoped** verbs that write
  the **next plan revision in force**, carrying the slots, the template pointer, `default_snapshot` and the
  acknowledgement verbatim; carried designs take new tokens with copied objects; a wrong upload is corrected by another
  upload, never by discarding a draft. The write re-points `scheduled`, unclaimed instances with `send_at > now` to the
  new design, leaving claimed/sending and sent instances and written inbox rows on theirs, and its confirmation states
  **up to N future sends**. A frozen revision is never mutated: **Re-freeze carries the design set forward exactly**,
  and a template save or revise carries no flier at all (the carry rule moves to the plan revision). Existing
  template-owned rows are detached to token-only history - still served at the same public URL, never attached to a
  plan - and a fresh plan starts design-less. The plan read carries per-revision design sets with each slot's
  resolution, a reach read serves the confirmation, a **plan-scoped preview** renders from the head design set, the
  template preview's WhatsApp blocks carry no header media, and the plan page's **design control** is its one authoring
  exception (FR-49, AC-92). Unchanged: the accepted types and the 2 MiB ceiling, the animated refusal (**flier-path
  only** - WebP `ANIM`/`VP8X`, PNG `acTL` before the first `IDAT`; the member-photo sniff is untouched), the
  `FlierStore` port, the public token route, email's attachment, WhatsApp's in-chat header, the inbox line, and the
  rule that a frozen revision is never replaced in place. It **supersedes Q7 of the 2026-12-02 reshape** (the flier
  moved to the template revision); the historical entries below are untouched. This is a **migration, a wire contract
  and a deleted public route**, the three gates the owner named for the realignment round - the `event_fliers` third
  keying in `0043_notification_flier_plan_scoped`, the plan design/read/preview contract, and the retired template
  flier trio, with `GET /fliers/{token}`
  explicitly unchanged - and is subject to the §2 spec review and the owner's re-approval. See
  `documents/rounds/notifications-ui-editor-page.md` (Grill) for the adoption.

- **2026-12-11 (the Deliveries + drawer).** The grid carries the drawn nine columns (kind and attempts join
  AC-53) over the same range as the counts, the status select gains the derived `queued`/`retryable` options,
  selection exists over retryable rows only with one visible row verb, and the drawer is the shared
  `MemberNotificationDrawer` (two tabs, state-only overlay, preferences summary linking to the canonical detail;
  the member record page is the drawer's second entry point (Actions-menu Notifications item plus an overview
  listing panel), owner, 2026-12-11);
  no cadence line, no in-drawer lift). FR-49 drops the message search to its own round. This is a **behavioural
  amendment with an additive wire change** (grid `from`/`to`, derived statuses, row `kind`, row `readAt`,
  preferences `authorisedVia`; the named hard gate
  for round `notifications-deliveries-drawer`), subject to the §2 spec review and the owner's re-approval recorded
  in this spec's Status; it touches no migration. See `documents/rounds/notifications-deliveries-drawer.md`.

- **2026-12-10 (clarifying: the handset narrowing separator).** N-11's narrowed-mute suffix is `<scope> - reminders`:
  the separator is `-`, the frame separator, because `·` is not in the basic GSM 03.38 table (`src/domain/gsm7.ts`,
  verified against `GSM_BASIC`/`GSM_EXTENSION`). The same edit removes N-11's `<scope> · 14 Dec` occurrence example,
  missed by the occurrence-removal amendment. Clarifying only; no behaviour beyond the glyph. See
  `documents/rounds/notifications-mutes-blocks.md` (Deviations).

- **2026-12-10 (the Mutes & blocks grouping).** The landing lists one row per member (identity label, Status badges
  with counts, Covers, Next to end; name order; member counts and 10 members a page) and each member's detail page
  lists their preferences with the lift; AC-54 is amended to match and AC-107 lands a create in that member's detail.
  This is a **behavioural amendment**, subject to the §2 spec review and the owner's re-approval recorded in this
  spec's Status; it touches no route, schema or migration. See `documents/rounds/notifications-mutes-blocks.md`.

- **2026-12-10 (the Mutes & blocks pagination, identity and create).** The grid paginates client-side at 10 rows a
  page over the filtered rows (Previous/Next; panel meta counts the page over the filtered rows) on the one live read —
  no `nextCursor`, `totalCount` or offset parameter is added, so the pager is presentation only (OS-17); the member cell
  uses the shared identity label (gender and age added as additive fields on the preference row, age in UTC years null
  without a usable date of birth); the column is headed **Status**; and the page verb **New mute or block** opens one
  dialog (member picker by typed search, kind/event/channel, shared duration, block-only reason, authorisation pair for
  officer creates). FR-27 gains its officer clause, FR-44 the lookup sentence, and FR-50 extends the pair to officer
  creates; AC-107 asserts the create. This is a **behavioural amendment with one named migration (the kinds/occurrence
  columns) and additive wire fields**, subject to the §2 spec review and the owner's re-approval recorded in this spec's
  Status; smoke runs with it. See `documents/rounds/notifications-mutes-blocks.md`.

- **2026-12-10 (the Mutes & blocks pagination, identity and Status)** _(superseded by the entry above, which adds the create surface and corrects the scope claim)_. The grid paginates client-side at 10 rows a
  page over the filtered rows (Previous/Next; panel meta counts the page over the filtered rows) on the one live read —
  no `nextCursor`, `totalCount` or offset parameter is added, so the pager is presentation only (OS-17); the member cell
  uses the shared identity label (gender and age, added as additive `gender`/`age` fields on the preference row, age in
  UTC years null without a usable date of birth); and the column is headed **Status**. This is a **behavioural
  amendment with one additive wire field pair and no migration**, subject to the §2 spec review and the owner's
  re-approval recorded in this spec's Status; smoke runs with it. (Scope superseded by the entry above.) See
  `documents/rounds/notifications-mutes-blocks.md`.

- **2026-12-10 (the Mutes & blocks dialog).** The How-it-was-set cell reads `Member`/`Officer` (the wire `source`
  values `ussd`/`admin` are unchanged; “Admin” implied the Admin section, which sets nothing here), and the officer
  lift dialog offers `In person` and `By phone` only, with none preselected — a USSD-originated lift is the member's
  own handset action and leaves no live row, so no officer surface offers `USSD code` (the enum and DB check stay for
  direct API callers and stored history). This is a **behavioural amendment** to N-12 and FR-50, subject to the §2
  spec review and the owner's re-approval recorded in this spec's Status; it touches no route, schema or migration.
  See `documents/rounds/notifications-mutes-blocks.md`.

- **2026-12-10 (the Mutes & blocks page).** N-12's Mutes & blocks bullet now names the five facts on each row (the
  member, the kind, the scope or channel, the end date and how it was set, as `USSD` or `Admin` — the label later
  reads `Member`/`Officer`; see the entry above), the client filter
  by member and class, the absence of any cadence control, and the lift's authorisation pair. This is a **behavioural
  amendment** — the filter and the row verbs have no AC — so it is subject to the §2 spec review and the owner's
  re-approval, which this spec's Status records when it lands; it touches no route, schema or migration, and FR-44/FR-50
  and AC-54 are unchanged. See `documents/rounds/notifications-mutes-blocks.md`.

- **2026-12-10 (the USSD cadence control retires).** The handset's alert settings carry mutes and channel blocks only;
  the global cadence picker is gone because it changes every event's kind filter at once, which pushed members into
  mutes and blocks instead of answering the event that annoyed them. `cadence` stays the engine's vocabulary (N-6) and
  the stored field stays server-side with no V2 member surface; N-10's Settings bullet, the Vocabulary's "Cadence" and
  "Alert settings", N-11's settings sentence, FR-26, FR-51, AC-20 and AC-55 say so. Stories 28 and 29 retire; 30 drops
  "whatever my cadence". A per-event kind control is a backlog row. See `documents/rounds/ussd-cadence-retire.md`.

- **2026-12-10 (the USSD notification screens).** N-11 now says: the inbox renders **three** rows at the 182 budget
  and **two** at 120 with a compact date; the pending count is omitted at zero; `4 Mark read` shows only while a
  message is pending and USSD has **no read-all**; a back re-reads the inbox's first page; the cadence picker (removed later the same day; see the entry above), the
  muted row's `Unmute`, blocks numbered from `2` with `Unblock`, and the refusal copy (`notifications.gone`,
  `notifications.not_live`, `error.try_again`); and a member's own USSD lift records no authorisation pair. See
  `documents/rounds/ussd-notification-code.md`.

- **2026-12-10 (the member notification contract's refusals).** The member route table now names the five writes'
  refusal codes — `422 invalid_cadence`, `422 invalid_scope_type`, `422 invalid_duration`, `422 invalid_channel`,
  `422 reason_too_long`, `422 event_not_found`, `422 period_not_found` and `404 not_found` — and the inbox read's
  `?cursor=&limit=` bounds (1-100, default 50) with `pendingCount` as the whole inbox's pending total on every page.
  No behaviour is added beyond N-10; this records what the regenerated contract will state. See
  `documents/rounds/member-notification-contract.md`.

- **2026-12-09 (the slot editor's wire properties: the preview read, the body-text flag and the flier carry).** The U1b
  slot round (`documents/rounds/notifications-ui-editor-slot.md`) needed text for the wire it builds, and the owner
  answered **"all yes"** to the round's re-run grill: these edits implement that answer, and the reviewer pass follows
  (AGENTS.md §2). The re-cut text below is approved **separately, against its hash**, beside the reviewer's verdict.
  - **Wire (the gate).** FR-78, AC-85 and the route table gain the preview read's `sampleEventTimezone`; its per-slot
    `slots[]` (`slotId`, `resolvedAt` as the first instant against the sample event in UTC with a past instant included,
    `occurrenceCount`, and for the `revision` anchor **both null together**); the **derived inbox block** for a slot that
    carries SMS and stores no `ussd`; the **no-sample branch** and its two sibling branches - `200` with
    `sampleEventTimezone: null`, `slots: []`, empty blocks and zero counts, `422 validation_error` for a named,
    unselected id, and `200` for a named event whose occurrence-anchored slots have no live occurrence - those slots
    carrying null `resolvedAt` and zero `occurrenceCount`, while an event-anchored slot still resolves to the event's
    own start or end instant and counts 1; and FR-61/AC-72 make `body_text` **optional on the write**, generated when
    absent with
    `body_text_generated: true`, `false` when edited, **required on the read** and normalised to `false` for a legacy
    row, with the write accepting and ignoring an echoed flag and generating **before** the non-empty-body check.
  - **Behavioural.** FR-70 gains the **whole-payload override**, **withdraws the removal promotion** in favour of
    **remove-only-last**, refuses a save that renumbers a kind while an override names a later slot with
    `422 slot_override_invalid` - detected by comparing the save's derived schedule against the stored head's, per
    kind, where the new list MUST equal the head's or be a strict prefix of it (a trailing removal) - and keeps the
    no-reorder and fixed-kind rules; its five presets now name their anchor
    (`event_start` +0; `occurrence_start` -60, -1440 and -10080; `occurrence_end` +30). The send path reads
    `ussd ?? sms` through one inbox helper. N-9 and FR-61 carry the flier across a revise as a **new token with a
    copied object**, so the old `/fliers/{token}` keeps resolving and a delete on the new draft removes only the new
    row. N-7's variable sentence makes the **stored form the literal `{{name}}` text** with a **presentational atom**
    over it (never a document node), and states that the Variables panel is a reference with no insert control. The
    editor's produce-set is `https://`/`mailto:` links and the closed node set only; the validator's accept-set stays
    wider for stored content until the census permits narrowing.
  - **Wording/alignment.** The block count (N-7's "nine" corrected to twelve), the atom **terminology**, the StarterKit
    detail, and the **AC-64/N-7 cap correction** at every site that still asserted save-time enforcement - **FR-57**,
    whose save-time MUST is withdrawn; **FR-31**, whose defaults list carried a segment cap the schema does not have;
    **AC-105**, whose reason save claimed to validate against it; and the 2026-11-29 recap line, which now names the
    cap as backlogged - so no clause says template save enforces a segment cap: template save enforces none today, the
    change notice enforces a hardcoded 3, `sms_max_segments` remains the intended, backlogged rule, and the U1b-1
    counters are limit-free. **FR-78's branch (iii)** is restated for a mixed schedule (an event-anchored slot still
    resolves and counts 1) at **all four of its sites** - FR-78, the route table's row, the read's prose beside it and
    this entry's wire line - and **FR-70** carries the head comparison that makes its renumbering refusal detectable.
    The reviewer seat's pass is pending, and no approval authorises a commit (AGENTS.md §9).
- **2026-12-09 (the block notice's transport).** N-10, FR-28 and AC-22 now say the block confirmation notice is a
  best-effort send through the shared sender with **no `notification_deliveries` row** — that table keys a delivery
  to a slot instance (`instance_id` is not null) and the notice is not tied to one — with the system inbox message as
  its durable record; the Vocabulary "Delivery" entry carries the exception. The send is attempted after the write's
  transaction commits, and a failed send never rolls back or fails the block. The Deliveries grid and retry do not
  cover it (backlog: "The block notice has no delivery row and no retry"). See
  `documents/rounds/notifications-preference-writes.md`.

- **2026-12-09 (the AC-79 correction's paragraph re-wrapped to the catalogue's quotes).** The 2026-12-09 correction
  above changed AC-79's paragraph's **line wrapping only** - no word of the clause moved. The paragraph is re-wrapped to
  the line breaks the mock-claim catalogue's three AC-79 quotes (`NTF-TEMPLATES`, `NTF-TPL-APPEARS`,
  `NTF-CREATE-FIELDS`) carry, so the quotes match the spec verbatim again and **the catalogue needed no edit**: no
  claim, no coverage and no mock path changed. The reviewer confirmed the reflow, which is what this line records.

- **2026-12-09 (two behavioural corrections: the slot editor's three steps and AC-79's preset opening).** Two
  corrections to approved text, both the owner's ("all yes", round `notifications-ui-shell`) and both against
  AC-40, FR-31 and drawing 45. **FR-76 gains the slot dialog's three steps** - opening a row edits the slot in
  the **Message → Content → Preview** wizard, with the channel panes inside **Content**, so a channel is chosen
  after the message and before the preview, the shape the signed slot dialogs are drawn in; the addition
  constrains only the arrangement the clause had left to the UI (the row's own channel layout stays the UI's
  choice), so no field, write or refusal moves. **AC-79's opening is corrected** from one empty kind to the
  preset's slots: the editor opens with the notification defaults' slots copied in and edited in place, because
  the server never preselects and the preset itself is unchanged - which is what AC-40 already required - and its
  saving clause now reads saving with a name and the preset's slots edited, in place of one slot and one body.
  Both carry the owner's approval and were reviewed in this round's pass (AGENTS.md §2), which accepted them and
  asked only that FR-76 drop its reference to the drawings - done above.

- **2026-12-09 (the USSD surfaces: the item summary, the system message and the block flow).** The USSD inbox
  orders **pending first, then read** (FR-23/AC-48), replacing N-11's "newest first"; the head carries the pending
  count. Selecting an item opens a **summary**, `1 Open` paginates the body and sets `read_at`, and `4 Mark read`
  clears a pending item without opening it (FR-24); `1 Open event` retires, because the event is reached from
  Activities. A **system message** (`kind=system`, no event) carries no mute actions. The **block flow** is
  channel -> the shared duration -> confirmation; the channels are email, WhatsApp and SMS, never USSD; the
  confirmation names the channel and end date and says the inbox still arrives. The glossary names
  `notifications.open` (replacing `open_event`), `notifications.block_confirm`, `notifications.inbox_still`,
  `notifications.pending`, `notifications.duration_30|90|365` and `notifications.channel_email|whatsapp|sms`; the
  `mute_event`/`mute_period` shorts become "Mute event"/"Mute period". FR-25 and AC-20 follow. The USSD spec's
  glossary, menu and Vocabulary are amended in the same round; no code, mock or catalogue lands here
  (`documents/rounds/ussd-notifications-spec.md`).

- **2026-12-07 (the final mocks round: the channel pager, the plans landing and the previews).** Four settled
  decisions from the final mock review (round `notifications-mocks-final`, Grill 3, Q2c, Q3, Q4a, Q5 and Q11).
  **The Content panel is a numbered channel pager** - one channel per page, the page numbered in the channel
  order, each page carrying its state marker and the **actual render for this date** beneath its fields, the
  pane's **Next channel** walking to **Next: Review and send**, with the three-step rail and the foot still the
  only step verbs; this **reverses the 2026-12-05 Q5 decision** that banned sub-steppers under Content, because
  the pager is pagination inside the step, not a second stepper (FR-83). **The reason editor's live steps show
  render previews** stacked beneath the fields - the SMS bubble and the inbox row at Reason, the email card at
  Email, the WhatsApp bubble at WhatsApp and all four at Review - in a **fixed labelled sample** ("Sunday Service ·
  Sun 29 Nov 2026 · 09:00–11:00 · Auditorium", a sample sentence, "Sample recipient") that writes nothing and
  carries no real member data (AC-105). **A sixth sub-nav item, Plans**, sits after Deliveries and opens a **plans
  landing**: one row per active event, left-joined to its plan so a never-revised event reads **Not revised**, with
  the All / In force / Not revised / Cancelled chips, the Event, Plan, Template, Next send and Audience columns, an
  Open plan / Open event menu, no **New plan** verb and no destructive verb, and every number derived from the rows
  shown (N-12, FR-49, AC-71, FR-97, AC-106); the plan page stays an Events route with no **back to Plans** link,
  and the new read is `GET /v1/notification-plans?state&q`, both filters resolved server-side. **The suppression
  note's cap is stated**: at most 280 characters, the API cap, with no counter in the surface (FR-90, a clarifying
  sentence - changelog only). This is a behavioural change to approved text and awaits the reviewer's pass and the
  owner's re-approval (AGENTS.md §2).

  **The plans landing's Template cell carries the template's own description** (owner, 2026-12-07): one line beneath
  the frozen template's name and revision, truncated with an ellipsis when long. It is the template record's
  description, not a revision field, so a later description edit shows beside an older frozen revision - a
  deliberate reading, because the description orients an officer rather than recording what was sent. The read is
  unbuilt (`GET /v1/notification-plans` has no route yet), so this is a spec line now and a field the landing's
  build adds with the rest of the read. An archived template's record still resolves, so the line shows with no
  extra mark - the plan's own chip says Cancelled where it matters. The cell does not link to the template
  (rejected: the landing is a status surface and the plan page already carries the frozen-template link). The
  Templates landing clips its description to two lines while this cell clips to one line - a local layout decision, not an
  inconsistency (FR-77).

  **The template description's cap and the landing's clamp** (Grill 10, owner "all yes", 2026-12-07): the record's
  description is required at 1-60 characters after trimming (FR-64), and the Templates landing's description line
  clips to at most two lines with an ellipsis at the design frame (FR-77) - a character number alone cannot promise
  two lines in a fluid shell (the same column measured 72.6 px at 1280 and 373.6 at 2560 before the merge), so the clamp carries the widths
  and the cap bounds the data. No counter and no hint in the editor, matching FR-90's 280-character precedent; the
  refusal speaks through `422 template_description_too_long` and `422 template_description_empty`. The name gains
  `422 template_name_too_long` beside its already-declared 1-120, so both record fields carry a code. `61`'s
  one-line clip is unchanged. Mock `38` re-cuts in this round with the clamp and each record's own description (its
  drawn strings disagreed with `39` and `45` for the same records), voiding its 2026-12-07 signature for
  re-signing.

- **2026-12-11 (channel pager numbering reversed).** The numbered channel pager settled 2026-12-07 is
  reversed on the owner's direction: the pages are named by channel, not numbered - a numeral does not
  tell the officer which channel a page is (FR-83). The pager itself, its state markers, the per-date
  render and the Next-channel walk are unchanged, and the 2026-12-05 no-sub-steppers decision remains
  reversed, so the rail and the foot still keep the only step verbs.

- **2026-12-05 (the reason editor becomes a dialog; the Content panel iterates).** Three settled
  decisions from the mock-fidelity grill (round `notifications-mocks-about`, Q1-Q9, owner "all as
  recommended"). **The reason editor is a dialog, not a page**: it opens from `New reason` and the row
  menu over the Reasons list, on the composer's vertical left rail, with `Close` far left and
  `Previous`/`Next` - the last verb `Save reason` - bottom-right; its step set is **variable** (Reason,
  then Email and/or WhatsApp only for channels the reason drafts, Review always last, per AC-105), and
  the gates sentence that gave it "its own page" is rewritten above. **The Content panel iterates
  without sub-steppers**: each channel tab carries its marker (`ready`/`off`/`own`) and a **Next
  channel** link walks SMS → Inbox → Email → WhatsApp, ending at **Next: Review and send**; the
  three-step rail stays authoritative and the foot keeps the only step verbs (FR-83 amended above).
  **The Reasons list joins the grid pattern**: a chip filter row (`All`/`Live`/`Retired`), the search
  inside it, one status column, and a trailing row menu carrying `Edit` and - while live - `Retire`;
  no About filter, no bulk selection, `Used in` stays a plain count. This is a behavioural change to
  approved text and awaits the reviewer's pass and the owner's re-approval (AGENTS.md §2).

- **2026-12-02 (kinds and readiness).** Nine settled decisions amend the reshape above. **The template's member
  audience retires**: applicability is the **Applies to** (scope) alone, and a plan's recipients are **the event's own
  audience** at the instance date - the same predicate that answers member-facing visibility - so FR-73 and AC-86 are
  superseded by FR-86 and N-4 is rewritten to say so. **Effective dates retire entirely**, the revision window and the
  kind window both: a template is eligible when its scope selects the event **and** it is **ready**, **timing is the
  slot's offset**, and FR-74, AC-62, EC-23 and the Vocabulary's _current_ are marked superseded by FR-87. **Publish is
  reintroduced for a template**: a revision is `draft | ready | superseded`,
  `POST /v1/notification-templates/{id}/publish` flips the head draft (idempotent `200`), an edit writes a draft beside
  the ready revision, and materialisation and re-freeze take the newest ready, with `409 no_newer_revision` and
  `422 template_not_ready`. **Validation splits** across save (structural), publish (completeness, with the new
  `422 template_schedule_empty`) and revise (the runtime facts), as FR-88. **Only a ready template is offered**, under
  three captions (FR-80). **`422 nothing_to_send` is dropped**: the window caused it and `422 slot_in_past` covers the
  rest, and it had no clause in this text, so nothing is marked. **The scope gains four targets** - `audience` (an
  intersection), `venueType` (the closed `auditorium | virtual | hybrid`, never a venue's name), `weekday` and `tag` -
  beside `event` and `period`; the **tag entity does not exist** and is a separate round with its own migration gate
  (FR-89). **The offset carries the timing, in words** (N-2, FR-70). New requirements are FR-86-FR-89, AC-93-AC-96 and
  EC-37-EC-42; the Decisions table's Q2 and Q14 record the owner's reversal, and a second table records K1-K9. This is a
  behavioural change to approved text and awaits the reviewer's pass and the owner's re-approval.

- **2026-12-02 (the vocabulary amendment - a notification is revised, not published).** The owner corrected the
  model's words: "we are using publish on notification wrongly. events are published, and not notifications.
  notifications are revised." The act is **Revise**: `POST /v1/events/{eventId}/notification-plan/revisions`, the page
  verb **Revise**, and `409 plan_in_force` replaces `409 plan_published`; a revision is `in_force | superseded |
cancelled` (`draft` and `published` retire), the `publish` slot anchor becomes `revision`, and a revision is made in
  force only on a **published (active)** event. The marks become **Not notified yet** / **Notified <time>**, the spec is
  retitled **Event notifications, revisions and member alert preferences**, and N-1 reads "The event is published; the
  notification is revised". The twelve `0813` REWORK findings are repaired in this vocabulary: the Solution, the
  Vocabulary, N-14's body and endpoint table, FR-3/4/7/9/16/17/19/22/31/54/55/58/60/62/63, AC-52 and user stories
  14/18. The plan page's three states are **AC-92**, and the route, the status enum and the anchor are named as three
  wire gates. **Every earlier entry and the 2026-11-29/30 amendment records keep the old words** - "publish" there means
  what this entry now calls "revise" - because history is written as it was decided.
- **2026-12-02 (the template-first reshape).** One authoring point (N-15): a template carries a name, a
  description, its scope, its window, its audience, its schedule and its content **by kind and content channel**. The
  four per-channel records, the `default` body, the `body_key` variant and the slot-pattern record retire (Q4, Q8).
  The scope **selects** its matching events and the matching list is derived (Q3); the audience **narrows** the
  event's (Q2). A plan is **materialised** on an explicit revision from one named template (Q1, R1), and the plan page
  is a status page. The flier moves to the template revision (Q7). The landed plan-scoped table and every local plan
  row are dropped with no backfill (Q11); the queued 2026-12-02 correction (FR-54 MUST->MAY, FR-13's null
  `kind_bodies`, N-12's `default` sentence) is **withdrawn, not applied**, because `default` no longer exists.
  Requirements are FR-64-FR-85, AC-79-AC-92 and EC-27-EC-36.

- **2026-11-25** — initial draft, synthesised from the owner's brief and the follow-up on recurring-event opt-out.
  Scheduler options researched; the first grill round opened.
- **2026-11-25** — first round answered. Mutes and blocks now expire (30/90/365 days); channel blocks are officer-set
  with a confirmation notice; cadence gains `essential`; a `change` kind is added; pg-boss replaces the hand-rolled
  queue (PGlite and Postgres backends); fliers are attached images in a swappable S3 store (MinIO locally, R2
  hosted); inbox removal is a soft delete that advanced search retrieves; a failed-send digest is emailed to an
  officer address in settings; Notifications sits before My Profile. Eight defects from the first round are fixed:
  the period scope id is `text`, slots are revision-keyed, instances key on `occurrence_id`, the message title is
  derived, the flier route is outside `/v1`, the USSD body cap is separated from the screen budget, the glossary keys
  are added, and N-7's stray marker is gone. A follow-up round of seven questions is open.
- **2026-11-25 (second round answered).** Channel blocks are self-service as well as officer-set. WhatsApp shows the
  flier as the template's image header, so no channel body carries a URL and `{{flierUrl}}` is confined to email's
  plain-text alternative. A period mute is definition-wide across every event carrying that `period_id`. Removal is
  replaced by a pending→read model with `read-all`; nothing is deleted, and the administrative search covers the full
  history instead of a hidden subset. Cadence keeps its three values, expiry stays silent, pg-boss's DDL is vendored
  with `migrate: false` and `pg-boss doctor` as the drift check, MinIO is the default flier store with `db` as the
  fallback, and the digest stays daily. The `notification_messages.deleted_at` column is dropped with the soft delete.
- **2026-11-25 (edit lock added).** The owner's instruction "published event should be locked from edit" is recorded as
  FR-39, AC-32 and an N-1 bullet. Round Three fixed its reach: the lock anchors to `active`, covers the record,
  schedule, audience and venue, and leaves plan authoring and occurrence cancellation available. Its release is Round
  Four's single question, because anchoring at `active` removes the plan-cancel unlock the round-three recommendation
  assumed.
- **2026-11-25 (frontier closed).** Round Four answered "as recommended": `Return to draft` is the lock's release,
  audited and refusing while a plan is published. The frontier is empty; the spec awaits the owner's approval and the
  reviewer seat's pass.
- **2026-11-25 (three reviewer passes).** `reviewer-pro` inside the window (`mimo-v2.6-pro`) returned REWORK twice:
  the first pass found three unbuildable schema clauses (the guardian-routed delivery had no message to point at, the
  block confirmation had no instance, a re-block after silent expiry broke a unique index) and a missing per-revision
  publication state; the confirmation found purge still tripping the message FK and `change` having no representable
  state. A cold pass outside the window (`deepseek-v4-pro:0813`) then found what the first two had missed: `change` was
  still a slot kind in three places while the table had moved it out, email's plain-text alternative had no column,
  `/activate` duplicated the existing `PATCH status: active`, and the two schedule guards were unreconciled. All fixed:
  change notices are their own table with `kind` on the instance, email stores `body_text` as its alternative,
  activation stays the PATCH, the lock and the periods guard have a stated precedence, and the horizon, fan-out
  granularity, purge order, USSD `pageSize`, expiry sweep and flier-PII rules are now written down.
- **2026-11-26 (R3 amendments).** Seven contradictions found while scoping the send path, each fixed where it lives:
  (1) `notification_slot_instances` gains `delivery_at`, because N-8 says a policy change applies only to jobs
  enqueued after it and a recomputed read would apply it to all of them; (2) its unique index gains
  `where status <> 'cancelled'`, because a cancelled instance otherwise blocks the same moment for ever and AC-26's
  return-to-draft could never republish; (3) `notification_change_notices` gains its own WhatsApp template and
  parameters, and its own email subject and body, because N-7 forbids free-form WhatsApp and a frozen revision's
  templates cannot carry content authored after them; (4) FR-17 freezes the draft's **content** token rather than its
  revision, because a draft edits in place and the revision does not move when the content does; (5) FR-16 names an
  exclusion sample only for `no_contact`, because FR-44 forbids naming the members who muted or blocked; (6) N-2's
  horizon job calls the global generation once and then materialises per plan, because that call takes no event id;
  (7) `NOTIFICATION_TRIGGER_MINUTES` has no in-code default and the config refuses to boot without it, because a
  default of 15 made the local read disagree with the locally continuous stack. FR-7's inbox rule is restated as
  "owns at least one contact" so an email-only member has a row the USSD read cannot yet show them.
- **2026-11-27 (Notifications becomes a page).** The owner withdrew the panel on the event detail - "puts too much on
  the form; event detail currently also has its own cards" - and asked for a standalone landing page. N-12 now puts
  **Notifications under Events** (`#/notifications`), carrying the per-channel counts, the filtered deliveries grid, the
  on-demand failure digest, the defaults and the message search. The event detail keeps a summary card only, and plan
  authoring moves to `#/events/:id/notifications`. FR-32, FR-33 and FR-34 are restated against the new page, FR-49 is
  added, and AC-49..AC-52 record the page, the grid, the on-demand digest and the summary card. The digest and the admin
  surfaces move out of R3b into this round.
- **2026-11-27 (page layout).** The owner rejected the first drawing - "cards not well done and drifted too far from
  patterns in other places" - and asked for the overall counts across the top and the per-media stats in an accordion on
  the right. The page composes the set's own pieces - `.kpis`, `.panels.wide-left`, `.grid-table`, `.badge`, `.chip` and a rail
  of `.panel`s with an `.expander` chevron - rather than inventing a layout. **Superseded later the same day:** that
  drawing separated `sent` from `delivered`, which the schema cannot support, so the counts are now sent, skipped,
  failed and queued (see the entry below).
- **2026-11-27 (cards, member column, lifted preferences).** The owner asked for the member landing's tinted cards, a
  tidier grid head, the member on each delivery row, a list of muted members with the reason, and an unmute that needs
  the member's authorisation (grill Q1-Q4, and their own question "should we not show a little bit of member on delivery
  report"). FR-44 gains its one carve-out: the **Notifications page** may name live mutes and blocks, and no event
  surface may. FR-50 is added for lifting one, which records _how_ the member authorised it. FR-49 gains the member
  column and the list, AC-53 and AC-54 record them, and the top row is drawn as `.ov-stat`-shaped cards tinted per
  measure rather than plain tiles.
- **2026-11-27 (the member drawer, replay, and retry in bulk).** The owner asked to open a member's inbox from the page
  and to retry or replay valid notifications (grill Q1-Q6). Three findings shaped it: `delivered` has no column, so
  the page keeps the four counts that partition a range and delivery receipts wait for a provider webhook; a replay
  cannot reuse a delivery row because the unit key is unique and §5 forbids erasing the first send, so it creates a new
  row under `replay_of`, at most once per original; and an officer read must not set `read_at`. FR-51 adds the drawer
  with the rendered bodies, because an event notification is a broadcast; FR-52 adds replay and its six validity
  checks; FR-53 adds retry in bulk by explicit id, which is the half of the owner's distinction that is safe on a list.
  A terminal failure - `provider_rejected` or `channel_unconfigured` - is refused rather than retried, and every retry
  and replay records its actor in `notification_delivery_events`. The replay migration is **`0034`**, not `0033`:
  `0033_event_period_definition` already owns that number.
- **2026-11-27 (the way forward).** The grill settled the build order: a contract-only repair first, then the page and
  the read API as two tracks under `parallel-ui-api.md`; authoring deferred to the round after; the lock, the
  acknowledgement and the digest composer built in the loop. It also added the four routes the page needed and did not
  have - summary, cross-event deliveries, live preferences and the on-demand digest - because FR-49 described a page
  the contract could not serve. FR-50 gains `authorised_via` and `reference` (migration `0035`), because the rule
  demanded a method with nowhere to store it. The counts are live aggregates and the search is a server-side join.
  Notifications is the one specialised mock set, in `mockups/notifications/`.
- **2026-11-27 (the contract).** The contract round wrote the four new routes and declared the three refusals bulk
  retry can answer. FR-53 gains the third: an id that no longer exists is refused `not_found`, beside
  `delivery_not_failed` and `delivery_not_retryable`, because "no longer failed" does not describe a row that is
  gone. A second replay stays `409 replay_not_valid` with `already_replayed` among the failed checks rather than a
  code of its own, because FR-52 gives refusals one code. The delivery row carries the member and the event, and no
  slot kind: the signed grid has no column for one. AC-51's on-demand digest refusal is named
  `409 digest_unconfigured`, because every other refusal in the file carries a stable code and "its reason" alone
  leaves the handler to invent one. The member-scoped amendment then contracted what the signed drawer and lift
  actually call - the three reads and the two revokes - and named the lift's refusal `409 preference_not_live` for
  the same reason.
- **2026-11-26 (R3 amendment 8).** `notification_plan_revisions_published_check` becomes one-way
  (`status <> 'published' or published_at is not null`). The biconditional made `cancel` unrepresentable: setting a
  published revision to `cancelled` while retaining the publish stamp failed `(false) = (true)`, so the only way to
  cancel would have been to erase when the plan was published. `delivery_at` is written at materialisation rather than
  left null until enqueue, so the plan detail can show the instant immediately after publish and the sweep enqueues at
  the stored value.
- **2026-11-29 (the template library, patterns, scope and the section's navigation).** Five settled rounds are
  written into this text as one amendment. A **template is content only** - one channel's media and text, no audience,
  no schedule, no publish verb - and the library holds **any number of independent records per channel**, with no parent (a plan assigns exactly four, one per channel)
  and no grouping table (N-7, FR-54). A plan assigns a template and freezes `(template_id, template_revision)` in
  `notification_plan_templates`, one per channel (N-3, FR-12), and **slot patterns** become first-class scoped,
  revisioned records with provenance, resolve-into-the-draft, no propagation and an explicit re-take (N-2, FR-56).
  **Scope** is include and exclude targets on a definition revision, global when there is no include row, and
  **windows** (`effective_from`/`effective_to`) sit on template revisions only; patterns are a shape, not a season
  (N-7, FR-55). **Discontinue is an exclusion, archive is retirement**: an archived template refuses a new assignment
  `422 template_archived`, while a superseded or excluded assignment warns, proceeds and is recorded on the publish
  (N-7, FR-17). The format pipeline is restated: variables are an inline atom, `image` leaves the closed node set,
  `link` admits `https:` and `mailto:` only, one validator runs at save, preview and render with
  `422 body_not_allowed`, the plain-text alternative is generated unless edited, chrome is email-only, and the budgets
  are a WhatsApp empty parameter, four USSD screens and the backlogged `sms_max_segments` (default 3; withdrawn as a
  save rule on 2026-12-09, see above) (N-7, FR-13..FR-15, FR-57,
  FR-61, FR-62). Schedules widen to `[-20160, 20160]` and 20 slots so N-6's fortnight is expressible, a mode or hours
  change re-enqueues the not-yet-due instances in one audited pass, late occurrences materialise inside a 366 cap,
  and a republish shows its diff and confirms a moved future instant (N-3, N-8, FR-59, FR-60). The Notifications
  section keeps its name, lands on **Notification templates** and gains the **Templates · Deliveries · Mutes &
  blocks · Reasons · Defaults** sub-nav; Defaults links to the single Admin editor, and the grid's event cell and the plan page
  link to each other (N-12, FR-31, FR-49). The old plan-scoped body table is retired by `0036`/`0037` as an
  expand-and-contract move, the template and pattern wire contract is a second gate, and FR-31 and AC-40 now say
  **pre-selected from the library** rather than copied. Two defects in the approved text are fixed: N-2's seven-day
  offset could not hold N-6's fortnight, and EC-16 said a mode change left enqueued jobs alone. GIFs are refused
  without conversion, left flagged in that amendment and **settled on 2026-11-30** (below).
  Rounds: the five template rounds' record is `documents/rounds/event-notifications-templates-amendment.md`.
- **2026-11-30 (sixth grill round - the findings, answered).** Six decisions settle what the amendment left open. The
  **standard slot pattern is held by a pointer** (`notification_defaults.standard_slot_pattern_id`), never by its
  display name, and cannot be archived while the pointer holds it (`422 standard_pattern_in_use`) (FR-31, AC-73).
  The **pattern editor lives on the Templates landing**, which lists both kinds of definition behind a kind chip and a
  **New** menu, rather than reopening the five-item sub-nav (FR-49, AC-74). A channel that **gains a recipient after
  publish** has no frozen revision, so the delivery is `skipped/no_template`, counted and reported, and the inbox's
  "always written" rule gains its second stated exception (FR-7, FR-9, AC-75). The **`0037` backfill derives each
  legacy record's name** (`<event name> · <channel> · r<revision>`, the plan's short id appended on a collision),
  because the legacy table has no name column and the library's key is unique per channel (N-14). Duplicate names
  answer **`409 template_name_in_use`** and **`409 pattern_name_in_use`**, mapped in the repository (FR-54, AC-76).
  The **preview carries `instanceDiff`** and publish refuses a moved future instant `422 acknowledgement_required`
  unless the request carries a typed `acknowledgement`; the SMS spend guard keeps its own `confirmed` field
  (FR-60, AC-77). **Animated media is settled as refused** rather than flagged, and the backlog row closes (N-9).
  Four readings the implementer had flagged - the library holding any number per channel, one channel per landing row,
  change notices keeping their own bodies, and two migrations - are **ratified as written** (FR-54, N-12, FR-62,
  N-14).
- **2026-11-30 (seventh grill round - assignment, per-kind bodies, variables).** Three settled decisions are written in
  as one amendment. **The vocabulary moves**: "pin" is retired and replaced by **assignment** (which template a
  channel uses, editable while the plan is a draft), a **frozen revision** (the version a published plan revision
  keeps, recorded at publish and never moved by a template edit) and **re-freeze** (deliberately adopting a newer
  revision on a published plan), with FR-63, its route and AC-78 for the new action (N-3, FR-12, FR-54, FR-63).
  **Every channel now carries a body per slot kind** in `kind_bodies` (`default | announce | reminder | starts |
last`), replacing `whatsapp_kinds`; `default` stays in the revision's columns (WhatsApp's approved name has no
  column, so its `default` is a key), a kind with no variant falls back to `default` and never across kinds, and a
  slot's `body_key` chooses its variant (N-7, N-14, FR-13, FR-54, FR-57). **The positional and date names join the
  closed set** - `daysToGo`, `reminderNumber`, `reminderCount`, `weekday`, `occurrenceDate` and `eventEndDate` -
  with a stated counting frame, a schedule basis, cardinal numerals and ISO-8601 date atoms, behind a
  `resolveVariable` registry seam (N-7, FR-14, FR-16, AC-66). The rejected alternatives: per-`(channel, kind)`
  template records, composition of one body from another, a body per offset rather than per kind, `kindName`,
  admin-extensible variables in v1, and instance-side counters instead of plan-slot counters. `officePhone` was
  explicitly **not** added as a built-in; it is the deferred user-defined variable (`documents/backlog.md`). The
  counter columns (`notification_plan_slots.position_in_kind` and `kind_count`) and the `kind_bodies` change land in
  `0040` (renumbered 2026-12-08 from the `0039` this entry last named, itself a 2026-12-07 correction of the `0036`
  the entry first named), which is a migration gate.
- **2026-11-30 (status correction, non-behavioural).** N-14 said "the first five are landed" and the Gates bullet said
  "beside the landed `0030`-`0035`", but the tracked runner ends at `0033_event_period_definition`: `0034` and `0035`
  are planned and unlanded. Corrected in place under §2's clarifying class, and the Gates bullet now names `0034`/`0035`
  as R3b's migration gate so the source of truth does not omit an unlanded migration;
  `documents/rounds/notifications-build-plan.md` records the correction and reconciles the older records that read R3b
  as a wire-contract gate.
- **2026-12-01 (the mock round's grill, Q2 - approved).** The four-item sub-nav is the **sidebar section sub-nav**, not
  a second header row: each item carries an icon and an active state, and the page head carries the page title and its
  own verbs. N-12, FR-49 and AC-71 now say so. The owner approved the reading with "all as recommended" on the
  2026-12-01 grill; the round's other decisions are drawings and records, not behaviour.
- **2026-12-02 (the findings round - answered and re-approved).** The owner reviewed 27, 28 and 38 and asked for a grill on the best
  way forward; the `grill-flash` seat re-posed twelve questions and the owner answered "yes" to all of them.
  **Notifications is a top-level item** in the app's main navigation, immediately after **Events**, as well as the
  sidebar section; the Events sidebar loses its Notifications item; the event's plan page marks no sub-nav item active
  and links back to its event (**superseded later on 2026-12-02**: the plan page is an Events route, see the plan's home
  amendment). The library's chip is the **record kind** (Template / Slot pattern), never the channel
  and never a notification kind; the channel is its own column. Deliveries draws **created** and **sent** as two
  instants, `sent` an em dash until a delivery is sent, and the member cell is a link. A second, notification-only
  round (thirteen questions) was then answered **all as recommended**: the shell edit is scoped to the notification
  set, **AC-58** separates a template row (one channel) from a pattern row (its slot count), **FR-49/AC-53** carry the
  two created/sent instants, Defaults is a hand-off to the Admin editor, and the pass and the sitting cover the
  sixteen alone. This is a behavioural change to
  approved text; it was reviewed and **re-approved by the owner on 2026-12-02**, before any drawing moved (N-12,
  FR-49, AC-53, AC-58, AC-71, AC-74).
- **2026-12-02 (the ten accepted recommendations: inbox inheritance, per-slot content, the per-slot preview).** The
  owner accepted all ten of the drawings grill round. **The inbox inherits the slot's SMS body** unless customised,
  and is present wherever a slot carries SMS, which retires the "kind has no `ussd` body" inbox exception in FR-7,
  FR-84, AC-90, N-4, N-13 and the Vocabulary: a slot with no SMS body is now the inbox-less case, and its SMS
  channel reports `no_template`. **`content` gains a per-slot override** keyed by slot id (FR-54, N-14), because
  FR-70 already let a later slot of a kind own its own message and the map had no place to keep it. **The preview is
  per slot per content channel** (FR-16, FR-78, AC-85), so an owned body is not silently previewed as its kind.
  **A revision-anchored slot reads "resolves at the revise instant"** (FR-70, AC-96). The Applies-to verbs are
  placed in the section head row (FR-89, AC-95), matching the owner's "both buttons next to each other". The first
  pass at `be399b34...` returned REWORK for the clauses left speaking the old model and for the missing slot
  dimension; this revision repairs both and awaits one confirmation pass and the owner's explicit re-approval.
- **2026-12-02 (the second amendment, re-approved).** The owner re-approved the amended text against the revision
  the reviewer accepted at `dbc26ab9...` (293,466 bytes), after three review passes. The approved model adds inbox
  inheritance from the slot's SMS, the per-slot content override, the per-slot preview and the row invariant, and
  retires the "kind has no `ussd` body" inbox exception. Any further behavioural change needs re-approval
  (AGENTS 2); this approval authorises no commit (AGENTS 9).
- **2026-12-02 (send suppressions - pending review and re-approval).** The owner asked for an officer control to
  "block any of these kinds" per event, "Eg. due to sms cost", and answered the round: officer-side per event, three
  axes (**kind**, **slot**, **channel**), live rows never frozen into a revision, `pending` work only, and
  `event_suppressed` first in the skip order. A **kind** or **slot** suppression removes the instance and its inbox
  row; a **channel** suppression skips deliveries only, so the inbox still carries the inherited SMS body. The
  section is **Send controls**, on the plan page; the event card gains one read-only line. It is a **migration and a
  wire contract**, both hard gates, and the text awaits the reviewer seat and the owner's re-approval.
- **2026-12-02 (send suppressions, re-approved).** The owner re-approved the third amendment against the text the
  reviewer accepted at `0992bccb...` (310,011 bytes), and named the round `notifications-send-suppressions` with its
  **migration** gate (`event_notification_suppressions`, the suppression reason) and its **wire-contract** gate (the
  three routes, `event_suppressed`, the cancelled instance). The authorisation covers that round only; it does not
  cover the tag-entity migration or the templates contract.
- **2026-12-02 (the plan's home - pending review and re-approval).** The owner: "notification plan is confusing having
  reshaped concept with templates ... user relates better with notification plan from events or event occurence
  detail page". The plan page becomes an **Events route** - Events active, the event as its breadcrumb, no
  Notifications sub-nav, a separate link to the frozen template and the line that the event owns the plan and the
  template owns the words. The event card keeps no authoring control, its link is its only control, and with nothing
  in force it reads **Not notified yet** with the status as the reason. No wire route, migration or auth change; the
  text awaits the reviewer and the owner's re-approval.
- **2026-12-02 (the plan's home, re-approved).** The owner re-approved the fourth amendment against the text the
  reviewer accepted at `f0df220d...` (314,692 bytes), with the UI spec at `c23cbd8d...`. The plan page is an Events
  route and the event card's link is its only control. UI-only: no wire route, migration, permission or auth change.
- **2026-12-02 (clarifying, the plan-home amendment).** FR-49 and AC-92 named "a link to the frozen template" as a
  property of the plan page, which the `Not revised` state cannot satisfy because nothing is frozen. The link is now
  qualified "when a revision is in force"; no behaviour changes, and the drawings already showed it that way.
- **2026-12-03 (the change kind and the plan page - pending review and re-approval).** _Superseded later the same day by the per-event-notice amendment._ The owner reviewed the plan
  page and asked why template-edit material was on it, and whether a change notice could be authored once as a kind
  and triggered when needed. **`change` is now a slot-less content kind** (FR-95) carried by the frozen revision and
  triggered per event with what changed and a reason; the reason prefills from the cancelled occurrence's mandatory
  note and the notice records what it sent; the cadence filter never suppresses it. FR-19 and FR-83 are superseded,
  and FR-54, FR-68, FR-76, FR-88, FR-32, FR-94, AC-13, AC-88 and AC-92 follow. The plan page keeps a right rail for
  its counts and recipients, loses the Frozen-pair panel, turns history into a disclosure, and makes Revise a verb
  plus one confirmation. Wire change and, with the stored frozen link and sent reason, a migration: both are hard
  gates. Awaits the reviewer and the owner's re-approval.
- **2026-12-03 (change kind, plan page and retry selection, re-approved).** _Superseded later the same day by the per-event-notice amendment._ The owner re-approved the fifth amendment
  against the text the reviewer accepted at `f136256c...` (324,789 bytes), and named the round
  `notifications-change-kind` with its **migration** (`notification_change_notices` gaining the frozen link and
  `reason_sent`) and its **wire contract** (the `change` kind, the trigger values, the kind filter, the `Retryable
failures` parameter and the `retryableFailed` count). The authorisation covers that round only.
- **2026-12-03 (clarifying, the plan-home captions).** AC-92 wrote the two captions as `Matches X ...` while N-12 and
  FR-80 use `Matches «X» ...`. AC-92 is aligned to the guillemet form the UI draws; no behaviour changes.
- **2026-12-03 (a cancelled occurrence stops that date - pending review and re-approval).** A cancelled date used to
  keep sending: the events cancel touched only `event_occurrences`. FR-96 now cancels that date's **pending**
  instances of every kind with `occurrence_cancelled` and no delivery, copies the occurrence's mandatory note onto
  them as the reason, keeps written inbox rows, and stops later revisions materialising the date. The plan page keeps
  the rows and banners a cancelled date no notice has named. EC-2 is replaced. Migration: the instance cancellation
  reason and instant. Wire: the occurrence and that reason on the instance read. Awaits the reviewer and the owner's
  re-approval, with both gates named.
- **2026-12-03 (the notice is authored per date - pending review and re-approval).** The owner reversed the fifth
  amendment's `change` **content kind** and restored a **per-event authored notice**. **FR-19 is written anew**: one
  append-only notice row per **date** of an event, a revision in force (`409 plan_not_in_force`), a required
  `occurrence_date` (`422 occurrence_not_found`), the reason id and `reason_sent`, the title, the actor and instant, and
  the document each channel sent, obeying a channel suppression only and never cadence. **FR-83 is written anew**: a
  dialog over the plan page with a reason-template dropdown, one reason sentence filling `{{reason}}`, one body inherited
  by SMS and the inbox, email's own subject and optional deviation, WhatsApp through an approved template, from a reason
  or from scratch, one channel at a time. **FR-95 is withdrawn in place**, and `change` leaves the content map and
  every clause that spoke the old model (FR-10, FR-54, FR-67, FR-68, FR-70, FR-88, FR-94, N-2, N-7, N-14, N-15, the
  Vocabulary, AC-5/AC-13/AC-88/AC-92): a revision carrying one is refused `422 body_not_allowed`, and the content-kind
  and instance-kind enums now differ.
  FR-94 is rewritten (the channel axis only; the send write re-checks the WhatsApp allowlist) and FR-96 is rewritten
  (the `occurrence_date` sweep, the `fanning_out` stamp, the idempotent cancel, `409 use_occurrence_cancel`). AC-104
  becomes one rail line plus a cancelled-count line. The **migration** **supersedes** the pending
  `notifications-change-kind` migration; the composer and events wire gates and the reason-editor surface are added. It
  awaits the reviewer seat and the owner's re-approval, and no approval authorises a commit.
- **2026-12-04 (the composer wire's shape - approved).** Build B's grill settled where a draft lives and what the etag
  covers. The draft is **client-side**: the `PUT .../change-notice-draft` returns the rendered document, and the
  `POST .../change` carries it back beside the id and the `composeEtag`, so no draft table exists. The etag is
  re-issued when a rendered fact moved, and a **live channel suppression** is one: a toggle mid-compose is re-approved
  rather than silently changing the approved channel set. The notice's `content` document is the truth at fan-out and
  is rendered per member, while the table's surviving flat columns (`title`, `body_text`, `email_subject`,
  `email_body_text`, `whatsapp_template`, `whatsapp_parameters`) are still written from the primary body and subject
  so their `NOT NULL` holds and a reader that predates the document keeps working; the old flat `/change` body is
  refused. The reason catalogue's wire ships this round and its editor page moves to the notifications UI round
  (owner, 2026-12-04).
- **2026-12-04 (the send's error vocabulary - clarifying).** The send row now names every code the implemented
  path can raise: the draft's re-validation set it repeats (`body_empty`, `reason_empty`, `reason_not_plain`,
  `reason_too_long`, `unknown_variable`, `whatsapp_parameter_missing`, `whatsapp_parameter_gap`,
  `whatsapp_parameter_empty`), plus `event_not_active` and `notice_conflict`, which the row omitted. It also records
  that `timing` defaults to `now`, which FR-19 already requires; the wire now supplies that default rather than
  demanding the client repeat it. No other behaviour changes.
- **2026-12-04 (the notice's model, after the grill rounds - approved).** The twelve answers and the three that
  followed settled what a notice is and what it may say, and the clauses now record it. A notice is a **message with
  no reach** - reach belongs to the acts: the occurrence cancel, a kind or slot suppression, and Revise or Cancel - so
  the composer's first step **decides and routes**, carrying one door to the cancel and gating Next on the fact the
  step asserts. It asserts only facts the register holds for that date, so it cannot announce a move or a changed
  time; an **ended** date is refused `422 occurrence_ended`; `with_plan` means the next send **for that date**, refused
  `422 plan_send_none` when the date has none; one resolver renders the occurrence for date and time and the event for
  name, venue and period; the **send freezes** every non-member atom, and the `composeEtag` covers the occurrence's
  status, cancel instant and note and the date's per-kind split; cadence never filters a notice and the notice is out
  of its sibling set; a queued notice is a **future instance**, so the occurrence sweep and the plan cancel cancel it,
  and a cancellation that leaves no live date also stops the event-anchored instances; the silent-date line prompts
  only when the plan has **sent** something ever and only with a revision in force; and a notice's verb lives on a
  **date**, never on a kind instance. The reason catalogue gains **`about`** - `date | announce | reminder | starts |
last | plan`, default `date` - which **orders** the composer's reasons and warns at Review, never filters and never
  decides an action; it is a property of the sentence, asserted by the officer and corroborated, never confirmed, by
  the register. The name is `about`, not `scope`, because the Vocabulary already spends _Scope_ for a template
  revision's Applies-to. The plan's own silence is recorded as a backlog row: a **plan-scoped notice** does not exist
  yet. Reviewed `consistent` by the reviewer seat (`ollama-cloud/deepseek-v4-pro:0813`, build `0813`) and **re-approved
  by the owner on 2026-12-04**; the migration `notification_change_reasons_about` and the
  reasons-route wire change are named gates, and the migration is named rather than numbered because the numbering is
  recorded as stale.
- **2026-12-07 (migration numbering reconciled - clarifying).** The replay-and-lift migrations R3b lands took
  `0037`/`0038` on `main`, which frees the library and the materialised plan to keep the provisional numbers the
  N-14 ledger, its SQL block and the Gates section already name - `0039`/`0040` - and the seventh-grill entry's
  sentence about the counter columns and `kind_bodies` now names `0039` where it said the retired `0036`. No route,
  behaviour or model text changes.
- **2026-12-08 (the reason `about` - pending review and re-approval).** The catalogue's `about` becomes real: a
  `text` column on `notification_change_reasons`, not null, default `date`, over the closed set
  `date | announce | reminder | starts | last | plan`, with the named check
  `notification_change_reasons_about_check` and a backfill by that default, so every reason written since `0035`
  reads `date` with no data pass and nothing is derived (FR-83). `about` is **required** on every write - an omitted
  one is `422 validation_error` naming it, and one outside the set is `422 about_invalid` - while the column keeps
  its default only so the DDL and the backfill agree. The composer's dropdown gains its **order**: a reason whose
  `about` names a stopped kind, then `date`, then `plan`, then `updatedAt` descending and the label; every
  non-retired reason stays visible and selectable, and the field never filters. The migration takes **`0039`**
  (`0039_notification_change_reasons_about`), so the template library and the materialised plan move to the
  provisional **`0040`/`0041`** throughout N-14, the SQL sketch, N-15's data bullet, the disposition table and the
  Gates section, and the build plan follows; the dated entries stay historical except the seventh-grill entry,
  brought to `0040`. The reason-catalogue paragraph's duplicated table name is fixed to say that reasons live in
  their own table, not inside a notice or a plan. The migration and the reasons-route wire change are both named
  gates, and **the owner must name this round and both** (AGENTS §17).
